import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AuthScreen } from "./CinematicBackdrop";
import { CodeStep } from "./steps";

/** Full-screen sign-in, step two. A good code moves the session on, and the router takes the visitor back. */
export function OtpPage() {
  const { phone } = useSearch({ from: "/auth/otp" });
  const navigate = useNavigate();
  const [focused, setFocused] = useState(true);
  const back = () => void navigate({ to: "/auth" });

  useEffect(() => {
    if (!phone) void navigate({ to: "/auth", replace: true });
  }, [phone, navigate]);

  return (
    <AuthScreen onBack={back} dimmed={focused}>
      <CodeStep phone={phone} onChangeNumber={back} onFocusChange={setFocused} />
    </AuthScreen>
  );
}
