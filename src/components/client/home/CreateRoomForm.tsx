"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  ensureAnonymousUser,
  getAnonymousUserId,
  getDisplayName,
} from "@/lib/anonymous-user";
import { useCreateRoom } from "@/hooks/use-create-room";

export function CreateRoomForm() {
  const router = useRouter();
  const { createRoom, pending } = useCreateRoom();
  const [roomName, setRoomName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = roomName.trim();
    if (!trimmed) {
      setError("Enter a room name.");
      return;
    }
    setError(null);

    ensureAnonymousUser();
    const creatorId = getAnonymousUserId();
    const creatorName = getDisplayName().trim() || "Guest";

    if (!creatorId) {
      const msg =
        "Could not read your profile id. Check storage permissions and try again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    const result = await createRoom(trimmed, creatorId, creatorName);
    if (!result.ok) {
      setError(result.error);
      toast.error(result.error);
      return;
    }

    router.push(
      `/room/${result.roomId}?name=${encodeURIComponent(trimmed)}`,
    );
  }

  return (
    <form
      id="create-room"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex w-full min-w-0 max-w-[min(100%,18.5rem)] flex-col gap-0 sm:max-w-[20rem]"
      noValidate
    >
      <div className="my-2 flex w-full items-stretch overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_40px_-15px_rgba(15,23,42,0.14)] dark:shadow-[0_10px_40px_-15px_rgba(0,0,0,0.35)] sm:my-2.5">
        <label htmlFor="room-name-input" className="sr-only">
          Room name
        </label>
        <input
          id="room-name-input"
          type="text"
          name="roomName"
          value={roomName}
          onChange={(e) => {
            setRoomName(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Stand-up night"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-none border-0 bg-transparent py-2.5 pl-3 pr-2 text-sm text-foreground outline-none ring-0 ring-offset-0 placeholder:text-muted focus:border-0 focus:outline-none focus:ring-0 focus-visible:border-0 focus-visible:outline-none focus-visible:ring-0 sm:py-3 sm:pl-3.5 sm:text-[15px]"
        />
        <button
          type="submit"
          disabled={pending}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center self-stretch rounded-r-2xl border-l border-white/15 bg-gradient-to-b from-sky-500 via-blue-600 to-indigo-700 px-3 text-sm font-semibold tracking-tight text-white shadow-[0_10px_26px_-8px_rgba(37,99,235,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] outline-none ring-0 transition hover:brightness-110 active:brightness-95 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 enabled:cursor-pointer disabled:cursor-wait disabled:opacity-80 sm:px-3.5 sm:text-[15px]"
        >
          {pending ? "Creating…" : "Create room"}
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
