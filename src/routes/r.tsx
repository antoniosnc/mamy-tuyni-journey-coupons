import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/r")({
  component: () => (
    <AppShell rol="recuperador">
      <Outlet />
    </AppShell>
  ),
});
