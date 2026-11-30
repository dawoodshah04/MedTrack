import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { DoseLog, DoseStatus, Medicine, MedicineInput, TimeSlot } from '@/types/medicine';

function getMedicinesCollection(userId: string) {
  if (!db) throw new Error('Firebase is not configured. Check your .env file.');
  return collection(db, 'users', userId, 'medicines');
}

function getDoseLogsCollection(userId: string) {
  if (!db) throw new Error('Firebase is not configured. Check your .env file.');
  return collection(db, 'users', userId, 'doseLogs');
}

export function subscribeMedicines(
  userId: string,
  onData: (medicines: Medicine[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(getMedicinesCollection(userId), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Medicine[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Medicine, 'id'>),
      }));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeDoseLogs(
  userId: string,
  fromDateKey: string,
  onData: (logs: DoseLog[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(
    getDoseLogsCollection(userId),
    where('dateKey', '>=', fromDateKey)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DoseLog[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DoseLog, 'id'>),
      }));
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function addMedicineToFirestore(
  userId: string,
  input: MedicineInput
): Promise<string> {
  const ref = await addDoc(getMedicinesCollection(userId), {
    ...input,
    createdAt: Date.now(),
  });
  return ref.id;
}

export async function updateMedicineInFirestore(
  userId: string,
  medicineId: string,
  updates: Partial<MedicineInput>
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.');
  const ref = doc(db, 'users', userId, 'medicines', medicineId);
  await updateDoc(ref, updates);
}

export async function deleteMedicineFromFirestore(
  userId: string,
  medicineId: string
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.');
  const ref = doc(db, 'users', userId, 'medicines', medicineId);
  await deleteDoc(ref);
}

export function makeDoseLogId(dateKey: string, medicineId: string, slot: TimeSlot): string {
  return `${dateKey}_${medicineId}_${slot}`;
}

export async function setDoseStatusInFirestore(
  userId: string,
  dateKey: string,
  medicine: Medicine,
  slot: TimeSlot,
  nextStatus: DoseStatus | null,
  previousStatus?: DoseStatus
): Promise<void> {
  if (!db) throw new Error('Firebase is not configured.');
  const logId = makeDoseLogId(dateKey, medicine.id, slot);
  const logRef = doc(db, 'users', userId, 'doseLogs', logId);

  if (nextStatus === null) {
    await deleteDoc(logRef);
  } else {
    const payload: Omit<DoseLog, 'id'> = {
      dateKey,
      medicineId: medicine.id,
      slot,
      status: nextStatus,
      takenAt: Date.now(),
    };
    await setDoc(logRef, payload);
  }

  // Adjust pill inventory when transitioning into or out of 'taken'
  let delta = 0;
  if (previousStatus !== 'taken' && nextStatus === 'taken') {
    delta = -1;
  } else if (previousStatus === 'taken' && nextStatus !== 'taken') {
    delta = 1;
  }

  if (delta !== 0) {
    const updatedCount = Math.max(0, medicine.remainingCount + delta);
    await updateMedicineInFirestore(userId, medicine.id, {
      remainingCount: updatedCount,
    });
  }
}
