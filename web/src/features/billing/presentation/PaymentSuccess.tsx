import { formatDay, formatMnt, formatStamp } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Icon } from "@/shared/ui/icon";
import { toast } from "@/shared/ui/toaster";
import type { Invoice, Plan } from "../domain/billing";

/** "$ Payment Success": check ring, title, access badge, receipt card and the CTA. Premium styling is white. */
export function PaymentSuccess({ plan, invoice, paidAt, expiresAt, onDone }: { plan: Plan; invoice: Invoice; paidAt: Date; expiresAt: Date | null; onDone: () => void }) {
  const rows: [string, string][] = [
    ["Plan", `${plan.name} · ${plan.durationDays} days`],
    ["Amount", formatMnt(invoice.amountMnt)],
    ["Payment method", "QPay"],
    ["Date", formatStamp(paidAt)],
  ];
  const copy = async () => {
    await navigator.clipboard.writeText(invoice.paymentId).catch(() => undefined);
    toast("Transaction ID copied");
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col px-4">
      <div className="flex h-11 items-center justify-end pt-safe">
        <button type="button" aria-label="Close" onClick={onDone} className="grid size-11 place-items-center">
          <Icon name="close" size={24} />
        </button>
      </div>
      <div className="flex flex-1 flex-col items-center gap-6 pt-5 text-center">
        <div className="grid size-24 animate-[pop_500ms_var(--ease-spring-bouncy)_both] place-items-center rounded-full border-[1.5px] border-online/50 bg-online/12 text-online">
          <Icon name="check" size={44} />
        </div>
        <div className="animate-rise space-y-2 [animation-delay:120ms]">
          <h1 className="text-[24px] font-bold leading-[1.4]">Payment successful</h1>
          <p className="text-[14px] leading-[1.4] text-white/70">{plan.name} is now active. Enjoy unlimited access to all movies and shows.</p>
        </div>
        <span className="flex animate-rise items-center gap-1.5 rounded-full bg-white/12 px-3 py-[7px] text-[12px] font-semibold [animation-delay:180ms]">
          <Icon name="member" size={16} />
          {expiresAt ? `${plan.name} · until ${formatDay(expiresAt)}` : plan.name}
        </span>
        <dl className="w-full animate-rise divide-y divide-white/8 rounded-2xl bg-surface py-1 text-left [animation-delay:240ms]">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center gap-3 px-4 py-[13px] text-[13px] leading-[1.4]">
              <dt className="font-medium text-fg-3">{label}</dt>
              <dd className="min-w-0 flex-1 truncate text-right font-semibold">{value}</dd>
            </div>
          ))}
          <div className="flex items-center gap-3 py-[13px] pl-4 pr-3 text-[13px] leading-[1.4]">
            <dt className="font-medium text-fg-3">Transaction ID</dt>
            <dd className="min-w-0 flex-1 truncate text-right font-semibold">{invoice.paymentId}</dd>
            <button type="button" aria-label="Copy" onClick={() => void copy()} className="p-1">
              <Icon name="copy" size={16} />
            </button>
          </div>
        </dl>
      </div>
      <div className="pb-[calc(env(safe-area-inset-bottom)+16px)] pt-3">
        <Button block onClick={onDone}>
          Start watching
        </Button>
      </div>
    </div>
  );
}
