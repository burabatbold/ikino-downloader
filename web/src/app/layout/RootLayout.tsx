import { Outlet } from "@tanstack/react-router";
import { SignInDialog } from "@/features/auth";
import { HoverPreviewLayer } from "@/features/catalog";
import { Toaster } from "@/shared/ui/toaster";
import { TooltipProvider } from "@/shared/ui/tooltip";

export function RootLayout() {
  return (
    <TooltipProvider delayDuration={400} skipDelayDuration={300}>
      <Outlet />
      <HoverPreviewLayer />
      <SignInDialog />
      <Toaster />
    </TooltipProvider>
  );
}
