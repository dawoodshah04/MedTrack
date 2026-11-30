import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, MEAL_LABELS, SLOT_MAP } from '@/constants/theme';
import { useMedTrack } from '@/context/MedTrackContext';
import { triggerTestReminderNow } from '@/lib/notifications';
import { Medicine, MedicineInput } from '@/types/medicine';
import { MedicineFormModal } from '@/components/MedicineFormModal';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

export default function MedicinesScreen() {
  const {
    medicines,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    syncReminders,
  } = useMedTrack();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingMed, setEditingMed] = useState<Medicine | null>(null);
  const [testingReminder, setTestingReminder] = useState(false);

  const openAddModal = () => {
    setEditingMed(null);
    setModalVisible(true);
  };

  const openEditModal = (med: Medicine) => {
    setEditingMed(med);
    setModalVisible(true);
  };

  const handleSave = async (input: MedicineInput) => {
    if (editingMed) {
      await updateMedicine(editingMed.id, input);
    } else {
      await addMedicine(input);
    }
  };

  const handleDelete = (med: Medicine) => {
    Alert.alert(
      'Remove Medicine?',
      `Are you sure you want to delete ${med.name} from your schedule?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMedicine(med.id),
        },
      ]
    );
  };

  const handleQuickRefill = async (med: Medicine) => {
    await updateMedicine(med.id, { remainingCount: med.remainingCount + 15 });
  };

  const handleTestReminder = async () => {
    setTestingReminder(true);
    try {
      const ok = await triggerTestReminderNow(medicines[0]?.name);
      if (ok) {
        Alert.alert(
          'Test Reminder Scheduled',
          'A real notification will appear in 2 seconds!'
        );
      } else {
        Alert.alert(
          'Notification Permission Needed',
          'Please allow notifications for MedTrack in Android settings.'
        );
      }
    } catch (err: any) {
      Alert.alert('Reminder Error', err?.message || 'Could not schedule reminder.');
    } finally {
      setTestingReminder(false);
    }
  };

  const handleSyncReminders = async () => {
    try {
      const count = await syncReminders();
      Alert.alert(
        'Daily Reminders Synced',
        count > 0
          ? `Scheduled ${count} daily notification slot(s) for your medicines.`
          : 'No active medicine slots found to schedule.'
      );
    } catch (err: any) {
      Alert.alert('Sync Failed', err?.message || 'Could not sync daily reminders.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.heading}>My Medicines</Text>
            <Text style={styles.subheading}>
              {medicines.length} active prescription{medicines.length === 1 ? '' : 's'}
            </Text>
          </View>

          <Pressable
            style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.85 }]}
            onPress={openAddModal}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
          </Pressable>
        </View>

        <View style={styles.reminderCard}>
          <View style={styles.reminderHeader}>
            <Ionicons name="notifications" size={22} color={COLORS.primaryDark} />
            <Text style={styles.reminderTitle}>Android Medicine Reminders</Text>
          </View>
          <Text style={styles.reminderDesc}>
            Reminders automatically schedule for your Morning, Afternoon, Evening, and Night slots.
          </Text>
          <View style={styles.reminderBtns}>
            <Pressable
              style={({ pressed }) => [styles.testBtn, pressed && { opacity: 0.85 }]}
              onPress={handleTestReminder}
              disabled={testingReminder}
            >
              <Ionicons name="alarm" size={18} color="#FFFFFF" />
              <Text style={styles.testBtnText}>Test Reminder Now</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.syncBtn, pressed && { opacity: 0.85 }]}
              onPress={handleSyncReminders}
            >
              <Ionicons name="refresh" size={18} color={COLORS.primaryDark} />
              <Text style={styles.syncBtnText}>Sync Daily</Text>
            </Pressable>
          </View>
        </View>

        {medicines.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="medkit-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Medicines Added</Text>
            <Text style={styles.emptyText}>
              Tap the "+ Add" button above to create your first medicine schedule.
            </Text>
          </View>
        ) : (
          medicines.map((med) => {
            const isLow = med.remainingCount <= med.refillThreshold;
            return (
              <View key={med.id} style={styles.medCard}>
                <View style={styles.medTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.medName}>{med.name}</Text>
                    <Text style={styles.medMeta}>
                      {med.dosage} • {MEAL_LABELS[med.mealInstruction]}
                    </Text>
                  </View>
                  <View style={[styles.stockPill, isLow && styles.stockPillLow]}>
                    <Text style={[styles.stockText, isLow && styles.stockTextLow]}>
                      {med.remainingCount} left
                    </Text>
                  </View>
                </View>

                <View style={styles.slotRow}>
                  {med.slots.map((s) => {
                    const meta = SLOT_MAP[s];
                    return (
                      <View
                        key={s}
                        style={[styles.slotTag, { backgroundColor: meta.bgColor }]}
                      >
                        <Text style={[styles.slotTagText, { color: meta.color }]}>
                          {meta.label} ({meta.timeLabel})
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {med.notes ? <Text style={styles.notes}>{med.notes}</Text> : null}

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleQuickRefill(med)}
                  >
                    <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
                    <Text style={styles.actionText}>+15 Refill</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => openEditModal(med)}
                  >
                    <Ionicons name="create-outline" size={18} color={COLORS.text} />
                    <Text style={styles.actionText}>Edit</Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => handleDelete(med)}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                    <Text style={[styles.actionText, { color: COLORS.danger }]}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <DisclaimerBanner />
      </ScrollView>

      <MedicineFormModal
        visible={modalVisible}
        initialMedicine={editingMed}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.text,
  },
  subheading: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
    minHeight: 50,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  reminderCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    marginBottom: 18,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  reminderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  reminderDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  reminderBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  testBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    minHeight: 48,
  },
  testBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  syncBtnText: {
    color: COLORS.primaryDark,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
  medCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  medTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  medName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  medMeta: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 4,
  },
  stockPill: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stockPillLow: {
    backgroundColor: COLORS.warningBg,
    borderColor: COLORS.warning,
  },
  stockText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  stockTextLow: {
    color: COLORS.warning,
  },
  slotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  slotTag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  slotTagText: {
    fontSize: 13,
    fontWeight: '700',
  },
  notes: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 10,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
});
