import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import GuildChatScreen from './GuildChatScreen';
import CreateGuildScreen, { NewGuildResult } from './CreateGuildScreen';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_GUILDS } from '../lib/mockData';

// ── Helpers ──────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function relativeTime(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days === 0) return 'Joined today';
  if (days === 1) return 'Joined yesterday';
  if (days < 30) return `Joined ${days}d ago`;
  const months = Math.floor(days / 30);
  return `Joined ${months}mo ago`;
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface GuildRow {
  id: string;
  name: string;
  color_hex: string;
  member_count: number;
  joined_at: string;
  unread: number;
}

const SCREEN_WIDTH = Dimensions.get('window').width;

// ── Guild row ─────────────────────────────────────────────────────────────────

function GuildItem({ item, onPress }: { item: GuildRow; onPress: () => void }) {
  // Derive a soft background from the guild color by appending alpha hex
  const avatarBg = item.color_hex + '22';

  return (
    <TouchableOpacity style={styles.row} activeOpacity={0.65} onPress={onPress}>
      <View style={[styles.leftBorder, { backgroundColor: item.color_hex }]} />

      <View style={[styles.avatar, { backgroundColor: avatarBg }]}>
        <Text style={[styles.avatarText, { color: item.color_hex }]}>
          {initials(item.name)}
        </Text>
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
        <Text style={styles.sub} numberOfLines={1}>{relativeTime(item.joined_at)}</Text>
      </View>

      {item.unread > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{item.unread > 99 ? '99+' : item.unread}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Panel height ──────────────────────────────────────────────────────────────
// Join section (label + input row) + divider + Create section (label + tappable row)
const PANEL_HEIGHT = 196;

// ── Screen ────────────────────────────────────────────────────────────────────

export default function GuildsScreen() {
  const { isGuest } = useGuestMode();
  const [guilds, setGuilds] = useState<GuildRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const panelOpenRef = useRef(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const panelAnim = useRef(new Animated.Value(0)).current;

  const [selectedGuild, setSelectedGuild] = useState<GuildRow | null>(null);
  const [chatVisible, setChatVisible] = useState(false);
  const chatX = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  const [createFormVisible, setCreateFormVisible] = useState(false);
  const createFormX = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  const [joinId, setJoinId] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);

  useEffect(() => { loadGuilds(); }, []);

  // ── Data ───────────────────────────────────────────────────────────────────

  async function loadGuilds() {
    setLoading(true);
    setLoadError(false);

    if (isGuest) {
      setGuilds(MOCK_GUILDS);
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabase
      .from('guild_members')
      .select('joined_at, guilds(id, name, color_hex, member_count)')
      .eq('user_id', user.id)
      .order('joined_at', { ascending: false });

    if (error) {
      setLoadError(true);
    } else {
      const rows: GuildRow[] = (data as any[])
        .filter((m) => m.guilds)
        .map((m) => ({
          id: m.guilds.id,
          name: m.guilds.name,
          color_hex: m.guilds.color_hex,
          member_count: m.guilds.member_count,
          joined_at: m.joined_at,
          unread: 0,
        }));
      setGuilds(rows);
    }
    setLoading(false);
  }

  async function handleJoin() {
    if (!joinId.trim()) return;
    setJoinBusy(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase
        .from('guild_members')
        .insert({ guild_id: joinId.trim(), user_id: user.id, joined_at: new Date().toISOString() });

      if (!error) {
        setJoinId('');
        closePanel();
        loadGuilds();
      }
    }
    setJoinBusy(false);
  }

  function openCreateForm() {
    setCreateFormVisible(true);
    createFormX.setValue(SCREEN_WIDTH);
    Animated.spring(createFormX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start();
  }

  function closeCreateForm(onComplete?: () => void) {
    Animated.timing(createFormX, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      setCreateFormVisible(false);
      onComplete?.();
    });
  }

  function handleOnCreate(newGuild: NewGuildResult) {
    loadGuilds();
    closeCreateForm(() => {
      closePanel();
      openChat({
        id:           newGuild.id,
        name:         newGuild.name,
        color_hex:    newGuild.color_hex,
        member_count: newGuild.member_count,
        joined_at:    newGuild.joined_at,
        unread:       0,
      });
    });
  }

  // ── Chat overlay ───────────────────────────────────────────────────────────

  function openChat(guild: GuildRow) {
    setSelectedGuild(guild);
    setChatVisible(true);
    chatX.setValue(SCREEN_WIDTH);
    Animated.spring(chatX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 20,
    }).start();
  }

  function closeChat() {
    Animated.timing(chatX, {
      toValue: SCREEN_WIDTH,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      setChatVisible(false);
      setSelectedGuild(null);
    });
  }

  // ── Panel animation ────────────────────────────────────────────────────────

  function togglePanel() {
    const opening = !panelOpenRef.current;
    panelOpenRef.current = opening;
    setPanelOpen(opening);
    Animated.spring(panelAnim, {
      toValue: opening ? 1 : 0,
      useNativeDriver: false,
      bounciness: 4,
      speed: 14,
    }).start();
  }

  function closePanel() {
    panelOpenRef.current = false;
    setPanelOpen(false);
    Animated.spring(panelAnim, {
      toValue: 0,
      useNativeDriver: false,
      bounciness: 0,
      speed: 20,
    }).start();
  }

  const panelHeight = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PANEL_HEIGHT],
  });

  // Content fades in only after the panel is mostly open to avoid clipping jank
  const contentOpacity = panelAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0, 0, 1],
  });

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.root}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Circles</Text>
        <TouchableOpacity
          style={[styles.plusBtn, panelOpen && styles.plusBtnActive]}
          onPress={togglePanel}
          activeOpacity={0.8}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.plusIcon}>{panelOpen ? '×' : '+'}</Text>
        </TouchableOpacity>
      </View>

      {/* ── Join / Create panel ── */}
      <Animated.View style={[styles.panel, { height: panelHeight }]}>
        <Animated.View style={[styles.panelContent, { opacity: contentOpacity }]}>

          {/* Join section */}
          <View style={styles.panelSection}>
            <Text style={styles.panelLabel}>Join by ID</Text>
            <View style={styles.panelRow}>
              <TextInput
                style={styles.panelInput}
                placeholder="Paste guild ID…"
                placeholderTextColor={colors.textMuted}
                value={joinId}
                onChangeText={setJoinId}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleJoin}
              />
              <TouchableOpacity
                style={[styles.actionBtn, (!joinId.trim() || joinBusy) && styles.actionBtnOff]}
                onPress={handleJoin}
                disabled={!joinId.trim() || joinBusy}
                activeOpacity={0.8}
              >
                <Text style={styles.actionBtnText}>Join</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.sectionDivider} />

          {/* Create section */}
          <View style={styles.panelSection}>
            <Text style={styles.panelLabel}>Create a circle</Text>
            <TouchableOpacity
              style={styles.createRow}
              onPress={openCreateForm}
              activeOpacity={0.7}
            >
              <Text style={styles.createRowText}>Set up a new guild</Text>
              <Text style={styles.createRowChevron}>›</Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </Animated.View>

      {/* ── List ── */}
      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
      ) : loadError ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>Could not load guilds.</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadGuilds}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={guilds}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <GuildItem item={item} onPress={() => openChat(item)} />}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyTitle}>No circles yet</Text>
              <Text style={styles.emptySub}>Tap + to join or create one.</Text>
            </View>
          }
          contentContainerStyle={guilds.length === 0 ? styles.listEmpty : undefined}
        />
      )}
      {chatVisible && selectedGuild && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: chatX }], zIndex: 10 }]}
        >
          <GuildChatScreen
            guildId={selectedGuild.id}
            guildName={selectedGuild.name}
            guildColor={selectedGuild.color_hex}
            memberCount={selectedGuild.member_count}
            onBack={closeChat}
          />
        </Animated.View>
      )}

      {createFormVisible && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: createFormX }], zIndex: 20 }]}
        >
          <CreateGuildScreen
            onBack={() => closeCreateForm()}
            onCreate={handleOnCreate}
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

