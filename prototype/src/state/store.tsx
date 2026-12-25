"use client";

/**
 * Prototip durum deposu. Tüm değişiklikler yalnızca bu tarayıcı sekmesinin belleğinde tutulur;
 * sayfa yenilenince örnek veriye döner. Sunucuya, veritabanına veya harici bir servise hiçbir şey
 * gönderilmez. Kapsam ve onay akışları gerçek bir yetkilendirme sağlamaz; yalnızca arayüzü gösterir.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { initialState, reducer, type Action, type State } from "./reducer";

interface StoreValue {
  state: State;
  dispatch: (a: Action) => void;
  nextId: (prefix: string) => string;
  /** O andaki durum. Açıldığı ekrandan çıkınca da basılabilen düğmeler içindir (bildirimdeki "Çevir" gibi). */
  current: () => State;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  }, [state]);
  const current = useCallback(() => latest.current, []);
  const nextId = useCallback((prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, []);
  const value = useMemo(() => ({ state, dispatch, nextId, current }), [state, nextId, current]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error("useStore, StoreProvider içinde kullanılmalı");
  return v;
}

// Bileşenlerin kullandığı türler; tanımları reducer.ts dosyasındadır.
export type { AcademicProfile, AccountCtx, Action, OrgSettings, State, YksGoal } from "./reducer";
