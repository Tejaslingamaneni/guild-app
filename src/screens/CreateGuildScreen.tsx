import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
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

// ── Constants ─────────────────────────────────────────────────────────────────

const COLOR_OPTIONS = [
  '#2d7a4f', '#3b82f6', '#ef4444', '#f59e0b',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
];

const CATEGORIES: { value: string; label: string }[] = [
  { value: 'fitness',  label: 'Fitness'  },
  { value: 'social',   label: 'Social'   },
  { value: 'arts',     label: 'Arts'     },
  { value: 'tech',     label: 'Tech'     },
  { value: 'sports',   label: 'Sports'   },
  { value: 'books',    label: 'Books'    },
  { value: 'food',     label: 'Food'     },
  { value: 'other',    label: 'Other'    },
];

const NAME_MAX        = 60;
const DESC_MAX        = 200;

// ── Types ─────────────────────────────────────────────────────────────────────

export interface NewGuildResult {
  id: string;
  name: string;
  color_hex: string;
  member_count: number;
  joined_at: string;
}

interface Props {
  onBack: () => void;
  onCreate: (guild: NewGuildResult) => void;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase();
}

// ── Screen ────────────────────────────────────────────────────────────────────

export default function CreateGuildScreen({ onBack, onCreate }: Props) {
  const { isGuest } = useGuestMode();

  const [name, setName]             = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory]     = useState('');
  const [color, setColor]           = useState(COLOR_OPTIONS[0]);
  const [isPrivate, setIsPrivate]   = useState(false);
  const [busy, setBusy]             = useState(false);
  const [error, setError]           = useState('');

  const canCreate = name.trim().length >= 2 && category !== '';
  const previewInitials = name.trim() ? initials(name) : '?';

  async function handleCreate() {
    if (!canCreate || busy) return;
    setBusy(true);
    setError('');

    if (isGuest) {
      const result: NewGuildResult = {
        id:           'gg-' + Date.now(),
        name:         name.trim(),
        color_hex:    color,
        member_count: 1,
        joined_at:    new Date().toISOString(),
      };
      onCreate(result);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setError('Not signed in. Please restart the app.');
      setBusy(false);
      return;
    }

    const { data: guildRaw, error: guildErr } = await supabase
      .from('guilds')
      .insert({
        name:        name.trim(),
        description: description.trim() || null,
        category,
        color_hex:   color,
        is_private:  isPrivate,
        created_by:  user.id,
        member_count: 1,
      })
      .select('id')
      .single();

    if (guildErr || !guildRaw) {
      setError('Failed to create guild. Please try again.');
      setBusy(false);
      return;
    }

    const guild = guildRaw as any;

    await supabase
      .from('guild_members')
      .insert({ guild_id: guild.id, user_id: user.id, joined_at: new Date().toISOString() });

    onCreate({
      id:           guild.id,
      name:         name.trim(),
      color_hex:    color,
      member_count: 1,
      joined_at:    new Date().toISOString(),
    });
  }

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: color }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={[styles.backArrow, { color }]}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create a Guild</Text>
        <View style={styles.headerRight} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Live preview */}
          <View style={styles.preview}>
            <View style={[styles.previewAvatar, { backgroundColor: color + '22' }]}>
              <Text style={[styles.previewInitials, { color }]}>{previewInitials}</Text>
            </View>
            <Text style={styles.previewName} numberOfLines={1}>
              {name.trim() || 'Circle Name'}
            </Text>
          </View>

          {/* Name */}
          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.fieldLabel}>Circle Name <Text style={styles.required}>*</Text></Text>
              <Text style={styles.charCount}>{name.length}/{NAME_MAX}</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="e.g. Morning Runners SF"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={(t) => setName(t.slice(0, NAME_MAX))}
              returnKeyType="next"
              autoFocus
            />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <View style={styles.fieldHeader}>
              <Text style={styles.fieldLabel}>Description</Text>
              <Text style={styles.charCount}>{description.length}/{DESC_MAX}</Text>
            </View>
            <TextInput
              style={[styles.input, styles.inputMulti]}
              placeholder="What is this circle about?"
              placeholderTextColor={colors.textMuted}
              value={description}
              onChangeText={(t) => setDescription(t.slice(0, DESC_MAX))}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Category */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>
              Category <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.chipGrid}>
              {CATEGORIES.map((cat) => {
                const active = category === cat.value;
                return (
                  <TouchableOpacity
                    key={cat.value}
                    onPress={() => setCategory(cat.value)}
                    activeOpacity={0.7}
                    style={[
                      styles.chip,
                      active && { backgroundColor: color + '18', borderColor: color },
                    ]}
                  >
                    <Text style={[styles.chipText, active && { color, fontWeight: '700' }]}>
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Color */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Color</Text>
            <View style={styles.swatchRow}>
              {COLOR_OPTIONS.map((c) => {
                const selected = color === c;
                return (
                  <TouchableOpacity
                    key={c}
                    onPress={() => setColor(c)}
                    activeOpacity={0.8}
                    style={[styles.swatchOuter, selected && { borderColor: c }]}
                  >
                    <View style={[styles.swatchInner, { backgroundColor: c }]}>
                      {selected && <Text style={styles.swatchCheck}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Privacy */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Privacy</Text>
            <View style={styles.segmented}>
              <TouchableOpacity
                style={[styles.segment, !isPrivate && { backgroundColor: color }]}
                onPress={() => setIsPrivate(false)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, !isPrivate && styles.segmentTextActive]}>
                  Open
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segment, isPrivate && { backgroundColor: color }]}
                onPress={() => setIsPrivate(true)}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, isPrivate && styles.segmentTextActive]}>
                  Invite Only
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.privacySub}>
              {isPrivate
                ? 'Members must be invited to join'
                : 'Anyone can discover and join this circle'}
            </Text>
          </View>

          {/* Error */}
          {error !== '' && <Text style={styles.errorText}>{error}</Text>}

          {/* Spacer for sticky footer */}
          <View style={styles.footerSpacer} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Sticky Create button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.createBtn,
            { backgroundColor: color },
            (!canCreate || busy) && styles.createBtnOff,
          ]}
          onPress={handleCreate}
          disabled={!canCreate || busy}
          activeOpacity={0.85}
        >
          <Text style={styles.createBtnText}>
            {busy ? 'Creating…' : 'Create Circle'}
          </Text>
        </TouchableOpacity>
        {!canCreate && (
          <Text style={styles.hintText}>
            {name.trim().length < 2 ? 'Enter a circle name to continue' : 'Pick a category to continue'}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const SWATCH_INNER = 30;
const SWATCH_OUTER = SWATCH_INNER + 8; // includes border + padding

const styles = StyleSheet.create({
  root:  { flex: 1, backgroundColor: colors.background },
  flex:  { flex: 1 },

  // Header
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: spacing.md,
    paddingVertical:  spacing.sm,
    backgroundColor:  colors.surface,
    borderBottomWidth: 2,
  },
  backBtn:     { width: 32, alignItems: 'flex-start' },
  backArrow:   { fontSize: 32, lineHeight: 36, fontWeight: '300' },
  headerTitle: { flex: 1, fontSize: fontSize.md, fontWeight: '700', color: colors.text, textAlign: 'center' },
  headerRight: { width: 32 },

  // Scroll
  scroll:        { flex: 1 },
  scrollContent: { padding: spacing.md, paddingTop: spacing.lg },
  footerSpacer:  { height: 96 },

  // Preview
  preview: {
    alignItems:    'center',
    marginBottom:  spacing.lg,
  },
  previewAvatar: {
    width:        60,
    height:       60,
    borderRadius: 30,
    alignItems:   'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  previewInitials: {
    fontSize:   22,
    fontWeight: '700',
  },
  previewName: {
    fontSize:   fontSize.md,
    fontWeight: '600',
    color:      colors.textSecondary,
    maxWidth:   220,
  },

  // Fields
  field: {
    marginBottom: spacing.lg,
  },
  fieldHeader: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
    marginBottom:   spacing.sm,
  },
  fieldLabel: {
    fontSize:   fontSize.sm,
    fontWeight: '600',
    color:      colors.text,
    marginBottom: spacing.sm,
  },
  required:  { color: colors.error },
  charCount: { fontSize: fontSize.xs, color: colors.textMuted },

  // Inputs
  input: {
    backgroundColor:  colors.surface,
    borderRadius:     radius.md,
    borderWidth:      StyleSheet.hairlineWidth,
    borderColor:      colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical:  10,
    fontSize:         fontSize.md,
    color:            colors.text,
  },
  inputMulti: {
    height:      88,
    paddingTop:  10,
  },

  // Category chips
  chipGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical:   7,
    borderRadius:      radius.full,
    borderWidth:       1,
    borderColor:       colors.border,
    backgroundColor:   colors.surface,
  },
  chipText: {
    fontSize:   fontSize.sm,
    color:      colors.textSecondary,
    fontWeight: '500',
  },

  // Color swatches
  swatchRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
  },
  swatchOuter: {
    width:        SWATCH_OUTER,
    height:       SWATCH_OUTER,
    borderRadius: SWATCH_OUTER / 2,
    borderWidth:  2.5,
    borderColor:  'transparent',
    alignItems:   'center',
    justifyContent: 'center',
  },
  swatchInner: {
    width:        SWATCH_INNER,
    height:       SWATCH_INNER,
    borderRadius: SWATCH_INNER / 2,
    alignItems:   'center',
    justifyContent: 'center',
  },
  swatchCheck: {
    color:      '#fff',
    fontSize:   13,
    fontWeight: '800',
    lineHeight: SWATCH_INNER,
  },

  // Privacy segmented control
  segmented: {
    flexDirection:   'row',
    borderRadius:    radius.md,
    borderWidth:     1,
    borderColor:     colors.border,
    overflow:        'hidden',
    backgroundColor: colors.surface,
    marginBottom:    spacing.sm,
  },
  segment: {
    flex:           1,
    paddingVertical: 10,
    alignItems:     'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize:   fontSize.sm,
    fontWeight: '600',
    color:      colors.textSecondary,
  },
  segmentTextActive: {
    color: '#fff',
  },
  privacySub: {
    fontSize: fontSize.xs,
    color:    colors.textMuted,
    marginTop: 2,
  },

  // Error
  errorText: {
    fontSize:     fontSize.sm,
    color:        colors.error,
    textAlign:    'center',
    marginBottom: spacing.md,
  },

  // Footer
  footer: {
    position:    'absolute',
    bottom:      0,
    left:        0,
    right:       0,
    padding:     spacing.md,
    paddingBottom: spacing.lg,
    backgroundColor: colors.background,
    borderTopWidth:  StyleSheet.hairlineWidth,
    borderTopColor:  colors.border,
  },
  createBtn: {
    height:        52,
    borderRadius:  radius.lg,
    alignItems:    'center',
    justifyContent: 'center',
  },
  createBtnOff: { opacity: 0.45 },
  createBtnText: {
    color:      '#fff',
    fontSize:   fontSize.md,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  hintText: {
    textAlign: 'center',
    fontSize:  fontSize.xs,
    color:     colors.textMuted,
    marginTop: spacing.sm,
  },
});
