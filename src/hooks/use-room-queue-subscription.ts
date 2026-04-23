"use client";

import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect } from "react";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";
import {
  ROOM_QUEUE_COLLECTION,
  ROOM_QUEUE_ITEMS_SUBCOLLECTION,
} from "@/lib/firebase/room-queue-document";
import type { RoomQueueEntry } from "@/lib/room-queue";
import { extractYouTubeVideoId } from "@/lib/youtube";

/**
 * Live ordered clips from `room-queue/{roomId}/items` (by `addedAt` ascending).
 */
export function useRoomQueueSubscription(
  roomId: string,
  onClips: (clips: RoomQueueEntry[]) => void,
): void {
  useEffect(() => {
    const db = getFirebaseFirestore();
    const itemsRef = collection(
      db,
      ROOM_QUEUE_COLLECTION,
      roomId,
      ROOM_QUEUE_ITEMS_SUBCOLLECTION,
    );
    const q = query(itemsRef, orderBy("addedAt", "asc"));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: RoomQueueEntry[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const link =
            typeof d.youtubeLink === "string" ? d.youtubeLink.trim() : "";
          const videoId = extractYouTubeVideoId(link);
          if (!videoId) return;
          const name =
            typeof d.username === "string" && d.username.trim().length > 0
              ? d.username.trim()
              : "Anonymous";
          list.push({
            clipId: docSnap.id,
            videoId,
            addedByName: name,
          });
        });
        onClips(list);
      },
      () => {
        onClips([]);
      },
    );

    return () => unsub();
  }, [roomId, onClips]);
}
