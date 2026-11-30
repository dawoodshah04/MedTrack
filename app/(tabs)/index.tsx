import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, TIME_SLOTS } from '@/constants/theme';
import { useMedTrack } from '@/context/MedTrackContext';
import { ProgressHeader } from '@/components/ProgressHeader';
import { DoseCard } from '@/components/DoseCard';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

export default function TodayScreen() {
  const { user } = useUser();
  const router = useRouter();
  const {
    medicines,
    loading,
    error,
    todayTakenCount,
    todayTotalCount,
    getDoseStatus,
    toggleDose,
    seedSampleMedicines,
  } = useMedTrack();

  const [seeding, setSeeding] = useState(false);

  const greetingName =
    user?.firstName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'Friend';

  const activeMeds = medicines.filter((m) => m.active);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleMedicines();
    } catch (err: any) {
      Alert.alert('Could not load sample medicines', err?.message || 'Please check Firebase setup.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ProgressHeader
          greetingName={greetingName}
          takenCount={todayTakenCount}
          totalCount={todayTotalCount}
        />

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="warning" size={22} color={COLORS.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading your schedule...</Text>
          </View>
        ) : activeMeds.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={48} color={COLORS.primary} />
            <Text style={styles.emptyTitle}>No Medicines Scheduled Yet</Text>
            <Text style={styles.emptyBody}>
              Add your daily medicines or load a realistic sample schedule to test MedTrack right away.
            </Text>

            <Pressable
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              onPress={handleSeed}
              disabled={seeding}
            >
              {seeding ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="sparkles" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>Load Sample Medicines</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              onPress={() => router.push('/(tabs)/medicines')}
            >
              <Ionicons name="add-circle-outline" size={20} color={COLORS.primaryDark} />
              <Text style={styles.secondaryBtnText}>Add My Own Medicine</Text>
            </Pressable>
          </View>
        ) : (
          TIME_SLOTS.map((slot) => {
            const medsInSlot = activeMeds.filter((m) => m.slots.includes(slot.key));
            if (medsInSlot.length === 0) return null;

            return (
              <View key={slot.key} style={styles.slotSection}>
                <View style={styles.slotHeader}>
                  <View style={[styles.slotBadge, { backgroundColor: slot.bgColor }]}>
                    <Ionicons name={slot.icon} size={20} color={slot.color} />
                    <Text style={[styles.slotTitle, { color: slot.color }]}>
                      {slot.label}
                    </Text>
                  </View>
                  <Text style={styles.slotTime}>{slot.timeLabel}</Text>
                </View>

                {medsInSlot.map((med) => (
                  <DoseCard
                    key={`${slot.key}_${med.id}`}
                    medicine={med}
                    status={getDoseStatus(med.id, slot.key)}
                    onTakeToggle={() => toggleDose(med, slot.key, 'taken')}
                    onSkipToggle={() => toggleDose(med, slot.key, 'skipped')}
                  />
                ))}
              </View>
            );
          })
        )}

        <DisclaimerBanner />
      </ScrollView>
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
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '600',
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 12,
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
    lineHeight: 23,
  },
  primaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    minHeight: 54,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  secondaryBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 10,
    minHeight: 52,
  },
  secondaryBtnText: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
  },
  slotSection: {
    marginBottom: 16,
  },
  slotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  slotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  slotTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  slotTime: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});
