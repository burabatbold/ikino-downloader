import { useQuery } from "@tanstack/react-query";
import { billing } from "../module";

export const usePlans = () => useQuery({ queryKey: ["billing", "plans"], queryFn: billing.plans, staleTime: 5 * 60_000 });

export const createInvoice = (planId: string) => billing.createInvoice(planId);
export const checkPayment = (paymentId: string) => billing.checkPayment(paymentId);
