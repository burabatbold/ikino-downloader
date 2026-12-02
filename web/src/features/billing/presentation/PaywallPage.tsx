import { useEffect, useRef, useState } from "react";
import { CinematicBackdrop } from "@/features/auth";
import { session, useSession } from "@/features/session";
import { errorMessage } from "@/shared/lib/errors";
import { cn } from "@/shared/lib/cn";
import { formatMnt } from "@/shared/lib/format";
import { Wordmark } from "@/shared/ui/brand";
import { Button } from "@/shared/ui/button";
import { NavBar, useBack } from "@/shared/ui/controls";
import { ErrorView } from "@/shared/ui/EmptyState";
import { Icon, type IconName } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/toaster";
import { checkPayment, createInvoice, usePlans } from "../application/queries";
import { planValues, qrSource, type BankApp, type Invoice, type Plan, type PlanValue, type PurchaseStage } from "../domain/billing";
import { PaymentSuccess } from "./PaymentSuccess";

const POLL_MS = 3000;

/**
 * Plans, then the QPay invoice (QR and bank apps) polled until the server confirms, then the receipt
 * (paywall_screen.dart). Red marks paying only: the selected plan and the pay button.
 */
export function PaywallPage() {
  const [stage, setStage] = useState<PurchaseStage>({ kind: "choosing" });
  const back = useBack();
  const state = useSession();
  return (
    <div className="min-h-dvh bg-black">
      {stage.kind === "choosing" ? (
        <Choose onInvoice={(plan, invoice) => setStage({ kind: "paying", plan, invoice })} onBack={back} />
      ) : stage.kind === "paying" ? (
        <Paying
          key={stage.invoice.paymentId}
          plan={stage.plan}
          invoice={stage.invoice}
          onBack={() => setStage({ kind: "choosing" })}
          onPaid={() => setStage({ kind: "paid", plan: stage.plan, invoice: stage.invoice, paidAt: new Date() })}
        />
      ) : (
        <PaymentSuccess
          plan={stage.plan}
          invoice={stage.invoice}
          paidAt={stage.paidAt}
          expiresAt={state.kind === "signedIn" ? (state.subscription?.currentPeriodEnd ?? null) : null}
          onDone={back}
        />
      )}
    </div>
  );
}

const STEPS = ["Plan", "Payment", "Activate"] as const;

/** Where the purchase is: done steps get a white check, the current one a white ring. */
function Steps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol aria-label="Steps" className="flex items-center gap-2 px-4 pb-2 md:px-0">
      {STEPS.map((label, i) => (
        <li key={label} aria-current={i === current ? "step" : undefined} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full border-[1.5px] text-[12px] font-bold transition-colors duration-300",
              i < current ? "border-white bg-white text-black" : i === current ? "border-white text-white" : "border-white/20 text-white/35",
            )}
          >
            {i < current ? <Icon name="check" size={14} /> : i + 1}
          </span>
          <span className={cn("text-[13px] font-semibold", i === current ? "text-white" : i < current ? "text-white/70" : "text-white/35")}>{label}</span>
          {i < STEPS.length - 1 ? <span aria-hidden className={cn("h-px w-5 md:w-8", i < current ? "bg-white/60" : "bg-white/15")} /> : null}
        </li>
      ))}
    </ol>
  );
}

const perks: readonly [IconName, string][] = [
  ["film", "Unlimited movies and shows"],
  ["sparkle", "Watch new episodes as they drop"],
  ["monitor", "Watch on any device"],
];

