import type { ReactNode } from "react";
import { errorMessage, isOffline } from "@/shared/lib/errors";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";
import { Icon, type IconName } from "./icon";

/** Icon, title, message and an optional action, centred (EmptyState in common.dart). */
export function EmptyState({
  icon,
  title,
  message,
  action,
  className,
}: {
  icon: IconName;
  title: string;
  message?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}) {
  return (
    <div className={cn("mx-auto flex max-w-sm animate-rise flex-col items-center px-10 py-8 text-center", className)}>
      <div className="grid size-[72px] place-items-center rounded-full bg-surface">
        <Icon name={icon} size={32} className="text-fg-2" />
      </div>
      <h2 className="mt-5 text-heading-s">{title}</h2>
      {message ? <p className="mt-2 text-body-m text-fg-2">{message}</p> : null}
      {action ? (
        <Button variant="secondary" size="md" className="mt-6 w-[200px]" onClick={action.onClick}>
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}

/** The failed-load state: the error's message and a retry (ErrorView in common.dart). */
export function ErrorView({ error, onRetry, className }: { error: unknown; onRetry: () => void; className?: string }) {
  const offline = isOffline(error);
  return (
    <EmptyState
      className={className}
      icon={offline ? "offline" : "warning"}
      title={offline ? "No connection" : "Failed to load"}
      message={errorMessage(error)}
      action={{ label: "Try again", onClick: onRetry }}
    />
  );
}

export function InlineError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-center gap-1.5 text-body-m text-danger">
      <Icon name="alert" size={16} />
      {children}
    </p>
  );
}
