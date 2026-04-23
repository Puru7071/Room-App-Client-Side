"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { DEFAULT_ROOM_YOUTUBE_VIDEO_ID } from "@/lib/app-constants";
import { buildYouTubeEmbedSrc } from "@/lib/youtube";

const YouTube = dynamic(() => import("react-youtube"), { ssr: false });

type RoomYouTubePlayerProps = {
  /** No user session yet — looping default iframe */
  phase: "default" | "playing" | "stopped";
  defaultVideoId?: string;
  /** Current user video while `phase === "playing"` */
  videoId?: string | null;
  /** Firestore queue row id — with `playbackInstance`, forces remount when replaying the same YouTube id */
  clipId?: string | null;
  /** From room state; bumps when `nowPlaying` clip changes (including revisit from past). */
  playbackInstance?: number;
  onCueEnded: () => void;
};

const USER_OPTS = {
  height: "100%",
  width: "100%",
  playerVars: {
    autoplay: 1,
    mute: 0,
    rel: 0,
    modestbranding: 1,
    playsinline: 1,
  },
} as const;

export function RoomYouTubePlayer({
  phase,
  defaultVideoId = DEFAULT_ROOM_YOUTUBE_VIDEO_ID,
  videoId,
  clipId = null,
  playbackInstance = 0,
  onCueEnded,
}: RoomYouTubePlayerProps) {
  const defaultSrc = useMemo(
    () =>
      buildYouTubeEmbedSrc(defaultVideoId, {
        autoplay: true,
        mute: false,
        loop: true,
      }),
    [defaultVideoId],
  );

  if (phase === "default") {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black shadow-sm">
        <iframe
          title="Welcome video"
          src={defaultSrc}
          className="h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  if (phase === "stopped") {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center text-sm text-muted">
        <p className="font-medium text-foreground">Nothing playing</p>
        <p>Add another YouTube link from the bar above.</p>
      </div>
    );
  }

  if (!videoId) {
    return null;
  }

  const playerMountKey = `${videoId}:${clipId ?? ""}:${playbackInstance}`;

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl border border-border bg-black shadow-sm [&>div]:h-full [&>div]:w-full">
      <YouTube
        key={playerMountKey}
        videoId={videoId}
        title="Now playing"
        opts={USER_OPTS}
        className="h-full w-full"
        iframeClassName="h-full w-full rounded-none"
        onEnd={onCueEnded}
      />
    </div>
  );
}
