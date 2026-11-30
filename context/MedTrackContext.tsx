import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useUser } from '@clerk/clerk-expo';
import * as Haptics from 'expo-haptics';
import { getDateKey, getPastDateKeys } from '@/constants/theme';
import {
  generateMedicineId,
  loadDoseLogs,
  loadMedicines,
  makeDoseLogId,
  saveDoseLogs,
  saveMedicines,
} from '@/lib/storage';
import { rescheduleAllReminders } from '@/lib/notifications';
import { SAMPLE_MEDICINES } from '@/lib/sampleData';
import { DoseLog, DoseStatus, Medicine, MedicineInput, TimeSlot } from '@/types/medicine';

interface MedTrackContextValue {
  medicines: Medicine[];
  doseLogs: DoseLog[];
  loading: boolean;
  error: string | null;
  todayKey: string;
  todayTotalCount: number;
  todayTakenCount: number;
  getDoseStatus: (medicineId: string, slot: TimeSlot, dateKey?: string) => DoseStatus | undefined;
  toggleDose: (medicine: Medicine, slot: TimeSlot, status?: DoseStatus) => Promise<void>;
  addMedicine: (input: MedicineInput) => Promise<void>;
  updateMedicine: (id: string, updates: Partial<MedicineInput>) => Promise<void>;
  deleteMedicine: (id: string) => Promise<void>;
  seedSampleMedicines: () => Promise<void>;
  syncReminders: () => Promise<number>;
}

const MedTrackContext = createContext<MedTrackContextValue | null>(null);

// Only fields that affect reminder content/timing (ignores e.g. remainingCount).
function reminderSignature(list: Medicine[]): string {
  return JSON.stringify(
    list
      .filter((m) => m.active)
      .map((m) => [m.name, m.dosage, m.mealInstruction, [...m.slots].sort()])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  );
}

