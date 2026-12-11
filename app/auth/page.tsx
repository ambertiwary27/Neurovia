"use client";

import "../dashboard-legacy.css";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Brain,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { clearLocalUserData } from "@/lib/storage";
import { useTranslation, Language } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/marketing/language-switcher";
import { Turnstile } from "@/components/turnstile";

type Mode = "login" | "signup" | "forgot" | "verify" | "new-password";

function getSafeRedirectPath(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return null;
  }
  return trimmed;
}

export default function AuthPage() {
  const { lang: currentLang, dict, interpolate, translateError, setLanguage } = useTranslation();
  const tAuth = dict.auth;
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [show, setShow] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [portal, setPortal] = useState<"care" | "doctor">("care");
  const [backoffSeconds, setBackoffSeconds] = useState(0);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [ageCategory, setAgeCategory] = useState<"adult_18_plus" | "guardian_assisted" | "minor_unassisted">("adult_18_plus");
  const [guardianName, setGuardianName] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState<"parent" | "legal_guardian" | "authorized_caregiver">("parent");
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [redirectPath, setRedirectPath] = useState<string | null>(null);
  const busyRef = useRef(false);

  const getPostAuthDestination = (targetPortal: "care" | "doctor" = portal) => {
    if (redirectPath) return redirectPath;
    return targetPortal === "doctor" ? "/dashboard?portal=doctor" : "/dashboard";
  };

  const switchMode = (newMode: Mode) => {
    setMode(newMode);
    setError("");
    setMessage("");
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (newMode === "login") {
        url.searchParams.delete("mode");
      } else {
        url.searchParams.set("mode", newMode);
      }
      const newSearch = url.searchParams.toString();
      window.history.replaceState(
        null,
        "",
        url.pathname + (newSearch ? `?${newSearch}` : "") + url.hash
      );
    }
  };

  useEffect(() => {
    if (backoffSeconds <= 0) return;
    const timer = setInterval(() => {
      setBackoffSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [backoffSeconds]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const doctor = params.get("portal") === "doctor";
    const recovery =
      params.get("recovery") === "1" || params.get("type") === "recovery";
    const safeRedirect = getSafeRedirectPath(params.get("redirect"));

    setPortal(doctor ? "doctor" : "care");
    setRedirectPath(safeRedirect);

    const modeParam = params.get("mode") as Mode | null;
    const isNewPassword = recovery || modeParam === "new-password";
    if (modeParam && ["login", "signup", "forgot", "verify", "new-password"].includes(modeParam)) {
      setMode(modeParam);
    }

    const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
    const hashParams = hash ? new URLSearchParams(hash) : null;
    const errorDesc = params.get("error_description") || hashParams?.get("error_description");
    const errorParam = params.get("error") || hashParams?.get("error");

    if (errorDesc) {
      const decoded = decodeURIComponent(errorDesc.replace(/\+/g, " "));
      if (decoded.toLowerCase().includes("user profile")) {
        setError(tAuth.errUserProfileProvider);
      } else {
        setError(translateError(decoded));
      }
    } else if (errorParam === "confirmation") {
      setError(tAuth.errConfirmationFailed);
    } else if (errorParam) {
      setError(translateError(decodeURIComponent(errorParam.replace(/\+/g, " "))));
    }

    if (recovery) {
      setMode("new-password");
      setMessage(tAuth.msgRecoveryVerified);
    }

    let active = true;
    try {
      supabase.auth.getSession().then(({ data }) => {
        if (!active) return;
        // Only redirect if user is already signed in and this is NOT a password recovery flow
        if (data?.session && !isNewPassword) {
          window.location.href = safeRedirect || (doctor ? "/dashboard?portal=doctor" : "/dashboard");
        }
      }).catch(() => {
        // Safe catch for storage/network restrictions
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (!active) return;
        if (event === "PASSWORD_RECOVERY") {
          setMode("new-password");
          setMessage(tAuth.msgChooseNewPassword);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch (err) {
      setError(
        err instanceof Error ? translateError(err.message) : tAuth.errNotConfigured
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleSignIn = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const cb = new URL(`${origin}/auth/callback`);
      if (portal === "doctor") cb.searchParams.set("portal", "doctor");
      if (redirectPath) cb.searchParams.set("next", redirectPath);
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: cb.toString(),
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: unknown) {
      busyRef.current = false;
      setBusy(false);
      setError(
        err instanceof Error ? translateError(err.message) : tAuth.errGoogleInit
      );
    }
  };

  const handleFacebookSignIn = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const cb = new URL(`${origin}/auth/callback`);
      if (portal === "doctor") cb.searchParams.set("portal", "doctor");
      if (redirectPath) cb.searchParams.set("next", redirectPath);
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "facebook",
        options: {
          redirectTo: cb.toString(),
        },
      });
      if (oauthError) throw oauthError;
    } catch (err: unknown) {
      busyRef.current = false;
      setBusy(false);
      setError(
        err instanceof Error ? translateError(err.message) : tAuth.errFacebookInit
      );
    }
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const values = new FormData(e.currentTarget);
      const submittedEmail = String(values.get("email") || email).trim();
      const submittedPassword = String(values.get("password") || password);
      const submittedConfirm = String(values.get("confirmPassword") || confirmPassword);
      const submittedName = String(values.get("name") || name).trim();
      const submittedOtp = String(values.get("otp") || otp).trim();

      // 1. LOGIN
      if (mode === "login") {
        if (!submittedEmail) {
          throw new Error(tAuth.errEnterEmail);
        }
        if (!submittedPassword) {
          throw new Error(tAuth.errEnterPassword);
        }

        setMessage(tAuth.msgSigningIn);

        // Route through rate-limited login endpoint with exponential backoff protection
        try {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: submittedEmail,
              password: submittedPassword,
              turnstileToken: turnstileToken || undefined,
            }),
          });

          const data = await res.json().catch(() => ({}));

          if (res.status === 429) {
            const retrySec = Number(data.retryAfter || 15);
            setBackoffSeconds(retrySec);
            throw new Error(
              data.error
                ? translateError(data.error)
                : interpolate(tAuth.backoffNotice, { seconds: retrySec })
            );
          }

          if (!res.ok) {
            throw new Error(data.error ? translateError(data.error) : tAuth.errInvalidCredentials);
          }

          if (data.session) {
            await supabase.auth.setSession(data.session);
            setMessage(redirectPath ? tAuth.msgSignedInRedirect : tAuth.msgSignedInDashboard);
            window.location.href = getPostAuthDestination(portal);
            return;
          }
        } catch (fetchErr) {
          if (fetchErr instanceof Error && (fetchErr.message.includes("Exponential backoff") || fetchErr.message.includes("Invalid email or password") || fetchErr.message.includes("confirm your email") || fetchErr.message === tAuth.errInvalidCredentials || fetchErr.message === tAuth.errConfirmEmailInbox)) {
            throw fetchErr;
          }
          // Direct fallback if fetch is blocked in isolated test runner
          const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
            email: submittedEmail,
            password: submittedPassword,
          });

          if (loginErr) {
            const errLower = loginErr.message.toLowerCase();
            if (
              errLower.includes("invalid login credentials") ||
              errLower.includes("invalid_grant") ||
              errLower.includes("wrong password")
            ) {
              throw new Error(tAuth.errInvalidCredentials);
            }
            if (errLower.includes("email not confirmed")) {
              throw new Error(tAuth.errConfirmEmailInbox);
            }
            throw loginErr;
          }

          if (loginData?.session) {
            setMessage(redirectPath ? tAuth.msgSignedInRedirect : tAuth.msgSignedInDashboard);
            window.location.href = getPostAuthDestination(portal);
            return;
          }
        }
      }

      // 2. SIGNUP
      if (mode === "signup") {
        if (!submittedEmail) throw new Error(tAuth.errEnterEmail);
        if (submittedPassword.length < 8) throw new Error(tAuth.errPasswordMin8);

        // Age Verification & DPDP / COPPA Compliance (Task H15)
        if (ageCategory === "minor_unassisted") {
          throw new Error(tAuth.errMinorRestriction);
        }
        if (ageCategory === "guardian_assisted" && (!guardianName.trim() || guardianName.trim().length < 2)) {
          throw new Error(tAuth.errGuardianNameRequired);
        }
        if (!consentConfirmed) {
          throw new Error(tAuth.errConsentRequired);
        }

        try {
          const res = await fetch("/api/auth/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: submittedEmail,
              password: submittedPassword,
              name: submittedName,
              portal,
              turnstileToken: turnstileToken || undefined,
              ageConfirmed: true,
              ageCategory,
              guardianName: ageCategory === "guardian_assisted" ? guardianName.trim() : undefined,
              guardianRelationship: ageCategory === "guardian_assisted" ? guardianRelationship : undefined,
              consentConfirmed: true,
              consentVersion: "2026.1",
            }),
          });

          const data = await res.json().catch(() => ({}));

          if (res.status === 429) {
            const retrySec = Number(data.retryAfter || 15);
            setBackoffSeconds(retrySec);
            throw new Error(
              data.error
                ? translateError(data.error)
                : interpolate(tAuth.backoffNotice, { seconds: retrySec })
            );
          }

          if (!res.ok) {
            throw new Error(data.error ? translateError(data.error) : tAuth.errSignupFailed);
          }

          if (data.session) {
            await supabase.auth.setSession(data.session);
            window.location.href = getPostAuthDestination(portal);
            return;
          } else {
            setMessage(tAuth.msgCheckEmailConfirm);
          }
        } catch (fetchErr) {
          if (fetchErr instanceof Error && fetchErr.message.includes("Exponential backoff")) {
            throw fetchErr;
          }
          const { data, error: signupErr } = await supabase.auth.signUp({
            email: submittedEmail,
            password: submittedPassword,
            options: {
              data: { full_name: submittedName },
              emailRedirectTo: `${window.location.origin}/auth/callback${
                portal === "doctor" ? "?portal=doctor" : ""
              }`,
            },
          });
          if (signupErr) throw signupErr;
          if (data.session) {
            window.location.href = getPostAuthDestination(portal);
            return;
          } else {
            setMessage(tAuth.msgCheckEmailConfirm);
          }
        }
      }

      // 3. FORGOT PASSWORD (Send 6-digit recovery code & link)
      if (mode === "forgot") {
        if (!submittedEmail) throw new Error(tAuth.errEnterEmail);

        try {
          const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: submittedEmail,
              turnstileToken: turnstileToken || undefined,
            }),
          });

          const data = await res.json().catch(() => ({}));

          if (res.status === 429) {
            const retrySec = Number(data.retryAfter || 15);
            setBackoffSeconds(retrySec);
            throw new Error(
              data.error
                ? translateError(data.error)
                : interpolate(tAuth.backoffNotice, { seconds: retrySec })
            );
          }

          if (!res.ok) {
            throw new Error(data.error ? translateError(data.error) : tAuth.errRecoverySendFailed);
          }

          setEmail(submittedEmail);
          switchMode("verify");
          setMessage(`${tAuth.confirmationSent} (${submittedEmail})`);
        } catch (fetchErr) {
          if (fetchErr instanceof Error && fetchErr.message.includes("Too many")) {
            throw fetchErr;
          }
          const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
            submittedEmail,
            {
              redirectTo: `${window.location.origin}/auth/callback?recovery=1`,
            }
          );
          if (resetErr) {
            console.warn("Client reset fallback error:", resetErr.message);
          }

          setEmail(submittedEmail);
          switchMode("verify");
          setMessage(`${tAuth.confirmationSent} (${submittedEmail})`);
        }
      }

      // 4. VERIFY RECOVERY CODE (Supports 6 to 8 digits)
      if (mode === "verify") {
        if (!submittedEmail) throw new Error(tAuth.errEnterEmail);
        if (!submittedOtp || submittedOtp.length < 6 || submittedOtp.length > 8) {
          throw new Error(tAuth.errEnterRecoveryCode);
        }

        // Verify OTP with type: 'recovery'
        const { error: verifyErr } =
          await supabase.auth.verifyOtp({
            email: submittedEmail,
            token: submittedOtp,
            type: "recovery",
          });

        if (verifyErr) {
          // If type recovery failed, try fallback to signup email confirmation type
          const { error: emailOtpErr } = await supabase.auth.verifyOtp({
            email: submittedEmail,
            token: submittedOtp,
            type: "email",
          });
          if (emailOtpErr) throw verifyErr;
        }

        // Code verified! Move to create new password
        switchMode("new-password");
        setOtp("");
        setMessage(tAuth.msgCodeVerified);
      }

      // 5. SET NEW PASSWORD & LOGOUT TO DESIRED DEVICE
      if (mode === "new-password") {
        if (submittedPassword.length < 8) {
          throw new Error(tAuth.errPasswordMin8);
        }
        if (submittedConfirm && submittedPassword !== submittedConfirm) {
          throw new Error(tAuth.errPasswordsMismatch);
        }

        const { error: updateErr } = await supabase.auth.updateUser({
          password: submittedPassword,
        });
        if (updateErr) throw updateErr;

        // Sign out of recovery session so the user can explicitly log in
        // on their desired device with the new password
        clearLocalUserData();
        await supabase.auth.signOut().catch(() => {});

        switchMode("login");
        setPassword("");
        setConfirmPassword("");
        setMessage(tAuth.msgPasswordUpdated);
      }
    } catch (err) {
      setError(
        err instanceof Error ? translateError(err.message) : tAuth.errGenericRequest
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const titles: Record<Mode, string> = {
    login: tAuth.welcomeBack,
    signup: tAuth.createAccountTitle,
    forgot: tAuth.forgotPassword,
    verify: tAuth.verifyEmailTitle,
    "new-password": tAuth.newPasswordTitle,
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link href="/" className="auth-brand">
          <img
            src="/neurovia-icon-192.png"
            alt=""
            width={32}
            height={32}
            className="w-8 h-8 rounded-lg"
          />
          <b>{dict.common.appName}</b>
        </Link>
        <div>
          <span className="privacy-pill">
            <ShieldCheck /> {tAuth.privateByDesign}
          </span>
          <h1>{portal === "doctor" ? tAuth.doctorHeroTitle : tAuth.careHeroTitle}</h1>
          <p>{portal === "doctor" ? tAuth.doctorHeroSubtitle : tAuth.careHeroSubtitle}</p>
        </div>
        <small>
          {dict.common.supportiveDisclaimer}
        </small>
      </section>

      <section className="auth-panel">
        <div className="auth-box">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
            <Link href="/" className="back-link" style={{ marginBottom: 0 }}>
              <ArrowLeft /> {tAuth.backToHome}
            </Link>
            <LanguageSwitcher showIcon={true} onLanguageChange={(l: Language) => setLanguage(l)} />
          </div>

          <div
            className="portal-switch"
            role="tablist"
            aria-label={tAuth.choosePortalAria}
          >
            <button
              type="button"
              role="tab"
              aria-selected={portal === "care"}
              className={portal === "care" ? "active" : ""}
              onClick={() => setPortal("care")}
            >
              {tAuth.patientCaregiver}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portal === "doctor"}
              className={portal === "doctor" ? "active" : ""}
              onClick={() => setPortal("doctor")}
            >
              {tAuth.doctorPortal}
            </button>
          </div>

          <div className="auth-heading">
            <span>
              {portal === "doctor" ? (
                <Brain />
              ) : mode === "new-password" ? (
                <CheckCircle2 />
              ) : (
                <LockKeyhole />
              )}
            </span>
            <h2>
              {portal === "doctor" && mode === "login"
                ? tAuth.doctorSignInHeading
                : titles[mode]}
            </h2>
            <p>
              {mode === "login"
                ? portal === "doctor"
                  ? tAuth.doctorSignInSub
                  : tAuth.signInSub
                : mode === "signup"
                ? portal === "doctor"
                  ? tAuth.doctorSignupSub
                  : tAuth.signupSub
                : mode === "forgot"
                ? tAuth.forgotSub
                : mode === "verify"
                ? tAuth.verifySub
                : tAuth.newPasswordSub}
            </p>
          </div>

          <form onSubmit={submit} noValidate={false}>
            {/* Name field for signup */}
            {mode === "signup" && (
              <div className="auth-field">
                <label htmlFor="auth-name">
                  <span>{tAuth.yourNameLabel}</span>
                </label>
                <div className="auth-input-wrapper">
                  <KeyRound aria-hidden="true" />
                  <input
                    id="auth-name"
                    name="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tAuth.fullNamePlaceholder}
                    autoComplete="name"
                  />
                </div>
              </div>
            )}

            {/* Email field (for login, signup, forgot, verify) */}
            {mode !== "new-password" && (
              <div className="auth-field">
                <label htmlFor="auth-email">
                  <span>{tAuth.emailLabel}</span>
                </label>
                <div className="auth-input-wrapper">
                  <Mail aria-hidden="true" />
                  <input
                    id="auth-email"
                    name="email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={tAuth.emailPlaceholder}
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                </div>
              </div>
            )}

            {/* Code field for verify mode (supports 6 to 8 digits) */}
            {mode === "verify" && (
              <>
                <div
                  style={{
                    background: "rgba(14, 69, 71, 0.06)",
                    border: "1px solid var(--line)",
                    borderRadius: "14px",
                    padding: "14px",
                    margin: "14px 0",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: "var(--ink)",
                  }}
                >
                  <b>📩 {tAuth.twoWaysResetHeading}</b>
                  <p style={{ margin: "6px 0" }}>
                    <b>{tAuth.optionATitle}</b> {tAuth.optionADesc}
                  </p>
                  <p style={{ margin: "6px 0 0" }}>
                    <b>{tAuth.optionBTitle}</b> {tAuth.optionBDesc}
                  </p>
                </div>

                <div className="auth-field">
                  <label htmlFor="auth-otp">
                    <span>{tAuth.recoveryCodeLabel}</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <KeyRound aria-hidden="true" />
                    <input
                      id="auth-otp"
                      name="otp"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6,8}"
                      maxLength={8}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder={tAuth.recoveryCodePlaceholder}
                      autoComplete="one-time-code"
                      autoFocus
                    />
                  </div>
                </div>
              </>
            )}

            {/* Password field (login, signup, new-password) */}
            {(mode === "login" ||
              mode === "signup" ||
              mode === "new-password") && (
              <div className="auth-field">
                <label htmlFor="auth-password">
                  <span>
                    {mode === "new-password" ? tAuth.newPasswordLabel : tAuth.passwordLabel}
                  </span>
                </label>
                <div className="auth-input-wrapper">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="auth-password"
                    name="password"
                    required
                    minLength={mode === "login" ? 1 : 8}
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === "login" ? tAuth.enterPasswordPlaceholder : tAuth.min8CharsPlaceholder}
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    tabIndex={0}
                    onMouseDown={(e) => {
                      // Prevent stealing focus so keyboard on mobile Safari doesn't close!
                      e.preventDefault();
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShow((prev) => !prev);
                    }}
                    aria-label={show ? tAuth.hidePasswordAria : tAuth.showPasswordAria}
                    title={show ? tAuth.hidePasswordAria : tAuth.showPasswordAria}
                  >
                    {show ? (
                      <EyeOff aria-hidden="true" className="w-5 h-5 pointer-events-none" />
                    ) : (
                      <Eye aria-hidden="true" className="w-5 h-5 pointer-events-none" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Confirm password field (new-password mode) */}
            {mode === "new-password" && (
              <div className="auth-field">
                <label htmlFor="auth-confirm-password">
                  <span>{tAuth.confirmNewPasswordLabel}</span>
                </label>
                <div className="auth-input-wrapper">
                  <LockKeyhole aria-hidden="true" />
                  <input
                    id="auth-confirm-password"
                    name="confirmPassword"
                    required
                    minLength={8}
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={tAuth.repeatPasswordPlaceholder}
                    autoComplete="new-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck="false"
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    tabIndex={0}
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setShowConfirm((prev) => !prev);
                    }}
                    aria-label={showConfirm ? tAuth.hidePasswordAria : tAuth.showPasswordAria}
                    title={showConfirm ? tAuth.hidePasswordAria : tAuth.showPasswordAria}
                  >
                    {showConfirm ? (
                      <EyeOff aria-hidden="true" className="w-5 h-5 pointer-events-none" />
                    ) : (
                      <Eye aria-hidden="true" className="w-5 h-5 pointer-events-none" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Age Verification & Verifiable Consent (Task H15 - DPDP Act / COPPA) */}
            {mode === "signup" && (
              <div
                className="age-consent-section"
                style={{
                  background: "rgba(14, 69, 71, 0.04)",
                  border: "1px solid var(--line)",
                  borderRadius: "14px",
                  padding: "16px",
                  margin: "14px 0",
                  fontSize: "13px",
                  lineHeight: "1.4",
                }}
              >
                <div style={{ fontWeight: 600, color: "var(--ink)", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>{tAuth.ageEligibilityHeading}</span>
                </div>
                <p style={{ margin: "0 0 10px 0", color: "var(--muted)", fontSize: "12px" }}>
                  {tAuth.ageEligibilityDesc}
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="ageCategory"
                      value="adult_18_plus"
                      checked={ageCategory === "adult_18_plus"}
                      onChange={() => setAgeCategory("adult_18_plus")}
                      style={{ marginTop: "2px" }}
                    />
                    <span>
                      <b>{tAuth.ageAdultLabel}</b> — {tAuth.ageAdultDesc}
                    </span>
                  </label>

                  <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="ageCategory"
                      value="guardian_assisted"
                      checked={ageCategory === "guardian_assisted"}
                      onChange={() => setAgeCategory("guardian_assisted")}
                      style={{ marginTop: "2px" }}
                    />
                    <span>
                      <b>{tAuth.ageGuardianLabel}</b> — {tAuth.ageGuardianDesc}
                    </span>
                  </label>

                  <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="ageCategory"
                      value="minor_unassisted"
                      checked={ageCategory === "minor_unassisted"}
                      onChange={() => setAgeCategory("minor_unassisted")}
                      style={{ marginTop: "2px" }}
                    />
                    <span style={{ color: "var(--muted)" }}>
                      <b>{tAuth.ageMinorLabel}</b> ({tAuth.ageMinorSub})
                    </span>
                  </label>
                </div>

                {ageCategory === "guardian_assisted" && (
                  <div
                    style={{
                      background: "rgba(255, 255, 255, 0.7)",
                      border: "1px solid var(--line)",
                      borderRadius: "10px",
                      padding: "12px",
                      marginBottom: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <label htmlFor="auth-guardian-name" style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                        {tAuth.guardianNameLabel} <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <input
                        id="auth-guardian-name"
                        type="text"
                        required
                        value={guardianName}
                        onChange={(e) => setGuardianName(e.target.value)}
                        placeholder={tAuth.guardianNamePlaceholder}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid var(--line)",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-guardian-rel" style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}>
                        {tAuth.guardianRelLabel} <span style={{ color: "#dc2626" }}>*</span>
                      </label>
                      <select
                        id="auth-guardian-rel"
                        value={guardianRelationship}
                        onChange={(e) => setGuardianRelationship(e.target.value as "parent" | "legal_guardian" | "authorized_caregiver")}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid var(--line)",
                          fontSize: "13px",
                          background: "#fff",
                        }}
                      >
                        <option value="parent">{tAuth.relParent}</option>
                        <option value="legal_guardian">{tAuth.relLegalGuardian}</option>
                        <option value="authorized_caregiver">{tAuth.relAuthorizedCaregiver}</option>
                      </select>
                    </div>
                  </div>
                )}

                {ageCategory === "minor_unassisted" && (
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      color: "#991b1b",
                      borderRadius: "10px",
                      padding: "10px 12px",
                      marginBottom: "12px",
                      fontSize: "12px",
                      lineHeight: "1.4",
                    }}
                  >
                    ⚠️ <b>{tAuth.minorRestrictionTitle}:</b> {tAuth.minorRestrictionDesc}
                  </div>
                )}

                <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", cursor: "pointer", marginTop: "8px" }}>
                  <input
                    type="checkbox"
                    id="auth-consent-confirmed"
                    checked={consentConfirmed}
                    onChange={(e) => setConsentConfirmed(e.target.checked)}
                    required
                    style={{ marginTop: "2px" }}
                  />
                  <span style={{ fontSize: "12px", color: "var(--ink)" }}>
                    {tAuth.consentCheckboxTextBefore}{" "}
                    <Link href="/privacy" target="_blank" style={{ textDecoration: "underline", color: "var(--primary)" }}>{tAuth.privacyPolicyLink}</Link>{" "}
                    {dict.common.and}{" "}
                    <Link href="/terms" target="_blank" style={{ textDecoration: "underline", color: "var(--primary)" }}>{tAuth.termsLink}</Link>.
                  </span>
                </label>
              </div>
            )}

            {/* Cloudflare Turnstile Bot Protection (Task 6.3) */}
            {(mode === "login" || mode === "signup" || mode === "forgot") && (
              <Turnstile
                onVerify={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken("")}
              />
            )}

            {error && (
              <div
                className="auth-error-box"
                role="alert"
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  color: "#991b1b",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  margin: "12px 0",
                  fontSize: "13px",
                  lineHeight: "1.4",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span style={{ fontSize: "16px" }}>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div
                className="auth-message-box"
                role="status"
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  color: "#166534",
                  borderRadius: "12px",
                  padding: "12px 14px",
                  margin: "12px 0",
                  fontSize: "13px",
                  lineHeight: "1.4",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span style={{ fontSize: "16px" }}>✓</span>
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              className="primary auth-submit"
              disabled={busy || backoffSeconds > 0}
              aria-busy={busy}
            >
              {busy
                ? mode === "login"
                  ? tAuth.signingInBtn
                  : tAuth.pleaseWaitBtn
                : backoffSeconds > 0
                ? interpolate(tAuth.backoffNotice, { seconds: backoffSeconds })
                : mode === "login"
                ? tAuth.signIn
                : mode === "signup"
                ? tAuth.createAccount
                : mode === "forgot"
                ? tAuth.sendRecoveryCodeBtn
                : mode === "verify"
                ? tAuth.verifyCodeBtn
                : tAuth.saveNewPasswordBtn}
            </button>
          </form>

          {(mode === "login" || mode === "signup") && (
            <>
              <div className="auth-divider">
                <span>{tAuth.or}</span>
              </div>
              <button
                type="button"
                className="google-auth-button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                aria-label={tAuth.continueWithGoogle}
              >
                <svg className="google-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{tAuth.continueWithGoogle}</span>
              </button>
              <button
                type="button"
                className="facebook-auth-button"
                disabled={busy}
                onClick={handleFacebookSignIn}
                aria-label={tAuth.continueWithFacebook}
              >
                <svg className="facebook-icon" viewBox="0 0 24 24" width="20" height="20" fill="#1877F2" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>{tAuth.continueWithFacebook}</span>
              </button>
            </>
          )}

          {/* Action Links */}
          {mode === "login" && (
            <>
              <button
                type="button"
                className="text-link"
                onClick={() => switchMode("forgot")}
              >
                {tAuth.forgotPassword}
              </button>
              <p className="auth-switch">
                {tAuth.newToNeurovia}{" "}
                <a
                  href={`/auth?mode=signup${portal === "doctor" ? "&portal=doctor" : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("signup");
                  }}
                >
                  {tAuth.createAccount}
                </a>
              </p>
            </>
          )}

          {mode === "signup" && (
            <>
              <button
                type="button"
                className="text-link"
                disabled={busy || !email}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current) return;
                  busyRef.current = true;
                  setBusy(true);
                  setError("");
                  try {
                    const { error: resendErr } = await supabase.auth.resend({
                      type: "signup",
                      email,
                      options: {
                        emailRedirectTo: `${window.location.origin}/auth/callback${
                          portal === "doctor" ? "?portal=doctor" : ""
                        }`,
                      },
                    });
                    if (resendErr) setError(translateError(resendErr.message));
                    else setMessage(tAuth.confirmationSent);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? tAuth.pleaseWaitBtn : tAuth.resendConfirmation}
              </button>
              <p className="auth-switch">
                {tAuth.alreadyRegistered}{" "}
                <a
                  href={`/auth${portal === "doctor" ? "?portal=doctor" : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("login");
                  }}
                >
                  {tAuth.signIn}
                </a>
              </p>
            </>
          )}

          {mode === "forgot" && (
            <>
              <a
                href={`/auth?mode=verify${portal === "doctor" ? "&portal=doctor" : ""}`}
                className="text-link"
                onClick={(e) => {
                  e.preventDefault();
                  switchMode("verify");
                }}
              >
                {tAuth.alreadyHaveCodeLink}
              </a>
              <p className="auth-switch">
                {tAuth.rememberPasswordPrompt}{" "}
                <a
                  href={`/auth${portal === "doctor" ? "?portal=doctor" : ""}`}
                  onClick={(e) => {
                    e.preventDefault();
                    switchMode("login");
                  }}
                >
                  {tAuth.signIn}
                </a>
              </p>
            </>
          )}

          {mode === "verify" && (
            <>
              <button
                type="button"
                className="text-link"
                style={{ fontWeight: 600, color: "var(--link)" }}
                onClick={() => {
                  switchMode("new-password");
                  setMessage(tAuth.msgChooseNewPassword);
                }}
              >
                🔗 {tAuth.tappedEmailLink}
              </button>
              <button
                type="button"
                className="text-link"
                disabled={busy || !email}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current || !email) return;
                  busyRef.current = true;
                  setBusy(true);
                  setError("");
                  try {
                    const { error: resetErr } =
                      await supabase.auth.resetPasswordForEmail(email, {
                        redirectTo: `${window.location.origin}/auth/callback?recovery=1`,
                      });
                    if (resetErr) setError(translateError(resetErr.message));
                    else setMessage(`${tAuth.confirmationSent} (${email})`);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? tAuth.pleaseWaitBtn : tAuth.resendRecoveryCodeBtn}
              </button>
              <p className="auth-switch">
                {tAuth.tryAnotherEmail}{" "}
                <button
                  type="button"
                  onClick={() => switchMode("forgot")}
                >
                  {dict.common.back}
                </button>
              </p>
            </>
          )}

          {mode === "new-password" && (
            <button
              type="button"
              className="text-link"
              onClick={() => switchMode("login")}
            >
              {tAuth.cancelReturnSignIn}
            </button>
          )}

          <div className="auth-trust">
            <ShieldCheck />
            <span>
              {tAuth.supabaseFooterNote}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
