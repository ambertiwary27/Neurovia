"use client";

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

type Mode = "login" | "signup" | "forgot" | "verify" | "new-password";

export default function AuthPage() {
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
  const busyRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const doctor = params.get("portal") === "doctor";
    const recovery =
      params.get("recovery") === "1" || params.get("type") === "recovery";

    setPortal(doctor ? "doctor" : "care");

    if (params.has("error")) {
      setError("Confirmation failed or link expired. Request a fresh recovery code.");
    }

    if (recovery) {
      setMode("new-password");
      setMessage("Verification successful. Please enter your new password below.");
    }

    try {
      supabase.auth.getSession().then(({ data }) => {
        // Only redirect to dashboard if this is NOT a password recovery flow
        if (data.session && !recovery && mode !== "new-password") {
          window.location.replace(
            doctor ? "/dashboard?portal=doctor" : "/dashboard"
          );
        }
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") {
          setMode("new-password");
          setMessage("Choose a new password for your account.");
        }
      });

      return () => subscription.unsubscribe();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication is not configured"
      );
    }
  }, [mode]);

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
        const { error: loginErr } = await supabase.auth.signInWithPassword({
          email: submittedEmail,
          password: submittedPassword,
        });
        if (loginErr) throw loginErr;
        window.location.replace(
          portal === "doctor" ? "/dashboard?portal=doctor" : "/dashboard"
        );
      }

      // 2. SIGNUP
      if (mode === "signup") {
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
          window.location.replace(
            portal === "doctor" ? "/dashboard?portal=doctor" : "/dashboard"
          );
        } else {
          setMessage("Check your email to confirm your Neurovia account.");
        }
      }

      // 3. FORGOT PASSWORD (Send 6-digit recovery code & link)
      if (mode === "forgot") {
        if (!submittedEmail) throw new Error("Please enter your email address.");
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
          submittedEmail,
          {
            redirectTo: `${window.location.origin}/auth/callback?recovery=1`,
          }
        );
        if (resetErr) throw resetErr;

        // Transition to code verification mode
        setEmail(submittedEmail);
        setMode("verify");
        setMessage(
          `A recovery code has been sent to ${submittedEmail}. Check your inbox (or spam) and enter the code below.`
        );
      }

      // 4. VERIFY RECOVERY CODE (Supports 6 to 8 digits)
      if (mode === "verify") {
        if (!submittedEmail) throw new Error("Please enter your email address.");
        if (!submittedOtp || submittedOtp.length < 6 || submittedOtp.length > 8) {
          throw new Error("Please enter the complete recovery code from your email (6 to 8 digits).");
        }

        // Verify OTP with type: 'recovery'
        const { data: verifyData, error: verifyErr } =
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
        setMode("new-password");
        setOtp("");
        setMessage(
          "Code verified successfully! Please enter your new password below."
        );
      }

      // 5. SET NEW PASSWORD & LOGOUT TO DESIRED DEVICE
      if (mode === "new-password") {
        if (submittedPassword.length < 8) {
          throw new Error("Password must be at least 8 characters long.");
        }
        if (submittedConfirm && submittedPassword !== submittedConfirm) {
          throw new Error("Passwords do not match. Please re-enter.");
        }

        const { error: updateErr } = await supabase.auth.updateUser({
          password: submittedPassword,
        });
        if (updateErr) throw updateErr;

        // Sign out of recovery session so the user can explicitly log in
        // on their desired device with the new password
        await supabase.auth.signOut().catch(() => {});

        setMode("login");
        setPassword("");
        setConfirmPassword("");
        setMessage(
          "Password updated successfully! You can now sign in with your new password on any device."
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "We could not complete that request."
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const titles: Record<Mode, string> = {
    login: "Welcome back",
    signup: "Create your care space",
    forgot: "Recover your account",
    verify: "Enter recovery code",
    "new-password": "Choose a new password",
  };

  return (
    <main className="auth-page">
      <section className="auth-story">
        <Link href="/" className="auth-brand">
          <span>
            <Brain />
          </span>
          <b>Neurovia</b>
        </Link>
        <div>
          <span className="privacy-pill">
            <ShieldCheck /> Private by design
          </span>
          <h1>Care that remembers what matters.</h1>
          <p>
            Your activities, reminders and care circle stay protected behind
            your personal account.
          </p>
        </div>
        <small>
          Supportive information only — not a substitute for medical care.
        </small>
      </section>

      <section className="auth-panel">
        <div className="auth-box">
          <Link href="/" className="back-link">
            <ArrowLeft /> Back to home
          </Link>

          <div
            className="portal-switch"
            role="tablist"
            aria-label="Choose sign-in portal"
          >
            <button
              type="button"
              className={portal === "care" ? "active" : ""}
              onClick={() => setPortal("care")}
            >
              Patient / caregiver
            </button>
            <button
              type="button"
              className={portal === "doctor" ? "active" : ""}
              onClick={() => setPortal("doctor")}
            >
              Doctor portal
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
                ? "Doctor sign in"
                : titles[mode]}
            </h2>
            <p>
              {mode === "login"
                ? portal === "doctor"
                  ? "Open your clinical workspace."
                  : "Sign in with your Neurovia ID."
                : mode === "signup"
                ? portal === "doctor"
                  ? "Create a doctor account. Professional verification is required."
                  : "One secure account for patients and caregivers."
                : mode === "forgot"
                ? "We’ll send a recovery code and secure reset link to your email."
                : mode === "verify"
                ? "Enter the recovery code from your email to verify your identity."
                : "Enter your new password to finish recovering your account."}
            </p>
          </div>

          <form onSubmit={submit}>
            {/* Name field for signup */}
            {mode === "signup" && (
              <label className="auth-field">
                <span>Your name</span>
                <div>
                  <KeyRound />
                  <input
                    name="name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    autoComplete="name"
                  />
                </div>
              </label>
            )}

            {/* Email field (for login, signup, forgot, verify) */}
            {mode !== "new-password" && (
              <label className="auth-field">
                <span>Email address</span>
                <div>
                  <Mail />
                  <input
                    name="email"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                </div>
              </label>
            )}

            {/* Code field for verify mode (supports 6 to 8 digits) */}
            {mode === "verify" && (
              <>
                <div
                  style={{
                    background: "rgba(14, 69, 71, 0.06)",
                    border: "1px solid rgba(14, 69, 71, 0.2)",
                    borderRadius: "14px",
                    padding: "14px",
                    margin: "14px 0",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: "#153f45",
                  }}
                >
                  <b>📩 Two ways to reset your password:</b>
                  <p style={{ margin: "6px 0" }}>
                    <b>Option A:</b> Enter the recovery code from your email (e.g. <b>13744803</b>) in the box below.
                  </p>
                  <p style={{ margin: "6px 0 0" }}>
                    <b>Option B:</b> Or tap the blue <b>"Reset password"</b> link in your Gmail to jump straight to creating your new password.
                  </p>
                </div>

                <label className="auth-field">
                  <span>Recovery code (from email)</span>
                  <div>
                    <KeyRound />
                    <input
                      name="otp"
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6,8}"
                      maxLength={8}
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, ""))
                      }
                      placeholder="e.g. 13744803"
                      autoComplete="one-time-code"
                      autoFocus
                    />
                  </div>
                </label>
              </>
            )}

            {/* Password field (login, signup, new-password) */}
            {(mode === "login" ||
              mode === "signup" ||
              mode === "new-password") && (
              <label className="auth-field">
                <span>
                  {mode === "new-password" ? "New password" : "Password"}
                </span>
                <div>
                  <LockKeyhole />
                  <input
                    name="password"
                    required
                    minLength={8}
                    type={show ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShow(!show)}
                    aria-label={show ? "Hide password" : "Show password"}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}

            {/* Confirm password field (new-password mode) */}
            {mode === "new-password" && (
              <label className="auth-field">
                <span>Confirm new password</span>
                <div>
                  <LockKeyhole />
                  <input
                    name="confirmPassword"
                    required
                    minLength={8}
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat your new password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    aria-label={
                      showConfirm ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirm ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </label>
            )}

            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="auth-message" role="status">
                {message}
              </p>
            )}

            <button
              className="primary auth-submit"
              disabled={busy}
              aria-busy={busy}
            >
              {busy
                ? "Please wait…"
                : mode === "login"
                ? "Sign in"
                : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                ? "Send recovery code"
                : mode === "verify"
                ? "Verify code"
                : "Save new password"}
            </button>
          </form>

          {/* Action Links */}
          {mode === "login" && (
            <>
              <button
                className="text-link"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                  setMessage("");
                }}
              >
                Forgot password?
              </button>
              <p className="auth-switch">
                New to Neurovia?{" "}
                <button
                  onClick={() => {
                    setMode("signup");
                    setError("");
                    setMessage("");
                  }}
                >
                  Create an account
                </button>
              </p>
            </>
          )}

          {mode === "signup" && (
            <>
              <button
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
                    if (resendErr) setError(resendErr.message);
                    else setMessage("A new confirmation email was sent.");
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Sending…" : "Resend confirmation email"}
              </button>
              <p className="auth-switch">
                Already registered?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}

          {mode === "forgot" && (
            <>
              <button
                className="text-link"
                onClick={() => {
                  setMode("verify");
                  setError("");
                  setMessage("");
                }}
              >
                Already have a recovery code? Enter code
              </button>
              <p className="auth-switch">
                Remember your password?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError("");
                    setMessage("");
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}

          {mode === "verify" && (
            <>
              <button
                className="text-link"
                style={{ fontWeight: 600, color: "#0e4547" }}
                onClick={() => {
                  setMode("new-password");
                  setError("");
                  setMessage("Create your new password below.");
                }}
              >
                🔗 Tapped the link in email? Click here to set password
              </button>
              <button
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
                    if (resetErr) setError(resetErr.message);
                    else setMessage(`A new recovery code was sent to ${email}.`);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Sending…" : "Resend recovery code"}
              </button>
              <p className="auth-switch">
                Want to try another email?{" "}
                <button
                  onClick={() => {
                    setMode("forgot");
                    setError("");
                    setMessage("");
                  }}
                >
                  Back
                </button>
              </p>
            </>
          )}

          {mode === "new-password" && (
            <button
              className="text-link"
              onClick={() => {
                setMode("login");
                setError("");
                setMessage("");
              }}
            >
              Cancel & return to sign in
            </button>
          )}

          <div className="auth-trust">
            <ShieldCheck />
            <span>
              Your password is handled by Supabase Auth and is never stored by
              Neurovia.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
