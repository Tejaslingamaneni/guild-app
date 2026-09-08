import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize } from '../theme';

interface Props {
  photoUrl: string | null;
  verified: boolean;
  size?: number;
}

export default function AvatarBadge({ photoUrl, verified, size = 36 }: Props) {
  return (
    <View style={styles.wrapper}>
      {photoUrl ? (
        <Image source={{ uri: photoUrl }} style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} />
      ) : (
        <View style={[styles.avatar, styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={styles.initial}>?</Text>
        </View>
      )}
      {verified && (
        <View style={styles.badge}>
          <Text style={styles.check}>✓</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative' },
  avatar: {},
  placeholder: {
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontSize: fontSize.md,
    color: colors.textSecondary,
  },
  badge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  check: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '700',
  },
});
