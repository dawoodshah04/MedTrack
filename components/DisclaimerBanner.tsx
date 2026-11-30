import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '@/constants/theme';

export function DisclaimerBanner() {
  return (
    <View style={styles.banner}>
      <Ionicons name="information-circle" size={18} color={COLORS.primaryDark} />
      <Text style={styles.text}>
        Reminder & adherence tracker only — not medical advice or diagnosis.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    marginBottom: 24,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
    lineHeight: 18,
  },
});
