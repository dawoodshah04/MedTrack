import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useUser } from '@clerk/clerk-expo';
import * as Haptics from 'expo-haptics';
import { getDateKey, getPastDateKeys } from '@/constants/theme';
import { isFirebaseConfigured } from '@/lib/firebase';
import {
  addMedicineToFirestore,
  deleteMedicineFromFirestore,
  makeDoseLogId,
  setDoseStatusInFirestore,
  subscribeDoseLogs,
  subscribeMedicines,
  updateMedicineInFirestore,
} from '@/lib/firestore';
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

export function MedTrackProvider({ children }: { children: React.ReactNode }) {
  const { user, isSignedIn } = useUser();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doseLogs, setDoseLogs] = useState<DoseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const todayKey = getDateKey();
  const sevenDaysAgoKey = getPastDateKeys(7)[0];

  useEffect(() => {
    if (!isSignedIn || !user?.id) {
      setMedicines([]);
      setDoseLogs([]);
      setLoading(false);
      return;
    }

    if (!isFirebaseConfigured) {
      setError('Firebase is not configured. Add your EXPO_PUBLIC_FIREBASE_* keys to .env.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubMeds = subscribeMedicines(
      user.id,
      (list) => {
        setMedicines(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubLogs = subscribeDoseLogs(
      user.id,
      sevenDaysAgoKey,
      (logs) => {
        setDoseLogs(logs);
      },
      (err) => {
        setError(err.message);
      }
    );

    return () => {
      unsubMeds();
      unsubLogs();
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

  const toggleDose = async (medicine: Medicine, slot: TimeSlot, requestedStatus?: DoseStatus) => {
    if (!user?.id) return;
    const prev = getDoseStatus(medicine.id, slot, todayKey);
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

    await setDoseStatusInFirestore(user.id, todayKey, medicine, slot, next, prev);
  };

  const addMedicine = async (input: MedicineInput) => {
    if (!user?.id) return;
    await addMedicineToFirestore(user.id, input);
    const simulated = [...medicines, { ...input, id: 'new', createdAt: Date.now() }];
    await rescheduleAllReminders(simulated).catch(() => {});
  };

  const updateMedicine = async (id: string, updates: Partial<MedicineInput>) => {
    if (!user?.id) return;
    await updateMedicineInFirestore(user.id, id, updates);
    const simulated = medicines.map((m) => (m.id === id ? { ...m, ...updates } : m));
    await rescheduleAllReminders(simulated).catch(() => {});
  };

  const deleteMedicine = async (id: string) => {
    if (!user?.id) return;
    await deleteMedicineFromFirestore(user.id, id);
    const simulated = medicines.filter((m) => m.id !== id);
    await rescheduleAllReminders(simulated).catch(() => {});
  };

  const seedSampleMedicines = async () => {
    if (!user?.id) return;
    for (const sample of SAMPLE_MEDICINES) {
      await addMedicineToFirestore(user.id, sample);
    }
  };

  const syncReminders = async () => {
    return rescheduleAllReminders(medicines);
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
