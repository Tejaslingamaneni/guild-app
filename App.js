import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AppShell from './src/navigation/AppShell';
import AuthNavigator from './src/screens/auth/AuthNavigator';
import ProfileSetupScreen from './src/screens/ProfileSetupScreen';
import { useAuth } from './src/hooks/useAuth';
import { GuestModeProvider, useGuestMode } from './src/contexts/GuestModeContext';
import { supabase } from './src/lib/supabase/client';

export default function App() {
  return (
    <GuestModeProvider>
      <AppGate />
    </GuestModeProvider>
  );
}

function AppGate() {
  const { session, loading } = useAuth();
  const { isGuest } = useGuestMode();

  const [profileChecked, setProfileChecked] = useState(false);
  const [needsSetup, setNeedsSetup]         = useState(false);

  useEffect(() => {
    if (!session?.user?.id) {
      setNeedsSetup(false);
      setProfileChecked(true);
      return;
    }

    setProfileChecked(false);

    async function checkProfile(userId) {
      const { data } = await supabase
        .from('profiles')
        .select('name, age')
        .eq('id', userId)
        .maybeSingle();

      const incomplete = !data || !data.name || !(data.age > 0);
      setNeedsSetup(incomplete);
      setProfileChecked(true);
    }

    checkProfile(session.user.id);
  }, [session?.user?.id]);

  if (loading || (session && !profileChecked)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
        <ActivityIndicator size="large" color="#2d7a4f" />
      </View>
    );
  }

  if (session && needsSetup) {
    return (
      <>
        <ProfileSetupScreen
          userId={session.user.id}
          onComplete={() => setNeedsSetup(false)}
        />
        <StatusBar style="auto" />
      </>
    );
  }

  return (
    <>
      {(session || isGuest) ? <AppShell /> : <AuthNavigator />}
      <StatusBar style="auto" />
    </>
  );
}
