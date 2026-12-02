import { library } from "@/features/library";
import { SessionMachine } from "./application/sessionMachine";
import type { AuthPort, DevicePort } from "./domain/ports";
import { supabaseAuth } from "./infrastructure/supabaseAuth";
import { supabaseDevices, supabaseSubscription } from "./infrastructure/supabaseDevices";

export const auth: AuthPort = supabaseAuth;
export const devices: DevicePort = supabaseDevices;
export const session = new SessionMachine(auth, devices, supabaseSubscription, library);
