import { useState } from "react";
import { session, useSession } from "@/features/session";
import { formatLastActive } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { SectionLabel } from "@/shared/ui/controls";
import { DeviceTile, NoteBox, StatusHeader } from "./status";

/** "B New Device": the account is watching on another device. Taking over signs it out; "Гарах" leaves this one. */
export function DeviceConflictPage() {
  const state = useSession();
  const [busy, setBusy] = useState<"takeOver" | "signOut" | null>(null);
  if (state.kind !== "deviceConflict") return <main className="min-h-dvh bg-black" />;
  const run = async (which: "takeOver" | "signOut") => {
    if (busy) return;
    setBusy(which);
    try {
      await (which === "takeOver" ? session.takeOver() : session.signOut());
    } finally {
      setBusy(null);
    }
  };
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-24">
      <div className="flex-1 animate-rise space-y-6">
        <StatusHeader
          icon="shieldWarning"
          tone="white"
          title="Өөр төхөөрөмж дээр нэвтэрсэн байна"
          body="Таны бүртгэл одоогоор өөр төхөөрөмж дээр идэвхтэй байна. BI Box-ийг нэг удаад зөвхөн нэг төхөөрөмж дээр үзэх боломжтой."
        />
        <SectionLabel>Одоо нэвтэрсэн төхөөрөмж</SectionLabel>
        <DeviceTile device={state.holder} badge="Идэвхтэй" tone="online" detail={`Сүүлд идэвхтэй: ${formatLastActive(state.holder.lastActiveAt)}`} />
        <NoteBox icon="info" tone="white">
          Энэ төхөөрөмж дээр үзвэл нөгөө төхөөрөмжөөс автоматаар гарна.
        </NoteBox>
      </div>
      <div className="mt-8 space-y-3">
        <Button block loading={busy === "takeOver"} disabled={!!busy} onClick={() => void run("takeOver")}>
          Энэ төхөөрөмж дээр үзэх
        </Button>
        <Button block variant="outline" loading={busy === "signOut"} disabled={!!busy} onClick={() => void run("signOut")}>
          Гарах
        </Button>
      </div>
    </main>
  );
}