// Left indent that aligns the separator with the guild name text
const ROW_TEXT_INDENT = spacing.sm + 4 + spacing.sm + 44 + spacing.sm;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    color: colors.text,
  },
  plusBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusBtnActive: {
    backgroundColor: colors.primaryDark,
  },
  plusIcon: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '300',
    lineHeight: 28,
    marginTop: -1,
  },

  // Panel
  panel: {
    backgroundColor: colors.surface,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  panelContent: {
    paddingBottom: spacing.sm,
  },
  panelSection: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  panelLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    marginBottom: spacing.sm,
  },
  panelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  panelInput: {
    flex: 1,
    height: 40,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.sm,
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  actionBtn: {
    height: 40,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnOff: {
    opacity: 0.4,
  },
  actionBtnText: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontWeight: '600',
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginHorizontal: spacing.md,
  },
  createRow: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    height:           44,
    backgroundColor:  colors.surfaceAlt,
    borderRadius:     radius.md,
    paddingHorizontal: spacing.md,
    borderWidth:      StyleSheet.hairlineWidth,
    borderColor:      colors.border,
  },
  createRowText: {
    fontSize:  fontSize.sm,
    color:     colors.text,
    fontWeight: '500',
  },
  createRowChevron: {
    fontSize:  22,
    color:     colors.primary,
    fontWeight: '400',
    lineHeight: 26,
  },

  // List states
  loader: { marginTop: spacing.xxl },
  listEmpty: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emptyTitle: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  emptySub: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
  },
  errorText: {
    fontSize: fontSize.md,
    color: colors.error,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  retryBtn: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
  retryText: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontWeight: '600',
  },

  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingRight: spacing.md,
    paddingVertical: 10,
    minHeight: 68,
  },
  leftBorder: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
    marginLeft: spacing.sm,
    marginRight: spacing.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  avatarText: {
    fontSize: fontSize.md,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    fontSize: fontSize.md,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  sub: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginLeft: spacing.sm,
  },
  badgeText: {
    color: '#fff',
    fontSize: fontSize.xs,
    fontWeight: '700',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: ROW_TEXT_INDENT,
  },
});
