import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Sprout, Wheat } from "lucide-react";
import { useAuth, homeForRole, safeNextForRole } from "./AuthContext";
import { loginSchema, firstError } from "../../lib/validation";
import { ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const nextParam = searchParams.get("next");
  const next = nextParam && nextParam.startsWith("/") ? nextParam : null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const current = await login(parsed.data);
      toast.success(`Welcome back, ${current.name.split(" ")[0]}!`);
      navigate(safeNextForRole(next, current.role) ?? homeForRole(current.role), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.errors) setErrors(error.errors);
        setFormError(error.message);
      } else {
        setFormError("Unable to sign in right now.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-0 px-3.5 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-16">
      <aside className="auth-aside relative hidden overflow-hidden rounded-[32px] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="brand-icon h-12 w-12">
            <Wheat className="h-6 w-6" aria-hidden />
          </span>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-emerald-100 uppercase">
            <Sprout className="h-3.5 w-3.5 text-amber-300" aria-hidden />
            100% farm-direct marketplace
          </p>
          <h1 className="mt-4 text-4xl leading-[1.08] font-black tracking-tight">
            Fresh from the farm,
            <br />
            straight to your kitchen.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/80">
            Buy seasonal produce directly from Indian farmers. Pay cash when your order arrives.
          </p>
        </div>
        <ul className="mt-10 space-y-3 text-sm font-medium text-emerald-50/90">
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4 text-amber-300" aria-hidden /> Farm-fresh produce, daily</li>
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4 text-amber-300" aria-hidden /> Cash on delivery, no advance</li>
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4 text-amber-300" aria-hidden /> Free delivery</li>
        </ul>
      </aside>

      <div className="auth-card p-4 sm:p-10">
        <div className="mb-5 sm:mb-7">
          <p className="section-eyebrow">Welcome back</p>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl sm:font-black">Sign in to AgriMarket</h2>
          <p className="mt-1 text-sm text-stone-500">
            New here?{" "}
            <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <form className="space-y-4" onSubmit={submit} noValidate>
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            error={errors.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={values.password}
            error={errors.password}
            onChange={(event) => setValues({ ...values, password: event.target.value })}
            placeholder="••••••••"
          />
          <div className="-mt-1 text-right">
            <Link to="/forgot-password" className="text-xs font-semibold text-emerald-700 hover:underline">
              Forgot password?
            </Link>
          </div>

          {formError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">
              {formError}
            </p>
          )}

          <Button type="submit" fullWidth size="lg" loading={submitting}>
            Sign in
          </Button>
        </form>

      </div>
    </div>
  );
}
