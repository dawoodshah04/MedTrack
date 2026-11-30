import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MEAL_LABELS } from '@/constants/theme';
import { DoseStatus, Medicine } from '@/types/medicine';

interface DoseCardProps {
  medicine: Medicine;
  status?: DoseStatus;
  onTakeToggle: () => void;
  onSkipToggle: () => void;
}

export function DoseCard({
  medicine,
  status,
  onTakeToggle,
  onSkipToggle,
}: DoseCardProps) {
  const isTaken = status === 'taken';
  const isSkipped = status === 'skipped';
  const isLowStock = medicine.remainingCount <= medicine.refillThreshold;

  return (
    <View
      style={[
        styles.card,
        isTaken && styles.cardTaken,
        isSkipped && styles.cardSkipped,
      ]}
    >
      <View style={styles.infoRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.medName, isTaken && styles.medNameDone]}>
            {medicine.name}
          </Text>
          <Text style={styles.dosage}>
            {medicine.dosage} • {MEAL_LABELS[medicine.mealInstruction]}
          </Text>
          {medicine.notes ? (
            <Text style={styles.notes}>{medicine.notes}</Text>
          ) : null}
        </View>

        {isLowStock ? (
          <View style={styles.lowBadge}>
            <Text style={styles.lowBadgeText}>{medicine.remainingCount} left</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [
            styles.takeBtn,
            isTaken && styles.takeBtnDone,
            pressed && styles.pressed,
          ]}
          onPress={onTakeToggle}
          accessibilityRole="button"
          accessibilityLabel={isTaken ? `Undo ${medicine.name}` : `Mark ${medicine.name} as taken`}
        >
          <Ionicons
            name={isTaken ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={24}
            color={isTaken ? COLORS.success : '#FFFFFF'}
          />
          <Text style={[styles.takeBtnText, isTaken && styles.takeBtnTextDone]}>
            {isTaken ? 'Taken (Tap to Undo)' : 'Mark as Taken'}
          </Text>
        </Pressable>

        {!isTaken ? (
          <Pressable
            style={({ pressed }) => [
              styles.skipBtn,
              isSkipped && styles.skipBtnActive,
              pressed && styles.pressed,
            ]}
            onPress={onSkipToggle}
            accessibilityRole="button"
            accessibilityLabel={`Skip ${medicine.name}`}
          >
            <Text style={[styles.skipBtnText, isSkipped && styles.skipBtnTextActive]}>
              {isSkipped ? 'Skipped' : 'Skip'}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  cardTaken: {
    backgroundColor: COLORS.successBg,
    borderColor: '#86EFAC',
  },
  cardSkipped: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  medName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  medNameDone: {
    color: COLORS.success,
  },
  dosage: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  notes: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  lowBadge: {
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  lowBadgeText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.warning,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  takeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 52,
  },
  takeBtnDone: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.success,
  },
  takeBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  takeBtnTextDone: {
    color: COLORS.success,
  },
  skipBtn: {
    paddingHorizontal: 18,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  skipBtnActive: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warning,
  },
  skipBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  skipBtnTextActive: {
    color: COLORS.warning,
  },
  pressed: {
    opacity: 0.85,
  },
});
