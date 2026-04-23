import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";

/** Root collection for membership (per-room parent + per-user rows). */
export const ROOM_MEMBERS_COLLECTION = "room-members";

/** One document per user under `room-members/{roomId}/items/{userId}`. */
export const ROOM_MEMBERS_ITEMS_SUBCOLLECTION = "items";

export const OWNER_ADMIN_ROLE = "ownerAdmin";
export const MEMBER_ROLE = "member";

/**
 * Creates `rooms/{roomId}`, a `room-members/{roomId}` parent stub, and
 * `room-members/{roomId}/items/{creatorId}` for the owner (ownerAdmin).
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
    /** When true, the room is private; new rooms default to public. */
    private: false,
    createdAt: serverTimestamp(),
  });

  const membersRootRef = doc(db, ROOM_MEMBERS_COLLECTION, params.roomId);
  batch.set(
    membersRootRef,
    { roomId: params.roomId },
    { merge: true },
  );

  const ownerMemberRef = doc(
    db,
    ROOM_MEMBERS_COLLECTION,
    params.roomId,
    ROOM_MEMBERS_ITEMS_SUBCOLLECTION,
    params.creatorId,
  );
  batch.set(ownerMemberRef, {
    roomId: params.roomId,
    access: true,
    role: OWNER_ADMIN_ROLE,
    userID: params.creatorId,
    userName: params.creatorName,
  });

  await batch.commit();
}

export type RoomJoinCheckResult = "ok" | "not_found" | "private";

/**
 * Whether a client may enter the room from the home “join” flow.
 * Private rooms are blocked until a separate invite flow exists.
 */
export async function getRoomJoinCheck(roomId: string): Promise<RoomJoinCheckResult> {
  const db = getFirebaseFirestore();
  const snap = await getDoc(doc(db, "rooms", roomId));
  if (!snap.exists()) return "not_found";
  const data = snap.data();
  if (data.private === true) return "private";
  return "ok";
}

export async function updateRoomPrivate(params: {
  roomId: string;
  private: boolean;
}): Promise<void> {
  const db = getFirebaseFirestore();
  const roomRef = doc(db, "rooms", params.roomId);
  await updateDoc(roomRef, { private: params.private });
}

/**
 * Adds or replaces a member row when someone joins a room (default role `member`).
 * Path: `room-members/{roomId}/items/{userId}` — document id must match `userId`.
 */
export async function addRoomMemberDocument(params: {
  roomId: string;
  userId: string;
  userName: string;
  role?: typeof OWNER_ADMIN_ROLE | typeof MEMBER_ROLE;
}): Promise<void> {
  const db = getFirebaseFirestore();
  const memberRef = doc(
    db,
    ROOM_MEMBERS_COLLECTION,
    params.roomId,
    ROOM_MEMBERS_ITEMS_SUBCOLLECTION,
    params.userId,
  );
  await setDoc(memberRef, {
    roomId: params.roomId,
    access: true,
    role: params.role ?? MEMBER_ROLE,
    userID: params.userId,
    userName: params.userName,
  });
}

/**
 * Ensures this browser’s user has a member row (joiners only; creator is set at room create).
 */
export async function ensureRoomMemberForSession(params: {
  roomId: string;
  userId: string;
  userName: string;
  creatorId: string;
}): Promise<void> {
  if (!params.userId.trim()) return;
  if (params.userId === params.creatorId) return;
  const db = getFirebaseFirestore();
  const memberRef = doc(
    db,
    ROOM_MEMBERS_COLLECTION,
    params.roomId,
    ROOM_MEMBERS_ITEMS_SUBCOLLECTION,
    params.userId,
  );
  const snap = await getDoc(memberRef);
  if (snap.exists()) return;
  await addRoomMemberDocument({
    roomId: params.roomId,
    userId: params.userId,
    userName: params.userName,
    role: MEMBER_ROLE,
  });
}
