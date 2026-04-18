"use client";

import { AppIcon } from "@/components/icons/AppIcon";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAnonymousUser } from "@/components/client/AnonymousUserProvider";
import {
  getDisplayName,
  setDisplayName as persistDisplayName,
} from "@/lib/anonymous-user";

export function HeaderDisplayNameInput() {
  const { displayName, setDisplayName } = useAnonymousUser();
  const [justSaved, setJustSaved] = useState(false);
  const saveFlashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (saveFlashTimer.current) clearTimeout(saveFlashTimer.current);
    };
  }, []);

  const handleSave = useCallback(() => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast.error("Enter a name before saving.");
      return;
    }
    persistDisplayName(trimmed);
    setDisplayName(getDisplayName());
    toast.success("Name saved — you're good to go.");
    setJustSaved(true);
    if (saveFlashTimer.current) clearTimeout(saveFlashTimer.current);
    saveFlashTimer.current = setTimeout(() => {
      setJustSaved(false);
      saveFlashTimer.current = null;
    }, 1400);
  }, [displayName, setDisplayName]);

  return (
    <div className="mx-1 flex min-w-0 max-w-44 flex-1 items-center sm:mx-2 sm:max-w-60 md:max-w-68">
      <label htmlFor="header-display-name" className="sr-only">
        Your name
      </label>
      <div className="flex h-9 w-full min-w-0 items-stretch overflow-hidden rounded-lg border border-border bg-muted/25 shadow-sm ring-accent-blue/30 transition hover:border-border sm:h-10">
        <span
          className="inline-flex min-w-9 shrink-0 items-center justify-center self-stretch bg-slate-200 px-2 text-black transition sm:min-w-10 sm:px-2.5 dark:bg-zinc-600 dark:text-zinc-100"
          title="Display name"
        >
          <AppIcon
            icon="lucide:user"
            className="h-3.5 w-3.5 sm:h-4 sm:w-4"
            aria-hidden
          />
        </span>
        <input
          id="header-display-name"
          type="text"
          name="displayName"
          value={displayName}
          autoComplete="username"
          spellCheck={false}
          maxLength={40}
          placeholder="Your name"
          onChange={(e) => setDisplayName(e.target.value)}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleSave();
            }
          }}
          className="min-w-0 flex-1 border-0 bg-input-bg py-2 pl-2 pr-1 text-xs font-medium text-foreground shadow-none outline-none ring-0 placeholder:text-muted focus:ring-0 sm:py-2.5 sm:pl-2.5 sm:text-sm"
        />
        <button
          type="button"
          onClick={handleSave}
          title="Save name"
          tabIndex={-1}
          aria-label="Save name"
          className={`inline-flex min-w-9 shrink-0 items-center justify-center border-l border-foreground/10 px-2 transition sm:min-w-10 sm:px-2.5 ${
            justSaved
              ? "bg-emerald-600 text-white hover:bg-emerald-600"
              : "bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800"
          }`}
        >
          <AppIcon
            icon="lucide:check"
            className="h-3.5 w-3.5 sm:h-4 sm:w-4"
            aria-hidden
          />
        </button>
      </div>
    </div>
  );
}