function Choose({ onInvoice, onBack }: { onInvoice: (p: Plan, i: Invoice) => void; onBack: () => void }) {
  const plans = usePlans();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const list = plans.data;
  const values = list ? planValues(list) : null;
  // The best value is the default pick, like the store's own paywalls.
  const fallback = list?.find((p) => values?.get(p.id)?.best) ?? list?.[0];
  const selected = list?.find((p) => p.id === selectedId) ?? fallback;

  const create = async () => {
    if (!selected || creating) return;
    setCreating(true);
    try {
      onInvoice(selected, await createInvoice(selected.id));
    } catch (e) {
      toast(e instanceof Error && "reason" in e ? errorMessage(e) : "Failed to create invoice.", { error: true });
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1120px] flex-col md:px-(--gutter)">
      <NavBar title="Subscribe" large onBack={onBack} />
      <Steps current={0} />
      {plans.isError ? (
        <ErrorView className="pt-20" error={plans.error} onRetry={() => void plans.refetch()} />
      ) : (
        <div className="flex flex-1 flex-col gap-7 pb-[calc(env(safe-area-inset-bottom)+176px)] pt-3 md:grid md:grid-cols-[1fr_1fr] md:items-stretch md:gap-12 md:pb-16 md:pt-6">
          <section className="relative order-2 mx-4 min-h-[260px] animate-rise overflow-hidden rounded-3xl border border-white/10 md:order-none md:mx-0 md:min-h-[540px]">
            <CinematicBackdrop contained />
            <div className="relative flex h-full min-h-[260px] flex-col justify-end gap-4 p-6 md:p-10">
              <Wordmark size={40} tracking={1.2} />
              <h2 className="text-balance text-[24px] font-bold leading-[1.25] md:text-[34px]">All movies and shows with one plan</h2>
              <ul className="space-y-2.5">
                {perks.map(([icon, text]) => (
                  <li key={text} className="flex items-center gap-3 text-[14px] font-medium text-white/85 md:text-[15px]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/12 backdrop-blur-md">
                      <Icon name={icon} size={16} />
                    </span>
                    {text}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* The plans lead: first on phones, and at the top of their column beside the artwork on wide screens. */}
          <section className="order-1 flex flex-col px-4 md:order-none md:px-0">
            <h2 className="animate-rise text-[20px] font-bold [animation-delay:60ms] md:text-[24px]">Choose a plan</h2>
            <div role="radiogroup" aria-label="Choose a plan" className="mt-5 space-y-3.5">
              {!list || !values
                ? [0, 1].map((i) => <Skeleton key={i} className="h-[88px] rounded-2xl" />)
                : list.length === 0
                  ? <p className="text-body-m text-fg-2">No plans available.</p>
                  : list.map((p, i) => (
                      <div key={p.id} className="animate-rise" style={{ animationDelay: `${100 + 60 * Math.min(i, 6)}ms` }}>
                        <PlanCard plan={p} value={values.get(p.id)!} selected={p.id === selected?.id} onSelect={() => setSelectedId(p.id)} />
                      </div>
                    ))}
            </div>
            {/* Phones: a floating footer above the content, so the total and the pay button are always in reach. */}
            <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 rounded-[22px] border border-white/12 bg-[#141416]/85 p-3.5 shadow-[0_16px_48px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-[rise_420ms_var(--ease-out)_200ms_both] space-y-2.5 md:static md:z-auto md:mt-8 md:animate-none md:space-y-3 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] font-medium text-white/60">Total</span>
                <span className="text-[22px] font-bold tabular-nums">{selected ? formatMnt(selected.priceMnt) : "—"}</span>
              </div>
              <Button variant="pay" block loading={creating} disabled={!selected} onClick={() => void create()}>
                Pay
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-white/45">
                <Icon name="lock" size={12} />
                Secure payment via QPay and all bank apps
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

/** A plan: name and length with the per-day price, the price and saving on the right. Selected is brand red. */
function PlanCard({ plan, value, selected, onSelect }: { plan: Plan; value: PlanValue; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${plan.name}, ${formatMnt(plan.priceMnt)}`}
      onClick={onSelect}
      className={cn(
        "relative flex min-h-[88px] w-full items-center gap-4 rounded-2xl border-[1.5px] px-4 py-4 text-left transition-[border-color,background-color,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.99] md:px-5",
        selected ? "border-brand bg-brand/[0.07]" : "border-white/10 bg-surface hover:border-white/25 hover:bg-[#222225]",
      )}
    >
      {value.best ? (
        <span className="absolute -top-2.5 left-4 rounded-full bg-white px-2.5 py-[3px] text-[11px] font-bold leading-none text-black md:left-5">Best value</span>
      ) : null}
      <span className={cn("grid size-[22px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors duration-200", selected ? "border-brand bg-brand" : "border-white/30")}>
        <Icon name="check" size={13} className={cn("transition-[scale,opacity] duration-200 ease-[var(--ease-spring-bouncy)]", selected ? "scale-100 opacity-100" : "scale-50 opacity-0")} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-bold">{plan.name}</span>
        <span className="block text-[13px] text-white/55">
          {plan.durationDays} days · {formatMnt(value.perDayMnt)}/day
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[20px] font-bold tabular-nums md:text-[22px]">{formatMnt(plan.priceMnt)}</span>
        {value.savingPct > 0 ? <span className="block text-[12px] font-semibold text-white/70">Save {value.savingPct}%</span> : null}
      </span>
    </button>
  );
}

const howTo = ["Open your bank app", "Scan the QR code, or choose your bank below", "Your plan activates as soon as the payment is received"] as const;

function Paying({ plan, invoice, onBack, onPaid }: { plan: Plan; invoice: Invoice; onBack: () => void; onPaid: () => void }) {
  const [manual, setManual] = useState(false);
  const checking = useRef(false);
  const done = useRef(false);

  const check = async (byHand = false) => {
    if (checking.current || done.current) return;
    checking.current = true;
    if (byHand) setManual(true);
    try {
      const status = await checkPayment(invoice.paymentId);
      if (status === "paid") {
        done.current = true;
        await session.refreshMembership();
        onPaid();
      } else if (byHand) toast("Payment not received yet.");
    } catch (e) {
      if (byHand) toast(errorMessage(e), { error: true });
    } finally {
      checking.current = false;
      if (byHand) setManual(false);
    }
  };
  const checkRef = useRef(check);
  checkRef.current = check;

  // Poll every 3s while the tab is visible; back from a bank app, check at once.
  useEffect(() => {
    const id = window.setInterval(() => document.visibilityState === "visible" && void checkRef.current(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void checkRef.current();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const qr = qrSource(invoice.qrImageBase64);
  return (
    <div className="mx-auto flex min-h-dvh max-w-[1120px] flex-col md:px-(--gutter)">
      <NavBar title="Payment" large onBack={onBack} />
      <Steps current={1} />
      {/* Phones pay in a bank app on the same phone, so the banks come first there; wide screens lead with the QR. */}
      <div className="flex flex-1 flex-col gap-5 px-4 pb-[calc(env(safe-area-inset-bottom)+100px)] pt-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:items-start md:gap-12 md:px-0 md:pb-16 md:pt-6">
        <div className="contents md:flex md:flex-col md:gap-5">
          <section aria-live="polite" className="order-1 flex animate-rise items-center gap-3.5 rounded-2xl border border-white/10 bg-surface p-4">
            <span className="relative grid size-10 shrink-0 place-items-center">
              <span className="absolute inset-0 animate-pulse-soft rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white" />
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-bold">Waiting for payment</p>
              <p className="text-[13px] text-white/55">Your plan will activate automatically once paid.</p>
            </div>
          </section>

          <section className="order-4 animate-rise space-y-3 rounded-2xl border border-white/10 bg-surface p-4 [animation-delay:60ms] md:p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10">
                <Icon name="member" size={24} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[16px] font-bold">{plan.name}</p>
                <p className="truncate text-[13px] text-white/55">{plan.durationDays} days · all movies and shows</p>
              </div>
            </div>
            <div className="h-px bg-white/8" />
            <div className="flex items-baseline justify-between">
              <span className="text-[14px] font-medium text-white/60">Нийт төлөх</span>
              <span className="text-[22px] font-bold tabular-nums">{formatMnt(invoice.amountMnt)}</span>
            </div>
          </section>

          <ol className="order-5 animate-rise space-y-3 px-1 [animation-delay:100ms]">
            {howTo.map((text, i) => (
              <li key={text} className="flex items-start gap-3 text-[14px] text-white/75">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-white/20 text-[12px] font-bold text-white">{i + 1}</span>
                <span className="pt-0.5">{text}</span>
              </li>
            ))}
          </ol>

          <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-30 rounded-[22px] border border-white/12 bg-[#141416]/85 p-3.5 shadow-[0_16px_48px_rgba(0,0,0,0.6)] backdrop-blur-2xl animate-[rise_420ms_var(--ease-out)_200ms_both] md:static md:z-auto md:mt-1 md:animate-none md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none">
            <Button block loading={manual} onClick={() => void check(true)}>
              <Icon name="refresh" size={20} />
              Check payment
            </Button>
          </div>
        </div>

        <div className="contents md:flex md:flex-col md:gap-6">
          <section className="order-3 flex animate-rise flex-col items-center gap-3 rounded-3xl border border-white/10 bg-surface p-5 [animation-delay:40ms] md:order-none md:p-7">
            <div className="grid size-[220px] place-items-center rounded-2xl bg-white p-3.5 md:size-[260px]" data-testid="qpay-qr">
              {qr ? <img src={qr} alt="QPay QR code" className="size-full object-contain" /> : <Icon name="qr" size={64} className="text-black" />}
            </div>
            <p className="flex items-center gap-1.5 text-center text-[14px] text-white/70">
              <Icon name="qr" size={16} />
              Scan the QR code with your bank app
            </p>
          </section>

          {invoice.bankApps.length ? (
            <section className="order-2 md:order-none">
              <h2 className="text-[16px] font-bold md:text-[18px]">Pay with bank app</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2.5 md:max-h-[360px] md:grid-cols-3 md:overflow-y-auto md:pr-1">
                {invoice.bankApps.map((app, i) => (
                  <li key={app.name + i} className="animate-rise" style={{ animationDelay: `${80 + 30 * Math.min(i, 10)}ms` }}>
                    <BankTile app={app} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** A bank app: its logo and name; opens the bank's deep link. */
function BankTile({ app }: { app: BankApp }) {
  const open = () => {
    window.location.href = app.link;
    window.setTimeout(() => {
      if (document.visibilityState === "visible") toast("Bank app not found. Make sure you have your bank app installed.", { error: true });
    }, 1500);
  };
  return (
    <button
      type="button"
      onClick={open}
      title={app.description || app.name}
      className="flex h-[60px] w-full items-center gap-2.5 rounded-2xl border border-white/10 bg-surface px-3 text-left transition-[background-color,border-color,transform] duration-150 hover:border-white/25 hover:bg-[#232326] active:scale-[0.98]"
    >
      <Img src={app.logo || null} eager className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-elevated" fallback={<Icon name="bank" size={18} />} />
      <span className="line-clamp-2 min-w-0 flex-1 break-words text-[13px] font-semibold leading-[1.25]">{app.name}</span>
    </button>
  );
}
