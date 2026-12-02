import type { AppNotification } from "./domain/notification";
import { fetchInbox } from "./infrastructure/supabaseNotifications";

export const inbox: (limit?: number) => Promise<AppNotification[]> = fetchInbox;
