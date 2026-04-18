import Link from "next/link";
import { AmbientPageBackground } from "@/components/layout/AmbientPageBackground";
import { APP_DISPLAY_NAME } from "@/lib/app-constants";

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
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-background px-4 py-12 text-foreground">
      <AmbientPageBackground />
      <div className="relative mx-auto w-full max-w-lg">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          {APP_DISPLAY_NAME}
        </p>
        <h1 className="mb-6 text-xl font-semibold">Room (stub)</h1>
        <p className="mb-2 text-sm text-muted">
          Player, queue, and sync UI will land here next.
        </p>
        <dl className="mt-8 space-y-4 rounded-xl border border-border bg-card p-4 text-sm shadow-sm">
          <div>
            <dt className="text-muted">Room name</dt>
            <dd className="mt-1 font-medium text-foreground">
              {roomName ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Room ID</dt>
            <dd className="mt-1 break-all font-mono text-xs text-muted">
              {roomId}
            </dd>
          </div>
        </dl>
        <Link
          href="/"
          className="mt-8 inline-block text-sm font-medium text-muted underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
