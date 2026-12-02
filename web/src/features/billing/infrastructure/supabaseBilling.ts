import { invoke, unwrap } from "@/shared/api/http";
import { supabase } from "@/shared/api/supabase";
import type { BillingRepository, Invoice } from "../domain/billing";

type Row = Record<string, unknown>;

/** Plans, QPay invoices and payment checks. The server confirms payment with QPay; the browser is never trusted. */
export const supabaseBilling = {
  async plans() {
    const data = unwrap(await supabase.from("plans").select("id,name,price_mnt,duration_days").order("position")) as Row[];
    return data.map((j) => ({ id: String(j.id), name: String(j.name), priceMnt: Number(j.price_mnt), durationDays: Number(j.duration_days) }));
  },
  async createInvoice(planId) {
    const j = await invoke<Row>("create-invoice", { plan_id: planId });
    const invoice: Invoice = {
      paymentId: String(j.payment_id),
      amountMnt: Number(j.amount_mnt),
      qrImageBase64: typeof j.qr_image === "string" ? j.qr_image : "",
      bankApps: (Array.isArray(j.bank_apps) ? (j.bank_apps as Row[]) : []).map((b) => ({
        name: String(b.name ?? ""),
        description: String(b.description ?? ""),
        logo: String(b.logo ?? ""),
        link: String(b.link ?? ""),
      })),
    };
    return invoice;
  },
  async checkPayment(paymentId) {
    const body = await invoke<Row>("check-payment", { payment_id: paymentId });
    return body.status === "paid" ? "paid" : "pending";
  },
} satisfies BillingRepository;
