"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ensureAnonymousUser, getDisplayName } from "@/lib/anonymous-user";

type AnonymousUserContextValue = {
  displayName: string;
  setDisplayName: (value: string) => void;
};

const AnonymousUserContext = createContext<AnonymousUserContextValue | null>(
  null,
);

export function AnonymousUserProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  /** `null` until we have read from `localStorage` (avoids persisting "" on first paint). */
  const [displayName, setDisplayNameState] = useState<string | null>(null);

  useEffect(() => {
    ensureAnonymousUser();
    setDisplayNameState(getDisplayName());
  }, []);

  const setDisplayName = useCallback((value: string) => {
    setDisplayNameState(value);
  }, []);

  return (
    <AnonymousUserContext.Provider
      value={{ displayName: displayName ?? "", setDisplayName }}
    >
      {children}
    </AnonymousUserContext.Provider>
  );
}

export function useAnonymousUser() {
  const ctx = useContext(AnonymousUserContext);
  if (!ctx) {
    throw new Error(
      "useAnonymousUser must be used within AnonymousUserProvider",
    );
  }
  return ctx;
}
