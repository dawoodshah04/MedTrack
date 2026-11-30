import React, { useMemo, useState } from 'react';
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
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, getPastDateKeys } from '@/constants/theme';
import { useMedTrack } from '@/context/MedTrackContext';
import { shareCaregiverReport } from '@/lib/shareReport';
import { DisclaimerBanner } from '@/components/DisclaimerBanner';

export default function CaregiverScreen() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const {
    medicines,
    doseLogs,
    todayTakenCount,
    todayTotalCount,
    seedSampleMedicines,
  } = useMedTrack();

  const [seeding, setSeeding] = useState(false);

  const patientName =
    user?.firstName || user?.primaryEmailAddress?.emailAddress?.split('@')[0] || 'Patient';
  const email = user?.primaryEmailAddress?.emailAddress || '';

  const activeMeds = medicines.filter((m) => m.active);
  const lowStockMeds = activeMeds.filter((m) => m.remainingCount <= m.refillThreshold);

  const sevenDayStats = useMemo(() => {
    const keys = getPastDateKeys(7);
    const totalDailySlots = activeMeds.reduce((sum, m) => sum + m.slots.length, 0);

    return keys.map((key) => {
      const takenOnDay = doseLogs.filter(
        (l) => l.dateKey === key && l.status === 'taken'
      ).length;
      const pct =
        totalDailySlots > 0
          ? Math.min(100, Math.round((takenOnDay / totalDailySlots) * 100))
          : 0;
      const d = new Date(`${key}T12:00:00`);
      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      return { key, dayLabel, takenOnDay, pct };
    });
  }, [activeMeds, doseLogs]);

  const weeklyAvg = useMemo(() => {
    if (sevenDayStats.length === 0) return 0;
    const sum = sevenDayStats.reduce((acc, s) => acc + s.pct, 0);
    return Math.round(sum / sevenDayStats.length);
  }, [sevenDayStats]);

  const handleShare = async () => {
    try {
      await shareCaregiverReport(patientName, medicines, doseLogs);
    } catch (err: any) {
      Alert.alert('Share Failed', err?.message || 'Could not open share sheet.');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedSampleMedicines();
      Alert.alert('Sample Medicines Added', '4 realistic sample medicines were added to your schedule.');
    } catch (err: any) {
      Alert.alert('Seed Failed', err?.message || 'Could not add sample medicines.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Do you want to sign out of MedTrack?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => signOut(),
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.heading}>Caregiver & Progress</Text>
        <Text style={styles.subheading}>
          Keep family updated with one tap
        </Text>

        {/* Share Caregiver Report */}
        <View style={styles.shareCard}>
          <View style={styles.shareIconRow}>
            <View style={styles.shareIconBg}>
              <Ionicons name="share-social" size={26} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.shareTitle}>Share Today's Report</Text>
              <Text style={styles.shareSub}>
                Send a WhatsApp / SMS summary ({todayTakenCount}/{todayTotalCount} taken today)
              </Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.shareBtn, pressed && { opacity: 0.85 }]}
            onPress={handleShare}
          >
            <Ionicons name="paper-plane" size={20} color="#FFFFFF" />
            <Text style={styles.shareBtnText}>Share Caregiver Summary</Text>
          </Pressable>
        </View>

        {/* 7-Day Adherence Chart */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>7-Day Adherence</Text>
            <Text style={styles.avgBadge}>{weeklyAvg}% avg</Text>
          </View>

          <View style={styles.chartRow}>
            {sevenDayStats.map((day) => (
              <View key={day.key} style={styles.barCol}>
                <Text style={styles.barPct}>{day.pct > 0 ? `${day.pct}%` : ''}</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${Math.max(day.pct, 6)}%`,
                        backgroundColor:
                          day.pct >= 80
                            ? COLORS.success
                            : day.pct > 0
                            ? COLORS.primary
                            : COLORS.border,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.barDay}>{day.dayLabel}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Low Stock Refill Alerts */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Refill Alerts</Text>
            <Ionicons
              name={lowStockMeds.length > 0 ? 'warning' : 'checkmark-circle'}
              size={22}
              color={lowStockMeds.length > 0 ? COLORS.warning : COLORS.success}
            />
          </View>

          {lowStockMeds.length === 0 ? (
            <Text style={styles.okText}>All medicines have sufficient stock.</Text>
          ) : (
            lowStockMeds.map((med) => (
              <View key={med.id} style={styles.alertRow}>
                <Text style={styles.alertMed}>{med.name}</Text>
                <Text style={styles.alertCount}>{med.remainingCount} tablets left</Text>
              </View>
            ))
          )}
        </View>

        {/* Demo Seeder & Account */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Account & Demo Tools</Text>
          <Text style={styles.accountEmail}>{patientName} ({email})</Text>

          <Pressable
            style={({ pressed }) => [styles.seedBtn, pressed && { opacity: 0.85 }]}
            onPress={handleSeed}
            disabled={seeding}
          >
            {seeding ? (
              <ActivityIndicator color={COLORS.primaryDark} />
            ) : (
              <>
                <Ionicons name="sparkles" size={18} color={COLORS.primaryDark} />
                <Text style={styles.seedBtnText}>Add Sample Medicines</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.85 }]}
            onPress={handleSignOut}
          >
            <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
            <Text style={styles.signOutText}>Sign Out</Text>
          </Pressable>
        </View>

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
    marginBottom: 18,
  },
  shareCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    marginBottom: 16,
  },
  shareIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  shareIconBg: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  shareSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 15,
    minHeight: 54,
  },
  shareBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  avgBadge: {
    backgroundColor: COLORS.primaryLight,
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  chartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 130,
    paddingTop: 10,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  barPct: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    height: 14,
  },
  barTrack: {
    width: 24,
    height: 82,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  barDay: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  okText: {
    fontSize: 15,
    color: COLORS.success,
    fontWeight: '600',
  },
  alertRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 8,
  },
  alertMed: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  alertCount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.warning,
  },
  accountEmail: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 14,
    fontWeight: '600',
  },
  seedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 50,
    marginBottom: 10,
  },
  seedBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    paddingVertical: 14,
    minHeight: 50,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