export function MedTrackProvider({ children }: { children: React.ReactNode }) {
  const { user, isSignedIn } = useUser();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const medicinesRef = useRef<Medicine[]>([]);
  const doseLogsRef = useRef<DoseLog[]>([]);
  medicinesRef.current = medicines;
  doseLogsRef.current = doseLogs;

  const todayKey = getDateKey();
  const sevenDaysAgoKey = getPastDateKeys(7)[0];

  useEffect(() => {
    let cancelled = false;

    if (!isSignedIn || !user?.id) {
      setMedicines([]);
      setDoseLogs([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    Promise.all([loadMedicines(user.id), loadDoseLogs(user.id)])
      .then(([savedMeds, savedLogs]) => {
        if (cancelled) return;
        const recentLogs = savedLogs.filter((l) => l.dateKey >= sevenDaysAgoKey);
        medicinesRef.current = savedMeds;
        doseLogsRef.current = recentLogs;
        setMedicines(savedMeds);
        setDoseLogs(recentLogs);
        setLoading(false);
      })
      .catch((err: any) => {
        if (cancelled) return;
        setError(err?.message || 'Could not load saved medicines.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isSignedIn, user?.id, sevenDaysAgoKey]);

  const logMap = useMemo(() => {
    const map = new Map<string, DoseLog>();
    for (const log of doseLogs) {
      map.set(log.id, log);
    }
    return map;
  }, [doseLogs]);

  const getDoseStatus = (medicineId: string, slot: TimeSlot, dateKey: string = todayKey) => {
    return logMap.get(makeDoseLogId(dateKey, medicineId, slot))?.status;
  };

  const { todayTotalCount, todayTakenCount } = useMemo(() => {
    const active = medicines.filter((m) => m.active);
    let total = 0;
    let taken = 0;
    for (const med of active) {
      for (const slot of med.slots) {
        total += 1;
        if (logMap.get(makeDoseLogId(todayKey, med.id, slot))?.status === 'taken') {
          taken += 1;
        }
      }
    }
    return { todayTotalCount: total, todayTakenCount: taken };
  }, [medicines, logMap, todayKey]);

  // Local reminders are scheduled on-device only (expo-notifications).
  const lastReminderSignature = useRef<string | null>(null);
  const scheduleLocal = (list: Medicine[]) => {
    lastReminderSignature.current = reminderSignature(list);
    return rescheduleAllReminders(list).catch(() => 0);
  };

  // Automatically keep on-device reminders in sync whenever the schedule changes.
  useEffect(() => {
    if (loading || !isSignedIn) return;
    const signature = reminderSignature(medicines);
    if (signature === lastReminderSignature.current) return;
    lastReminderSignature.current = signature;
    rescheduleAllReminders(medicines).catch(() => {});
  }, [medicines, loading, isSignedIn]);

  const toggleDose = async (medicine: Medicine, slot: TimeSlot, requestedStatus?: DoseStatus) => {
    if (!user?.id) return;
    const logId = makeDoseLogId(todayKey, medicine.id, slot);
    const prev = doseLogsRef.current.find((l) => l.id === logId)?.status;
    const next: DoseStatus | null = requestedStatus
      ? prev === requestedStatus
        ? null
        : requestedStatus
      : prev === 'taken'
      ? null
      : 'taken';

    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // Haptics optional on unsupported devices
    }

    let updatedLogs: DoseLog[];
    if (next === null) {
      updatedLogs = doseLogsRef.current.filter((l) => l.id !== logId);
    } else {
      const entry: DoseLog = {
        id: logId,
        dateKey: todayKey,
        medicineId: medicine.id,
        slot,
        status: next,
        takenAt: Date.now(),
      };
      const exists = doseLogsRef.current.some((l) => l.id === logId);
      updatedLogs = exists
        ? doseLogsRef.current.map((l) => (l.id === logId ? entry : l))
        : [...doseLogsRef.current, entry];
    }

    doseLogsRef.current = updatedLogs;
    setDoseLogs(updatedLogs);

    let delta = 0;
    if (prev !== 'taken' && next === 'taken') {
      delta = -1;
    } else if (prev === 'taken' && next !== 'taken') {
      delta = 1;
    }

    if (delta !== 0) {
      const updatedMeds = medicinesRef.current.map((m) =>
        m.id === medicine.id
          ? { ...m, remainingCount: Math.max(0, m.remainingCount + delta) }
          : m
      );
      medicinesRef.current = updatedMeds;
      setMedicines(updatedMeds);
      await saveMedicines(user.id, updatedMeds);
    }

    await saveDoseLogs(user.id, updatedLogs);
  };

  const addMedicine = async (input: MedicineInput) => {
    if (!user?.id) return;
    const newMed: Medicine = {
      ...input,
      id: generateMedicineId(),
      createdAt: Date.now(),
    };
    const updated = [newMed, ...medicinesRef.current];
    medicinesRef.current = updated;
    setMedicines(updated);
    await saveMedicines(user.id, updated);
    await scheduleLocal(updated);
  };

  const updateMedicine = async (id: string, updates: Partial<MedicineInput>) => {
    if (!user?.id) return;
    const updated = medicinesRef.current.map((m) => (m.id === id ? { ...m, ...updates } : m));
    medicinesRef.current = updated;
    setMedicines(updated);
    await saveMedicines(user.id, updated);
    await scheduleLocal(updated);
  };

  const deleteMedicine = async (id: string) => {
    if (!user?.id) return;
    const updated = medicinesRef.current.filter((m) => m.id !== id);
    medicinesRef.current = updated;
    setMedicines(updated);
    await saveMedicines(user.id, updated);
    await scheduleLocal(updated);
  };

  const seedSampleMedicines = async () => {
    if (!user?.id) return;
    const now = Date.now();
    const seeded: Medicine[] = SAMPLE_MEDICINES.map((sample, idx) => ({
      ...sample,
      id: `${generateMedicineId()}_${idx}`,
      createdAt: now + idx,
    }));
    const updated = [...seeded, ...medicinesRef.current];
    medicinesRef.current = updated;
    setMedicines(updated);
    await saveMedicines(user.id, updated);
    await scheduleLocal(updated);
  };

  const syncReminders = async () => {
    return rescheduleAllReminders(medicinesRef.current);
  };

  return (
    <MedTrackContext.Provider
      value={{
        medicines,
        doseLogs,
        loading,
        error,
        todayKey,
        todayTotalCount,
        todayTakenCount,
        getDoseStatus,
        toggleDose,
        addMedicine,
        updateMedicine,
        deleteMedicine,
        seedSampleMedicines,
        syncReminders,
      }}
    >
      {children}
    </MedTrackContext.Provider>
  );
}

export function useMedTrack() {
  const ctx = useContext(MedTrackContext);
  if (!ctx) throw new Error('useMedTrack must be used inside MedTrackProvider');
  return ctx;
}
