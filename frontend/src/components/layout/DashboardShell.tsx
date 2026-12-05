import { NavLink, Outlet } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Package, Users, WalletCards } from "lucide-react";
import { cn } from "../../lib/format";
import { Container } from "./Container";
import type { Role } from "../../types/api";

const items: Record<"FARMER" | "ADMIN", { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean }[]> = {
  FARMER: [
    { to: "/farmer", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/farmer/products", label: "Products", icon: Package },
    { to: "/farmer/orders", label: "Orders", icon: ClipboardList },
    { to: "/farmer/payout-settings", label: "Payout Details", icon: WalletCards },
  ],
  ADMIN: [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/users", label: "Users", icon: Users },
    { to: "/admin/products", label: "Products", icon: Package },
    { to: "/admin/orders", label: "Orders", icon: ClipboardList },
    { to: "/admin/settlements", label: "Settlements", icon: WalletCards },
  ],
};

export function DashboardShell({ role }: { role: Extract<Role, "FARMER" | "ADMIN"> }) {
  const links = items[role];
  return (
    <Container className="py-6 sm:py-8">
      <div className="lg:grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
        <aside className="mb-6 lg:mb-0">
          <div className="dashboard-nav p-1.5 sm:p-2 lg:sticky lg:top-24">
            <nav
              className="flex gap-1 overflow-x-auto lg:flex-col"
              aria-label={role === "ADMIN" ? "Admin sections" : "Farmer sections"}
            >
              {links.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    cn(
                      "flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition sm:gap-2.5 sm:px-3.5 sm:py-2.5 sm:text-sm sm:font-semibold",
                      isActive
                        ? "active bg-emerald-600 text-white shadow-sm"
                        : "text-stone-600",
                    )
                  }
                >
                  <link.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden />
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="dashboard-note mt-4 hidden p-4 lg:block">
            <p className="text-[11px] font-extrabold tracking-[0.16em] text-amber-200 uppercase">
              {role === "ADMIN" ? "Admin console" : "Farmer workspace"}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-emerald-50/80">
              {role === "ADMIN"
                ? "Moderate accounts, products and orders. Changes apply immediately."
                : "Manage your produce and move orders through delivery."}
            </p>
          </div>
        </aside>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </Container>
  );
}
