import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MEAL_LABELS, TIME_SLOTS } from '@/constants/theme';
import { MealInstruction, Medicine, MedicineInput, TimeSlot } from '@/types/medicine';

interface MedicineFormModalProps {
  visible: boolean;
  initialMedicine: Medicine | null;
  onClose: () => void;
  onSave: (input: MedicineInput) => Promise<void>;
}

const MEAL_OPTIONS: MealInstruction[] = ['before_meal', 'after_meal', 'with_meal', 'anytime'];

export function MedicineFormModal({
  visible,
  initialMedicine,
  onClose,
  onSave,
}: MedicineFormModalProps) {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [slots, setSlots] = useState<TimeSlot[]>(['morning']);
  const [mealInstruction, setMealInstruction] = useState<MealInstruction>('after_meal');
  const [remainingCount, setRemainingCount] = useState('30');
  const [refillThreshold, setRefillThreshold] = useState('5');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      if (initialMedicine) {
        setName(initialMedicine.name);
        setDosage(initialMedicine.dosage);
        setSlots(initialMedicine.slots);
        setMealInstruction(initialMedicine.mealInstruction);
        setRemainingCount(String(initialMedicine.remainingCount));
        setRefillThreshold(String(initialMedicine.refillThreshold));
        setNotes(initialMedicine.notes || '');
      } else {
        setName('');
        setDosage('');
        setSlots(['morning']);
        setMealInstruction('after_meal');
        setRemainingCount('30');
        setRefillThreshold('5');
        setNotes('');
      }
      setErrorMsg(null);
    }
  }, [visible, initialMedicine]);

  const toggleSlot = (slot: TimeSlot) => {
    setSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setErrorMsg('Please enter the medicine name.');
      return;
    }
    if (!dosage.trim()) {
      setErrorMsg('Please enter the dosage (e.g., 5 mg — 1 tablet).');
      return;
    }
    if (slots.length === 0) {
      setErrorMsg('Select at least one time of day.');
      return;
    }

    const parsedCount = Math.max(0, parseInt(remainingCount, 10) || 0);
    const parsedThreshold = Math.max(1, parseInt(refillThreshold, 10) || 5);

    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        name: name.trim(),
        dosage: dosage.trim(),
        slots,
        mealInstruction,
        notes: notes.trim() || undefined,
        remainingCount: parsedCount,
        refillThreshold: parsedThreshold,
        active: true,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save medicine.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {initialMedicine ? 'Edit Medicine' : 'Add Medicine'}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={26} color={COLORS.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {errorMsg ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={20} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Medicine Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Amlodipine / Panadol"
            placeholderTextColor={COLORS.textMuted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Dosage *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., 5 mg — 1 tablet"
            placeholderTextColor={COLORS.textMuted}
            value={dosage}
            onChangeText={setDosage}
          />

          <Text style={styles.label}>Time of Day * (Tap all that apply)</Text>
          <View style={styles.chipGrid}>
            {TIME_SLOTS.map((slot) => {
              const selected = slots.includes(slot.key);
              return (
                <Pressable
                  key={slot.key}
                  style={[styles.slotChip, selected && styles.slotChipActive]}
                  onPress={() => toggleSlot(slot.key)}
                >
                  <Ionicons
                    name={slot.icon}
                    size={18}
                    color={selected ? '#FFFFFF' : slot.color}
                  />
                  <Text style={[styles.slotChipText, selected && styles.slotChipTextActive]}>
                    {slot.label} ({slot.timeLabel})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Meal Instruction</Text>
          <View style={styles.chipGrid}>
            {MEAL_OPTIONS.map((option) => {
              const selected = mealInstruction === option;
              return (
                <Pressable
                  key={option}
                  style={[styles.mealChip, selected && styles.mealChipActive]}
                  onPress={() => setMealInstruction(option)}
                >
                  <Text style={[styles.mealChipText, selected && styles.mealChipTextActive]}>
                    {MEAL_LABELS[option]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowInputs}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Tablets Left</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={remainingCount}
                onChangeText={setRemainingCount}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Low-Stock Alert At</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={refillThreshold}
                onChangeText={setRefillThreshold}
              />
            </View>
          </View>

          <Text style={styles.label}>Notes (Optional)</Text>
          <TextInput
            style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
            placeholder="e.g., Take with a full glass of water"
            placeholderTextColor={COLORS.textMuted}
            multiline
            value={notes}
            onChangeText={setNotes}
          />

          <Pressable
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.85 }]}
            onPress={handleSubmit}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {initialMedicine ? 'Save Changes' : 'Add to Schedule'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    padding: 6,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 14,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: COLORS.text,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  slotChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  slotChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  slotChipTextActive: {
    color: '#FFFFFF',
  },
  mealChip: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  mealChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  mealChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  mealChipTextActive: {
    color: COLORS.primaryDark,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    minHeight: 56,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
});
