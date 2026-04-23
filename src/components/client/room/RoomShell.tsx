"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import { DEFAULT_ROOM_YOUTUBE_VIDEO_ID } from "@/lib/app-constants";
import toast from "react-hot-toast";
import { useAnonymousUser } from "@/components/client/AnonymousUserProvider";
import {
  ensureRoomMemberForSession,
  updateRoomPrivate,
} from "@/lib/firebase/room-document";
import { addRoomQueueEntry } from "@/lib/firebase/room-queue-document";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { useRoomDocument } from "@/hooks/use-room-document";
import { useRoomMembers } from "@/hooks/use-room-members";
import { useRoomQueueSubscription } from "@/hooks/use-room-queue-subscription";
import type { RoomQueueEntry } from "@/lib/room-queue";
import { RoomAmbientBackdrop } from "./RoomAmbientBackdrop";
import { RoomPageHeader } from "./RoomPageHeader";
import { RoomQueuePanel } from "./RoomQueuePanel";
import { RoomWatchLayout } from "./RoomWatchLayout";
import { RoomYouTubePlayer } from "./RoomYouTubePlayer";

type RoomShellProps = {
  roomId: string;
  roomName?: string | null;
};

type RoomWatchState = {
  sessionStarted: boolean;
  nowPlaying: RoomQueueEntry | null;
  cues: RoomQueueEntry[];
  past: RoomQueueEntry[];
  videoUrl: string;
  /**
   * Increments when `nowPlaying.clipId` changes so the player remounts for
   * the same YouTube id (re-queue) or when jumping back to a past clip.
   */
  playbackInstance: number;
};

const initialState: RoomWatchState = {
  sessionStarted: false,
  nowPlaying: null,
  cues: [],
  past: [],
  videoUrl: "",
  playbackInstance: 0,
};

function nextPlaybackInstance(
  prev: RoomWatchState,
  nextNowPlaying: RoomQueueEntry | null,
): number {
  const a = prev.nowPlaying?.clipId ?? null;
  const b = nextNowPlaying?.clipId ?? null;
  if (a === b) return prev.playbackInstance;
  return prev.playbackInstance + 1;
}

function hasClipId(state: RoomWatchState, clipId: string): boolean {
  if (state.nowPlaying?.clipId === clipId) return true;
  if (state.past.some((e) => e.clipId === clipId)) return true;
  if (state.cues.some((e) => e.clipId === clipId)) return true;
  return false;
}

type RoomWatchAction =
  | { type: "SET_VIDEO_URL"; value: string }
  | { type: "ADD_VIDEO"; entry: RoomQueueEntry }
  | { type: "SYNC_REMOTE_QUEUE"; clips: RoomQueueEntry[] }
  | { type: "CUE_ENDED" }
  | {
      type: "JUMP_IN_QUEUE";
      payload: { zone: "past"; index: number } | { zone: "next"; index: number };
    };

function roomWatchReducer(
  state: RoomWatchState,
  action: RoomWatchAction,
): RoomWatchState {
  switch (action.type) {
    case "SET_VIDEO_URL":
      return { ...state, videoUrl: action.value };
    case "SYNC_REMOTE_QUEUE": {
      const remote = action.clips;
      if (remote.length === 0) return state;

      const known = new Set<string>();
      state.past.forEach((e) => known.add(e.clipId));
      state.cues.forEach((e) => known.add(e.clipId));
      if (state.nowPlaying) known.add(state.nowPlaying.clipId);

      if (!state.sessionStarted) {
        const nowPlaying = remote[0]!;
        return {
          ...state,
          sessionStarted: true,
          nowPlaying,
          cues: remote.slice(1),
          videoUrl: state.videoUrl,
          playbackInstance: nextPlaybackInstance(state, nowPlaying),
        };
      }

      const toAppend = remote.filter((e) => !known.has(e.clipId));
      if (toAppend.length === 0) return state;
      return { ...state, cues: [...state.cues, ...toAppend] };
    }
    case "ADD_VIDEO": {
      const { entry } = action;
      if (hasClipId(state, entry.clipId)) return state;
      if (!state.sessionStarted) {
        return {
          ...state,
          sessionStarted: true,
          nowPlaying: entry,
          videoUrl: "",
          playbackInstance: nextPlaybackInstance(state, entry),
        };
      }
      if (state.nowPlaying) {
        return {
          ...state,
          cues: [...state.cues, entry],
          videoUrl: "",
        };
      }
      return {
        ...state,
        nowPlaying: entry,
        videoUrl: "",
        playbackInstance: nextPlaybackInstance(state, entry),
      };
    }
    case "CUE_ENDED": {
      const current = state.nowPlaying;
      if (!current) return state;
      if (state.cues.length === 0) {
        return {
          ...state,
          nowPlaying: null,
          past: [...state.past, current],
          playbackInstance: nextPlaybackInstance(state, null),
        };
      }
      const [next, ...rest] = state.cues;
      return {
        ...state,
        nowPlaying: next,
        cues: rest,
        past: [...state.past, current],
        playbackInstance: nextPlaybackInstance(state, next),
      };
    }
    case "JUMP_IN_QUEUE": {
      if (action.payload.zone === "past") {
        const { index } = action.payload;
        if (index < 0 || index >= state.past.length) return state;
        const head = state.past.slice(0, index);
        const target = state.past[index]!;
        const tailFromPast = state.past.slice(index + 1);
        const cuesRebuild = [
          ...tailFromPast,
          ...(state.nowPlaying ? [state.nowPlaying] : []),
          ...state.cues,
        ];
        return {
          ...state,
          past: head,
          nowPlaying: target,
          cues: cuesRebuild,
          playbackInstance: nextPlaybackInstance(state, target),
        };
      }
      const { index } = action.payload;
      if (index < 0 || index >= state.cues.length) return state;
      if (!state.nowPlaying) return state;
      const skipped = [state.nowPlaying, ...state.cues.slice(0, index)];
      const jumpNext = state.cues[index]!;
      return {
        ...state,
        past: [...state.past, ...skipped],
        nowPlaying: jumpNext,
        cues: state.cues.slice(index + 1),
        playbackInstance: nextPlaybackInstance(state, jumpNext),
      };
    }
    default:
      return state;
  }
}

