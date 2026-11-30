import { MealInstruction, SlotMeta, TimeSlot } from '@/types/medicine';

export const COLORS = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryLight: '#CCFBF1',
  primarySoft: '#F0FDFA',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
};

export const TIME_SLOTS: SlotMeta[] = [
  {
    key: 'morning',
    label: 'Morning',
    timeLabel: '8:00 AM',
    hour: 8,
    minute: 0,
    color: '#B45309',
    bgColor: '#FEF3C7',
    icon: 'sunny',
  },
  {
    key: 'afternoon',
    label: 'Afternoon',
    timeLabel: '2:00 PM',
    hour: 14,
    minute: 0,
    color: '#0369A1',
    bgColor: '#E0F2FE',
    icon: 'partly-sunny',
  },
  {
    key: 'evening',
    label: 'Evening',
    timeLabel: '6:00 PM',
    hour: 18,
    minute: 0,
    color: '#C2410C',
    bgColor: '#FFEDD5',
    icon: 'cloudy-night',
  },
  {
    key: 'night',
    label: 'Night',
    timeLabel: '10:00 PM',
    hour: 22,
    minute: 0,
    color: '#4338CA',
    bgColor: '#E0E7FF',
    icon: 'moon',
  },
];

export const SLOT_MAP: Record<TimeSlot, SlotMeta> = TIME_SLOTS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<TimeSlot, SlotMeta>
);

export const MEAL_LABELS: Record<MealInstruction, string> = {
  before_meal: 'Before Meal',
  after_meal: 'After Meal',
  with_meal: 'With Meal',
  anytime: 'Anytime',
};

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPastDateKeys(days: number): string[] {
  const keys: string[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    keys.push(getDateKey(d));
  }
  return keys;
}

export function formatFriendlyDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}
