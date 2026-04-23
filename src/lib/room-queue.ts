export type RoomQueueEntry = {
  /** Firestore document id under `room-queue/{roomId}/items/{clipId}`. */
  clipId: string;
  videoId: string;
  /** Display name of whoever added this clip (header / anonymous profile). */
  addedByName: string;
};
