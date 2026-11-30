import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, formatFriendlyDate } from '@/constants/theme';

interface ProgressHeaderProps {
  greetingName: string;
  takenCount: number;
  totalCount: number;
}

export function ProgressHeader({
  greetingName,
  takenCount,
  totalCount,
}: ProgressHeaderProps) {
  const pct = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && takenCount === totalCount;

  return (
    <View style={styles.card}>
      <Text style={styles.dateText}>{formatFriendlyDate()}</Text>
      <Text style={styles.greeting}>Salam, {greetingName}</Text>

      <View style={styles.statsRow}>
        <Text style={styles.statsLabel}>
          {allDone
            ? 'All doses completed today!'
            : `${takenCount} of ${totalCount} doses taken today`}
        </Text>
        <Text style={styles.pctText}>{pct}%</Text>
      </View>

      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 20,
    marginBottom: 18,
    elevation: 3,
  },
  dateText: {
    color: COLORS.primaryLight,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  greeting: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statsLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
    paddingRight: 8,
  },
  pctText: {
    color: COLORS.primaryLight,
    fontSize: 20,
    fontWeight: '900',
  },
  barTrack: {
    height: 12,
    backgroundColor: 'rgba(255,255,255,0.24)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
  },
});
