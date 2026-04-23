"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  ensureAnonymousUser,
  getAnonymousUserId,
  getDisplayName,
} from "@/lib/anonymous-user";

type AnonymousUserContextValue = {
  userId: string;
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
  const [userId, setUserId] = useState("");

  useEffect(() => {
    ensureAnonymousUser();
    setDisplayNameState(getDisplayName());
    setUserId(getAnonymousUserId());
  }, []);

  const setDisplayName = useCallback((value: string) => {
    setDisplayNameState(value);
  }, []);

  return (
    <AnonymousUserContext.Provider
      value={{
        userId,
        displayName: displayName ?? "",
        setDisplayName,
      }}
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
