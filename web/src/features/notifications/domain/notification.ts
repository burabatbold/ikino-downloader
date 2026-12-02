import type { Show } from "@/features/catalog";

export type AppNotification = {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly createdAt: Date;
  /** The series or film the message points at, when there is one. */
  readonly linkedTitle: Show | null;
};
