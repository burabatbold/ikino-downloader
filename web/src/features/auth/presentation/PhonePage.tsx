import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthScreen } from "./CinematicBackdrop";
import { PhoneStep } from "./steps";

/** Full-screen sign-in, step one: the poster wall darkens while the field has focus. */
export function PhonePage() {
  const navigate = useNavigate();
  const [focused, setFocused] = useState(false);
  return (
    <AuthScreen dimmed={focused}>
      <PhoneStep onFocusChange={setFocused} onSent={(phone) => void navigate({ to: "/auth/otp", search: { phone } })} />
    </AuthScreen>
  );
}
