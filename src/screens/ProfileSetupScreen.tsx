import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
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
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { supabase } from '../lib/supabase/client';
import { colors, fontSize, radius, spacing } from '../theme';

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatProfileError(err: { code?: string; message?: string; details?: string }): string {
  const code = err.code ?? '';
  const msg  = err.message ?? '';

  if (code === '42501' || msg.toLowerCase().includes('policy') || msg.toLowerCase().includes('permission')) {
    return 'Permission denied — your session may have expired. Use "Sign out" below and sign back in.';
  }
  if (code === '23502') {
    return `A required field is missing (${err.details ?? msg}). Fill in all required fields and try again.`;
  }
  if (code === '23514') {
    return 'Age must be between 13 and 120.';
  }
  if (code === '23503') {
    return 'Account not found. Sign out and create a new account.';
  }
  if (code === '23505') {
    return 'A profile already exists for this account. Try restarting the app.';
  }
  return msg || 'Unknown error. Please try again.';
}

async function ensureFreshSession(): Promise<{ ok: boolean; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return { ok: false, error: 'No active session found. Please sign out and sign back in.' };
  }

  // expires_at is a Unix timestamp in seconds; refresh if expired or within 60 s
  const expiresAtMs = (session.expires_at ?? 0) * 1000;
  const needsRefresh = expiresAtMs < Date.now() + 60_000;

  if (needsRefresh) {
    console.log('[ProfileSetup] access token near expiry — refreshing');
    const { error: refreshErr } = await supabase.auth.refreshSession();
    if (refreshErr) {
      console.error('[ProfileSetup] token refresh failed:', refreshErr.message);
      return { ok: false, error: 'Session refresh failed. Please sign out and sign back in.' };
    }
    console.log('[ProfileSetup] session refreshed successfully');
  }

  return { ok: true };
}

async function uploadAvatar(userId: string, uri: string): Promise<string | null> {
  try {
    const ext      = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
    const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
    const path     = `${userId}.${ext}`;

    // fetch(file://) fails on physical devices — RN's FormData handles local URIs natively
    const formData = new FormData();
    formData.append('file', { uri, name: `avatar.${ext}`, type: mimeType } as any);

    const { error } = await supabase.storage
      .from('avatars')
      .upload(path, formData, { contentType: mimeType, upsert: true });

    if (error) return null;

    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return null;
  }
}

async function detectLocation(): Promise<string> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return '';

    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const [place] = await Location.reverseGeocodeAsync({
      latitude:  loc.coords.latitude,
      longitude: loc.coords.longitude,
    });

    const city   = place?.city ?? place?.subregion ?? '';
    const region = place?.region ?? '';
    return [city, region].filter(Boolean).join(', ')
      || `${loc.coords.latitude.toFixed(4)}, ${loc.coords.longitude.toFixed(4)}`;
  } catch {
    return '';
  }
}

// ── Screen ────────────────────────────────────────────────────────────────────

interface Props {
  userId: string;
  onComplete: () => void;
}

