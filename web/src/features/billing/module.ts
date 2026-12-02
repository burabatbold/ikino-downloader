import type { BillingRepository } from "./domain/billing";
import { supabaseBilling } from "./infrastructure/supabaseBilling";

export const billing: BillingRepository = supabaseBilling;
