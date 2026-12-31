import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { OtpInput } from "./OtpInput";
import { authApi } from "../../api/auth.api";
import { ApiError } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useToast } from "../../components/ui/Toast";
import {
  firstError,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../../lib/validation";

const EMPTY_OTP = Array<string>(6).fill("");
const DEFAULT_RESEND_SECONDS = 45;

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [sentTo, setSentTo] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(EMPTY_OTP);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const cooldownActive = cooldown > 0;
  useEffect(() => {
    if (!cooldownActive) return;
    const timer = window.setInterval(() => setCooldown((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldownActive]);

  const sendOtp = async (event?: FormEvent) => {
    event?.preventDefault();
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setErrors(firstError(parsed.error));
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const response = await authApi.requestPasswordResetOtp(parsed.data);
      setSentTo(response.email || parsed.data.email);
      setOtpDigits(EMPTY_OTP);
      setOtpError(null);
      setCooldown(response.resendAfterSeconds || DEFAULT_RESEND_SECONDS);
      setStep(2);
      toast.success("We emailed you a 6-digit password reset code.");
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        if (error.code === "USER_NOT_FOUND") {
          setErrors({ email: error.message });
        }
        if (error.errors) setErrors(error.errors);
      } else {
        setFormError("Unable to send the reset code right now.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetPassword = async (event: FormEvent) => {
    event.preventDefault();
    setOtpError(null);
    setFormError(null);
    const parsed = resetPasswordSchema.safeParse({
      otp: otpDigits.join(""),
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const fieldErrors = firstError(parsed.error);
      setErrors(fieldErrors);
      if (fieldErrors.otp) setOtpError(fieldErrors.otp);
      return;
    }
    setErrors({});
    setVerifying(true);
    try {
      const response = await authApi.resetPassword({
        email: sentTo,
        otp: parsed.data.otp,
        newPassword: parsed.data.newPassword,
      });
      toast.success(response.message || "Password reset successfully. Please sign in.");
      navigate("/login", { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setOtpError(error.message);
        if (error.errors) setErrors(error.errors);
        if (error.code === "INVALID_OTP") setOtpDigits(EMPTY_OTP);
        if (
          error.code === "OTP_EXPIRED" ||
          error.code === "OTP_NOT_FOUND" ||
          error.code === "OTP_MAX_ATTEMPTS"
        ) {
          setCooldown(0);
        }
      } else {
        setOtpError("Unable to reset your password right now.");
      }
    } finally {
      setVerifying(false);
    }
  };

  const backToStep1 = () => {
    setStep(1);
    setOtpDigits(EMPTY_OTP);
    setOtpError(null);
    setFormError(null);
    setErrors({});
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-0 px-3.5 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:py-16">
      <aside className="auth-aside relative hidden overflow-hidden rounded-[32px] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="brand-icon h-12 w-12">
            <KeyRound className="h-6 w-6" aria-hidden />
          </span>
          <p className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-emerald-100 uppercase">
            Account recovery
          </p>
          <h1 className="mt-4 text-4xl leading-[1.08] font-black tracking-tight">
            Get back to your farm-direct marketplace.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/80">
            Verify your email with a one-time code and choose a new password. Your orders and listings
            stay right where you left them.
          </p>
        </div>
        <ul className="mt-10 space-y-3 text-sm font-medium text-emerald-50/90">
          <li className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-amber-300" aria-hidden /> Secure 6-digit email code</li>
          <li className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-amber-300" aria-hidden /> Code expires in 10 minutes</li>
        </ul>
      </aside>

      <div className="auth-card min-w-0 p-4 sm:p-10">
        {step === 1 ? (
          <>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-amber-50 text-emerald-700 ring-1 ring-emerald-200">
              <KeyRound className="h-6 w-6" aria-hidden />
            </span>
            <p className="section-eyebrow mt-5 text-center">Step 1 of 2 &middot; Forgot password</p>
            <h2 className="mt-1.5 text-center text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl sm:font-black">
              Reset your password
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-stone-600">
              Enter the email linked to your AgriMarket account and we will send you a 6-digit code.
            </p>

            <form className="mt-6 space-y-4" onSubmit={sendOtp} noValidate>
              <Input
                label="Email"
                type="email"
                required
                value={email}
                error={errors.email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {formError && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium break-words text-rose-700" role="alert">
                  {formError}
                </p>
              )}
              <Button type="submit" fullWidth size="lg" loading={submitting}>
                {submitting ? "Sending OTP..." : "Send OTP"}
              </Button>
              <p className="text-center text-sm text-stone-500">
                Remembered it?{" "}
                <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
                  Back to sign in
                </Link>
              </p>
            </form>
          </>
        ) : (
          <form className="min-w-0" onSubmit={resetPassword} noValidate>
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-amber-50 text-emerald-700 ring-1 ring-emerald-200">
              <MailCheck className="h-6 w-6" aria-hidden />
            </span>
            <p className="section-eyebrow mt-5 text-center">Step 2 of 2 &middot; Verify &amp; reset</p>
            <h2 className="mt-1.5 text-center text-xl font-semibold tracking-tight text-stone-950 sm:text-2xl sm:font-black">
              Enter your reset code
            </h2>
            <p className="mt-2 text-center text-sm leading-relaxed text-stone-600 break-words">
              We emailed a 6-digit code to <strong className="font-semibold text-stone-900 break-all">{sentTo}</strong>
            </p>
            <p className="mt-1 text-center text-xs text-stone-500">
              The code expires in 10 minutes. You can paste the full code at once.
            </p>

            <div className="mt-6">
              <OtpInput
                value={otpDigits}
                onChange={(digits) => {
                  setOtpDigits(digits);
                  if (otpError) setOtpError(null);
                }}
                disabled={verifying || submitting}
                invalid={Boolean(otpError)}
              />
            </div>

            <div className="mt-5 space-y-3">
              <Input
                label="New password"
                type="password"
                required
                value={newPassword}
                error={errors.newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="At least 8 characters"
                hint="Use at least one letter and one number"
                autoComplete="new-password"
              />
              <Input
                label="Confirm new password"
                type="password"
                required
                value={confirmPassword}
                error={errors.confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat your new password"
                autoComplete="new-password"
              />
            </div>

            {otpError && (
              <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm font-medium break-words text-rose-700" role="alert">
                {otpError}
              </p>
            )}
            {formError && (
              <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm font-medium break-words text-rose-700" role="alert">
                {formError}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              size="lg"
              className="mt-6"
              loading={verifying}
              disabled={otpDigits.join("").length !== 6 || submitting}
            >
              Reset Password
            </Button>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-sm">
              <button
                type="button"
                onClick={() => void sendOtp()}
                disabled={cooldownActive || submitting || verifying}
                className="font-semibold text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-stone-400 disabled:no-underline"
              >
                {submitting
                  ? "Sending..."
                  : cooldownActive
                    ? `Resend OTP in ${cooldown}s`
                    : "Resend OTP"}
              </button>
              <span className="text-stone-300" aria-hidden>&middot;</span>
              <button
                type="button"
                onClick={backToStep1}
                disabled={verifying}
                className="inline-flex items-center gap-1 font-semibold text-stone-600 hover:text-stone-900 hover:underline disabled:cursor-not-allowed disabled:text-stone-400"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                Back / Change email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
