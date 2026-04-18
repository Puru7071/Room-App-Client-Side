"use client";

import { useCallback, useMemo, useReducer } from "react";
import toast from "react-hot-toast";
import { useAnonymousUser } from "@/components/client/AnonymousUserProvider";
import { extractYouTubeVideoId } from "@/lib/youtube";
import type { RoomQueueEntry } from "@/lib/room-queue";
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
};

const initialState: RoomWatchState = {
  sessionStarted: false,
  nowPlaying: null,
  cues: [],
  past: [],
  videoUrl: "",
};

type RoomWatchAction =
  | { type: "SET_VIDEO_URL"; value: string }
  | { type: "ADD_VIDEO"; entry: RoomQueueEntry }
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
    case "ADD_VIDEO": {
      const { entry } = action;
      if (!state.sessionStarted) {
        return {
          ...state,
          sessionStarted: true,
          nowPlaying: entry,
          videoUrl: "",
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
        };
      }
      const [next, ...rest] = state.cues;
      return {
        ...state,
        nowPlaying: next,
        cues: rest,
        past: [...state.past, current],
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
        };
      }
      const { index } = action.payload;
      if (index < 0 || index >= state.cues.length) return state;
      if (!state.nowPlaying) return state;
      const skipped = [state.nowPlaying, ...state.cues.slice(0, index)];
      return {
        ...state,
        past: [...state.past, ...skipped],
        nowPlaying: state.cues[index]!,
        cues: state.cues.slice(index + 1),
      };
    }
    default:
      return state;
  }
}

export function RoomShell({ roomId, roomName }: RoomShellProps) {
  const [state, dispatch] = useReducer(roomWatchReducer, initialState);
  const { displayName } = useAnonymousUser();

  const phase = useMemo<"default" | "playing" | "stopped">(() => {
    if (!state.sessionStarted) return "default";
    if (state.nowPlaying) return "playing";
    return "stopped";
  }, [state.sessionStarted, state.nowPlaying]);

  const handleAddVideo = useCallback(() => {
    const trimmed = state.videoUrl.trim();
    if (!trimmed) return;
    const id = extractYouTubeVideoId(trimmed);
    if (!id) {
      toast.error("That doesn’t look like a valid YouTube link.");
      return;
    }
    const addedByName = displayName.trim() || "Anonymous";
    dispatch({
      type: "ADD_VIDEO",
      entry: { videoId: id, addedByName },
    });
  }, [state.videoUrl, displayName]);

  const handleCueEnded = useCallback(() => {
    dispatch({ type: "CUE_ENDED" });
  }, []);

  const handleQueueJump = useCallback(
    (payload: { zone: "past"; index: number } | { zone: "next"; index: number }) => {
      dispatch({ type: "JUMP_IN_QUEUE", payload });
    },
    [],
  );

  return (
    <>
      <RoomPageHeader
        roomId={roomId}
        roomName={roomName}
        videoUrl={state.videoUrl}
        onVideoUrlChange={(value) =>
          dispatch({ type: "SET_VIDEO_URL", value })
        }
        onAddVideo={handleAddVideo}
      />
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <RoomWatchLayout
          player={
            <RoomYouTubePlayer
              phase={phase}
              videoId={state.nowPlaying?.videoId ?? null}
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
    </>
  );
}
