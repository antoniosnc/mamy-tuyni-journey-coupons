import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";

export const Route = createFileRoute("/c")({
  component: () => (
    <AppShell rol="cliente">
      <Outlet />
    </AppShell>
  ),
});
