"use client";

import { doc, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";

export type RoomDocumentSnapshot = {
  exists: boolean;
  creatorId: string;
  /** From `rooms/{roomId}.roomName` (same value creators pass via `?name=`). */
  roomName: string;
  /** True only when `private` is explicitly true (missing field = public). */
  isPrivate: boolean;
};

const empty: RoomDocumentSnapshot = {
  exists: false,
  creatorId: "",
  roomName: "",
  isPrivate: false,
};

/**
 * Live `rooms/{roomId}` fields: creator, visibility, and display name for joiners.
 */
export function useRoomDocument(roomId: string): RoomDocumentSnapshot | null {
  const [state, setState] = useState<RoomDocumentSnapshot | null>(null);

  useEffect(() => {
    const db = getFirebaseFirestore();
    const ref = doc(db, "rooms", roomId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setState(empty);
          return;
        }
        const d = snap.data();
        setState({
          exists: true,
          creatorId: typeof d.creatorId === "string" ? d.creatorId : "",
          roomName: typeof d.roomName === "string" ? d.roomName : "",
          isPrivate: d.private === true,
        });
      },
      () => {
        setState(empty);
      },
    );
    return () => unsub();
  }, [roomId]);

  return state;
}
