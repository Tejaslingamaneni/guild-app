import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export default function GuildShield({ size = 36 }: { size?: number }) {
  const r = size * 0.17;
  const rBottom = size * 0.39;
  return (
    <View
      style={[
        styles.shield,
        {
          width: size,
          height: size,
          borderRadius: r,
          borderBottomLeftRadius: rBottom,
          borderBottomRightRadius: rBottom,
        },
      ]}
    >
      <Text style={[styles.letter, { fontSize: size * 0.46 }]}>G</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shield: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: '#fff',
    fontWeight: '800',
    lineHeight: undefined,
  },
});
