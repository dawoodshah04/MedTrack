import { MedicineInput } from '@/types/medicine';

export const SAMPLE_MEDICINES: MedicineInput[] = [
  {
    name: 'Amlodipine (Norvasc)',
    dosage: '5 mg — 1 tablet',
    slots: ['morning'],
    mealInstruction: 'after_meal',
    notes: 'For daily blood pressure routine',
    remainingCount: 18,
    refillThreshold: 5,
    active: true,
  },
  {
    name: 'Metformin (Glucophage)',
    dosage: '500 mg — 1 tablet',
    slots: ['morning', 'night'],
    mealInstruction: 'with_meal',
    notes: 'Take with breakfast and dinner',
    remainingCount: 4,
    refillThreshold: 6,
    active: true,
  },
  {
    name: 'Vitamin D3 + Calcium',
    dosage: '1000 IU — 1 capsule',
    slots: ['afternoon'],
    mealInstruction: 'after_meal',
    notes: 'Take after lunch with water',
    remainingCount: 24,
    refillThreshold: 5,
    active: true,
  },
  {
    name: 'Atorvastatin (Lipitor)',
    dosage: '10 mg — 1 tablet',
    slots: ['night'],
    mealInstruction: 'anytime',
    notes: 'Before sleep',
    remainingCount: 12,
    refillThreshold: 5,
    active: true,
  },
];
