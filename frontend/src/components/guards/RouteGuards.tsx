import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext";
import { PageSpinner } from "../ui/Spinner";
import type { Role } from "../../types/api";

export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const { user, initialising } = useAuth();
  const location = useLocation();

  if (initialising) return <PageSpinner label="Checking your session" />;
  if (!user) {
    const next = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
}

export function RoleRoute({ roles, children }: { roles: Role[]; children?: ReactNode }) {
  const { user, initialising } = useAuth();

  if (initialising) return <PageSpinner label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/403" replace />;
  return children ? <>{children}</> : <Outlet />;
}
