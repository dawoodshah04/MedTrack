import { Share } from 'react-native';
import { formatFriendlyDate, getDateKey, MEAL_LABELS, TIME_SLOTS } from '@/constants/theme';
import { DoseLog, Medicine } from '@/types/medicine';
import { makeDoseLogId } from './firestore';

export function buildCaregiverReportText(
  patientName: string,
  medicines: Medicine[],
  doseLogs: DoseLog[]
): string {
  const todayKey = getDateKey();
  const logMap = new Map(doseLogs.map((l) => [l.id, l]));
  const activeMeds = medicines.filter((m) => m.active);

  let totalDoses = 0;
  let takenDoses = 0;
  const lines: string[] = [];

  lines.push(`MedTrack Daily Report — ${formatFriendlyDate()}`);
  lines.push(`Patient: ${patientName}`);
  lines.push('');

  for (const slot of TIME_SLOTS) {
    const medsInSlot = activeMeds.filter((m) => m.slots.includes(slot.key));
    if (medsInSlot.length === 0) continue;

    lines.push(`${slot.label.toUpperCase()} (${slot.timeLabel})`);
    for (const med of medsInSlot) {
      totalDoses += 1;
      const log = logMap.get(makeDoseLogId(todayKey, med.id, slot.key));
      const statusText =
        log?.status === 'taken'
          ? '[TAKEN]'
          : log?.status === 'skipped'
          ? '[SKIPPED]'
          : '[PENDING]';
      if (log?.status === 'taken') takenDoses += 1;
      lines.push(`  ${statusText} ${med.name} (${med.dosage} • ${MEAL_LABELS[med.mealInstruction]})`);
    }
    lines.push('');
  }

  const pct = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 0;
  lines.push(`Daily Adherence: ${takenDoses}/${totalDoses} doses (${pct}%)`);

  const lowStock = activeMeds.filter((m) => m.remainingCount <= m.refillThreshold);
  if (lowStock.length > 0) {
    lines.push('');
    lines.push('Low Stock Alert (Refill Needed):');
    for (const med of lowStock) {
      lines.push(`  - ${med.name}: ${med.remainingCount} left`);
    }
  }

  lines.push('');
  lines.push('Sent via MedTrack (Reminder tool only — not medical advice).');
  return lines.join('\n');
}

export async function shareCaregiverReport(
  patientName: string,
  medicines: Medicine[],
  doseLogs: DoseLog[]
): Promise<void> {
  const message = buildCaregiverReportText(patientName, medicines, doseLogs);
  await Share.share({
    title: 'MedTrack Daily Report',
    message,
  });
}
