import { useRef, useState } from "react";
import { auth, session } from "@/features/session";
import { errorMessage } from "@/shared/lib/errors";
import { cn } from "@/shared/lib/cn";
import { useTicker } from "@/shared/lib/hooks";
import { Button } from "@/shared/ui/button";
import { toast } from "@/shared/ui/toaster";
import { MnPhone } from "./phone";

export const CODE_LENGTH = 6;
const RESEND_AFTER_MS = 60_000;

/** "0:59" from the remaining wait, rounded up so it never shows 0:00 early. */
const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** +976 and the number; sends the code and hands the E.164 number on. */
export function PhoneForm({ onSent, onFocusChange, autoFocus = true }: { onSent: (phone: string) => void; onFocusChange?: (focused: boolean) => void; autoFocus?: boolean }) {
  const [national, setNational] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (sending) return;
    const invalid = MnPhone.validate(national);
    if (invalid) return setError(invalid);
    setSending(true);
    setError(null);
    const phone = MnPhone.e164(national);
    try {
      await auth.sendCode(phone);
      onSent(phone);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      noValidate
    >
      <div className="space-y-2">
        <label
          className={cn(
            "flex h-14 items-center gap-2.5 rounded-2xl border-[1.5px] bg-white/6 px-4 backdrop-blur-md transition-colors duration-150",
            error ? "border-danger" : "border-white/25 focus-within:border-white",
          )}
        >
          <span className="text-body-l font-semibold text-white">{MnPhone.prefix}</span>
          <span aria-hidden className="h-[22px] w-px bg-white/20" />
          <input
            autoFocus={autoFocus}
            inputMode="numeric"
            autoComplete="tel-national"
            aria-label="Phone number"
            aria-invalid={!!error}
            placeholder="8800 1234"
            value={MnPhone.format(national)}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => onFocusChange?.(false)}
            onChange={(e) => {
              setNational(e.target.value.replace(/\D/g, "").slice(0, MnPhone.digits));
              if (error) setError(null);
            }}
            className="h-full min-w-0 flex-1 bg-transparent text-body-l tracking-wide outline-none placeholder:text-white/35"
          />
        </label>
        {error ? (
          <p role="alert" className="animate-fade text-body-m text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <Button type="submit" block loading={sending}>
        Get code
      </Button>
    </form>
  );
}

/**
 * Six glass digit boxes over one real input (so SMS autofill and paste work) that submit on the last digit, and a
 * resend countdown. A good code hands the user to the session; whoever shows the form reacts to the new state.
 */
export function OtpForm({ phone, onFocusChange }: { phone: string; onFocusChange?: (focused: boolean) => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [focused, setFocused] = useState(true);
  // A deadline, not a counter, so the countdown stays right after the tab was in the background.
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_AFTER_MS);
  const input = useRef<HTMLInputElement>(null);
  const wait = Math.max(0, resendAt - Date.now());
  useTicker(1000, wait > 0);

  const focus = (on: boolean) => {
    setFocused(on);
    onFocusChange?.(on);
  };

  const verify = async (value: string) => {
    if (verifying) return;
    if (value.length < CODE_LENGTH) return setError(`Please enter the ${CODE_LENGTH}-digit code.`);
    setVerifying(true);
    setError(null);
    try {
      const user = await auth.verify(phone, value);
      await session.signedIn(user);
      // The claim can end the session instead of opening it; let them retry.
      if (session.getState().kind === "signedOut") setVerifying(false);
    } catch (e) {
      setCode("");
      setError(errorMessage(e));
      setVerifying(false);
      input.current?.focus();
    }
  };

  const resend = async () => {
    if (wait > 0) return;
    setError(null);
    setCode("");
    setResendAt(Date.now() + RESEND_AFTER_MS);
    try {
      await auth.sendCode(phone);
      toast("Code resent");
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const active = Math.min(code.length, CODE_LENGTH - 1);
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void verify(code);
      }}
    >
      <div className="space-y-2.5">
        <div className="relative" onClick={() => input.current?.focus()}>
          <input
            ref={input}
            autoFocus
            value={code}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label={`${CODE_LENGTH}-digit code`}
            aria-invalid={!!error}
            maxLength={CODE_LENGTH}
            onFocus={() => focus(true)}
            onBlur={() => focus(false)}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
              setCode(next);
              if (error) setError(null);
              if (next.length === CODE_LENGTH) void verify(next);
            }}
            className="absolute inset-0 z-10 w-full cursor-pointer bg-transparent text-transparent caret-transparent opacity-0 outline-none"
          />
          <div aria-hidden className="grid grid-cols-6 gap-2">
            {Array.from({ length: CODE_LENGTH }, (_, i) => {
              const digit = code[i] ?? "";
              const isActive = focused && i === active && code.length < CODE_LENGTH;
              return (
                <div
                  key={i}
                  className={cn(
                    "relative grid h-14 place-items-center rounded-2xl border-[1.5px] bg-white/8 backdrop-blur-md transition-[border-color,background-color] duration-150 ease-[var(--ease-out)] md:h-16",
                    error ? "border-danger" : isActive ? "border-white" : digit ? "border-white/35" : "border-white/15",
                    error && "animate-[pop_300ms_var(--ease-out)]",
                  )}
                >
                  {digit ? (
                    <span key={digit + i} className="animate-[pop_220ms_var(--ease-spring-gentle)_both] text-heading-l">
                      {digit}
                    </span>
                  ) : isActive ? (
                    <span className="h-7 w-0.5 animate-[pulse-soft_1s_steps(2)_infinite] rounded-full bg-white" />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
        {error ? (
          <p role="alert" className="animate-fade text-body-m text-danger">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-1.5 text-body-m">
        <span className="text-white/50">Didn't get the code?</span>
        <button
          type="button"
          onClick={() => void resend()}
          disabled={wait > 0}
          className={cn("font-semibold tabular-nums transition-colors", wait > 0 ? "text-white/50" : "text-white hover:underline")}
        >
          {wait > 0 ? `Resend (${clock(wait)})` : "Resend"}
        </button>
      </div>
      <Button type="submit" block loading={verifying}>
        Verify
      </Button>
    </form>
  );
}