export default function ProfileSetupScreen({ userId, onComplete }: Props) {
  const [name, setName]             = useState('');
  const [age, setAge]               = useState('');
  const [location, setLocation]     = useState('');
  const [photoUri, setPhotoUri]     = useState<string | null>(null);
  const [loading, setLoading]       = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [error, setError]           = useState<string | null>(null);

  const ageRef      = useRef<TextInput>(null);
  const locationRef = useRef<TextInput>(null);

  useEffect(() => {
    autoDetectLocation();
  }, []);

  async function autoDetectLocation() {
    setLocLoading(true);
    const loc = await detectLocation();
    setLocation(loc);
    setLocLoading(false);
  }

  async function pickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      setError('Photo library access is needed to set a profile photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      setError(null);
    }
  }

  function validate(): string | null {
    if (!name.trim()) return 'Name is required.';
    const ageNum = parseInt(age, 10);
    if (!age || isNaN(ageNum) || ageNum < 13 || ageNum > 120) {
      return 'Enter a valid age (13–120).';
    }
    return null;
  }

  async function handleSignOut() {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            setSigningOut(true);
            await supabase.auth.signOut();
            // onAuthStateChange in useAuth fires → session becomes null → AppGate
            // renders AuthNavigator automatically; no manual navigation needed.
          },
        },
      ],
    );
  }

  async function handleGetStarted() {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);
    setError(null);

    // Ensure the access token is fresh before writing to Supabase
    const session = await ensureFreshSession();
    if (!session.ok) {
      setError(session.error ?? 'Session error. Please sign out and sign back in.');
      setLoading(false);
      return;
    }

    console.log('[ProfileSetup] saving profile for userId:', userId);

    let photoUrl: string | null = null;
    if (photoUri) {
      photoUrl = await uploadAvatar(userId, photoUri);
      console.log('[ProfileSetup] avatar upload result:', photoUrl ?? 'failed (continuing without photo)');
    }

    const payload = {
      id:        userId,
      name:      name.trim(),
      age:       parseInt(age, 10),
      location:  location.trim() || '',
      photo_url: photoUrl,
      verified:  false,
    };

    console.log('[ProfileSetup] upsert payload:', payload);

    const { error: upsertError } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' });

    setLoading(false);

    if (upsertError) {
      console.error('[ProfileSetup] upsert failed:', JSON.stringify(upsertError, null, 2));
      setError(formatProfileError(upsertError));
      return;
    }

    console.log('[ProfileSetup] profile saved successfully');
    onComplete();
  }

  const canSubmit = name.trim().length > 0 && age.length > 0;
  const busy      = loading || signingOut;

  return (
    <SafeAreaView style={s.root}>
      {/* Header — sign out lives here so it's always reachable */}
      <View style={s.header}>
        <View style={s.headerLeft} />
        <Text style={s.headerTitle}>Profile Setup</Text>
        <TouchableOpacity
          style={s.signOutBtn}
          onPress={handleSignOut}
          disabled={busy}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={[s.signOutText, busy && s.signOutTextDim]}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.heading}>Set up your profile</Text>
          <Text style={s.sub}>Tell us a little about yourself to get started.</Text>

          {/* Avatar picker */}
          <TouchableOpacity style={s.avatarPicker} onPress={pickPhoto} activeOpacity={0.8}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={s.avatarImg} />
            ) : (
              <View style={s.avatarPlaceholder}>
                <Text style={s.avatarPlaceholderIcon}>+</Text>
              </View>
            )}
            <View style={s.avatarEditBadge}>
              <Text style={s.avatarEditIcon}>📷</Text>
            </View>
          </TouchableOpacity>
          <Text style={s.avatarHint}>
            {photoUri ? 'Tap to change photo' : 'Add a profile photo (optional)'}
          </Text>

          {/* Fields */}
          <View style={s.form}>
            <Field label="Name *">
              <TextInput
                style={s.input}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => ageRef.current?.focus()}
              />
            </Field>

            <Field label="Age *">
              <TextInput
                ref={ageRef}
                style={s.input}
                placeholder="e.g. 28"
                placeholderTextColor={colors.textMuted}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                returnKeyType="next"
                onSubmitEditing={() => locationRef.current?.focus()}
              />
            </Field>

            <Field label="Location">
              <View style={s.locationRow}>
                <TextInput
                  ref={locationRef}
                  style={[s.input, s.locationInput]}
                  placeholder="City, Region"
                  placeholderTextColor={colors.textMuted}
                  value={location}
                  onChangeText={setLocation}
                  autoCapitalize="words"
                  returnKeyType="done"
                />
                <TouchableOpacity
                  style={s.locBtn}
                  onPress={autoDetectLocation}
                  disabled={locLoading}
                  activeOpacity={0.7}
                >
                  {locLoading
                    ? <ActivityIndicator size="small" color={colors.primary} />
                    : <Text style={s.locBtnText}>Detect</Text>
                  }
                </TouchableOpacity>
              </View>
            </Field>
          </View>

          {error && <Text style={s.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[s.primaryBtn, (!canSubmit || busy) && s.btnDisabled]}
            onPress={handleGetStarted}
            disabled={!canSubmit || busy}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.primaryBtnText}>Get Started</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={s.fieldWrap}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

