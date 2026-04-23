"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getRoomJoinCheck } from "@/lib/firebase/room-document";
import { parseRoomIdFromInput } from "@/lib/room-id";

export function JoinRoomForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const roomId = parseRoomIdFromInput(value);
    if (!roomId) {
      setError("Paste a valid room ID or a link that contains it.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const check = await getRoomJoinCheck(roomId);
      if (check === "not_found") {
        setError("No room exists with that ID.");
        return;
      }
      if (check === "private") {
        setError("This room is private. Invited join is not available yet.");
        return;
      }
      router.push(`/room/${roomId}`);
    } catch {
      setError("Could not verify the room. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      id="join-room"
      onSubmit={handleSubmit}
      className="flex w-full min-w-0 max-w-[min(100%,18.5rem)] flex-col gap-0 sm:max-w-[20rem]"
      noValidate
    >
      <div className="my-2 flex w-full items-stretch overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_40px_-15px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_40px_-15px_rgba(0,0,0,0.35)] sm:my-2.5">
        <label htmlFor="join-room-input" className="sr-only">
          Room ID or invite link
        </label>
        <input
          id="join-room-input"
          type="text"
          name="joinRoom"
          value={value}
          disabled={pending}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Room ID or link"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-none border-0 bg-transparent py-2.5 pl-3 pr-2 font-mono text-sm text-foreground outline-none ring-0 ring-offset-0 placeholder:font-sans placeholder:text-muted focus:border-0 focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none focus-visible:ring-0 sm:py-3 sm:pl-3.5 sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch rounded-r-2xl border-l border-white/15 bg-gradient-to-b from-violet-500 via-violet-600 to-purple-900 px-3 text-sm font-semibold tracking-tight text-white shadow-[0_10px_26px_-8px_rgba(139,92,246,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] outline-none ring-0 transition hover:brightness-110 active:brightness-95 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 sm:px-3.5 sm:text-[15px]"
        >
          {pending ? "Checking…" : "Join room"}
        </button>
      </div>
      <div className="flex min-h-[3.25rem] w-full max-w-[min(100%,18.5rem)] items-start justify-center sm:max-w-[20rem]">
        <p
          role={error ? "alert" : undefined}
          aria-hidden={!error}
          className={`w-full text-balance text-center text-xs leading-snug text-red-600 sm:text-sm dark:text-red-400 ${error ? "" : "opacity-0"}`}
        >
          {error ?? "\u00a0"}
        </p>
      </div>
    </form>
  );
}
