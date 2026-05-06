import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../store/authStore";
import { Button } from "../components/ui/Button";
import { FormAlert } from "../components/ui/FormAlert";
import { Input } from "../components/ui/Input";
import { ExperienceBackground } from "../components/ExperienceBackground";
import { getAuthErrorMessage } from "../utils/authErrors";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  MessageSquare,
  ScanText,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";

export function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { register } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const perks = [
    t("register.perk1"),
    t("register.perk2"),
    t("register.perk3"),
    t("register.perk4"),
  ];

  const passwordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;
  const pwRules = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    digit: /[0-9]/.test(password),
  };
  const passwordValid = pwRules.length && pwRules.upper && pwRules.digit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!fullName.trim()) {
      const msg = t("register.fullNameRequired");
      setFormError(msg);
      toast.error(msg);
      return;
    }

    if (!passwordValid) {
      const msg = t("register.pwInvalid");
      setFormError(msg);
      toast.error(msg);
      return;
    }

    if (password !== confirmPassword) {
      const msg = t("register.passwordMismatch");
      setFormError(msg);
      toast.error(msg);
      return;
    }

    setLoading(true);
    try {
      await register(email.trim(), password, fullName.trim());
      navigate("/dashboard");
    } catch (err) {
      const msg = getAuthErrorMessage(err, t, "register");
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="experience-shell min-h-screen overflow-x-hidden text-white">
      <ExperienceBackground variant="auth" />
      <div className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
        <div className="hidden min-h-screen flex-col justify-between border-r border-white/[0.08] p-10 lg:flex">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
              <Sparkles className="h-4 w-4 text-cyan-200" />
            </span>
            <span className="text-sm font-black text-white">JobBoost AI</span>
          </Link>

          <div className="max-w-xl reveal-in">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              {t("register.sideBadge")}
            </p>
            <h2 className="text-5xl font-black leading-[1.02] tracking-normal text-white">
              {t("register.perksTitle")}
            </h2>
            <ul className="mt-8 grid gap-3">
              {perks.map((p) => (
                <li
                  key={p}
                  className="surface-panel flex items-center gap-3 rounded-xl p-4 text-sm font-semibold text-white/70"
                >
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-emerald-300" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: FileText, label: t("register.featureCvStudio"), color: "#60a5fa" },
              { icon: ScanText, label: t("register.featureAtsScanner"), color: "#fb923c" },
              {
                icon: MessageSquare,
                label: t("register.featureInterviewPrep"),
                color: "#34d399",
              },
              { icon: TrendingUp, label: t("register.featureCareerSignal"), color: "#fbbf24" },
            ].map(({ icon: Icon, label, color }) => (
              <div
                key={label}
                className="rounded-xl border border-white/[0.08] bg-white/[0.035] p-4"
              >
                <Icon className="mb-3 h-4 w-4" style={{ color }} />
                <p className="text-xs font-bold text-white/62">{label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start justify-center px-5 py-6 sm:px-8 sm:py-10 lg:items-center lg:px-12">
          <div className="w-full max-w-md reveal-in">
            <Link
              to="/"
              className="mb-10 flex items-center justify-center gap-2 lg:hidden"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06]">
                <Sparkles className="h-4 w-4 text-cyan-200" />
              </span>
              <span className="text-sm font-black text-white">JobBoost AI</span>
            </Link>

            <div className="surface-panel rounded-2xl p-7 sm:p-8">
              <h1 className="text-3xl font-black tracking-normal text-white">
                {t("register.createAccount")}
              </h1>
              <p className="mt-2 text-sm text-white/42">
                {t("register.createAccountSub")}
              </p>

              {formError && (
                <div className="mt-6">
                  <FormAlert id="register-error">{formError}</FormAlert>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-8 space-y-4">
                <Input
                  label={t("common.fullName")}
                  type="text"
                  placeholder={t("register.fullNamePlaceholder")}
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  required
                  autoComplete="name"
                  autoFocus
                />
                <Input
                  label={t("common.email")}
                  type="email"
                  placeholder={t("register.emailPlaceholder")}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  required
                  autoComplete="email"
                />

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    {t("common.password")}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={t("register.passwordPlaceholder")}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      required
                      autoComplete="new-password"
                      aria-describedby={formError ? "register-error" : undefined}
                      className="w-full rounded-lg border border-white/[0.08] bg-surface-1 px-3.5 py-2.5 pr-11 text-sm text-white outline-none transition-all duration-200 placeholder-white/25 hover:border-white/[0.16] focus:border-brand-500/50 focus:bg-white/[0.07] focus:ring-2 focus:ring-brand-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/70"
                      tabIndex={-1}
                      aria-label={
                        showPassword
                          ? t("register.hidePassword")
                          : t("register.showPassword")
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-3">
                      {[
                        { ok: pwRules.length, label: t("register.pwLength") },
                        { ok: pwRules.upper, label: t("register.pwUpper") },
                        { ok: pwRules.digit, label: t("register.pwDigit") },
                      ].map(({ ok, label }) => (
                        <span
                          key={label}
                          className={`flex items-center gap-1 text-xs transition-colors ${ok ? "text-emerald-300" : "text-white/30"}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-300" : "bg-white/20"}`}
                          />
                          {label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-white/60">
                    {t("register.confirmPassword")}
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirm ? "text" : "password"}
                      placeholder={t("register.confirmPasswordPlaceholder")}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      required
                      autoComplete="new-password"
                      aria-invalid={passwordMismatch ? true : undefined}
                      aria-describedby={passwordMismatch ? "confirm-password-error" : formError ? "register-error" : undefined}
                      className={`w-full rounded-lg border bg-surface-1 px-3.5 py-2.5 pr-11 text-sm text-white outline-none transition-all duration-200 placeholder-white/25 hover:border-white/[0.16] focus:ring-2 focus:ring-brand-500/20 ${
                        passwordMismatch
                          ? "border-red-500/60 focus:border-red-500/50"
                          : "border-white/[0.08] focus:border-brand-500/50 focus:bg-white/[0.07]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/70"
                      tabIndex={-1}
                      aria-label={
                        showConfirm
                          ? t("register.hidePassword")
                          : t("register.showPassword")
                      }
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordMismatch && (
                    <p id="confirm-password-error" className="text-xs text-red-400">
                      {t("register.passwordMismatch")}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  loading={loading}
                  disabled={
                    passwordMismatch || (password.length > 0 && !passwordValid)
                  }
                  size="lg"
                  className="w-full"
                >
                  {!loading && <ArrowRight className="h-4 w-4" />}
                  {loading ? t("register.creatingAccount") : t("register.createBtn")}
                </Button>
              </form>

              <p className="mt-7 text-center text-sm text-white/40">
                {t("register.alreadyHaveAccount")}{" "}
                <Link
                  to="/login"
                  className="font-bold text-cyan-200 transition-colors hover:text-cyan-100"
                >
                  {t("common.signIn")}
                </Link>
              </p>
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-white/25">
              <Target className="h-3.5 w-3.5 text-cyan-200/70" />
              {t("register.freeSub")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
