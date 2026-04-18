import { RoomShell } from "@/components/client/room/RoomShell";
import { AmbientPageBackground } from "@/components/layout/AmbientPageBackground";

type RoomPageProps = {
  params: Promise<{ roomId: string }>;
  searchParams: Promise<{ name?: string | string[] }>;
};

export default async function RoomPage({ params, searchParams }: RoomPageProps) {
  const { roomId } = await params;
  const sp = await searchParams;
  const rawName = sp.name;
  const roomName =
    typeof rawName === "string"
      ? rawName
      : Array.isArray(rawName)
        ? rawName[0]
        : undefined;

  return (
    <div className="fixed inset-0 z-0 flex flex-col overflow-hidden bg-background text-foreground">
      <AmbientPageBackground />
      <RoomShell roomId={roomId} roomName={roomName} />
    </div>
  );
}
