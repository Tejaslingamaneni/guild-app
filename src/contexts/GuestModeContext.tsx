import React, { createContext, useContext, useState } from 'react';

type GuestModeCtx = {
  isGuest: boolean;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
};

const GuestModeContext = createContext<GuestModeCtx>({
  isGuest: false,
  enterGuestMode: () => {},
  exitGuestMode: () => {},
});

export function GuestModeProvider({ children }: { children: React.ReactNode }) {
  const [isGuest, setIsGuest] = useState(false);
  return (
    <GuestModeContext.Provider
      value={{
        isGuest,
        enterGuestMode: () => setIsGuest(true),
        exitGuestMode:  () => setIsGuest(false),
      }}
    >
      {children}
    </GuestModeContext.Provider>
  );
}

export function useGuestMode() {
  return useContext(GuestModeContext);
}
