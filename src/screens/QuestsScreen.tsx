import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_TRIAL_CARDS, MOCK_CAL_EVENTS } from '../lib/mockData';
import QuestDetailScreen from './QuestDetailScreen';

const { width: W } = Dimensions.get('window');

// ── Calendar layout constants ─────────────────────────────────────────────────
const HOURS_START    = 7;    // 7 AM
const HOURS_END      = 22;   // 10 PM
const HOUR_HEIGHT    = 64;
const TIME_COL_W     = 44;
const EVENT_HOURS    = 1.5;  // assumed quest duration
const COL_W          = (W - TIME_COL_W) / 7;
const GRID_HEIGHT    = (HOURS_END - HOURS_START) * HOUR_HEIGHT;
const HOURS          = Array.from({ length: HOURS_END - HOURS_START }, (_, i) => HOURS_START + i);
const DAY_INITIALS   = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// ── Date helpers ──────────────────────────────────────────────────────────────

function getWeekDays(offset: number): Date[] {
  const today = new Date();
  const dow   = today.getDay();
  const mon   = new Date(today);
  mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1) + offset * 7);
  mon.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

function weekRangeLabel(days: Date[]): string {
  const a = days[0].toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const b = days[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${a} – ${b}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth()    === b.getMonth()
    && a.getDate()     === b.getDate();
}

function isToday(d: Date): boolean { return isSameDay(d, new Date()); }

function eventTopPx(iso: string): number {
  const d = new Date(iso);
  return (d.getHours() + d.getMinutes() / 60 - HOURS_START) * HOUR_HEIGHT;
}

function fmtHour(h: number): string {
  if (h === 0 || h === 24) return '12am';
  if (h === 12) return '12pm';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${date} · ${time}`;
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface TrialCard {
  id: string;
  title: string;
  guild_id: string;
  guild_name: string;
  guild_color: string;
  scheduled_at: string;
  location: string;
  member_count: number;
}

interface CalEvent {
  id: string;
  title: string;
  guild_color: string;
  scheduled_at: string;
}

// ── Board card ────────────────────────────────────────────────────────────────

interface BoardCardProps {
  item: TrialCard;
  questBusy: boolean;
  guildBusy: boolean;
  onPress: () => void;
  onJoinQuest: () => void;
  onJoinGuild: () => void;
}

function BoardCard({ item, questBusy, guildBusy, onPress, onJoinQuest, onJoinGuild }: BoardCardProps) {
  return (
    <View style={card.wrap}>
      {/* Tappable body — opens quest detail */}
      <TouchableOpacity onPress={onPress} activeOpacity={0.65}>
        <View style={card.guildRow}>
          <View style={[card.dot, { backgroundColor: item.guild_color }]} />
          <Text style={card.guildName} numberOfLines={1}>{item.guild_name}</Text>
          <View style={card.badge}>
            <Text style={card.badgeText}>Trial Plan</Text>
          </View>
        </View>
        <Text style={card.title} numberOfLines={2}>{item.title}</Text>
        <Text style={card.meta}>🗓  {fmtDateTime(item.scheduled_at)}</Text>
        <Text style={card.meta}>📍  {item.location}</Text>
        <Text style={card.members}>👥  {item.member_count} joined</Text>
      </TouchableOpacity>

      {/* Action buttons */}
      <View style={card.actions}>
        <TouchableOpacity
          style={[card.btn, card.btnFilled, questBusy && card.btnOff]}
          onPress={onJoinQuest}
          disabled={questBusy}
          activeOpacity={0.8}
        >
          <Text style={card.btnFilledText}>{questBusy ? 'Joining…' : 'Join Plan'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[card.btn, card.btnOutline, guildBusy && card.btnOff]}
          onPress={onJoinGuild}
          disabled={guildBusy}
          activeOpacity={0.8}
        >
          <Text style={card.btnOutlineText}>{guildBusy ? 'Joining…' : 'Join Circle'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── Week calendar ─────────────────────────────────────────────────────────────

interface WeekCalendarProps {
  events: CalEvent[];
  weekOffset: number;
  onPrev: () => void;
  onNext: () => void;
}

function WeekCalendar({ events, weekOffset, onPrev, onNext }: WeekCalendarProps) {
  const days = getWeekDays(weekOffset);

  return (
    <View style={{ flex: 1 }}>
      {/* Week navigation */}
      <View style={cal.nav}>
        <TouchableOpacity onPress={onPrev} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={cal.arrow}>‹</Text>
        </TouchableOpacity>
        <Text style={cal.navLabel}>{weekRangeLabel(days)}</Text>
        <TouchableOpacity onPress={onNext} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={cal.arrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Day column headers */}
      <View style={cal.dayHeaders}>
        <View style={{ width: TIME_COL_W }} />
        {days.map((day, i) => {
          const today = isToday(day);
          return (
            <View key={i} style={[cal.dayHeader, { width: COL_W }]}>
              <Text style={[cal.dayInitial, today && cal.activeText]}>{DAY_INITIALS[i]}</Text>
              <View style={[cal.datePill, today && cal.datePillToday]}>
                <Text style={[cal.dateNum, today && cal.dateNumToday]}>{day.getDate()}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Scrollable time grid */}
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={{ height: GRID_HEIGHT, flexDirection: 'row' }}>

          {/* Hour labels */}
          <View style={{ width: TIME_COL_W }}>
            {HOURS.map((h) => (
              <View key={h} style={[cal.hourCell, { height: HOUR_HEIGHT }]}>
                <Text style={cal.hourLabel}>{fmtHour(h)}</Text>
              </View>
            ))}
          </View>

          {/* Grid body */}
          <View style={{ flex: 1, position: 'relative' }}>
            {/* Horizontal hour lines */}
            {HOURS.map((h) => (
              <View
                key={h}
                style={[cal.hLine, { top: (h - HOURS_START) * HOUR_HEIGHT }]}
              />
            ))}

            {/* Vertical day dividers */}
            {days.map((_, i) => (
              <View key={i} style={[cal.vLine, { left: i * COL_W }]} />
            ))}

            {/* Events */}
            {events.map((ev) => {
              const evDate  = new Date(ev.scheduled_at);
              const colIdx  = days.findIndex((d) => isSameDay(d, evDate));
              if (colIdx === -1) return null;

              const top    = eventTopPx(ev.scheduled_at);
              const height = EVENT_HOURS * HOUR_HEIGHT;
              if (top < 0 || top >= GRID_HEIGHT) return null;

              return (
                <View
                  key={ev.id}
                  style={[
                    cal.event,
                    {
                      left:            colIdx * COL_W + 2,
                      top,
                      width:           COL_W - 4,
                      height:          Math.min(height, GRID_HEIGHT - top),
                      backgroundColor: ev.guild_color,
                    },
                  ]}
                >
                  <Text style={cal.eventText} numberOfLines={3}>{ev.title}</Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

const TAB_W = W / 2;

export default function QuestsScreen() {
  const { isGuest } = useGuestMode();
  const [tab, setTab] = useState<'board' | 'schedule'>('board');
  const tabAnim = useRef(new Animated.Value(0)).current;

  // Plan detail overlay
  const [detailQuestId, setDetailQuestId] = useState<string | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const detailX = useRef(new Animated.Value(W)).current;

  // Board
  const [trialQuests, setTrialQuests]   = useState<TrialCard[]>([]);
  const [boardLoading, setBoardLoading] = useState(true);
  const [boardError, setBoardError]     = useState(false);
  const [questBusy, setQuestBusy]       = useState<Set<string>>(new Set());
  const [guildBusy, setGuildBusy]       = useState<Set<string>>(new Set());

  // Schedule
  const [calEvents, setCalEvents]           = useState<CalEvent[]>([]);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [weekOffset, setWeekOffset]         = useState(0);

  useEffect(() => { loadBoard(); }, []);

  useEffect(() => {
    if (tab === 'schedule') loadSchedule(weekOffset);
  }, [tab, weekOffset]);

  // ── Loaders ───────────────────────────────────────────────────────────────

  async function loadBoard() {
    setBoardLoading(true);
    setBoardError(false);

    if (isGuest) {
      setTrialQuests(MOCK_TRIAL_CARDS);
      setBoardLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBoardLoading(false); return; }

    const { data: memberRows } = await supabase
      .from('guild_members')
      .select('guild_id')
      .eq('user_id', user.id);

    const userGuildIds = new Set((memberRows ?? []).map((m: any) => m.guild_id));

    const { data, error } = await supabase
      .from('quests')
      .select('id, title, guild_id, scheduled_at, location, guilds(id, name, color_hex), quest_members(user_id)')
      .eq('is_trial', true)
      .order('scheduled_at', { ascending: true });

    if (error) {
      setBoardError(true);
    } else {
      const cards: TrialCard[] = (data as any[])
        .filter((q) => q.guilds && !userGuildIds.has(q.guild_id))
        .map((q) => ({
          id:           q.id,
          title:        q.title,
          guild_id:     q.guilds.id,
          guild_name:   q.guilds.name,
          guild_color:  q.guilds.color_hex,
          scheduled_at: q.scheduled_at,
          location:     q.location,
          member_count: (q.quest_members ?? []).length,
        }));
      setTrialQuests(cards);
    }
    setBoardLoading(false);
  }

  async function loadSchedule(offset: number) {
    setScheduleLoading(true);

    if (isGuest) {
      setCalEvents(offset === 0 ? MOCK_CAL_EVENTS : []);
      setScheduleLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setScheduleLoading(false); return; }

    const { data: memberRows } = await supabase
      .from('guild_members')
      .select('guild_id')
      .eq('user_id', user.id);

    const userGuildIds = (memberRows ?? []).map((m: any) => m.guild_id);
    if (userGuildIds.length === 0) { setCalEvents([]); setScheduleLoading(false); return; }

    const days      = getWeekDays(offset);
    const weekStart = days[0];
    const weekEnd   = new Date(days[6]);
    weekEnd.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('quests')
      .select('id, title, guild_id, scheduled_at, guilds(color_hex)')
      .in('guild_id', userGuildIds)
      .gte('scheduled_at', weekStart.toISOString())
      .lte('scheduled_at', weekEnd.toISOString());

    if (!error && data) {
      setCalEvents(
        (data as any[])
          .filter((q) => q.guilds)
          .map((q) => ({
            id:           q.id,
            title:        q.title,
            guild_color:  q.guilds.color_hex,
            scheduled_at: q.scheduled_at,
          }))
      );
    }
    setScheduleLoading(false);
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  async function handleJoinQuest(questId: string) {
    setQuestBusy((s) => new Set(s).add(questId));
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from('quest_members')
        .insert({ quest_id: questId, user_id: user.id, status: 'joined' });
    }
    setQuestBusy((s) => { const n = new Set(s); n.delete(questId); return n; });
    loadBoard();
  }

  async function handleJoinGuild(guildId: string) {
    setGuildBusy((s) => new Set(s).add(guildId));
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from('guild_members')
        .insert({ guild_id: guildId, user_id: user.id, joined_at: new Date().toISOString() });
    }
    setGuildBusy((s) => { const n = new Set(s); n.delete(guildId); return n; });
    loadBoard();
  }

  // ── Plan detail overlay ──────────────────────────────────────────────────

  function openQuestDetail(questId: string) {
    setDetailQuestId(questId);
    setDetailVisible(true);
    detailX.setValue(W);
    Animated.spring(detailX, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
  }

  function closeQuestDetail() {
    Animated.timing(detailX, { toValue: W, duration: 260, useNativeDriver: true }).start(() => {
      setDetailVisible(false);
      setDetailQuestId(null);
    });
  }

  // ── Tab switch ────────────────────────────────────────────────────────────

  function switchTab(t: 'board' | 'schedule') {
    setTab(t);
    Animated.spring(tabAnim, {
      toValue:      t === 'board' ? 0 : 1,
      useNativeDriver: true,
      bounciness:   3,
      speed:        20,
    }).start();
  }

  const indicatorX = tabAnim.interpolate({
    inputRange:  [0, 1],
    outputRange: [0, TAB_W],
  });

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Plans</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tab} onPress={() => switchTab('board')} activeOpacity={0.7}>
          <Text style={[styles.tabText, tab === 'board' && styles.tabTextActive]}>Board</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => switchTab('schedule')} activeOpacity={0.7}>
          <Text style={[styles.tabText, tab === 'schedule' && styles.tabTextActive]}>Schedule</Text>
        </TouchableOpacity>
        <Animated.View style={[styles.indicator, { transform: [{ translateX: indicatorX }] }]} />
      </View>

      {/* Board */}
      {tab === 'board' && (
        boardLoading ? (
          <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
        ) : boardError ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>Could not load quests.</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadBoard}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={trialQuests}
            keyExtractor={(q) => q.id}
            renderItem={({ item }) => (
              <BoardCard
                item={item}
                questBusy={questBusy.has(item.id)}
                guildBusy={guildBusy.has(item.guild_id)}
                onPress={() => openQuestDetail(item.id)}
                onJoinQuest={() => handleJoinQuest(item.id)}
                onJoinGuild={() => handleJoinGuild(item.guild_id)}
              />
            )}
            ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
            contentContainerStyle={styles.listPad}
            ListEmptyComponent={
              <View style={styles.centered}>
                <Text style={styles.emptyTitle}>No trial quests right now</Text>
                <Text style={styles.emptySub}>Join a circle to see their scheduled quests.</Text>
              </View>
            }
          />
        )
      )}

      {/* Schedule */}
      {tab === 'schedule' && (
        scheduleLoading ? (
          <ActivityIndicator style={styles.loader} size="large" color={colors.primary} />
        ) : (
          <WeekCalendar
            events={calEvents}
            weekOffset={weekOffset}
            onPrev={() => setWeekOffset((o) => o - 1)}
            onNext={() => setWeekOffset((o) => o + 1)}
          />
        )
      )}

      {/* Plan detail overlay */}
      {detailVisible && detailQuestId && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: detailX }], zIndex: 10 }]}
        >
          <QuestDetailScreen questId={detailQuestId} onBack={closeQuestDetail} />
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },

  header: {
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.md,
    backgroundColor:  colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text },

  // Tabs
  tabBar: {
    flexDirection:     'row',
    backgroundColor:  colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tab:     { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  tabText: { fontSize: fontSize.md, fontWeight: '500', color: colors.textSecondary },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  indicator: {
    position:        'absolute',
    bottom:          0,
    left:            0,
    width:           TAB_W,
    height:          2,
    backgroundColor: colors.primary,
    borderRadius:    1,
  },

  // Shared states
  loader:  { marginTop: spacing.xxl },
  listPad: { paddingVertical: spacing.md },
  centered: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl,
  },
  emptyTitle: {
    fontSize: fontSize.md, fontWeight: '600', color: colors.textSecondary,
    marginBottom: spacing.xs, textAlign: 'center',
  },
  emptySub:  { fontSize: fontSize.sm, color: colors.textMuted, textAlign: 'center' },
  errorText: { fontSize: fontSize.md, color: colors.error, marginBottom: spacing.md, textAlign: 'center' },
  retryBtn:  {
    paddingVertical: spacing.sm, paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary, borderRadius: radius.full,
  },
  retryText: { color: '#fff', fontSize: fontSize.sm, fontWeight: '600' },
});

// Board card styles
const card = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderRadius:    radius.lg,
    padding:         spacing.md,
    marginHorizontal: spacing.md,
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 1 },
    shadowOpacity:   0.07,
    shadowRadius:    4,
    elevation:       2,
  },

  guildRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  dot:      { width: 10, height: 10, borderRadius: 5, marginRight: spacing.sm },
  guildName: {
    flex: 1, fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary,
  },
  badge: {
    backgroundColor: colors.warning + '1f',
    borderWidth:     1,
    borderColor:     colors.warning,
    borderRadius:    radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { fontSize: fontSize.xs, fontWeight: '700', color: colors.warning },

  title:   { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  meta:    { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: 3 },
  members: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs, marginBottom: spacing.md },

  actions: { flexDirection: 'row', gap: spacing.sm },
  btn:     { flex: 1, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  btnFilled:     { backgroundColor: colors.primary },
  btnOutline:    { borderWidth: 1.5, borderColor: colors.primary },
  btnOff:        { opacity: 0.45 },
  btnFilledText: { color: '#fff', fontSize: fontSize.sm, fontWeight: '600' },
  btnOutlineText:{ color: colors.primary, fontSize: fontSize.sm, fontWeight: '600' },
});

// Calendar styles
const cal = StyleSheet.create({
  nav: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical:  spacing.sm,
    backgroundColor:  colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  arrow:    { fontSize: 26, color: colors.primary, fontWeight: '400', lineHeight: 30 },
  navLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text },

  dayHeaders: {
    flexDirection:    'row',
    backgroundColor:  colors.surface,
    paddingBottom:    spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  dayHeader:   { alignItems: 'center', paddingTop: spacing.sm },
  dayInitial:  { fontSize: fontSize.xs, color: colors.textMuted, fontWeight: '500', marginBottom: 4 },
  activeText:  { color: colors.primary },

  datePill:     { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  datePillToday:{ backgroundColor: colors.primary },
  dateNum:      { fontSize: fontSize.sm, fontWeight: '500', color: colors.text },
  dateNumToday: { color: '#fff', fontWeight: '700' },

  hourCell: { justifyContent: 'flex-start', alignItems: 'flex-end', paddingRight: 6, paddingTop: 3 },
  hourLabel:{ fontSize: 10, color: colors.textMuted },

  hLine: {
    position:         'absolute',
    left:             0,
    right:            0,
    height:           StyleSheet.hairlineWidth,
    backgroundColor:  colors.border,
  },
  vLine: {
    position:         'absolute',
    top:              0,
    bottom:           0,
    width:            StyleSheet.hairlineWidth,
    backgroundColor:  colors.border,
  },

  event: {
    position:     'absolute',
    borderRadius: 4,
    padding:      3,
    overflow:     'hidden',
  },
  eventText: {
    color:       '#fff',
    fontSize:    10,
    fontWeight:  '600',
    lineHeight:  13,
  },
});
