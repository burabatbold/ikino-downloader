import { Wordmark } from "@/shared/ui/brand";
import { AuthPerks, AuthTerms } from "./CinematicBackdrop";
import { CODE_LENGTH, OtpForm, PhoneForm } from "./forms";
import { MnPhone } from "./phone";

/** Step one: who BI Box is, the phone field and the terms. `heading` lets the player say what it is waiting for. */
export function PhoneStep({ onSent, onFocusChange, heading, compact }: { onSent: (phone: string) => void; onFocusChange?: (f: boolean) => void; heading?: string; compact?: boolean }) {
  return (
    <>
      {compact ? null : <Wordmark size={48} tracking={1.4} />}
      <div className="space-y-2">
        <h1 className="whitespace-pre-line text-balance text-[28px] font-bold leading-[1.25] md:text-[32px]">{heading ?? "All movies and shows\nin one place."}</h1>
        <p className="text-body-m text-white/65">Enter your phone number and sign in with the code sent via SMS.</p>
      </div>
      <PhoneForm onSent={onSent} onFocusChange={onFocusChange} />
      <AuthPerks />
      <AuthTerms />
    </>
  );
}

/** Step two: the code sent to `phone`, with a way back to fix the number. */
export function CodeStep({ phone, onChangeNumber, onFocusChange }: { phone: string; onChangeNumber: () => void; onFocusChange?: (f: boolean) => void }) {
  return (
    <>
      <div className="space-y-2">
        <h1 className="text-[28px] font-bold leading-[1.25] md:text-[32px]">Verification code</h1>
        <p className="text-body-m text-white/65">
          Enter the {CODE_LENGTH}-digit code sent to <span className="font-semibold text-white">{MnPhone.display(phone)}</span>.{" "}
          <button type="button" onClick={onChangeNumber} className="font-semibold text-white underline-offset-4 hover:underline">
            Change number
          </button>
        </p>
      </div>
      <OtpForm phone={phone} onFocusChange={onFocusChange} />
    </>
  );
}
