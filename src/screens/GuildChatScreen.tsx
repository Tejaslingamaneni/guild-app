import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';
import { useGuestMode } from '../contexts/GuestModeContext';
import { MOCK_CHAT_MESSAGES, MOCK_CHAT_SENDERS } from '../lib/mockData';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  guild_id: string;
  user_id: string;
  content: string;
  created_at: string;
  sender_name: string;
}

interface Props {
  guildId: string;
  guildName: string;
  guildColor: string;
  memberCount: number;
  onBack: () => void;
}

// ── Avatar colors (deterministic from userId) ─────────────────────────────────

const AVATAR_COLORS = ['#e63946', '#2d7a4f', '#8338ec', '#f59e0b', '#06b6d4', '#ec4899', '#3b82f6'];

function avatarColor(userId: string): string {
  const code = userId.charCodeAt(userId.length - 1) + userId.charCodeAt(0);
  return AVATAR_COLORS[code % AVATAR_COLORS.length];
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const period = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}:${m} ${period}`;
}

// ── Bubble ────────────────────────────────────────────────────────────────────

interface BubbleProps {
  item: ChatMessage;
  isMine: boolean;
  showSender: boolean;
  guildColor: string;
}

function Bubble({ item, isMine, showSender, guildColor }: BubbleProps) {
  const color = avatarColor(item.user_id);
  return (
    <View style={[styles.bubbleRow, isMine ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
      {!isMine && (
        <View style={[styles.avatar, { backgroundColor: color, opacity: showSender ? 1 : 0 }]}>
          <Text style={styles.avatarText}>{initials(item.sender_name)}</Text>
        </View>
      )}
      <View style={styles.bubbleCol}>
        {showSender && !isMine && (
          <Text style={styles.senderName}>{item.sender_name}</Text>
        )}
        <View
          style={[
            styles.bubble,
            isMine
              ? [styles.bubbleMine, { backgroundColor: guildColor }]
              : styles.bubbleOther,
          ]}
        >
          <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>
            {item.content}
          </Text>
        </View>
        {showSender && (
          <Text style={[styles.timestamp, isMine && styles.timestampRight]}>
            {formatTime(item.created_at)}
          </Text>
        )}
      </View>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function GuildChatScreen({ guildId, guildName, guildColor, memberCount, onBack }: Props) {
  const { isGuest } = useGuestMode();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [myUserId, setMyUserId] = useState<string>('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const senderCache = useRef<Record<string, string>>({});
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (isGuest) {
      setMyUserId('guest');
      const msgs = MOCK_CHAT_MESSAGES
        .filter((m) => m.guild_id === guildId || guildId.startsWith('gg'))
        .map((m) => ({
          ...m,
          sender_name: MOCK_CHAT_SENDERS[m.user_id]?.name ?? 'Unknown',
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setMessages(msgs);
      return;
    }

    let cancelled = false;

    async function bootstrap() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      setMyUserId(user.id);
      senderCache.current[user.id] = 'You';
      await loadMessages(user.id);
      setupRealtime(user.id);
    }

    bootstrap();

    return () => {
      cancelled = true;
      channelRef.current?.unsubscribe();
    };
  }, [guildId]);

  async function resolveName(userId: string): Promise<string> {
    if (senderCache.current[userId]) return senderCache.current[userId];
    const { data } = await supabase
      .from('profiles')
      .select('name')
      .eq('id', userId)
      .single();
    const name = (data as any)?.name ?? 'Unknown';
    senderCache.current[userId] = name;
    return name;
  }

  async function loadMessages(myId: string) {
    const { data, error } = await supabase
      .from('guild_messages')
      .select('id, guild_id, user_id, content, created_at')
      .eq('guild_id', guildId)
      .order('created_at', { ascending: false })
      .limit(60);

    if (error || !data) return;

    const withNames: ChatMessage[] = await Promise.all(
      (data as any[]).map(async (row) => ({
        ...row,
        sender_name: row.user_id === myId ? 'You' : await resolveName(row.user_id),
      }))
    );
    setMessages(withNames);
  }

  function setupRealtime(myId: string) {
    const ch = supabase
      .channel(`guild_chat_${guildId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'guild_messages', filter: `guild_id=eq.${guildId}` },
        async (payload) => {
          const row = payload.new as any;
          const sender_name = row.user_id === myId ? 'You' : await resolveName(row.user_id);
          setMessages((prev) => [{ ...row, sender_name }, ...prev]);
        }
      )
      .subscribe();
    channelRef.current = ch;
  }

  async function handleSend() {
    const text = draft.trim();
    if (!text || sending || isGuest) return;
    setSending(true);
    setDraft('');
    await supabase.from('guild_messages').insert({
      guild_id: guildId,
      user_id: myUserId,
      content: text,
    });
    setSending(false);
  }

  const renderItem = ({ item, index }: { item: ChatMessage; index: number }) => {
    const isMine = item.user_id === myUserId;
    // In an inverted list, index+1 is the older message (rendered below)
    const olderMsg = messages[index + 1];
    const showSender = !olderMsg || olderMsg.user_id !== item.user_id;
    return (
      <Bubble
        item={item}
        isMine={isMine}
        showSender={showSender}
        guildColor={guildColor}
      />
    );
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* ── Header ── */}
      <View style={[styles.header, { borderBottomColor: guildColor }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onBack} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={[styles.backArrow, { color: guildColor }]}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: guildColor }]} numberOfLines={1}>
            {guildName}
          </Text>
          <Text style={styles.headerSub}>{memberCount} members</Text>
        </View>
        <View style={styles.headerRight} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          inverted
          contentContainerStyle={styles.listContent}
        />

        {/* ── Input bar ── */}
        {isGuest ? (
          <View style={styles.guestBar}>
            <Text style={styles.guestBarText}>Sign in to send messages</Text>
          </View>
        ) : (
          <View style={styles.inputBar}>
            <TextInput
              style={styles.input}
              placeholder="Message…"
              placeholderTextColor={colors.textMuted}
              value={draft}
              onChangeText={setDraft}
              returnKeyType="send"
              onSubmitEditing={handleSend}
              blurOnSubmit={false}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendBtn, { backgroundColor: guildColor }, (!draft.trim() || sending) && styles.sendBtnOff]}
              onPress={handleSend}
              disabled={!draft.trim() || sending}
              activeOpacity={0.8}
            >
              <Text style={styles.sendIcon}>↑</Text>
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const AVATAR_SIZE = 32;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex:  { flex: 1 },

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
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: fontSize.md, fontWeight: '700' },
  headerSub: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 1 },
  headerRight: { width: 32 },

  // List
  listContent: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },

  // Bubble rows
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: 2,
    alignItems: 'flex-end',
  },
  bubbleRowLeft:  { justifyContent: 'flex-start' },
  bubbleRowRight: { justifyContent: 'flex-end' },

  bubbleCol: { maxWidth: '72%' },

  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs,
    marginBottom: 2,
  },
  avatarText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  senderName: {
    fontSize: fontSize.xs,
    color: colors.textMuted,
    marginBottom: 2,
    marginLeft: 2,
  },

  bubble: {
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bubbleMine: {
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: colors.surfaceAlt,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: fontSize.sm,
    color: colors.text,
    lineHeight: 20,
  },
  bubbleTextMine: { color: '#fff' },

  timestamp: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 3,
    marginLeft: 2,
  },
  timestampRight: { textAlign: 'right', marginRight: 2 },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: fontSize.sm,
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnOff: { opacity: 0.4 },
  sendIcon: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: -2 },

  // Guest bar
  guestBar: {
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  guestBarText: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
});
