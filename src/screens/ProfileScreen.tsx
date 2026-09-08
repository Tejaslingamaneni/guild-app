import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_PROFILE, MOCK_STATS, MOCK_USER_PASSIONS, MOCK_ALL_PASSIONS } from '../lib/mockData';

// ── Streak helper ─────────────────────────────────────────────────────────────

function computeStreak(isoDates: string[]): number {
  if (!isoDates.length) return 0;
  const daySet = new Set(
    isoDates.map((iso) => {
      const d = new Date(iso);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  let streak = 0;
  while (daySet.has(cursor.getTime())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface UserProfile {
  id: string;
  name: string;
  age: number;
  location: string;
  photo_url: string | null;
  verified: boolean;
}

interface Passion {
  id: string;
  label: string;
}

interface Stats {
  guildCount: number;
  questCount: number;
  streak: number;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatBlock({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={s.statBlock}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

interface PassionRowProps {
  item: Passion;
  added: boolean;
  onAdd: () => void;
}

function PassionRow({ item, added, onAdd }: PassionRowProps) {
  return (
    <View style={s.passionRow}>
      <Text style={[s.passionRowLabel, added && s.passionRowLabelAdded]}>
        {item.label}
      </Text>
      {added ? (
        <View style={s.addedMark}>
          <Text style={s.addedMarkText}>✓</Text>
        </View>
      ) : (
        <TouchableOpacity style={s.addBtn} onPress={onAdd} activeOpacity={0.7}>
          <Text style={s.addBtnText}>+</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

interface Props {
  onClose: () => void;
}

export default function ProfileScreen({ onClose }: Props) {
  const { isGuest, exitGuestMode } = useGuestMode();
  const [profile, setProfile]         = useState<UserProfile | null>(null);
  const [stats, setStats]             = useState<Stats>({ guildCount: 0, questCount: 0, streak: 0 });
  const [userPassions, setUserPassions] = useState<Passion[]>([]);
  const [allPassions, setAllPassions] = useState<Passion[]>([]);
  const [loading, setLoading]         = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [addInput, setAddInput]       = useState('');
  const [addBusy, setAddBusy]         = useState(false);

  const userIdRef = useRef<string | null>(null);

  useEffect(() => { bootstrap(); }, []);

  // ── Bootstrap ──────────────────────────────────────────────────────────────

  async function bootstrap() {
    setLoading(true);

    if (isGuest) {
      setProfile(MOCK_PROFILE);
      setStats(MOCK_STATS);
      setUserPassions(MOCK_USER_PASSIONS);
      setAllPassions(MOCK_ALL_PASSIONS);
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    userIdRef.current = user.id;

    await Promise.all([
      loadProfile(user.id),
      loadStats(user.id),
      loadUserPassions(user.id),
      loadAllPassions(),
    ]);
    setLoading(false);
  }

  // ── Loaders ────────────────────────────────────────────────────────────────

  async function loadProfile(uid: string) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .single();
    if (data) setProfile(data as UserProfile);
  }

  async function loadStats(uid: string) {
    const [guildsRes, questsRes] = await Promise.all([
      supabase.from('guild_members').select('guild_id').eq('user_id', uid),
      supabase.from('quest_members').select('quests(scheduled_at)').eq('user_id', uid),
    ]);

    const questDates = (questsRes.data ?? [])
      .map((qm: any) => qm.quests?.scheduled_at)
      .filter(Boolean) as string[];

    setStats({
      guildCount: guildsRes.data?.length ?? 0,
      questCount: questsRes.data?.length ?? 0,
      streak:     computeStreak(questDates),
    });
  }

  async function loadUserPassions(uid: string) {
    const { data } = await supabase
      .from('profile_passions')
      .select('passion_id, passions(id, label)')
      .eq('profile_id', uid);

    if (data) {
      const passions: Passion[] = (data as any[])
        .filter((row) => row.passions)
        .map((row) => ({ id: row.passions.id, label: row.passions.label }))
        .sort((a, b) => a.label.localeCompare(b.label));
      setUserPassions(passions);
    }
  }

  async function loadAllPassions() {
    const { data } = await supabase
      .from('passions')
      .select('id, label')
      .order('label', { ascending: true });
    if (data) setAllPassions(data as Passion[]);
  }

  // ── Passion actions ────────────────────────────────────────────────────────

  async function quickAdd(passionId: string) {
    const uid = userIdRef.current;
    if (!uid) return;
    // Optimistic
    const passion = allPassions.find((p) => p.id === passionId);
    if (passion) setUserPassions((prev) => [...prev, passion].sort((a, b) => a.label.localeCompare(b.label)));

    const { error } = await supabase
      .from('profile_passions')
      .insert({ profile_id: uid, passion_id: passionId });

    if (error) loadUserPassions(uid); // revert on failure
  }

  async function removePassion(passionId: string) {
    const uid = userIdRef.current;
    if (!uid) return;
    // Optimistic
    setUserPassions((prev) => prev.filter((p) => p.id !== passionId));

    await supabase
      .from('profile_passions')
      .delete()
      .eq('profile_id', uid)
      .eq('passion_id', passionId);
  }

  async function handleAdd() {
    const label = addInput.trim();
    if (!label || addBusy) return;
    const uid = userIdRef.current;
    if (!uid) return;

    setAddBusy(true);

    // Find or create the passion
    const existing = allPassions.find(
      (p) => p.label.toLowerCase() === label.toLowerCase()
    );

    let passionId: string;

    if (existing) {
      passionId = existing.id;
    } else {
      const { data: created, error } = await supabase
        .from('passions')
        .insert({ label })
        .select('id')
        .single();
      if (error || !created) { setAddBusy(false); return; }
      passionId = created.id;
      // Refresh all-passions list so the new one appears in A-Z
      loadAllPassions();
    }

    const alreadyLinked = userPassions.some((p) => p.id === passionId);
    if (!alreadyLinked) {
      await supabase
        .from('profile_passions')
        .insert({ profile_id: uid, passion_id: passionId });
      loadUserPassions(uid);
    }

    setAddInput('');
    setAddBusy(false);
  }

  // ── Derived state ──────────────────────────────────────────────────────────

  const userPassionIds = useMemo(
    () => new Set(userPassions.map((p) => p.id)),
    [userPassions]
  );

  const filteredPassions = useMemo(
    () =>
      allPassions.filter(
        (p) =>
          !searchQuery.trim() ||
          p.label.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [allPassions, searchQuery]
  );

  // ── Header rendered above the A-Z list ────────────────────────────────────

  const ListHeader = (
    <View>
      {/* ── Avatar + identity ── */}
      <View style={s.heroSection}>
        <View style={s.avatarWrap}>
          {profile?.photo_url ? (
            <Image source={{ uri: profile.photo_url }} style={s.avatar} />
          ) : (
            <View style={[s.avatar, s.avatarPlaceholder]}>
              <Text style={s.avatarInitial}>
                {profile?.name?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}
          {/* Always show badge — green ✓ when verified, grey ◌ when pending */}
          {profile !== null && (
            <View style={[s.verifiedBadge, !profile.verified && s.unverifiedBadge]}>
              <Text style={[s.verifiedCheck, !profile.verified && s.unverifiedCheck]}>
                {profile.verified ? '✓' : '◌'}
              </Text>
            </View>
          )}
        </View>

        <Text style={s.name}>{profile?.name ?? '—'}</Text>
        <Text style={s.meta}>
          {profile?.age ? `${profile.age} · ` : ''}{profile?.location ?? ''}
        </Text>
        {profile !== null && !profile.verified && (
          <View style={s.unverifiedPill}>
            <Text style={s.unverifiedPillText}>Pending verification</Text>
          </View>
        )}
      </View>

      {/* ── Stats ── */}
      <View style={s.statsRow}>
        <StatBlock value={stats.guildCount} label="Circles" />
        <View style={s.statDivider} />
        <StatBlock value={stats.questCount} label="Plans" />
        <View style={s.statDivider} />
        <StatBlock value={`${stats.streak} 🔥`} label="Streak" />
      </View>

      {/* ── Active passions ── */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>Activities</Text>
      </View>

      {userPassions.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.pillsContent}
          style={s.pillsRow}
        >
          {userPassions.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={s.pill}
              onPress={() => removePassion(p.id)}
              activeOpacity={0.75}
            >
              <Text style={s.pillText}>{p.label}</Text>
              <Text style={s.pillX}>×</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <Text style={s.noPassions}>No passions yet — add some below.</Text>
      )}

      {/* ── Search ── */}
      <View style={s.searchWrap}>
        <TextInput
          style={s.searchInput}
          placeholder="Search passions…"
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      <Text style={s.browseLabel}>Browse A–Z</Text>
    </View>
  );

  // ── Footer: type-to-add input ─────────────────────────────────────────────

  const ListFooter = (
    <View style={s.addSection}>
      <Text style={s.addLabel}>Add a passion</Text>
      <View style={s.addRow}>
        <TextInput
          style={s.addInput}
          placeholder="Type a passion…"
          placeholderTextColor={colors.textMuted}
          value={addInput}
          onChangeText={setAddInput}
          returnKeyType="done"
          onSubmitEditing={handleAdd}
          autoCorrect={false}
        />
        <TouchableOpacity
          style={[s.addSubmitBtn, (!addInput.trim() || addBusy) && s.addSubmitBtnOff]}
          onPress={handleAdd}
          disabled={!addInput.trim() || addBusy}
          activeOpacity={0.8}
        >
          <Text style={s.addSubmitText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={s.root}>
      {/* Drag handle */}
      <View style={s.handle} />

      {/* Top bar */}
      <View style={s.topBar}>
        <TouchableOpacity
          onPress={onClose}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
        >
          <Text style={s.closeBtn}>✕</Text>
        </TouchableOpacity>
        <Text style={s.topTitle}>Profile</Text>
        <TouchableOpacity
          onPress={isGuest ? exitGuestMode : () => supabase.auth.signOut()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
        >
          <Text style={s.signOutBtn}>{isGuest ? 'Exit guest' : 'Sign out'}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator
          style={{ marginTop: spacing.xxl }}
          size="large"
          color={colors.primary}
        />
      ) : (
        <FlatList
          data={filteredPassions}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={ListHeader}
          ListFooterComponent={ListFooter}
          renderItem={({ item }) => (
            <PassionRow
              item={item}
              added={userPassionIds.has(item.id)}
              onAdd={() => quickAdd(item.id)}
            />
          )}
          ItemSeparatorComponent={() => <View style={s.rowSep} />}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.listContent}
        />
      )}
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const AVATAR_SIZE   = 96;
const BADGE_SIZE    = 26;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },

  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginTop: spacing.sm,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  topTitle:   { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  closeBtn:   { fontSize: 20, color: colors.textSecondary, fontWeight: '400' },
  signOutBtn: { fontSize: fontSize.sm, color: colors.error, fontWeight: '600' },

  listContent: { paddingBottom: spacing.xxl },

  // ── Hero ────────────────────────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
  },
  avatarWrap: { position: 'relative', marginBottom: spacing.md },
  avatar: {
    width:        AVATAR_SIZE,
    height:       AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarPlaceholder: {
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontSize: fontSize.xxl, fontWeight: '700', color: colors.textSecondary },
  verifiedBadge: {
    position:        'absolute',
    bottom:          0,
    right:           0,
    width:           BADGE_SIZE,
    height:          BADGE_SIZE,
    borderRadius:    BADGE_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     2.5,
    borderColor:     colors.surface,
  },
  verifiedCheck: { color: '#fff', fontSize: 13, fontWeight: '800' },

  // Unverified badge variant — grey outline
  unverifiedBadge: { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
  unverifiedCheck: { color: colors.textMuted, fontSize: 14 },

  // "Pending verification" pill below name
  unverifiedPill: {
    marginTop:       spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius:    radius.full,
    backgroundColor: colors.warning + '22',
    borderWidth:     1,
    borderColor:     colors.warning,
  },
  unverifiedPillText: { fontSize: fontSize.xs, fontWeight: '600', color: colors.warning },

  name: {
    fontSize:     fontSize.xl,
    fontWeight:   '700',
    color:        colors.text,
    marginBottom: spacing.xs,
  },
  meta: { fontSize: fontSize.sm, color: colors.textSecondary },

  // ── Stats ───────────────────────────────────────────────────────────────────
  statsRow: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'center',
    paddingVertical:  spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor:  colors.surface,
    borderTopWidth:   StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor:      colors.border,
    marginHorizontal: spacing.md,
    borderRadius:     radius.lg,
    marginBottom:     spacing.md,
    shadowColor:      '#000',
    shadowOffset:     { width: 0, height: 1 },
    shadowOpacity:    0.05,
    shadowRadius:     4,
    elevation:        1,
  },
  statBlock:  { flex: 1, alignItems: 'center' },
  statValue:  { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },
  statLabel:  { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  statDivider:{ width: 1, height: 32, backgroundColor: colors.border },

  // ── Activities section header ──────────────────────────────────────────────────
  sectionHeader: {
    paddingHorizontal: spacing.md,
    paddingBottom:     spacing.sm,
  },
  sectionTitle: {
    fontSize:   fontSize.md,
    fontWeight: '700',
    color:      colors.text,
  },

  // ── Active pills ─────────────────────────────────────────────────────────────
  pillsRow:     { marginBottom: spacing.sm },
  pillsContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  pill: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             spacing.xs,
    backgroundColor: colors.primary,
    borderRadius:    radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  pillText:  { color: '#fff', fontSize: fontSize.sm, fontWeight: '600' },
  pillX:     { color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '300', lineHeight: 18 },
  noPassions:{ fontSize: fontSize.sm, color: colors.textMuted, paddingHorizontal: spacing.md, marginBottom: spacing.md },

  // ── Search ───────────────────────────────────────────────────────────────────
  searchWrap: { paddingHorizontal: spacing.md, marginBottom: spacing.xs },
  searchInput: {
    height:           40,
    backgroundColor:  colors.surfaceAlt,
    borderRadius:     radius.md,
    paddingHorizontal: spacing.md,
    fontSize:         fontSize.sm,
    color:            colors.text,
    borderWidth:      StyleSheet.hairlineWidth,
    borderColor:      colors.border,
  },
  browseLabel: {
    fontSize:         fontSize.xs,
    fontWeight:       '700',
    color:            colors.textMuted,
    textTransform:    'uppercase',
    letterSpacing:    0.9,
    paddingHorizontal: spacing.md,
    paddingVertical:  spacing.sm,
  },

  // ── A-Z passion rows ─────────────────────────────────────────────────────────
  passionRow: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: spacing.md,
    paddingVertical:  12,
    backgroundColor:  colors.surface,
  },
  passionRowLabel:      { flex: 1, fontSize: fontSize.md, color: colors.text },
  passionRowLabelAdded: { color: colors.textMuted },
  addedMark: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: colors.primary + '18',
    alignItems:      'center',
    justifyContent:  'center',
  },
  addedMarkText: { fontSize: 14, color: colors.primary, fontWeight: '700' },
  addBtn: {
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
  },
  addBtnText: { color: '#fff', fontSize: 20, fontWeight: '300', lineHeight: 24, marginTop: -1 },
  rowSep: {
    height:           StyleSheet.hairlineWidth,
    backgroundColor:  colors.border,
    marginLeft:       spacing.md,
  },

  // ── Add new passion ──────────────────────────────────────────────────────────
  addSection: {
    paddingHorizontal: spacing.md,
    paddingTop:       spacing.lg,
    paddingBottom:    spacing.md,
    borderTopWidth:   StyleSheet.hairlineWidth,
    borderTopColor:   colors.border,
    marginTop:        spacing.xs,
  },
  addLabel: {
    fontSize:     fontSize.xs,
    fontWeight:   '700',
    color:        colors.textMuted,
    textTransform:'uppercase',
    letterSpacing: 0.9,
    marginBottom: spacing.sm,
  },
  addRow:          { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  addInput: {
    flex:             1,
    height:           44,
    backgroundColor:  colors.surfaceAlt,
    borderRadius:     radius.md,
    paddingHorizontal: spacing.md,
    fontSize:         fontSize.md,
    color:            colors.text,
    borderWidth:      StyleSheet.hairlineWidth,
    borderColor:      colors.border,
  },
  addSubmitBtn: {
    width:           44,
    height:          44,
    borderRadius:    radius.md,
    backgroundColor: colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
  },
  addSubmitBtnOff: { opacity: 0.4 },
  addSubmitText:   { color: '#fff', fontSize: 28, fontWeight: '300', lineHeight: 32, marginTop: -2 },
});
