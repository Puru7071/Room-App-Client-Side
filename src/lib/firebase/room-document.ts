import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";

/** Root collection for membership rows (matches Firestore console). */
export const ROOM_MEMBERS_COLLECTION = "room-members";

const OWNER_ADMIN_ROLE = "ownerAdmin";

/**
 * Creates `rooms/{roomId}` and a matching `room-members/{autoId}` row for the
 * creator (owner admin). Committed as one batch.
 * Requires Firestore rules to allow both writes (see `firestore.rules`).
 */
export async function createRoomDocument(params: {
  roomId: string;
  roomName: string;
  creatorId: string;
  creatorName: string;
}): Promise<void> {
  const db = getFirebaseFirestore();
  const batch = writeBatch(db);

  const roomRef = doc(db, "rooms", params.roomId);
  batch.set(roomRef, {
    creatorId: params.creatorId,
    creatorName: params.creatorName,
    roomName: params.roomName,
    createdAt: serverTimestamp(),
  });

  const memberRef = doc(collection(db, ROOM_MEMBERS_COLLECTION));
  batch.set(memberRef, {
    roomId: params.roomId,
    access: true,
    role: OWNER_ADMIN_ROLE,
    userID: params.creatorId,
    userName: params.creatorName,
  });

  await batch.commit();
}
