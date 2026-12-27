import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, CreditCard, FileText, LayoutDashboard } from "lucide-react";
import { PortalLayout } from "@/components/Layout";

export const Route = createFileRoute("/patient")({
  component: () => (
    <PortalLayout
      role="patient"
      items={[
        { to: "/patient", label: "Dashboard", icon: LayoutDashboard },
        { to: "/patient/appointments", label: "Appointments", icon: CalendarDays },
        { to: "/patient/records", label: "Medical Records", icon: FileText },
        { to: "/patient/billing", label: "Billing & Payments", icon: CreditCard },
      ]}
    />
  ),
});
