import React from "react";

export const metadata = {
  title: "Component Visual Captures | Neurovia",
  robots: { index: false, follow: false },
};

/**
 * Preview screens rendering genuine product UI with sample data
 * for Playwright high-resolution capture.
 * Styled in Sky Blue (#0099FF), Cloudy White (#FDFDFE) and Amber Red (#E8250E).
 */
export default function PreviewScreensPage() {
  return (
    <div className="bg-surface p-4 sm:p-8 space-y-16 max-w-6xl mx-auto font-sans text-ink overflow-x-hidden">
      {/* 1. Patient Today Mobile Screen (Phone Container: 390x780) */}
      <div id="patient-phone-frame" className="max-w-[390px] w-full min-h-[720px] bg-surface rounded-[48px] border-[8px] border-navy p-5 flex flex-col justify-between shadow-2xl relative overflow-hidden select-none mx-auto">
        {/* Dynamic Island / Speaker notch */}
        <div className="w-32 h-5 bg-navy rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-2">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-ink-soft">Monday &bull; Today</span>
            <h1 className="text-2xl font-bold text-ink tracking-tight">Hello, Anand</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-sky text-white flex items-center justify-center font-bold text-sm shadow-md shadow-sky/20">
            AV
          </div>
        </div>

        {/* Primary Today Reminder Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-sky bg-sky/10 px-2.5 py-1 rounded-full border border-sky/20">
              Next Reminder &bull; 2:30 PM
            </span>
            <span className="text-xs font-semibold text-ink-soft">Hydration</span>
          </div>
          <h2 className="text-xl font-bold text-ink">Drink a glass of water</h2>
          <p className="text-sm text-ink-soft leading-relaxed">
            A cool glass of water keeps you refreshed. Maya has kept your favorite pitcher on the counter.
          </p>
          <button className="w-full h-12 bg-accent text-white rounded-xl font-bold text-base flex items-center justify-center shadow-md shadow-accent/25">
            I drank it
          </button>
        </div>

        {/* Daily Exercise Prompt */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-xs text-ink-soft">Daily Activity</span>
            <h3 className="font-bold text-base text-ink">Color Recall</h3>
            <span className="text-xs text-sky font-semibold">Gentle 3-minute session</span>
          </div>
          <button className="h-10 px-4 border-2 border-accent bg-white rounded-xl font-bold text-sm text-accent">
            Begin
          </button>
        </div>

        {/* Family Voice Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky font-bold text-base shrink-0">
            🎙️
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-ink truncate">Maya&apos;s Voice Note</h4>
            <p className="text-xs text-ink-soft truncate">&ldquo;See you at 5:00 PM for evening tea, Papa.&rdquo;</p>
          </div>
          <button className="h-9 px-3 bg-sky text-white rounded-lg text-xs font-bold shrink-0 shadow-xs">
            Listen
          </button>
        </div>

        {/* Bottom SOS Bar */}
        <div className="pt-2 border-t border-slate-200 flex items-center justify-between px-2">
          <div className="text-[11px] text-ink-soft">
            Care space: <span className="font-semibold text-ink">Maya (Daughter)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-accent">1-Tap SOS Ready</span>
          </div>
        </div>

        {/* Sample data label */}
        <div className="text-[10px] text-center text-ink-soft pb-1">
          Sample data &bull; Real Neurovia patient view
        </div>
      </div>

      {/* 2. Caregiver Laptop Screen (Laptop Frame: 760x480) */}
      <div id="caregiver-laptop-frame" className="max-w-[760px] w-full min-h-[480px] bg-surface rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden select-none mx-auto">
        {/* App Nav / Topbar */}
        <div className="h-12 border-b border-slate-200 bg-gradient-to-r from-sky-50 to-white px-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-sky text-white flex items-center justify-center font-bold text-xs shadow-xs">
              N
            </div>
            <span className="font-bold text-sm text-ink">Caregiver Space: Anand Verma</span>
            <span className="text-[11px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
              Home Safe Zone Active
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-ink-soft">
            <span className="text-accent font-bold border-b-2 border-accent py-1">Today</span>
            <span className="hover:text-ink transition">Reminders</span>
            <span className="hover:text-ink transition">Safety</span>
            <span className="hover:text-ink transition">Care Circle</span>
            <span className="w-7 h-7 rounded-full bg-sky-50 text-sky border border-sky-200 flex items-center justify-center font-bold">
              M
            </span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="p-5 grid grid-cols-3 gap-4 flex-1 bg-surface">
          {/* Card 1: Reminders Progress */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-ink-soft">
                <span>Daily Reminders</span>
                <span className="font-bold text-emerald-700">3 of 4 Done</span>
              </div>
              <h3 className="font-bold text-base text-ink mt-1">Today&apos;s Adherence</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="flex items-center justify-between text-ink">
                  <span>Morning Medicine</span>
                  <span className="text-emerald-700 font-semibold">✓ 8:15 AM</span>
                </div>
                <div className="flex items-center justify-between text-ink">
                  <span>Morning Walk</span>
                  <span className="text-emerald-700 font-semibold">✓ 9:30 AM</span>
                </div>
                <div className="flex items-center justify-between text-ink">
                  <span>Hydration Glass</span>
                  <span className="text-emerald-700 font-semibold">✓ 11:45 AM</span>
                </div>
                <div className="flex items-center justify-between text-ink-soft">
                  <span>Afternoon Water</span>
                  <span className="text-accent font-bold">Due 2:30 PM</span>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[11px] text-ink-soft">
              Updated 8 mins ago
            </div>
          </div>

          {/* Card 2: Location & Safe Zone */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-ink-soft">
                <span>Safety Zone</span>
                <span className="text-xs text-emerald-700 font-bold">Inside Boundary</span>
              </div>
              <h3 className="font-bold text-base text-ink mt-1">Home Perimeter</h3>
              <div className="w-full h-24 bg-gradient-to-br from-sky-50 to-sky-200/40 rounded-lg mt-2 relative overflow-hidden flex items-center justify-center border border-sky-200">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-emerald-700 ring-4 ring-white" />
                </div>
                <span className="absolute bottom-1 right-2 text-[10px] text-ink bg-white/95 px-1.5 py-0.5 rounded shadow-xs font-medium">
                  300m radius
                </span>
              </div>
              <p className="text-[11px] text-ink-soft mt-2">
                Last checked 4 mins ago &bull; GPS accuracy 10m
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[11px] text-sky font-semibold">
              Emergency contacts linked: 2
            </div>
          </div>

          {/* Card 3: Care Circle & Clinic Sync */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-ink-soft">
                <span>Care Circle</span>
                <span className="font-bold text-sky">Active</span>
              </div>
              <h3 className="font-bold text-base text-ink mt-1">Care Team</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-ink">Maya Verma (Primary)</div>
                  <div className="text-[11px] text-ink-soft">Daughter &bull; Managing reminders</div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-ink">Dr. Alok Sen</div>
                  <div className="text-[11px] text-ink-soft">Consulting Neurologist &bull; Verified</div>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 text-[11px] text-ink-soft">
              Next appointment: Thursday, 10:30 AM
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="h-7 bg-slate-50 border-t border-slate-200 px-5 flex items-center justify-between text-[11px] text-ink-soft">
          <span>Sample data &bull; Neurovia Caregiver Dashboard View</span>
          <span>Encrypted regional storage</span>
        </div>
      </div>

      {/* 3. Detailed Reminders Section Card (Width: 800px) */}
      <div id="reminders-detail-frame" className="max-w-[800px] w-full mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-md select-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky">Real Patient Interface</span>
            <h3 className="text-xl font-bold text-ink tracking-tight">Scheduled Care Prompt</h3>
          </div>
          <span className="text-xs bg-sky-50 text-sky font-semibold px-3 py-1 rounded-full border border-sky-200 self-start sm:self-auto">
            Spoken voice prompt enabled
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-2 shadow-xs">
            <span className="text-xs font-semibold text-ink-soft">2:30 PM &bull; Afternoon</span>
            <div className="text-lg font-bold text-ink">Hydration Reminder</div>
            <p className="text-sm text-ink-soft">
              &ldquo;Please have your afternoon glass of water from the kitchen table.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-accent text-white text-sm font-bold rounded-xl shadow-xs">
                Tap to confirm
              </span>
            </div>
          </div>

          <div className="p-5 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-2 shadow-xs">
            <span className="text-xs font-semibold text-ink-soft">7:00 PM &bull; Evening</span>
            <div className="text-lg font-bold text-ink">Evening Medication</div>
            <p className="text-sm text-ink-soft">
              &ldquo;Take the blue pill with dinner. Maya will also call you.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-white text-ink border border-slate-200 text-sm font-bold rounded-xl shadow-xs">
                Upcoming
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-ink-soft">
          Sample data &bull; Designed for elderly touch and high visibility
        </div>
      </div>

      {/* 4. Memory Activities Feature Card (Width: 800px) */}
      <div id="activities-detail-frame" className="max-w-[800px] w-full mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-md select-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky">Adaptive Cognitive Session</span>
            <h3 className="text-xl font-bold text-ink tracking-tight">Color & Word Association</h3>
          </div>
          <span className="text-xs bg-sky-50 text-sky font-semibold px-3 py-1 rounded-full border border-sky-200 self-start sm:self-auto">
            Difficulty: Level 2 (Gentle)
          </span>
        </div>

        <div className="p-4 sm:p-6 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-4 text-center">
          <p className="text-sm text-ink-soft">Match the word with the corresponding color disc:</p>
          <div className="text-2xl font-bold text-ink py-2 tracking-tight">
            &ldquo;Marigold Flower&rdquo;
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 max-w-md mx-auto pt-2">
            <button className="h-14 sm:h-16 rounded-xl border-2 border-slate-200 bg-white flex items-center justify-center gap-2 hover:border-sky transition shadow-xs px-3">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-sky inline-block shrink-0" />
              <span className="text-sm font-bold text-ink">Sky Blue</span>
            </button>
            <button className="h-14 sm:h-16 rounded-xl border-2 border-sky bg-white shadow-md flex items-center justify-center gap-2 ring-2 ring-sky/20 px-3">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-amber-500 inline-block shrink-0" />
              <span className="text-sm font-bold text-ink">Golden Yellow</span>
            </button>
            <button className="h-14 sm:h-16 rounded-xl border-2 border-slate-200 bg-white flex items-center justify-center gap-2 hover:border-sky transition shadow-xs px-3">
              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-600 inline-block shrink-0" />
              <span className="text-sm font-bold text-ink">Leaf Green</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-ink-soft px-1 gap-1">
          <span>Self-paced &bull; No countdown timer &bull; Positive encouragement on every choice</span>
          <span className="text-sky font-semibold">12 adaptive activities available</span>
        </div>
      </div>

      {/* 5. Family Vault Feature Card (Width: 800px) */}
      <div id="vault-detail-frame" className="max-w-[800px] w-full mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-md select-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky">Familiar Faces & Voices</span>
            <h3 className="text-xl font-bold text-ink tracking-tight">Family Voice & Photo Vault</h3>
          </div>
          <span className="text-xs bg-slate-100 text-ink-soft font-medium px-3 py-1 rounded-full border border-slate-200 self-start sm:self-auto">
            Private & Encrypted
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 flex items-center gap-4 shadow-xs">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-xl sm:text-2xl font-bold text-sky shrink-0">
              MV
            </div>
            <div className="space-y-1 min-w-0">
              <span className="text-xs font-semibold text-sky">Daughter</span>
              <h4 className="text-base font-bold text-ink truncate">Maya Verma</h4>
              <p className="text-xs text-ink-soft">Lives in Guwahati &bull; Calls daily</p>
              <button className="mt-1 px-3 py-1.5 bg-navy text-white rounded-lg text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (12s)</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 flex items-center gap-4 shadow-xs">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-xl sm:text-2xl font-bold text-sky shrink-0">
              RV
            </div>
            <div className="space-y-1 min-w-0">
              <span className="text-xs font-semibold text-sky">Grandson</span>
              <h4 className="text-base font-bold text-ink truncate">Rohan Verma (Age 8)</h4>
              <p className="text-xs text-ink-soft">Loves playing chess with Dadaji</p>
              <button className="mt-1 px-3 py-1.5 bg-navy text-white rounded-lg text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (8s)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-ink-soft">
          Voice recordings offer instant calm when feeling disoriented
        </div>
      </div>

      {/* 6. Safety Zones Feature Card (Width: 800px) */}
      <div id="safety-detail-frame" className="max-w-[800px] w-full mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-md select-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky">Location Safety & SOS</span>
            <h3 className="text-xl font-bold text-ink tracking-tight">Active Safety Perimeter</h3>
          </div>
          <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-full self-start sm:self-auto">
            Safe Inside Zone
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 h-44 bg-gradient-to-br from-sky-50 to-sky-200/40 rounded-xl border border-sky-200 relative overflow-hidden flex items-center justify-center shadow-xs">
            <div className="w-36 h-36 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-emerald-700 ring-4 ring-white" />
            </div>
            <div className="absolute top-2 left-3 bg-white/95 px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-ink shadow-xs">
              Home Zone: Ulubari, Guwahati
            </div>
            <div className="absolute bottom-2 right-3 bg-white/95 px-2.5 py-1 rounded-md border border-slate-200 text-xs text-ink-soft shadow-xs">
              Radius: 400m &bull; Accuracy: 8m
            </div>
          </div>

          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 flex flex-col justify-between shadow-xs">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-accent">Emergency SOS</span>
              <p className="text-xs text-ink-soft leading-relaxed">
                If Anand taps the large red SOS button, an alert with precise coordinates is sent instantly.
              </p>
            </div>
            <div className="pt-2">
              <div className="p-2.5 bg-accent text-white rounded-xl text-center shadow-xs">
                <span className="text-xs font-bold">1-Tap Caregiver SMS & Call</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-ink-soft">
          Gentle geofence checks preserve battery while providing constant caregiver reassurance
        </div>
      </div>

      {/* 7. Care Circle Feature Card (Width: 800px) */}
      <div id="circle-detail-frame" className="max-w-[800px] w-full mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-md select-none space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-3 gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-sky">Care Coordination</span>
            <h3 className="text-xl font-bold text-ink tracking-tight">Shared Family & Clinician Circle</h3>
          </div>
          <span className="text-xs bg-sky-50 text-sky font-semibold px-3 py-1 rounded-full border border-sky-200 self-start sm:self-auto">
            3 Active Members
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky">Primary Caregiver</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Owner</span>
            </div>
            <h4 className="font-bold text-sm text-ink">Maya Verma</h4>
            <p className="text-xs text-ink-soft">Manages daily routine, reminders, and safe zones</p>
          </div>

          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ink-soft">Secondary Caregiver</span>
              <span className="text-[10px] bg-slate-100 text-ink px-2 py-0.5 rounded-full font-bold">Family</span>
            </div>
            <h4 className="font-bold text-sm text-ink">Sunita Verma</h4>
            <p className="text-xs text-ink-soft">Spouse &bull; Receives reminder updates and SOS alerts</p>
          </div>

          <div className="p-4 bg-gradient-to-br from-white via-white to-sky-50 rounded-xl border border-slate-200 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-accent">Clinical Review</span>
              <span className="text-[10px] bg-blue-100 text-sky px-2 py-0.5 rounded-full font-bold">Doctor</span>
            </div>
            <h4 className="font-bold text-sm text-ink">Dr. Alok Sen</h4>
            <p className="text-xs text-ink-soft">Neurologist &bull; Reviews weekly cognitive progress</p>
          </div>
        </div>

        <div className="text-[11px] text-center text-ink-soft">
          Granular permissions ensure doctors only see medical metrics approved by the family
        </div>
      </div>
    </div>
  );
}
