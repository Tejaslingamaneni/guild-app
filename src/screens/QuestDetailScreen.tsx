import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_QUEST_DETAILS } from '../lib/mockData';

// ── Types ─────────────────────────────────────────────────────────────────────

interface QuestDetail {
  id: string;
  title: string;
  guild_name: string;
  guild_color: string;
  is_trial: boolean;
  scheduled_at: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  description: string | null;
  members: Array<{ user_id: string; name: string }>;
  hasJoined: boolean;
}

interface Props {
  questId: string;
  onBack: () => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = ['#e63946', '#2d7a4f', '#8338ec', '#f59e0b', '#06b6d4', '#ec4899', '#3b82f6'];

function avatarColor(userId: string): string {
  const code = userId.charCodeAt(userId.length - 1) + userId.charCodeAt(0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length];
}

function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${date} · ${time}`;
}

function parseLatLng(location: string): { lat: number; lng: number } | null {
  const parts = String(location).split(',');
  const lat = parseFloat(parts[0]);
  const lng = parseFloat(parts[1]);
  if (isNaN(lat) || isNaN(lng)) return null;
  return { lat, lng };
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function QuestDetailScreen({ questId, onBack }: Props) {
  const { isGuest } = useGuestMode();
  const [detail, setDetail] = useState<QuestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [myUserId, setMyUserId] = useState('');

  useEffect(() => {
    if (isGuest) {
      const mock = MOCK_QUEST_DETAILS[questId];
      if (mock) setDetail({ id: questId, ...mock, hasJoined: false });
      setLoading(false);
      return;
    }
    loadDetail();
  }, [questId]);

  async function loadDetail() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    setMyUserId(user.id);

    const { data: questRaw } = await supabase
      .from('quests')
      .select('id, title, scheduled_at, location, is_trial, guilds(id, name, color_hex)')
      .eq('id', questId)
      .single();

    const quest = questRaw as any;
    if (!quest) { setLoading(false); return; }

    const { data: memberRows } = await supabase
      .from('quest_members')
      .select('user_id')
      .eq('quest_id', questId);

    const hasJoined = (memberRows ?? []).some((m: any) => m.user_id === user.id);
    const memberIds = (memberRows ?? []).map((m: any) => m.user_id);

    let memberProfiles: Array<{ user_id: string; name: string }> = [];
    if (memberIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, name')
        .in('id', memberIds);
      memberProfiles = (profiles ?? []).map((p: any) => ({ user_id: p.id, name: p.name }));
    }

    const g = quest.guilds;
    const locStr: string = typeof quest.location === 'string' ? quest.location : '';
    const coords = parseLatLng(locStr);

    setDetail({
      id: quest.id,
      title: quest.title,
      guild_name: g?.name ?? '',
      guild_color: g?.color_hex ?? colors.primary,
      is_trial: quest.is_trial,
      scheduled_at: quest.scheduled_at,
      location: locStr,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
      description: null,
      members: memberProfiles,
      hasJoined,
    });
    setLoading(false);
  }

  async function handleJoin() {
    if (joining || !detail || detail.hasJoined) return;

    if (isGuest) {
      setDetail((d) => d ? { ...d, hasJoined: true, members: [...d.members, { user_id: 'guest', name: 'Alex Rivera' }] } : d);
      return;
    }

    setJoining(true);
    const { error } = await supabase
      .from('quest_members')
      .insert({ quest_id: questId, user_id: myUserId, status: 'joined' });
    if (!error) {
      setDetail((d) => d ? { ...d, hasJoined: true } : d);
    }
    setJoining(false);
  }

  // ── Loading / error states ─────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <Header onBack={onBack} color={colors.primary} />
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  if (!detail) {
    return (
      <SafeAreaView style={styles.root}>
        <Header onBack={onBack} color={colors.primary} />
        <View style={styles.centered}>
          <Text style={styles.errorText}>Plan not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const MEMBERS_SHOWN = 5;
  const shownMembers = detail.members.slice(0, MEMBERS_SHOWN);
  const extraCount = Math.max(0, detail.members.length - MEMBERS_SHOWN);

  return (
    <SafeAreaView style={styles.root}>
      <Header onBack={onBack} color={detail.guild_color} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Guild row */}
        <View style={styles.guildRow}>
          <View style={[styles.guildDot, { backgroundColor: detail.guild_color }]} />
          <Text style={[styles.guildName, { color: detail.guild_color }]}>{detail.guild_name}</Text>
          {detail.is_trial && (
            <View style={styles.trialBadge}>
              <Text style={styles.trialBadgeText}>Trial Plan</Text>
            </View>
          )}
        </View>

        {/* Title */}
        <Text style={styles.title}>{detail.title}</Text>

        {/* Meta */}
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📅</Text>
          <Text style={styles.metaText}>{fmtDateTime(detail.scheduled_at)}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaIcon}>📍</Text>
          <Text style={styles.metaText}>{detail.location || 'Location TBD'}</Text>
        </View>

        {/* Map preview */}
        {detail.latitude !== null && detail.longitude !== null && (
          <View style={styles.mapWrap}>
            <MapView
              style={styles.mapPreview}
              initialRegion={{
                latitude: detail.latitude,
                longitude: detail.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              scrollEnabled={false}
              zoomEnabled={false}
              pitchEnabled={false}
              rotateEnabled={false}
            >
              <Marker coordinate={{ latitude: detail.latitude, longitude: detail.longitude }}>
                <View style={[styles.mapDot, { backgroundColor: detail.guild_color }]} />
              </Marker>
            </MapView>
          </View>
        )}

        {/* Description */}
        {detail.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.description}>{detail.description}</Text>
          </View>
        ) : null}

        {/* Members */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {detail.members.length > 0 ? `Members (${detail.members.length})` : 'Members'}
          </Text>
          {detail.members.length === 0 ? (
            <Text style={styles.emptyMembers}>No one has joined yet. Be the first!</Text>
          ) : (
            <>
              <View style={styles.avatarRow}>
                {shownMembers.map((m) => (
                  <View key={m.user_id} style={[styles.avatar, { backgroundColor: avatarColor(m.user_id) }]}>
                    <Text style={styles.avatarText}>{initials(m.name)}</Text>
                  </View>
                ))}
                {extraCount > 0 && (
                  <View style={[styles.avatar, styles.avatarExtra]}>
                    <Text style={styles.avatarExtraText}>+{extraCount}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.memberNames} numberOfLines={2}>
                {detail.members.slice(0, 3).map((m) => m.name).join(', ')}
                {detail.members.length > 3 ? ` and ${detail.members.length - 3} more` : ''}
              </Text>
            </>
          )}
        </View>

        <View style={styles.footerSpacer} />
      </ScrollView>

      {/* Sticky footer */}
      <View style={styles.footer}>
        {detail.hasJoined ? (
          <View style={[styles.joinedBadge, { borderColor: detail.guild_color }]}>
            <Text style={[styles.joinedCheck, { color: detail.guild_color }]}>✓</Text>
            <Text style={[styles.joinedText, { color: detail.guild_color }]}>Joined</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.joinBtn, { backgroundColor: detail.guild_color }, joining && styles.joinBtnOff]}
            onPress={handleJoin}
            disabled={joining}
            activeOpacity={0.85}
          >
            <Text style={styles.joinBtnText}>{joining ? 'Joining…' : 'Join Plan'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

// ── Header sub-component ──────────────────────────────────────────────────────

function Header({ onBack, color }: { onBack: () => void; color: string }) {
  return (
    <View style={[styles.header, { borderBottomColor: color }]}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
        <Text style={[styles.backArrow, { color }]}>‹</Text>
      </TouchableOpacity>
      <Text style={styles.headerTitle}>Plan Details</Text>
      <View style={styles.headerRight} />
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const AVATAR_SIZE = 36;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  loader: { marginTop: spacing.xxl },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: fontSize.md, color: colors.error },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: 2,
  },
  backBtn: { width: 32, alignItems: 'flex-start' },
  backArrow: { fontSize: 32, lineHeight: 36, fontWeight: '300' },
  headerTitle: {
    flex: 1,
    fontSize: fontSize.md,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  headerRight: { width: 32 },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.md },
  footerSpacer: { height: 88 },

  // Guild row
  guildRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  guildDot: { width: 10, height: 10, borderRadius: 5, marginRight: spacing.sm },
  guildName: { flex: 1, fontSize: fontSize.sm, fontWeight: '700' },
  trialBadge: {
    backgroundColor: colors.warning + '1f',
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  trialBadgeText: { fontSize: fontSize.xs, fontWeight: '700', color: colors.warning },

  // Title
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.md,
    lineHeight: 34,
  },

  // Meta rows
  metaRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 6 },
  metaIcon: { fontSize: 15, marginRight: spacing.sm, marginTop: 1 },
  metaText: { flex: 1, fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20 },

  // Map preview
  mapWrap: {
    height: 160,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  mapPreview: { flex: 1 },
  mapDot: {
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

  // Sections
  section: { marginTop: spacing.lg },
  sectionTitle: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  description: { fontSize: fontSize.md, color: colors.textSecondary, lineHeight: 22 },
  emptyMembers: { fontSize: fontSize.sm, color: colors.textMuted, fontStyle: 'italic' },

  // Members
  avatarRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  avatarText: { color: '#fff', fontSize: fontSize.xs, fontWeight: '700' },
  avatarExtra: { backgroundColor: colors.surfaceAlt },
  avatarExtraText: { fontSize: fontSize.xs, fontWeight: '700', color: colors.textSecondary },
  memberNames: { fontSize: fontSize.sm, color: colors.textSecondary },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 6,
  },
  joinBtn: {
    height: 52,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBtnOff: { opacity: 0.5 },
  joinBtnText: { color: '#fff', fontSize: fontSize.md, fontWeight: '700' },
  joinedBadge: {
    height: 52,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1.5,
    backgroundColor: colors.primary + '12',
  },
  joinedCheck: { fontSize: 20, fontWeight: '700' },
  joinedText: { fontSize: fontSize.md, fontWeight: '700' },
});
