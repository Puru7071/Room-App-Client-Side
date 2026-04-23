"use client";

import { collection, onSnapshot } from "firebase/firestore";
import { useEffect, useState } from "react";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";
import {
  MEMBER_ROLE,
  ROOM_MEMBERS_COLLECTION,
  ROOM_MEMBERS_ITEMS_SUBCOLLECTION,
  OWNER_ADMIN_ROLE,
} from "@/lib/firebase/room-document";

export type RoomMemberRow = {
  userId: string;
  userName: string;
  role: typeof OWNER_ADMIN_ROLE | typeof MEMBER_ROLE;
};

/**
 * Live roster from `room-members/{roomId}/items`.
 */
export function useRoomMembers(roomId: string): RoomMemberRow[] {
  const [members, setMembers] = useState<RoomMemberRow[]>([]);

  useEffect(() => {
    const db = getFirebaseFirestore();
    const ref = collection(
      db,
      ROOM_MEMBERS_COLLECTION,
      roomId,
      ROOM_MEMBERS_ITEMS_SUBCOLLECTION,
    );
    const unsub = onSnapshot(ref, (snap) => {
      const rows: RoomMemberRow[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const uid =
          typeof d.userID === "string" && d.userID.length > 0
            ? d.userID
            : docSnap.id;
        const uname =
          typeof d.userName === "string" && d.userName.trim().length > 0
            ? d.userName.trim()
            : "Anonymous";
        const role =
          d.role === OWNER_ADMIN_ROLE ? OWNER_ADMIN_ROLE : MEMBER_ROLE;
        rows.push({ userId: uid, userName: uname, role });
      });
      rows.sort((a, b) => {
        if (a.role === OWNER_ADMIN_ROLE && b.role !== OWNER_ADMIN_ROLE)
          return -1;
        if (b.role === OWNER_ADMIN_ROLE && a.role !== OWNER_ADMIN_ROLE)
          return 1;
        return a.userName.localeCompare(b.userName, undefined, {
          sensitivity: "base",
        });
      });
      setMembers(rows);
    });

    return () => unsub();
  }, [roomId]);

  return members;
}
