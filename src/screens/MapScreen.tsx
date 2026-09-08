import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import GuildShield from '../components/GuildShield';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_PINS, MOCK_MAP_PROFILE } from '../lib/mockData';
import QuestDetailScreen from './QuestDetailScreen';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// Track width = screen - horizontal padding - inner horizontal padding
const TRACK_WIDTH = SCREEN_WIDTH - spacing.md * 2 - spacing.md * 2;
const MAX_KM = 80; // ~50 miles

const DEFAULT_REGION = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.5,
  longitudeDelta: 0.5,
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface QuestPin {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  colorHex: string;
  guildName: string;
}

interface Props {
  onAvatarPress?: () => void;
}

export default function MapScreen({ onAvatarPress }: Props) {
  const { isGuest } = useGuestMode();
  const [pins, setPins] = useState<QuestPin[]>([]);
  const [profile, setProfile] = useState<{ photo_url: string | null; verified: boolean; name: string } | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [search, setSearch] = useState('');
  const [distanceKm, setDistanceKm] = useState(MAX_KM);
  const [loading, setLoading] = useState(true);
  const [locationDenied, setLocationDenied] = useState(false);
  const [detailQuestId, setDetailQuestId] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const detailX = useRef(new Animated.Value(SCREEN_WIDTH)).current;
  const mapRef = useRef<MapView>(null);

  // progress ∈ [0,1], starts at 1 (max range)
  const progress = useRef(new Animated.Value(1)).current;
  const lastProgress = useRef(1);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, { dx }) => {
        const next = Math.max(0, Math.min(1, lastProgress.current + dx / TRACK_WIDTH));
        progress.setValue(next);
      },
      onPanResponderRelease: (_, { dx }) => {
        const next = Math.max(0, Math.min(1, lastProgress.current + dx / TRACK_WIDTH));
        lastProgress.current = next;
        progress.setValue(next);
        setDistanceKm(Math.max(1, next * MAX_KM));
      },
    })
  ).current;

  const thumbX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, TRACK_WIDTH] });

  function openQuestDetail(questId: string) {
    setDetailQuestId(questId);
    setDetailVisible(true);
    detailX.setValue(SCREEN_WIDTH);
    Animated.spring(detailX, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
  }

  function closeQuestDetail() {
    Animated.timing(detailX, { toValue: SCREEN_WIDTH, duration: 260, useNativeDriver: true }).start(() => {
      setDetailVisible(false);
      setDetailQuestId(null);
    });
  }

  useEffect(() => {
    loadQuests();
    loadProfile();
    acquireLocation();
  }, []);

  async function loadQuests() {
    if (isGuest) {
      setPins(MOCK_PINS);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('quests')
      .select('id, title, location, guilds(color_hex, name)');

    if (!error && data) {
      const mapped: QuestPin[] = (data as any[]).flatMap((q) => {
        if (!q.location || !q.guilds) return [];
        const [rawLat, rawLng] = String(q.location).split(',');
        const lat = parseFloat(rawLat);
        const lng = parseFloat(rawLng);
        if (isNaN(lat) || isNaN(lng)) return [];
        return [{
          id: q.id,
          title: q.title,
          latitude: lat,
          longitude: lng,
          colorHex: q.guilds.color_hex,
          guildName: q.guilds.name,
        }];
      });
      setPins(mapped);
    }
    setLoading(false);
  }

  async function loadProfile() {
    if (isGuest) {
      setProfile(MOCK_MAP_PROFILE);
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('photo_url, verified, name')
      .eq('id', user.id)
      .single();
    if (data) setProfile(data as any);
  }

  async function acquireLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      setLocationDenied(true);
      return;
    }

    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      setUserLocation(coords);

      // Animate map to actual position (initialRegion is mount-only, so we pan programmatically)
      mapRef.current?.animateToRegion(
        { ...coords, latitudeDelta: 0.15, longitudeDelta: 0.15 },
        800,
      );

      saveLocationToProfile(coords);
    } catch {
      // GPS unavailable — stay on default region, don't surface an error
    }
  }

  async function saveLocationToProfile(coords: { latitude: number; longitude: number }) {
    if (isGuest) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let locationStr: string;
    try {
      const [place] = await Location.reverseGeocodeAsync(coords);
      const city   = place?.city ?? place?.subregion ?? '';
      const region = place?.region ?? '';
      locationStr  = [city, region].filter(Boolean).join(', ')
                  || `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
    } catch {
      locationStr = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
    }

    await supabase
      .from('profiles')
      .update({ location: locationStr })
      .eq('id', user.id);
  }

  const visiblePins = pins.filter((pin) => {
    const q = search.trim().toLowerCase();
    if (q && !pin.title.toLowerCase().includes(q) && !pin.guildName.toLowerCase().includes(q)) {
      return false;
    }
    if (userLocation) {
      return haversineKm(userLocation.latitude, userLocation.longitude, pin.latitude, pin.longitude) <= distanceKm;
    }
    return true;
  });

  const mapRegion = userLocation
    ? { ...userLocation, latitudeDelta: 0.3, longitudeDelta: 0.3 }
    : DEFAULT_REGION;

  const distanceMiles = Math.round(distanceKm * 0.621371);
  const profileInitial = profile?.name ? profile.name.charAt(0).toUpperCase() : '?';

  return (
    <View style={styles.container}>
      <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={mapRegion} showsUserLocation>
        {visiblePins.map((pin) => (
          <Marker
            key={pin.id}
            coordinate={{ latitude: pin.latitude, longitude: pin.longitude }}
            onPress={() => openQuestDetail(pin.id)}
          >
            <View style={[styles.dot, { backgroundColor: pin.colorHex }]} />
          </Marker>
        ))}
      </MapView>

      {/* ── Search bar ── */}
      <View style={styles.header}>
        <GuildShield size={36} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search quests or guilds…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      {/* ── Location denied banner ── */}
      {locationDenied && (
        <TouchableOpacity
          style={styles.locationBanner}
          onPress={() => setLocationDenied(false)}
          activeOpacity={0.85}
        >
          <Text style={styles.locationBannerText}>
            Location access denied — enable it in Settings to find nearby quests
          </Text>
          <Text style={styles.locationBannerClose}>✕</Text>
        </TouchableOpacity>
      )}

      {/* ── Navigation direction hints ── */}
      <View style={[styles.navHint, styles.navHintLeft]} pointerEvents="none">
        <View style={styles.navShield}>
          <View style={styles.navShieldInner} />
        </View>
        <Text style={styles.navHintLabel}>Circles</Text>
      </View>
      <View style={[styles.navHint, styles.navHintRight]} pointerEvents="none">
        <View style={styles.navSword}>
          <View style={styles.navSwordBlade} />
          <View style={styles.navSwordGuard} />
        </View>
        <Text style={styles.navHintLabel}>Plans</Text>
      </View>

      {/* ── Profile button — bottom-left ── */}
      <TouchableOpacity style={styles.profileBtn} onPress={onAvatarPress} activeOpacity={0.85}>
        <Text style={styles.profileInitial}>{profileInitial}</Text>
        {profile?.verified && (
          <View style={styles.profileBadge}>
            <Text style={styles.profileBadgeCheck}>✓</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* ── Distance slider ── */}
      <View style={styles.sliderCard}>
        <Text style={styles.sliderLabel}>
          Within <Text style={styles.sliderValue}>{distanceMiles} mi</Text>
        </Text>

        <View style={styles.trackWrapper}>
          {/* filled portion */}
          <Animated.View style={[styles.trackFill, { width: thumbX }]} />
          {/* thumb — PanResponder lives here */}
          <Animated.View
            style={[styles.thumb, { transform: [{ translateX: thumbX }] }]}
            {...panResponder.panHandlers}
          />
        </View>

        <View style={styles.bounds}>
          <Text style={styles.boundText}>1 mi</Text>
          <Text style={styles.boundText}>50 mi</Text>
        </View>
      </View>

      {loading && (
        <ActivityIndicator
          style={styles.loader}
          size="large"
          color={colors.primary}
        />
      )}

      {/* Plan detail overlay */}
      {detailVisible && detailQuestId && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: detailX }], zIndex: 10 }]}
        >
          <QuestDetailScreen questId={detailQuestId} onBack={closeQuestDetail} />
        </Animated.View>
      )}
    </View>
  );
}

const THUMB_SIZE = 24;

const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── Search bar ──────────────────────────────────────
  header: {
    position: 'absolute',
    top: 56,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: {
    flex: 1,
    fontSize: fontSize.md,
    color: colors.text,
    paddingVertical: 4,
  },

  // ── Dot marker ──────────────────────────────────────
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 3,
  },

  // ── Slider card ─────────────────────────────────────
  sliderCard: {
    position: 'absolute',
    bottom: 40,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  sliderLabel: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  sliderValue: {
    color: colors.primary,
    fontWeight: '700',
  },
  trackWrapper: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    // overflow visible so thumb isn't clipped
    marginHorizontal: THUMB_SIZE / 2,
    justifyContent: 'center',
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    left: -(THUMB_SIZE / 2),
    top: -(THUMB_SIZE / 2 - 2),
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  bounds: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  boundText: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
  },

  loader: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
  },

  // ── Location denied banner ───────────────────────────
  locationBanner: {
    position: 'absolute',
    top: 114,          // below the search bar (top:56 + ~50px bar + 8px gap)
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 4,
    gap: spacing.sm,
  },
  locationBannerText: {
    flex: 1,
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  locationBannerClose: {
    fontSize: 15,
    color: colors.textMuted,
    fontWeight: '600',
  },

  // ── Navigation hints ────────────────────────────────
  navHint: {
    position: 'absolute',
    bottom: 236,
    alignItems: 'center',
    opacity: 0.58,
    gap: 5,
  },
  navHintLeft:  { left: 14 },
  navHintRight: { right: 14 },

  navHintLabel: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },

  // Tiny shield icon (Circles)
  navShield: {
    width: 18,
    height: 20,
    borderRadius: 4,
    borderBottomLeftRadius:  7,
    borderBottomRightRadius: 7,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
  },
  navShieldInner: {
    width: 8,
    height: 9,
    borderRadius: 2,
    borderBottomLeftRadius:  3,
    borderBottomRightRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },

  // Tiny sword icon (Plans)
  navSword: {
    width: 18,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.35,
    shadowRadius: 2,
  },
  navSwordBlade: {        // vertical blade
    position: 'absolute',
    width: 3,
    height: 18,
    borderRadius: 1.5,
    backgroundColor: '#fff',
  },
  navSwordGuard: {        // horizontal crossguard
    position: 'absolute',
    width: 14,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#fff',
    top: 5,
  },

  // ── Profile button (bottom-left) ────────────────────
  profileBtn: {
    position: 'absolute',
    bottom: 152,        // above the slider card (bottom:40 + ~104px card + 8 gap)
    left: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  profileInitial: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  profileBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  profileBadgeCheck: {
    color: colors.primary,
    fontSize: 7,
    fontWeight: '800',
  },
});
