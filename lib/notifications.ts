import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { SLOT_MAP, MEAL_LABELS } from '@/constants/theme';
import { Medicine, TimeSlot } from '@/types/medicine';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const CHANNEL_ID = 'medtrack-reminders';

export async function initNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Medicine Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0F766E',
      sound: 'default',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export async function rescheduleAllReminders(medicines: Medicine[]): Promise<number> {
  if (Platform.OS === 'web') return 0;

  const granted = await initNotifications();
  if (!granted) return 0;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const activeMeds = medicines.filter((m) => m.active);
  const slotGroups: Record<TimeSlot, Medicine[]> = {
    morning: [],
    afternoon: [],
    evening: [],
    night: [],
  };

  for (const med of activeMeds) {
    for (const slot of med.slots) {
      slotGroups[slot].push(med);
    }
  }

  let scheduledCount = 0;

  for (const slotKey of Object.keys(slotGroups) as TimeSlot[]) {
    const medsInSlot = slotGroups[slotKey];
    if (medsInSlot.length === 0) continue;

    const meta = SLOT_MAP[slotKey];
    const summary = medsInSlot
      .map((m) => `${m.name} (${m.dosage}, ${MEAL_LABELS[m.mealInstruction]})`)
      .join(' • ');

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${meta.label} Medicine Time (${meta.timeLabel})`,
        body: summary,
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: meta.hour,
        minute: meta.minute,
      },
    });
    scheduledCount += 1;
  }

  return scheduledCount;
}

export async function triggerTestReminderNow(medicineName?: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const granted = await initNotifications();
  if (!granted) return false;

  const label = medicineName ? `${medicineName} — After Meal` : 'Amlodipine 5 mg — After Breakfast';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'MedTrack Reminder',
      body: `Time to take: ${label}. Tap MedTrack to mark as taken.`,
      sound: true,
      ...(Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      repeats: false,
    },
  });

  return true;
}
