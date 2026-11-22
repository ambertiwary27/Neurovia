"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Gamepad2,
  HeartHandshake,
  Languages,
  MapPin,
  Mic,
  Sparkles,
  Stethoscope,
} from "lucide-react";

export default function OverviewPage() {
  const [activeTab, setActiveTab] = useState<"features" | "ai" | "architecture" | "languages">("features");

  const scrollToSection = (id: string, tab: "features" | "ai" | "architecture" | "languages") => {
    setActiveTab(tab);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-slate-900 selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      {/* Top Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/85 border-b border-stone-200/80 px-4 sm:px-8 py-3.5 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Neurovia</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Live System
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Cognitive care & memory preservation platform</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-stone-100/80 p-1 rounded-xl border border-stone-200 text-xs font-medium text-slate-600">
            <button
              onClick={() => scrollToSection("features", "features")}
              className={`px-3 py-1.5 rounded-lg transition ${activeTab === "features" ? "bg-white text-indigo-700 shadow-sm font-semibold" : "hover:text-slate-900"}`}
            >
              Key Capabilities
            </button>
            <button
              onClick={() => scrollToSection("ai", "ai")}
              className={`px-3 py-1.5 rounded-lg transition ${activeTab === "ai" ? "bg-white text-indigo-700 shadow-sm font-semibold" : "hover:text-slate-900"}`}
            >
              AI & Clinical ML
            </button>
            <button
              onClick={() => scrollToSection("architecture", "architecture")}
              className={`px-3 py-1.5 rounded-lg transition ${activeTab === "architecture" ? "bg-white text-indigo-700 shadow-sm font-semibold" : "hover:text-slate-900"}`}
            >
              Architecture & Stack
            </button>
            <button
              onClick={() => scrollToSection("languages", "languages")}
              className={`px-3 py-1.5 rounded-lg transition ${activeTab === "languages" ? "bg-white text-indigo-700 shadow-sm font-semibold" : "hover:text-slate-900"}`}
            >
              Languages (NER)
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/pricing"
              className="text-xs sm:text-sm font-semibold px-3 py-2 rounded-xl text-indigo-700 hover:bg-indigo-50 border border-indigo-200 transition"
            >
              Pricing & Plans
            </Link>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/25 transition active:scale-95"
            >
              Launch App
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-8 border-b border-stone-200/60 bg-gradient-to-b from-stone-50/50 via-white/80 to-[#f7f5f0]">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/70 text-indigo-700 text-xs font-semibold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Comprehensive Project Overview & Clinical Blueprint</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 leading-[1.15]">
            Dignified, Adaptive Care for <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 via-violet-600 to-teal-600">
              Patients, Families & Clinicians
            </span>
          </h1>

          <p className="max-w-3xl mx-auto text-base sm:text-lg text-slate-600 leading-relaxed">
            <strong>Neurovia</strong> is an end-to-end neurocognitive support system built to bridge clinical memory exercises,
            autobiographical reminiscence therapy, real-time geofenced patient safety, and longitudinal ML trajectory analytics.
            Engineered specifically with high-contrast accessibility and native multilingual voice support for intergenerational households.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <Link
              href="/auth"
              className="px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-lg shadow-slate-900/15 transition flex items-center gap-2 active:scale-95"
            >
              Explore Live System
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-600/20 transition flex items-center gap-2 active:scale-95"
            >
              <Sparkles className="w-4 h-4" />
              Care Tiers (From ₹1)
            </Link>
            <Link
              href="/auth?portal=doctor"
              className="px-6 py-3 rounded-2xl bg-white hover:bg-stone-50 text-slate-800 text-sm font-bold border border-stone-300/80 shadow-xs transition flex items-center gap-2 active:scale-95"
            >
              <Stethoscope className="w-4 h-4 text-indigo-600" />
              Doctor Portal Preview
            </Link>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 max-w-4xl mx-auto pt-8">
            <div className="p-4 rounded-2xl bg-white/90 border border-stone-200 shadow-xs text-center">
              <div className="font-serif text-2xl sm:text-3xl font-bold text-indigo-700">10+</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Adaptive Cognitive Games</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 border border-stone-200 shadow-xs text-center">
              <div className="font-serif text-2xl sm:text-3xl font-bold text-teal-700">50</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Difficulty Progression Levels</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 border border-stone-200 shadow-xs text-center">
              <div className="font-serif text-2xl sm:text-3xl font-bold text-violet-700">7</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Regional & Indian Languages</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 border border-stone-200 shadow-xs text-center">
              <div className="font-serif text-2xl sm:text-3xl font-bold text-rose-700">0%</div>
              <div className="text-xs font-medium text-slate-500 mt-1">Surveillance Consent Policy</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area with Navigation */}
      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-16">
        
        {/* Core Pillars / Capabilities Section */}
        <section id="features" className="space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900">Core Capabilities of Neurovia</h2>
            <p className="text-sm text-slate-500 mt-2">
              Every subsystem has been calibrated for cognitive clarity, dignified interaction, and family reassurance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Card 1: Adaptive Games */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
                  <Gamepad2 className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Adaptive Cognitive Gym</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  10 clinically guided activities targeting discrete neurological domains: working memory, visuospatial reasoning, semantic fluency, routine sequencing, and facial association.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Color Recall & Word Scramble</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Routine Sequencing & Wayfinding</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Face-Name Association with loved ones</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-indigo-600 font-semibold">
                <span>Multi-Armed Bandit Level Tuning</span>
                <span>50 Levels</span>
              </div>
            </div>

            {/* Card 2: Memory Board */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Autobiographical Memory Board</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Digital reminiscence therapy to preserve identity and reduce sundowning agitation. Patients store photos, voice recordings, and important life stories tagged with dates and family members.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Private cloud-encrypted storage</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Kinship network & Family tree</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Contextual AI answers personal queries</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-indigo-600 font-semibold">
                <span>Reminiscence Therapy</span>
                <span>Cloud Synced</span>
              </div>
            </div>

            {/* Card 3: Geofence & Safety */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
                  <MapPin className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Safety Zone & Silent SOS</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Caregivers configure a circular perimeter with instant boundary violation warnings. Includes jitter filtering to eliminate false GPS alarms caused by weak satellite fixes.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Consecutive reading jitter filter</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Automated Fast2SMS emergency SMS</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Instant 1-tap WhatsApp alert with GPS pin</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-rose-600 font-semibold">
                <span>Real-time GPS Monitoring</span>
                <span>Fast2SMS + WA</span>
              </div>
            </div>

            {/* Card 4: Cognitive Analytics */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Cognitive Trend Insights</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Longitudinal cognitive assessment mapping standardized gameplay parameters to supportive trend insights with explainable trend factors.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Slope analysis & volatility penalties</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Multi-domain radar charts (5 domains)</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Caregiver burnout assessment (Zarit scale)</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-teal-600 font-semibold">
                <span>Explainable Trend Factors</span>
                <span>Doctor-Ready PDF Summary</span>
              </div>
            </div>

            {/* Card 5: Voice First */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Voice-First Accessibility</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Hands-free natural navigation built for seniors who struggle with complex touch gestures. Incorporates local Small Language Model (SLM) intent extraction and Web Speech TTS.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Gentle reminder spoken announcements</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Voice Assistant for memory navigation</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Spoken feedback in 7 languages</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-violet-600 font-semibold">
                <span>Natural Language Intent</span>
                <span>Web Speech API</span>
              </div>
            </div>

            {/* Card 6: Doctor & Caregiver Portal */}
            <div className="p-6 rounded-3xl bg-white border border-stone-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl font-bold text-slate-900">Doctor & Caregiver Collaboration</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Dedicated portal for clinicians to track linked patients, review longitudinal cognitive trajectories, verify registration numbers, and schedule remote consultation calls.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified doctor credentials & directory</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Consultation scheduling & video rooms</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> One-click longitudinal doctor-ready PDF summary</li>
                </ul>
              </div>
              <div className="mt-6 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-emerald-600 font-semibold">
                <span>Multi-Role RBAC</span>
                <span>Tele-Consult Ready</span>
              </div>
            </div>

          </div>
        </section>

        {/* AI & Cognitive Insights Section */}
        <section id="ai" className="p-8 sm:p-10 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
              Cognitive Insights Architecture
            </span>
            <h2 className="font-serif text-3xl font-bold text-slate-900 mt-3">How Neurovia Evaluates Cognitive Trajectories</h2>
            <p className="text-sm text-slate-600 max-w-3xl mt-2 leading-relaxed">
              Designed with care for individuals and families, Neurovia measures engagement, consistency, and cognitive trends over time while keeping technical complexities out of the way of daily care.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-bold">1</span>
                Adaptive Exercise Flow
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dynamically balances reinforcement of known domains with exploration of unpracticed cognitive areas, preventing over-repetition and cognitive fatigue.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-violet-600 text-white text-xs flex items-center justify-center font-bold">2</span>
                Longitudinal Trends
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Calculates rolling 7-day and 30-day statistical slopes across raw reaction latency, miss rates, and sequencing accuracies with volatility penalties.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs flex items-center justify-center font-bold">3</span>
                Explainable Trend Factors
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Produces natural-language summaries explaining which behavioral variables influenced trend changes, offering clear insights to families and doctors.
              </p>
            </div>
          </div>

          {/* Collapsible Clinician / Neurologist Deep-Dive */}
          <details className="group rounded-2xl border border-stone-200 bg-stone-50/60 p-5 transition-all">
            <summary className="flex items-center justify-between cursor-pointer list-none text-xs sm:text-sm font-bold text-slate-800 select-none">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-indigo-600" />
                <span>For Clinicians & Neurologists: Technical Architecture & Methodology</span>
              </div>
              <span className="text-indigo-600 group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div className="mt-4 pt-4 border-t border-stone-200/80 text-xs text-slate-600 space-y-3 leading-relaxed">
              <p>
                <strong>Mathematical Modeling:</strong> Gameplay metrics normalize latency and accuracy across 5 distinct domains (Memory, Executive Function, Attention, Language, Visuospatial).
              </p>
              <p>
                <strong>Explainable Trend Factors:</strong> Feature attribution isolates primary variance contributors across rolling 30-day windows to distinguish benign transient fluctuations from sustained behavioral slope degradation.
              </p>
              <p>
                <strong>Clinical Integration:</strong> One-click PDF summaries export longitudinal trend timelines formatted for clinical intake discussions.
              </p>
            </div>
          </details>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-start gap-3">
            <span className="text-base">⚠️</span>
            <div>
              <strong>Non-Diagnostic Notice:</strong> Neurovia is a supportive monitoring tool. It does not diagnose, treat, or replace professional clinical care. All cognitive scores and risk classifications are longitudinal monitoring indicators intended to support doctor-patient dialogue.
            </div>
          </div>
        </section>

        {/* Technical Stack Section */}
        <section id="architecture" className="space-y-6">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="font-serif text-3xl font-bold text-slate-900">Technical Foundation & Stack</h2>
            <p className="text-sm text-slate-500 mt-1">Built with high-resilience modern web technologies.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-stone-200 text-center">
              <strong className="text-slate-900 text-sm block">Next.js 16 (App Router)</strong>
              <span className="text-xs text-slate-500">React 19 & Serverless APIs</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200 text-center">
              <strong className="text-slate-900 text-sm block">Supabase PostgreSQL</strong>
              <span className="text-xs text-slate-500">Row Level Security (RLS)</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200 text-center">
              <strong className="text-slate-900 text-sm block">Web Speech & SLM</strong>
              <span className="text-xs text-slate-500">On-device Voice Intelligence</span>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-stone-200 text-center">
              <strong className="text-slate-900 text-sm block">Leaflet GIS & Fast2SMS</strong>
              <span className="text-xs text-slate-500">Geofencing & Silent Alerting</span>
            </div>
          </div>
        </section>

        {/* Multilingual Support Table */}
        <section id="languages" className="p-8 rounded-3xl bg-white border border-stone-200 shadow-xs space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif text-2xl font-bold text-slate-900">Multilingual Inclusivity (Northeast Focus)</h3>
              <p className="text-xs text-slate-500">Native UI, voice intent recognition, and speech synthesis across 7 languages.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">English</span>
              <span className="text-slate-500">Default global locale</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Hindi (हिंदी)</span>
              <span className="text-slate-500">Full voice & text support</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Assamese (অসমীয়া)</span>
              <span className="text-slate-500">NER native regional care</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Bengali (বাংলা)</span>
              <span className="text-slate-500">Full UI & auditory support</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Khasi (Meghalaya)</span>
              <span className="text-slate-500">Indigenous NER support</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Manipuri (মৈতৈলোন্)</span>
              <span className="text-slate-500">Meitei script integration</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Nagamese</span>
              <span className="text-slate-500">Nagaland vernacular care</span>
            </div>
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
              <span className="font-bold text-slate-800 block">Extensible i18n</span>
              <span className="text-slate-500">Dynamic locale resolver</span>
            </div>
          </div>
        </section>

        {/* Call to action footer banner */}
        <section className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-indigo-900 via-slate-900 to-violet-950 text-white text-center space-y-6 shadow-xl">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight">
            Ready to experience Neurovia?
          </h2>
          <p className="text-sm sm:text-base text-indigo-200 max-w-2xl mx-auto leading-relaxed">
            Open the live application, test the adaptive cognitive gym, or connect a caregiver account to see the full patient care loop in action.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/pricing"
              className="px-6 py-3.5 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-bold shadow-md transition active:scale-95 flex items-center gap-2"
            >
              View Pricing (From ₹1)
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth"
              className="px-6 py-3.5 rounded-2xl bg-white text-slate-900 hover:bg-stone-100 text-sm font-bold shadow-md transition active:scale-95 flex items-center gap-2"
            >
              Get Started Now
            </Link>
            <Link
              href="/"
              className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold border border-white/20 transition active:scale-95"
            >
              Return to Landing Page
            </Link>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200/80 bg-white py-8 px-4 sm:px-8 text-center text-xs text-slate-500 space-y-2">
        <p>© {new Date().getFullYear()} Neurovia. Built with care for patients and their caregivers.</p>
        <p>Supportive information only — not a substitute for professional medical diagnosis or clinical treatment.</p>
      </footer>
    </div>
  );
}
