import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseFirestore } from "@/lib/firebase/client-app";

/**
 * One clip per document: `room-queue/{roomId}/items/{clipId}`.
 * `roomId` is always the URL room id; `clipId` is a client UUID (stable pattern, not addDoc).
 */
export const ROOM_QUEUE_COLLECTION = "room-queue";

export const ROOM_QUEUE_ITEMS_SUBCOLLECTION = "items";

export async function addRoomQueueEntry(params: {
  roomId: string;
  youtubeLink: string;
  userId: string;
  username: string;
}): Promise<string> {
  const db = getFirebaseFirestore();
  const clipId = crypto.randomUUID();
  const clipRef = doc(
    db,
    ROOM_QUEUE_COLLECTION,
    params.roomId,
    ROOM_QUEUE_ITEMS_SUBCOLLECTION,
    clipId,
  );
  await setDoc(clipRef, {
    addedAt: serverTimestamp(),
    userId: params.userId,
    username: params.username,
    youtubeLink: params.youtubeLink,
  });
  return clipId;
}
