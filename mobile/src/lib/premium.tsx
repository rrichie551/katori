import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { configurePurchases, getAppUserId, hasPremium } from './purchases';

interface PremiumCtx {
  premium: boolean;
  appUserId: string;
  refresh: () => Promise<void>;
  setPremium: (v: boolean) => void;
}

const Ctx = createContext<PremiumCtx>({
  premium: false,
  appUserId: 'anonymous',
  refresh: async () => {},
  setPremium: () => {},
});

export function PremiumProvider({ children, initial = false }: { children: React.ReactNode; initial?: boolean }) {
  const [premium, setPremium] = useState(initial);
  const [appUserId, setId] = useState('anonymous');

  const refresh = useCallback(async () => {
    try {
      configurePurchases();
      const [id, p] = await Promise.all([getAppUserId(), hasPremium()]);
      setId(id);
      setPremium(p);
    } catch {
      // Offline or store unavailable: keep the last known state.
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ premium, appUserId, refresh, setPremium }), [premium, appUserId, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePremium = () => useContext(Ctx);
