import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { CompanyId } from './database.types';

/** Which business the pages show: both together, or one (1 = A P Technovation, Panvel; 2 = A P Technologies, Mangaon). */
export type BusinessView = 'all' | CompanyId;

const KEY = 'business-view';

type Ctx = {
  view: BusinessView;
  setView: (v: BusinessView) => void;
  /** True when a row of this business should show in the current view. */
  shows: (companyId: CompanyId | null | undefined) => boolean;
};

const BusinessContext = createContext<Ctx>({ view: 'all', setView: () => {}, shows: () => true });

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<BusinessView>('all');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === '1' || v === '2') setViewState(Number(v) as CompanyId);
      })
      .catch(() => {});
  }, []);

  const setView = useCallback((v: BusinessView) => {
    setViewState(v);
    AsyncStorage.setItem(KEY, String(v)).catch(() => {});
  }, []);

  const value = useMemo<Ctx>(() => ({ view, setView, shows: (c) => view === 'all' || (c ?? 1) === view }), [view, setView]);
  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export const useBusiness = () => useContext(BusinessContext);
