import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapScreen from '../screens/MapScreen';
import GuildsScreen from '../screens/GuildsScreen';
import QuestsScreen from '../screens/QuestsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors, fontSize, spacing } from '../theme';

const { width: W, height: H } = Dimensions.get('window');

// Horizontal layout: [Plans=0 | Map=1 | Circles=2]
const SCREEN_COUNT = 3;
const MAP_INDEX = 1;
const VELOCITY_THRESHOLD = 0.4;
const SWIPE_THRESHOLD = W * 0.28;

export default function AppShell() {
  // ── Horizontal nav ────────────────────────────────────
  const translateX = useRef(new Animated.Value(-W * MAP_INDEX)).current;
  const currentIndex = useRef(MAP_INDEX);
  const baseOffset = useRef(-W * MAP_INDEX);

  // ── Profile overlay ───────────────────────────────────
  const profileY = useRef(new Animated.Value(-H)).current;
  const [profileVisible, setProfileVisible] = useState(false);

  // ── Swipe hints ───────────────────────────────────────
  const hintOpacity = useRef(new Animated.Value(1)).current;
  const hintFaded = useRef(false);

  useEffect(() => {
    const t = setTimeout(fadeHints, 2800);
    return () => clearTimeout(t);
  }, []);

  function fadeHints() {
    if (hintFaded.current) return;
    hintFaded.current = true;
    Animated.timing(hintOpacity, {
      toValue: 0,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }

  // ── PanResponder for horizontal swipes ────────────────
  const panResponder = useRef(
    PanResponder.create({
      // Claim gesture only when clearly horizontal
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8,

      onPanResponderGrant: () => {
        translateX.stopAnimation();
        baseOffset.current = -currentIndex.current * W;
        fadeHints();
      },

      onPanResponderMove: (_, { dx }) => {
        const minX = -(SCREEN_COUNT - 1) * W;
        const next = Math.max(minX, Math.min(0, baseOffset.current + dx));
        translateX.setValue(next);
      },

      onPanResponderRelease: (_, { dx, vx }) => {
        let next = currentIndex.current;

        if (dx < -SWIPE_THRESHOLD || vx < -VELOCITY_THRESHOLD) {
          next = Math.min(SCREEN_COUNT - 1, currentIndex.current + 1);
        } else if (dx > SWIPE_THRESHOLD || vx > VELOCITY_THRESHOLD) {
          next = Math.max(0, currentIndex.current - 1);
        }

        currentIndex.current = next;
        Animated.spring(translateX, {
          toValue: -next * W,
          useNativeDriver: true,
          bounciness: 3,
          speed: 14,
        }).start();
      },

      onPanResponderTerminate: () => {
        // Snap back if gesture is stolen (e.g. by ScrollView inside a screen)
        Animated.spring(translateX, {
          toValue: -currentIndex.current * W,
          useNativeDriver: true,
          bounciness: 3,
          speed: 14,
        }).start();
      },
    })
  ).current;

  // ── Profile helpers ───────────────────────────────────
  function openProfile() {
    setProfileVisible(true);
    Animated.spring(profileY, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 5,
      speed: 12,
    }).start();
  }

  function closeProfile() {
    Animated.timing(profileY, {
      toValue: -H,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setProfileVisible(false));
  }

  return (
    <View style={styles.root} {...panResponder.panHandlers}>

      {/* ── Horizontal strip ─────────────────────────── */}
      {/* Layout: [Plans=0 | Map=1 | Circles=2]
          Swipe LEFT  (dx<0) → index+1 → Circles  (matches CLAUDE.md)
          Swipe RIGHT (dx>0) → index-1 → Plans  (matches CLAUDE.md) */}
      <Animated.View
        style={[styles.strip, { transform: [{ translateX }] }]}
      >
        {/* Plans — index 0 */}
        <View style={styles.panel}>
          <QuestsScreen />
        </View>

        {/* Map — index 1 (home) */}
        <View style={styles.panel}>
          <MapScreen onAvatarPress={openProfile} />

          {/* Swipe hints — arrows show finger direction */}
          <Animated.View
            style={[styles.hints, { opacity: hintOpacity }]}
            pointerEvents="none"
          >
            <View style={styles.hintLeft}>
              <Text style={styles.hintText}>Plans ›</Text>
            </View>
            <View style={styles.hintRight}>
              <Text style={styles.hintText}>‹ Circles</Text>
            </View>
          </Animated.View>
        </View>

        {/* Circles — index 2 */}
        <View style={styles.panel}>
          <GuildsScreen />
        </View>
      </Animated.View>

      {/* ── Profile overlay (slides from top) ────────── */}
      {profileVisible && (
        <Animated.View
          style={[styles.profileOverlay, { transform: [{ translateY: profileY }] }]}
        >
          <ProfileScreen onClose={closeProfile} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.background,
  },

  // Three panels side by side
  strip: {
    flexDirection: 'row',
    width: W * SCREEN_COUNT,
    flex: 1,
  },
  panel: {
    width: W,
    flex: 1,
    overflow: 'hidden',
  },

  // Swipe hints — centred vertically, pinned to left/right edges
  hints: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    pointerEvents: 'none',
    paddingHorizontal: spacing.md,
  },
  hintLeft: {
    backgroundColor: 'rgba(0,0,0,0.30)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  hintRight: {
    backgroundColor: 'rgba(0,0,0,0.30)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  hintText: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontWeight: '600',
    letterSpacing: 0.3,
  },

  // Profile panel
  profileOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },
});
