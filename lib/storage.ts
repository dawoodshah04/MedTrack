import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { DoseLog, Medicine, TimeSlot } from '@/types/medicine';

// Keep chunks well below SecureStore's 2048-byte limit even with multi-byte UTF-8 chars.
const CHUNK_SIZE = 500;

function sanitizeKeyPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function getPrefix(userId: string, bucket: 'medicines' | 'doseLogs'): string {
  return `medtrack_${sanitizeKeyPart(userId)}_${bucket}`;
}

async function readJson<T>(prefix: string, fallback: T): Promise<T> {
  try {
    if (Platform.OS === 'web') {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(prefix) : null;
      return raw ? (JSON.parse(raw) as T) : fallback;
    }

    const countRaw = await SecureStore.getItemAsync(`${prefix}_n`);
    if (!countRaw) return fallback;

    const count = Number.parseInt(countRaw, 10);
    if (!Number.isFinite(count) || count <= 0) return fallback;

    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(`${prefix}_${i}`);
      if (part === null) return fallback;
      parts.push(part);
    }

    return JSON.parse(parts.join('')) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(prefix: string, data: T): Promise<void> {
  const serialized = JSON.stringify(data);

  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(prefix, serialized);
    }
    return;
  }

  const prevCountRaw = await SecureStore.getItemAsync(`${prefix}_n`);
  const prevCount = prevCountRaw ? Number.parseInt(prevCountRaw, 10) || 0 : 0;

  const chunks: string[] = [];
  for (let i = 0; i < serialized.length; i += CHUNK_SIZE) {
    chunks.push(serialized.slice(i, i + CHUNK_SIZE));
  }
  if (chunks.length === 0) {
    chunks.push('');
  }

  for (let i = 0; i < chunks.length; i += 1) {
    await SecureStore.setItemAsync(`${prefix}_${i}`, chunks[i]);
  }
  await SecureStore.setItemAsync(`${prefix}_n`, String(chunks.length));

  for (let i = chunks.length; i < prevCount; i += 1) {
    await SecureStore.deleteItemAsync(`${prefix}_${i}`).catch(() => {});
  }
}

export function makeDoseLogId(dateKey: string, medicineId: string, slot: TimeSlot): string {
  return `${dateKey}_${medicineId}_${slot}`;
}

export function generateMedicineId(): string {
  return `med_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function loadMedicines(userId: string): Promise<Medicine[]> {
  return readJson<Medicine[]>(getPrefix(userId, 'medicines'), []);
}

export async function saveMedicines(userId: string, medicines: Medicine[]): Promise<void> {
  await writeJson(getPrefix(userId, 'medicines'), medicines);
}

export async function loadDoseLogs(userId: string): Promise<DoseLog[]> {
  return readJson<DoseLog[]>(getPrefix(userId, 'doseLogs'), []);
}

export async function saveDoseLogs(userId: string, doseLogs: DoseLog[]): Promise<void> {
  await writeJson(getPrefix(userId, 'doseLogs'), doseLogs);
}
