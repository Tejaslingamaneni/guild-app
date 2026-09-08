import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { supabase } from '../../lib/supabase/client';
import GuildShield from '../../components/GuildShield';
import { colors, fontSize, radius, spacing } from '../../theme';
import { useGuestMode } from '../../contexts/GuestModeContext';

function formatAuthError(message: string | undefined): string {
  if (!message) return 'Sign in failed. Please try again.';
  if (message.toLowerCase().includes('rate limit') || message.toLowerCase().includes('over_email_send_rate_limit')) {
    return 'Too many attempts, please wait an hour or use a different email to test.';
  }
  return message;
}

interface Props {
  onGoSignUp: () => void;
}

export default function LoginScreen({ onGoSignUp }: Props) {
  const { enterGuestMode } = useGuestMode();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const passwordRef = useRef<TextInput>(null);

  async function handleSignIn() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    setLoading(false);
    if (authError) setError(formatAuthError(authError.message));
    // On success, onAuthStateChange fires and App gates to AppShell automatically
  }

  return (
    <SafeAreaView style={s.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo */}
          <View style={s.logoWrap}>
            <GuildShield size={64} />
            <Text style={s.appName}>Guild</Text>
          </View>

          <Text style={s.heading}>Welcome back</Text>
          <Text style={s.sub}>Sign in to continue your quests.</Text>

          {/* Fields */}
          <View style={s.form}>
            <Field label="Email">
              <TextInput
                style={s.input}
                placeholder="you@example.com"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </Field>

            <Field label="Password">
              <TextInput
                ref={passwordRef}
                style={s.input}
                placeholder="••••••••"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
              />
            </Field>
          </View>

          {/* Error */}
          {error && <Text style={s.errorText}>{error}</Text>}

          {/* Submit */}
          <TouchableOpacity
            style={[s.primaryBtn, loading && s.btnDisabled]}
            onPress={handleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.primaryBtnText}>Sign In</Text>
            }
          </TouchableOpacity>

          {/* Switch to sign-up */}
          <TouchableOpacity style={s.switchRow} onPress={onGoSignUp} activeOpacity={0.7}>
            <Text style={s.switchText}>
              Don't have an account?{'  '}
              <Text style={s.switchLink}>Create one</Text>
            </Text>
          </TouchableOpacity>

          {/* Skip login for UI testing */}
          <TouchableOpacity style={s.skipRow} onPress={enterGuestMode} activeOpacity={0.7}>
            <Text style={s.skipText}>Skip Login (test UI)</Text>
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

const s = StyleSheet.create({
  root:   { flex: 1, backgroundColor: colors.surface },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },

  logoWrap: { alignItems: 'center', marginTop: spacing.xxl, marginBottom: spacing.lg },
  appName:  { fontSize: fontSize.xxl, fontWeight: '800', color: colors.primary, marginTop: spacing.sm },

  heading: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  sub:     { fontSize: fontSize.md, color: colors.textSecondary, marginBottom: spacing.xl },

  form: { gap: spacing.md, marginBottom: spacing.md },

  fieldWrap: { gap: spacing.xs },
  fieldLabel:{ fontSize: fontSize.sm, fontWeight: '600', color: colors.text },
  input: {
    height:           48,
    backgroundColor:  colors.surfaceAlt,
    borderRadius:     radius.md,
    paddingHorizontal: spacing.md,
    fontSize:         fontSize.md,
    color:            colors.text,
    borderWidth:      StyleSheet.hairlineWidth,
    borderColor:      colors.border,
  },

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
  btnDisabled:     { opacity: 0.5 },
  primaryBtnText:  { color: '#fff', fontSize: fontSize.md, fontWeight: '700' },

  switchRow: { alignItems: 'center' },
  switchText:{ fontSize: fontSize.sm, color: colors.textSecondary },
  switchLink:{ color: colors.primary, fontWeight: '700' },

  skipRow:  { alignItems: 'center', marginTop: spacing.lg },
  skipText: { fontSize: fontSize.sm, color: colors.textMuted },
});
