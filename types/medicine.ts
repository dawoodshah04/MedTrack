export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'night';

export type MealInstruction = 'before_meal' | 'after_meal' | 'with_meal' | 'anytime';

export type DoseStatus = 'taken' | 'skipped';

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  slots: TimeSlot[];
  mealInstruction: MealInstruction;
  notes?: string;
  remainingCount: number;
  refillThreshold: number;
  active: boolean;
  createdAt: number;
}

export type MedicineInput = Omit<Medicine, 'id' | 'createdAt'>;

export interface DoseLog {
  id: string; // `${dateKey}_${medicineId}_${slot}`
  dateKey: string; // YYYY-MM-DD
  medicineId: string;
  slot: TimeSlot;
  status: DoseStatus;
  takenAt: number;
}

export interface SlotMeta {
  key: TimeSlot;
  label: string;
  timeLabel: string;
  hour: number;
  minute: number;
  color: string;
  bgColor: string;
  icon: 'sunny' | 'partly-sunny' | 'cloudy-night' | 'moon';
}
