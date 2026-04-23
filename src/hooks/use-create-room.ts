"use client";

import { useCallback, useState } from "react";
import { createRoomDocument } from "@/lib/firebase/room-document";
import { generateRoomId } from "@/lib/room-id";

export type CreateRoomResult =
  | { ok: true; roomId: string }
  | { ok: false; error: string };

/**
 * Creates `rooms/{roomId}`, `room-members/{roomId}`, and owner row at
 * `room-members/{roomId}/items/{creatorId}`,
 * then returns the room id for navigation.
 */
export function useCreateRoom() {
  const [pending, setPending] = useState(false);

  const createRoom = useCallback(
    async (
      roomName: string,
      creatorId: string,
      creatorName: string,
    ): Promise<CreateRoomResult> => {
      setPending(true);
      try {
        const roomId = generateRoomId();
        await createRoomDocument({
          roomId,
          roomName,
          creatorId,
          creatorName,
        });
        return { ok: true, roomId };
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Could not create the room.";
        return { ok: false, error: message };
      } finally {
        setPending(false);
      }
    },
    [],
  );

  return { createRoom, pending };
}
