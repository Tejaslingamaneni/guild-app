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
import { colors, fontSize, radius, spacing } from '../../theme';

function formatAuthError(message: string | undefined): string {
  if (!message) return 'Sign up failed. Please try again.';
  if (message.toLowerCase().includes('rate limit') || message.toLowerCase().includes('over_email_send_rate_limit')) {
    return 'Too many attempts, please wait an hour or use a different email to test.';
  }
  return message;
}

interface Props {
  onGoLogin: () => void;
}

export default function SignUpScreen({ onGoLogin }: Props) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  const passwordRef = useRef<TextInput>(null);

  function validate(): string | null {
    if (!email.trim())         return 'Email is required.';
    if (!/\S+@\S+\.\S+/.test(email.trim())) return 'Enter a valid email address.';
    if (password.length < 8)   return 'Password must be at least 8 characters.';
    return null;
  }

  async function handleSignUp() {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (authError) {
      setError(formatAuthError(authError.message));
    }
    // onAuthStateChange in App.js fires automatically when session exists;
    // AppGate then checks for incomplete profile and routes to ProfileSetupScreen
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
          <Text style={s.heading}>Create account</Text>
          <Text style={s.sub}>Join a circle and start your quest streak.</Text>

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
                placeholder="8+ characters"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                returnKeyType="done"
                onSubmitEditing={handleSignUp}
              />
            </Field>
          </View>

          {error && <Text style={s.errorText}>{error}</Text>}

          <TouchableOpacity
            style={[s.primaryBtn, loading && s.btnDisabled]}
            onPress={handleSignUp}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.primaryBtnText}>Create Account</Text>
            }
          </TouchableOpacity>

          <TouchableOpacity style={s.switchRow} onPress={onGoLogin} activeOpacity={0.7}>
            <Text style={s.switchText}>
              Already have an account?{'  '}
              <Text style={s.switchLink}>Sign in</Text>
            </Text>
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

  heading: { fontSize: fontSize.xl, fontWeight: '700', color: colors.text, marginTop: spacing.xl, marginBottom: spacing.xs },
  sub:     { fontSize: fontSize.md, color: colors.textSecondary, marginBottom: spacing.xl },

  form:      { gap: spacing.md, marginBottom: spacing.md },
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
  btnDisabled:    { opacity: 0.5 },
  primaryBtnText: { color: '#fff', fontSize: fontSize.md, fontWeight: '700' },

  switchRow: { alignItems: 'center' },
  switchText:{ fontSize: fontSize.sm, color: colors.textSecondary },
  switchLink:{ color: colors.primary, fontWeight: '700' },
});
