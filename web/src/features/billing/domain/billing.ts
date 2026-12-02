export type Plan = { readonly id: string; readonly name: string; readonly priceMnt: number; readonly durationDays: number };

export type BankApp = { readonly name: string; readonly description: string; readonly logo: string; readonly link: string };

export type Invoice = {
  readonly paymentId: string;
  readonly amountMnt: number;
  /** PNG of the QPay QR code, base64 (optionally a data: URL). */
  readonly qrImageBase64: string;
  readonly bankApps: readonly BankApp[];
};

export type PaymentStatus = "paid" | "pending";

/** Where the purchase is: picking a plan, paying an open QPay invoice, or paid (paywall_screen.dart `_Stage`). */
export type PurchaseStage =
  | { readonly kind: "choosing" }
  | { readonly kind: "paying"; readonly plan: Plan; readonly invoice: Invoice }
  | { readonly kind: "paid"; readonly plan: Plan; readonly invoice: Invoice; readonly paidAt: Date };

/** The QR as an <img> source, or null when the server sent none. */
export function qrSource(raw: string): string | null {
  if (!raw) return null;
  if (raw.startsWith("data:")) return raw;
  return `data:image/png;base64,${raw.includes(",") ? raw.split(",").pop() : raw}`;
}

export interface BillingRepository {
  plans(): Promise<Plan[]>;
  createInvoice(planId: string): Promise<Invoice>;
  checkPayment(paymentId: string): Promise<PaymentStatus>;
}

/** What a plan costs per day, and how much it saves against the dearest per-day plan (0 for that plan itself). */
export type PlanValue = { readonly perDayMnt: number; readonly savingPct: number; readonly best: boolean };

export function planValues(plans: readonly Plan[]): Map<string, PlanValue> {
  const perDay = (p: Plan) => (p.durationDays > 0 ? p.priceMnt / p.durationDays : Infinity);
  const dearest = Math.max(...plans.map(perDay).filter(Number.isFinite));
  const cheapest = Math.min(...plans.map(perDay));
  return new Map(
    plans.map((p) => {
      const d = perDay(p);
      const savingPct = Number.isFinite(d) && dearest > 0 ? Math.max(0, Math.round((1 - d / dearest) * 100)) : 0;
      return [p.id, { perDayMnt: Math.round(d), savingPct, best: plans.length > 1 && d === cheapest && savingPct > 0 }];
    }),
  );
}
