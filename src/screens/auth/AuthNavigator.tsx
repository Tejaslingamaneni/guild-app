import React, { useState } from 'react';
import LoginScreen from './LoginScreen';
import SignUpScreen from './SignUpScreen';

type Screen = 'login' | 'signup';

export default function AuthNavigator() {
  const [screen, setScreen] = useState<Screen>('login');

  return screen === 'login'
    ? <LoginScreen onGoSignUp={() => setScreen('signup')} />
    : <SignUpScreen onGoLogin={() => setScreen('login')} />;
}