export function RoomShell({ roomId, roomName }: RoomShellProps) {
  const [state, dispatch] = useReducer(roomWatchReducer, initialState);
  const { displayName, userId } = useAnonymousUser();
  const roomDoc = useRoomDocument(roomId);
  const roomMembers = useRoomMembers(roomId);
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;

  const onRemoteClips = useCallback((clips: RoomQueueEntry[]) => {
    dispatchRef.current({ type: "SYNC_REMOTE_QUEUE", clips });
  }, []);

  useRoomQueueSubscription(roomId, onRemoteClips);

  useEffect(() => {
    if (!roomDoc?.exists || !userId.trim() || !roomDoc.creatorId) return;
    const name = displayName.trim() || "Anonymous";
    void ensureRoomMemberForSession({
      roomId,
      userId: userId.trim(),
      userName: name,
      creatorId: roomDoc.creatorId,
    }).catch(() => {
      /* non-fatal: roster may still show others */
    });
  }, [roomId, roomDoc?.exists, roomDoc?.creatorId, userId, displayName]);

  const phase = useMemo<"default" | "playing" | "stopped">(() => {
    if (!state.sessionStarted) return "default";
    if (state.nowPlaying) return "playing";
    return "stopped";
  }, [state.sessionStarted, state.nowPlaying]);

  const ambientVideoId = useMemo(() => {
    if (!state.sessionStarted) return DEFAULT_ROOM_YOUTUBE_VIDEO_ID;
    if (state.nowPlaying?.videoId) return state.nowPlaying.videoId;
    const last = state.past[state.past.length - 1];
    return last?.videoId ?? null;
  }, [state.sessionStarted, state.nowPlaying, state.past]);

  const handleAddVideo = useCallback(async () => {
    const trimmed = state.videoUrl.trim();
    if (!trimmed) return;
    const id = extractYouTubeVideoId(trimmed);
    if (!id) {
      toast.error("That doesn’t look like a valid YouTube link.");
      return;
    }
    const addedByName = displayName.trim() || "Anonymous";
    const queueUserId = userId.trim() || "unknown";
    try {
      const clipId = await addRoomQueueEntry({
        roomId,
        youtubeLink: trimmed,
        userId: queueUserId,
        username: addedByName,
      });
      dispatch({
        type: "ADD_VIDEO",
        entry: { clipId, videoId: id, addedByName },
      });
    } catch {
      toast.error("Could not save this clip to the room queue.");
    }
  }, [state.videoUrl, displayName, roomId, userId]);

  const handleCueEnded = useCallback(() => {
    dispatch({ type: "CUE_ENDED" });
  }, []);

  const handleQueueJump = useCallback(
    (payload: { zone: "past"; index: number } | { zone: "next"; index: number }) => {
      dispatch({ type: "JUMP_IN_QUEUE", payload });
    },
    [],
  );

  const handleRoomPrivateChange = useCallback(
    async (next: boolean) => {
      try {
        await updateRoomPrivate({ roomId, private: next });
      } catch {
        toast.error("Could not update room visibility.");
      }
    },
    [roomId],
  );

  const roomPrivateToggle =
    roomDoc?.exists &&
    userId.length > 0 &&
    roomDoc.creatorId === userId
      ? {
          isPrivate: roomDoc.isPrivate,
          disabled: false,
          onChange: handleRoomPrivateChange,
        }
      : undefined;

  /** Creators get `?name=`; joiners only have `/room/{id}` — fall back to Firestore `roomName`. */
  const resolvedHeaderRoomName = useMemo(() => {
    const fromUrl = roomName?.trim();
    if (fromUrl) return fromUrl;
    if (roomDoc?.exists) {
      const fromDoc = roomDoc.roomName.trim();
      if (fromDoc) return fromDoc;
    }
    return null;
  }, [roomName, roomDoc?.exists, roomDoc?.roomName]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden text-foreground">
      <RoomAmbientBackdrop videoId={ambientVideoId} />
      <RoomPageHeader
        roomId={roomId}
        roomName={resolvedHeaderRoomName}
        videoUrl={state.videoUrl}
        onVideoUrlChange={(value) =>
          dispatch({ type: "SET_VIDEO_URL", value })
        }
        onAddVideo={handleAddVideo}
        roomPrivateToggle={roomPrivateToggle}
        roomMembers={roomMembers}
      />
      <main className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
        <RoomWatchLayout
          player={
            <RoomYouTubePlayer
              phase={phase}
              videoId={state.nowPlaying?.videoId ?? null}
              clipId={state.nowPlaying?.clipId ?? null}
              playbackInstance={state.playbackInstance}
              onCueEnded={handleCueEnded}
            />
          }
          queue={
            <RoomQueuePanel
              past={state.past}
              nowPlaying={state.nowPlaying}
              cues={state.cues}
              sessionStarted={state.sessionStarted}
              phase={phase}
              onJump={handleQueueJump}
              className="min-h-0"
            />
          }
        />
      </main>
    </div>
  );
}