const AVATAR_SIZE = 96;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },

  // Header
  header: {
    flexDirection:     'row',
    alignItems:        'center',
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor:   colors.surface,
  },
  headerLeft:  { flex: 1 },
  headerTitle: {
    fontSize:   fontSize.sm,
    fontWeight: '600',
    color:      colors.textSecondary,
    textAlign:  'center',
  },
  signOutBtn:     { flex: 1, alignItems: 'flex-end' },
  signOutText:    { fontSize: fontSize.sm, color: colors.error, fontWeight: '600' },
  signOutTextDim: { opacity: 0.4 },

  // Scroll
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },

  heading: {
    fontSize:     fontSize.xl,
    fontWeight:   '700',
    color:        colors.text,
    marginTop:    spacing.xl,
    marginBottom: spacing.xs,
  },
  sub: {
    fontSize:     fontSize.md,
    color:        colors.textSecondary,
    marginBottom: spacing.xl,
  },

  // Avatar
  avatarPicker: {
    alignSelf:    'center',
    position:     'relative',
    marginBottom: spacing.xs,
  },
  avatarImg: {
    width:        AVATAR_SIZE,
    height:       AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarPlaceholder: {
    width:           AVATAR_SIZE,
    height:          AVATAR_SIZE,
    borderRadius:    AVATAR_SIZE / 2,
    backgroundColor: colors.surfaceAlt,
    borderWidth:     2,
    borderColor:     colors.border,
    borderStyle:     'dashed',
    alignItems:      'center',
    justifyContent:  'center',
  },
  avatarPlaceholderIcon: { fontSize: 32, color: colors.textMuted },
  avatarEditBadge: {
    position:        'absolute',
    bottom:          0,
    right:           0,
    width:           28,
    height:          28,
    borderRadius:    14,
    backgroundColor: colors.primary,
    alignItems:      'center',
    justifyContent:  'center',
    borderWidth:     2,
    borderColor:     colors.surface,
  },
  avatarEditIcon: { fontSize: 13 },
  avatarHint: {
    textAlign:    'center',
    fontSize:     fontSize.xs,
    color:        colors.textMuted,
    marginBottom: spacing.lg,
  },

  // Form
  form:       { gap: spacing.md, marginBottom: spacing.md },
  fieldWrap:  { gap: spacing.xs },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text },
  input: {
    height:            48,
    backgroundColor:   colors.surfaceAlt,
    borderRadius:      radius.md,
    paddingHorizontal: spacing.md,
    fontSize:          fontSize.md,
    color:             colors.text,
    borderWidth:       StyleSheet.hairlineWidth,
    borderColor:       colors.border,
  },

  // Location row
  locationRow:  { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  locationInput: { flex: 1 },
  locBtn: {
    height:            48,
    paddingHorizontal: spacing.md,
    borderRadius:      radius.md,
    borderWidth:       1,
    borderColor:       colors.primary,
    alignItems:        'center',
    justifyContent:    'center',
    minWidth:          70,
  },
  locBtnText: { fontSize: fontSize.sm, fontWeight: '600', color: colors.primary },

  errorText: {
    fontSize:     fontSize.sm,
    color:        colors.error,
    marginBottom: spacing.md,
    textAlign:    'center',
  },

  primaryBtn: {
    height:          52,
    backgroundColor: colors.primary,
    borderRadius:    radius.md,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    spacing.lg,
  },
  btnDisabled:    { opacity: 0.45 },
  primaryBtnText: { color: '#fff', fontSize: fontSize.md, fontWeight: '700' },
});
