import { Link } from "react-router-dom";
import { Compass, LogIn, ShieldX } from "lucide-react";
import { Container } from "../../components/layout/Container";
import { buttonClasses } from "../../components/ui/Button";
import { useAuth, homeForRole } from "../../features/auth/AuthContext";

export function ForbiddenPage() {
  const { user } = useAuth();

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 text-rose-600">
        <ShieldX className="h-8 w-8" aria-hidden />
      </span>
      <p className="mt-5 text-xs font-bold tracking-widest text-rose-600 uppercase">403 · Forbidden</p>
      <h1 className="mt-1 text-3xl font-extrabold text-stone-900">You cannot open this page</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-500">
        Your account does not have the role required for this section. If you think this is a mistake,
        sign in with the right account or contact the administrator.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {user ? (
          <Link to={homeForRole(user.role)} className={buttonClasses("primary", "md")}>
            Go to my dashboard
          </Link>
        ) : (
          <Link to="/login" className={buttonClasses("primary", "md")}>
            <LogIn className="h-4 w-4" aria-hidden />
            Sign in
          </Link>
        )}
        <Link to="/" className={buttonClasses("outline", "md")}>
          Browse produce
        </Link>
      </div>
    </Container>
  );
}

export function NotFoundPage() {
  const { user } = useAuth();

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <p className="mt-5 text-xs font-bold tracking-widest text-emerald-600 uppercase">404 · Not found</p>
      <h1 className="mt-1 text-3xl font-extrabold text-stone-900">This page wandered off the farm</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-stone-500">
        The page you asked for does not exist. It may have moved, or the link may be out of date.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/" className={buttonClasses("primary", "md")}>
          Back to the catalog
        </Link>
        {user && (
          <Link to={homeForRole(user.role)} className={buttonClasses("outline", "md")}>
            {user.role === "BUYER" ? "My orders" : "My dashboard"}
          </Link>
        )}
      </div>
    </Container>
  );
}
