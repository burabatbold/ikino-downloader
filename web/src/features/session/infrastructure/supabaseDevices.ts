import { invoke, rpc, unwrap } from "@/shared/api/http";
import { supabase } from "@/shared/api/supabase";
import type { DevicePort, SubscriptionPort } from "../domain/ports";
import { parseClaim, parseMyDevices, parseSubscription } from "./parse";
import { describeThisBrowser } from "./webDevice";

const device = describeThisBrowser();

/** One device at a time: claims the account for this browser, ends its session, lists the account's devices. */
export const supabaseDevices = {
  device,
  async claim(force) {
    const body = await invoke<Record<string, unknown>>("claim-device", {
      device_id: device.id,
      device_name: device.name,
      platform: device.platform,
      os_version: device.osVersion,
      app_version: device.appVersion,
      force,
    });
    return parseClaim(body);
  },
  async end() {
    await rpc("end_device_session");
  },
  async myDevices() {
    return parseMyDevices(await rpc<Record<string, unknown>>("my_devices"));
  },
} satisfies DevicePort;

export const supabaseSubscription = {
  async current() {
    const rows = unwrap(await supabase.from("subscriptions").select("plan_id,current_period_end"));
    const first = rows[0];
    return first ? parseSubscription(first) : null;
  },
} satisfies SubscriptionPort;
