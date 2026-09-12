"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, Brain, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Mode = "login" | "signup" | "forgot" | "verify" | "new-password";

export default function AuthPage() {
  const [mode,setMode]=useState<Mode>("login"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[otp,setOtp]=useState(""),[show,setShow]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[message,setMessage]=useState("");
  const busyRef=useRef(false);
  const [portal,setPortal]=useState<"care"|"doctor">("care");
  useEffect(()=>{
    const params=new URLSearchParams(window.location.search);
    const doctor=params.get("portal")==="doctor";
    const recovery=params.get("recovery")==="1";
    // URL-dependent onboarding is synchronized once after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPortal(doctor?"doctor":"care");
    if(params.has("error")) setError("Confirmation failed or Supabase is not configured. Request a fresh email link.");
    if(recovery) setMode("new-password");
    try {
      supabase.auth.getSession().then(({data})=>{if(data.session&&!recovery)window.location.replace(doctor?"/dashboard?portal=doctor":"/dashboard")});
      const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{if(event==="PASSWORD_RECOVERY")setMode("new-password")});
      return ()=>subscription.unsubscribe();
    } catch(error) { setError(error instanceof Error?error.message:"Authentication is not configured"); }
  },[]);
  const submit=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();if(busyRef.current)return;busyRef.current=true;setBusy(true);setError("");setMessage("");try{
    // Read the live form values as well as React state. iOS Password AutoFill
    // can populate inputs without firing React's onChange handler.
    const values = new FormData(e.currentTarget);
    const submittedEmail = String(values.get("email") || email).trim();
    const submittedPassword = String(values.get("password") || password);
    const submittedName = String(values.get("name") || name).trim();
    const submittedOtp = String(values.get("otp") || otp).trim();
    if(mode==="login"){const {error}=await supabase.auth.signInWithPassword({email:submittedEmail,password:submittedPassword});if(error)throw error;window.location.replace(portal==="doctor"?"/dashboard?portal=doctor":"/dashboard");}
    if(mode==="signup"){const {data,error}=await supabase.auth.signUp({email:submittedEmail,password:submittedPassword,options:{data:{full_name:submittedName},emailRedirectTo:`${window.location.origin}/auth/callback${portal==="doctor"?"?portal=doctor":""}`}});if(error)throw error;if(data.session)window.location.replace(portal==="doctor"?"/dashboard?portal=doctor":"/dashboard");else setMessage("Check your email to confirm your Neurovia account.");}
    if(mode==="forgot"){const {error}=await supabase.auth.resetPasswordForEmail(submittedEmail,{redirectTo:`${window.location.origin}/auth/callback?recovery=1`});if(error)throw error;setMessage("If that account exists, a password recovery link has been sent. Open it in this browser.");}
    if(mode==="verify"){const {error}=await supabase.auth.verifyOtp({email:submittedEmail,token:submittedOtp,type:"email"});if(error)throw error;setMode("new-password");setMessage("Code verified. Choose a new password.");}
    if(mode==="new-password"){const {error}=await supabase.auth.updateUser({password:submittedPassword});if(error)throw error;window.location.replace("/dashboard");}
  }catch(err){setError(err instanceof Error?err.message:"We could not complete that request.")}finally{busyRef.current=false;setBusy(false)}};
  const title={login:"Welcome back",signup:"Create your care space",forgot:"Recover your account",verify:"Enter your code","new-password":"Choose a new password"}[mode];
  return <main className="auth-page"><section className="auth-story"><Link href="/" className="auth-brand"><span><Brain/></span><b>Neurovia</b></Link><div><span className="privacy-pill"><ShieldCheck/> Private by design</span><h1>Care that remembers what matters.</h1><p>Your activities, reminders and care circle stay protected behind your personal account.</p></div><small>Supportive information only — not a substitute for medical care.</small></section><section className="auth-panel"><div className="auth-box"><Link href="/" className="back-link"><ArrowLeft/> Back to home</Link><div className="portal-switch" role="tablist" aria-label="Choose sign-in portal"><button type="button" className={portal==="care"?"active":""} onClick={()=>setPortal("care")}>Patient / caregiver</button><button type="button" className={portal==="doctor"?"active":""} onClick={()=>setPortal("doctor")}>Doctor portal</button></div><div className="auth-heading"><span>{portal==="doctor"?<Brain/>:<LockKeyhole/>}</span><h2>{portal==="doctor"&&mode==="login"?"Doctor sign in":title}</h2><p>{mode==="login"?(portal==="doctor"?"Open your clinical workspace.":"Sign in with your Neurovia ID."):mode==="signup"?(portal==="doctor"?"Create a doctor account. Professional verification is required.":"One secure account for patients and caregivers."):"We’ll help you safely return to your care space."}</p></div><form onSubmit={submit}>
    {mode==="signup"&&<label className="auth-field"><span>Your name</span><div><KeyRound/><input name="name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Full name" autoComplete="name"/></div></label>}
    {mode!=="new-password"&&<label className="auth-field"><span>Email address</span><div><Mail/><input name="email" required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email"/></div></label>}
    {(mode==="login"||mode==="signup"||mode==="new-password")&&<label className="auth-field"><span>{mode==="new-password"?"New password":"Password"}</span><div><LockKeyhole/><input name="password" required minLength={8} type={show?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode==="login"?"current-password":"new-password"}/><button type="button" onClick={()=>setShow(!show)} aria-label={show?"Hide password":"Show password"}>{show?<EyeOff/>:<Eye/>}</button></div></label>}
    {mode==="verify"&&<label className="auth-field"><span>Six-digit code</span><div><KeyRound/><input name="otp" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,""))} placeholder="000000" autoComplete="one-time-code"/></div></label>}
    {error&&<p className="auth-error" role="alert">{error}</p>}{message&&<p className="auth-message" role="status">{message}</p>}
    <button className="primary auth-submit" disabled={busy} aria-busy={busy}>{busy?"Please wait…":mode==="login"?"Sign in":mode==="signup"?"Create account":mode==="forgot"?"Send recovery link":mode==="verify"?"Verify code":"Save new password"}</button>
  </form>{mode==="login"&&<><button className="text-link" onClick={()=>{setMode("forgot");setError("")}}>Forgot password?</button><p className="auth-switch">New to Neurovia? <button onClick={()=>{setMode("signup");setError("")}}>Create an account</button></p></>}{mode==="signup"&&<><button className="text-link" disabled={busy||!email} aria-busy={busy} onClick={async()=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);setError("");try{const {error}=await supabase.auth.resend({type:"signup",email,options:{emailRedirectTo:`${window.location.origin}/auth/callback${portal==="doctor"?"?portal=doctor":""}`}});if(error)setError(error.message);else setMessage("A new confirmation email was sent.")}finally{busyRef.current=false;setBusy(false)}}}>{busy?"Sending…":"Resend confirmation email"}</button><p className="auth-switch">Already registered? <button onClick={()=>{setMode("login");setError("")}}>Sign in</button></p></>}{(mode==="forgot"||mode==="verify")&&<button className="text-link" onClick={()=>{setMode("login");setError("")}}>Return to sign in</button>}<div className="auth-trust"><ShieldCheck/><span>Your password is handled by Supabase Auth and is never stored by Neurovia.</span></div></div></section></main>
}
