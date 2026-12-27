import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, ClipboardList, FlaskConical, History } from "lucide-react";
import { PortalLayout } from "@/components/Layout";

export const Route = createFileRoute("/doctor")({
  component: () => (
    <PortalLayout
      role="doctor"
      items={[
        { to: "/doctor", label: "Daily Schedule", icon: CalendarClock },
        { to: "/doctor/history", label: "Patient History", icon: History },
        { to: "/doctor/prescriptions", label: "Prescriptions", icon: ClipboardList },
        { to: "/doctor/reviews", label: "Lab & Imaging", icon: FlaskConical },
      ]}
    />
  ),
});
