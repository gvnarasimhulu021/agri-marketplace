import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Clock3, Sprout, Wheat } from "lucide-react";
import { useAuth, homeForRole } from "./AuthContext";
import { firstError, registerSchema, type RegisterValues } from "../../lib/validation";
import { ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "FARMER" ? "FARMER" : "BUYER";

  const [values, setValues] = useState<RegisterValues>({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: initialRole,
    farmName: "",
    farmAddress: "",
    city: "",
    state: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState(false);

  if (user) return <Navigate to={homeForRole(user.role)} replace />;

  const set = (field: keyof RegisterValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
  };

  const switchRole = (role: "BUYER" | "FARMER") => {
    setValues((current) => ({ ...current, role }));
    setErrors({});
    setFormError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const response = await register(parsed.data);
      if (response.token) {
        toast.success("Your account is ready. Welcome to AgriMarket!");
        navigate(homeForRole(response.user.role), { replace: true });
      } else {
        setPending(true);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.errors) setErrors(error.errors);
        setFormError(error.message);
        if (error.code === "EMAIL_TAKEN") setErrors((current) => ({ ...current, email: error.message }));
      } else {
        setFormError("Unable to create your account right now.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (pending) {
    return (
      <div className="mx-auto w-full max-w-lg px-3.5 py-10 sm:px-4 sm:py-16">
        <div className="surface-card p-4 text-center sm:p-8">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-amber-50 text-amber-700 ring-1 ring-amber-200 sm:h-16 sm:w-16">
            <Clock3 className="h-6 w-6 sm:h-8 sm:w-8" aria-hidden />
          </span>
          <h1 className="mt-5 text-2xl font-black tracking-tight text-stone-950">Account awaiting approval</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Your farmer account was created, but an administrator must approve it before you can sign
            in. You will be able to access your dashboard as soon as approval is complete.
          </p>
          <Link to="/login" className="mt-6 inline-flex text-sm font-semibold text-emerald-700 hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    );
  }

  const farmer = values.role === "FARMER";

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-0 px-3.5 py-8 sm:px-6 sm:py-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8 lg:py-16">
      <aside className="auth-aside warm relative hidden overflow-hidden rounded-[32px] p-10 lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/50 bg-white/45 backdrop-blur">
            <Wheat className="h-6 w-6" aria-hidden />
          </span>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-stone-950/10 bg-white/35 px-3 py-1 text-[11px] font-extrabold tracking-[0.12em] uppercase">
            <Sprout className="h-3.5 w-3.5" aria-hidden />
            Join the marketplace
          </p>
          <h1 className="mt-4 text-4xl leading-[1.08] font-black tracking-tight">
            {farmer ? "Your harvest deserves a wider market." : "Good food starts with good farmers."}
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-stone-900/75">
            {farmer
              ? "List your produce in minutes, receive orders and track every delivery from one dashboard."
              : "Shop seasonal vegetables, fruits, grains and dairy from farms across India. Pay cash on delivery."}
          </p>
        </div>
        <ul className="mt-10 space-y-3 text-sm font-semibold text-stone-900/80">
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4" aria-hidden /> No listing fees</li>
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4" aria-hidden /> Cash on delivery, no advance</li>
          <li className="flex items-center gap-2"><Sprout className="h-4 w-4" aria-hidden /> Simple order workflow</li>
        </ul>
      </aside>

      <div className="auth-card p-4 sm:p-10">
        <p className="section-eyebrow">Join AgriMarket</p>
        <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl sm:font-black">Create your account</h2>
        <p className="mt-1 text-sm text-stone-500">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </p>

        <div className="role-switch mt-4 grid grid-cols-2 gap-1.5 sm:mt-5 sm:gap-2" role="tablist" aria-label="Account type">
          {(["BUYER", "FARMER"] as const).map((role) => (
            <button
              key={role}
              type="button"
              role="tab"
              aria-selected={values.role === role}
              onClick={() => switchRole(role)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:py-2 sm:text-sm sm:font-bold ${
                values.role === role ? "bg-white text-emerald-700 shadow-sm" : "text-stone-500 hover:text-stone-800"
              }`}
            >
              {role === "BUYER" ? "I want to buy" : "I want to sell"}
            </button>
          ))}
        </div>

        <form className="mt-4 space-y-3 sm:mt-5 sm:space-y-4" onSubmit={submit} noValidate>
          <Input
            label="Full name"
            required
            value={values.name}
            error={errors.name}
            onChange={(event) => set("name", event.target.value)}
            placeholder="Asha Kulkarni"
            autoComplete="name"
          />
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <Input
              label="Email"
              type="email"
              required
              value={values.email}
              error={errors.email}
              onChange={(event) => set("email", event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
            <Input
              label="Mobile"
              type="tel"
              value={values.phone}
              error={errors.phone}
              onChange={(event) => set("phone", event.target.value)}
              placeholder="9876543210"
              hint="10 digits, optional"
              autoComplete="tel"
            />
          </div>
          <Input
            label="Password"
            type="password"
            required
            value={values.password}
            error={errors.password}
            onChange={(event) => set("password", event.target.value)}
            placeholder="At least 8 characters"
            hint="Use at least one letter and one number"
            autoComplete="new-password"
          />

          {farmer && (
            <div className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3 sm:space-y-4 sm:p-4">
              <p className="text-xs font-bold tracking-wide text-emerald-700 uppercase">Farm details</p>
              <Input
                label="Farm name"
                required
                value={values.farmName ?? ""}
                error={errors.farmName}
                onChange={(event) => set("farmName", event.target.value)}
                placeholder="Ravi Farms"
              />
              <Input
                label="Farm address"
                value={values.farmAddress ?? ""}
                error={errors.farmAddress}
                onChange={(event) => set("farmAddress", event.target.value)}
                placeholder="Nashik Road, Nashik"
              />
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            <Input
              label="City"
              value={values.city ?? ""}
              error={errors.city}
              onChange={(event) => set("city", event.target.value)}
              placeholder="Pune"
            />
            <Input
              label="State"
              value={values.state ?? ""}
              error={errors.state}
              onChange={(event) => set("state", event.target.value)}
              placeholder="Maharashtra"
            />
          </div>

          {formError && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">
              {formError}
            </p>
          )}

          <Button type="submit" fullWidth size="lg" loading={submitting}>
            {farmer ? "Create farmer account" : "Create buyer account"}
          </Button>
          <p className="text-center text-[11px] leading-relaxed text-stone-400">
            By creating an account you agree to the marketplace terms and conditions. Orders are paid
            in cash on delivery.
          </p>
        </form>
      </div>
    </div>
  );
}
