import React from "react";

export const metadata = {
  title: "Component Visual Captures | Neurovia",
  robots: { index: false, follow: false },
};

/**
 * Preview screens rendering genuine product UI with sample data
 * for Playwright high-resolution capture.
 */
export default function PreviewScreensPage() {
  return (
    <div className="bg-[#FAFBF9] p-8 space-y-16 max-w-6xl mx-auto font-sans text-[#14211F]">
      {/* 1. Patient Today Mobile Screen (Phone Container: 390x780) */}
      <div id="patient-phone-frame" className="w-[390px] h-[780px] bg-[#F1F3EF] rounded-[44px] border-[8px] border-[#14211F] p-4 flex flex-col justify-between shadow-2xl relative overflow-hidden select-none">
        {/* Dynamic Island / Speaker notch */}
        <div className="w-32 h-5 bg-[#14211F] rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-2">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-[#4B5B58]">Monday &bull; Today</span>
            <h1 className="text-2xl font-serif font-bold text-[#14211F]">Hello, Anand</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#153F45] text-white flex items-center justify-center font-bold text-sm">
            AV
          </div>
        </div>

        {/* Primary Today Reminder Card */}
        <div className="bg-[#FAFBF9] border border-[#CBD3CE] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A] bg-[#0F5C5A]/10 px-2.5 py-1 rounded-md">
              Next Reminder &bull; 2:30 PM
            </span>
            <span className="text-xs text-[#4B5B58]">Hydration</span>
          </div>
          <h2 className="text-xl font-bold text-[#14211F]">Drink a glass of water</h2>
          <p className="text-sm text-[#4B5B58] leading-relaxed">
            A cool glass of water keeps you refreshed. Maya has kept your favorite pitcher on the counter.
          </p>
          <button className="w-full h-12 bg-[#0F5C5A] text-white rounded-md font-bold text-base flex items-center justify-center shadow-xs">
            I drank it
          </button>
        </div>

        {/* Daily Exercise Prompt */}
        <div className="bg-[#FAFBF9] border border-[#CBD3CE] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#4B5B58]">Daily Activity</span>
            <h3 className="font-bold text-base text-[#14211F]">Color Recall</h3>
            <span className="text-xs text-[#0F5C5A] font-semibold">Gentle 3-minute session</span>
          </div>
          <button className="h-10 px-4 border border-[#CBD3CE] bg-[#F1F3EF] rounded-md font-bold text-sm text-[#14211F]">
            Begin
          </button>
        </div>

        {/* Family Voice Card */}
        <div className="bg-[#FAFBF9] border border-[#CBD3CE] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#E2E8E5] flex items-center justify-center text-[#14211F] font-bold text-base shrink-0">
            🎙️
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-[#14211F] truncate">Maya&apos;s Voice Note</h4>
            <p className="text-xs text-[#4B5B58] truncate">&ldquo;See you at 5:00 PM for evening tea, Papa.&rdquo;</p>
          </div>
          <button className="h-9 px-3 bg-[#153F45] text-white rounded-md text-xs font-bold shrink-0">
            Listen
          </button>
        </div>

        {/* Bottom SOS Bar */}
        <div className="pt-2 border-t border-[#CBD3CE] flex items-center justify-between px-2">
          <div className="text-[11px] text-[#4B5B58]">
            Care space: <span className="font-semibold text-[#14211F]">Maya (Daughter)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
            <span className="text-xs font-bold text-[#B3261E]">1-Tap SOS Ready</span>
          </div>
        </div>

        {/* Sample data label */}
        <div className="text-[10px] text-center text-[#4B5B58] pb-1">
          Sample data &bull; Real Neurovia patient view
        </div>
      </div>

      {/* 2. Caregiver Laptop Screen (Laptop Frame: 760x480) */}
      <div id="caregiver-laptop-frame" className="w-[760px] h-[480px] bg-[#FAFBF9] rounded-xl border border-[#CBD3CE] shadow-2xl flex flex-col overflow-hidden select-none">
        {/* App Nav / Topbar */}
        <div className="h-12 border-b border-[#CBD3CE] bg-[#F1F3EF] px-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#153F45] text-white flex items-center justify-center font-bold text-xs">
              N
            </div>
            <span className="font-bold text-sm text-[#14211F]">Caregiver Space: Anand Verma</span>
            <span className="text-[11px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
              Home Safe Zone Active
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#4B5B58]">
            <span className="text-[#0F5C5A] font-bold">Today</span>
            <span>Reminders</span>
            <span>Safety</span>
            <span>Care Circle</span>
            <span className="w-7 h-7 rounded-full bg-[#CBD3CE] text-[#14211F] flex items-center justify-center font-bold">
              M
            </span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="p-5 grid grid-cols-3 gap-4 flex-1 bg-[#FAFBF9]">
          {/* Card 1: Reminders Progress */}
          <div className="border border-[#CBD3CE] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#4B5B58]">
                <span>Daily Reminders</span>
                <span className="font-bold text-emerald-700">3 of 4 Done</span>
              </div>
              <h3 className="font-bold text-base text-[#14211F] mt-1">Today&apos;s Adherence</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="flex items-center justify-between text-[#14211F]">
                  <span>Morning Medicine</span>
                  <span className="text-emerald-700 font-semibold">✓ 8:15 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#14211F]">
                  <span>Morning Walk</span>
                  <span className="text-emerald-700 font-semibold">✓ 9:30 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#14211F]">
                  <span>Hydration Glass</span>
                  <span className="text-emerald-700 font-semibold">✓ 11:45 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#4B5B58]">
                  <span>Afternoon Water</span>
                  <span className="text-[#0F5C5A] font-semibold">Due 2:30 PM</span>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#CBD3CE] text-[11px] text-[#4B5B58]">
              Updated 8 mins ago
            </div>
          </div>

          {/* Card 2: Location & Safe Zone */}
          <div className="border border-[#CBD3CE] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#4B5B58]">
                <span>Safety Zone</span>
                <span className="text-xs text-emerald-700 font-bold">Inside Boundary</span>
              </div>
              <h3 className="font-bold text-base text-[#14211F] mt-1">Home Perimeter</h3>
              <div className="w-full h-24 bg-[#E2E8E5] rounded-md mt-2 relative overflow-hidden flex items-center justify-center border border-[#CBD3CE]">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-emerald-700 ring-4 ring-white" />
                </div>
                <span className="absolute bottom-1 right-2 text-[10px] text-[#4B5B58] bg-white/90 px-1 rounded">
                  300m radius
                </span>
              </div>
              <p className="text-[11px] text-[#4B5B58] mt-2">
                Last checked 4 mins ago &bull; GPS accuracy 10m
              </p>
            </div>
            <div className="pt-2 border-t border-[#CBD3CE] text-[11px] text-[#0F5C5A] font-semibold">
              Emergency contacts linked: 2
            </div>
          </div>

          {/* Card 3: Care Circle & Clinic Sync */}
          <div className="border border-[#CBD3CE] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#4B5B58]">
                <span>Care Circle</span>
                <span className="font-bold text-[#0F5C5A]">Active</span>
              </div>
              <h3 className="font-bold text-base text-[#14211F] mt-1">Care Team</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="p-2 rounded bg-[#F1F3EF] border border-[#CBD3CE]">
                  <div className="font-bold text-[#14211F]">Maya Verma (Primary)</div>
                  <div className="text-[11px] text-[#4B5B58]">Daughter &bull; Managing reminders</div>
                </div>
                <div className="p-2 rounded bg-[#F1F3EF] border border-[#CBD3CE]">
                  <div className="font-bold text-[#14211F]">Dr. Alok Sen</div>
                  <div className="text-[11px] text-[#4B5B58]">Consulting Neurologist &bull; Verified</div>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#CBD3CE] text-[11px] text-[#4B5B58]">
              Next appointment: Thursday, 10:30 AM
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="h-7 bg-[#F1F3EF] border-t border-[#CBD3CE] px-5 flex items-center justify-between text-[11px] text-[#4B5B58]">
          <span>Sample data &bull; Neurovia Caregiver Dashboard View</span>
          <span>Encrypted regional storage</span>
        </div>
      </div>

      {/* 3. Detailed Reminders Section Card (Width: 800px) */}
      <div id="reminders-detail-frame" className="w-[800px] bg-white border border-[#CBD3CE] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#CBD3CE] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A]">Real Patient Interface</span>
            <h3 className="text-xl font-serif font-bold text-[#14211F]">Scheduled Care Prompt</h3>
          </div>
          <span className="text-xs bg-[#F1F3EF] text-[#4B5B58] px-3 py-1 rounded-md border border-[#CBD3CE]">
            Spoken voice prompt enabled
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-[#F1F3EF] rounded-lg border border-[#CBD3CE] space-y-2">
            <span className="text-xs font-semibold text-[#4B5B58]">2:30 PM &bull; Afternoon</span>
            <div className="text-lg font-bold text-[#14211F]">Hydration Reminder</div>
            <p className="text-sm text-[#4B5B58]">
              &ldquo;Please have your afternoon glass of water from the kitchen table.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-[#0F5C5A] text-white text-sm font-bold rounded">
                Tap to confirm
              </span>
            </div>
          </div>

          <div className="p-4 bg-[#F1F3EF] rounded-lg border border-[#CBD3CE] space-y-2">
            <span className="text-xs font-semibold text-[#4B5B58]">7:00 PM &bull; Evening</span>
            <div className="text-lg font-bold text-[#14211F]">Evening Medication</div>
            <p className="text-sm text-[#4B5B58]">
              &ldquo;Take the blue pill with dinner. Maya will also call you.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-white text-[#14211F] border border-[#CBD3CE] text-sm font-bold rounded">
                Upcoming
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#4B5B58]">
          Sample data &bull; Designed for elderly touch and high visibility
        </div>
      </div>

      {/* 4. Memory Activities Feature Card (Width: 800px) */}
      <div id="activities-detail-frame" className="w-[800px] bg-white border border-[#CBD3CE] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#CBD3CE] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A]">Adaptive Cognitive Session</span>
            <h3 className="text-xl font-serif font-bold text-[#14211F]">Color & Word Association</h3>
          </div>
          <span className="text-xs bg-[#F1F3EF] text-[#0F5C5A] font-semibold px-3 py-1 rounded-md border border-[#CBD3CE]">
            Difficulty: Level 2 (Gentle)
          </span>
        </div>

        <div className="p-6 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] space-y-4 text-center">
          <p className="text-sm text-[#4B5B58]">Match the word with the corresponding color disc:</p>
          <div className="text-2xl font-serif font-bold text-[#14211F] py-2">
            &ldquo;Marigold Flower&rdquo;
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto pt-2">
            <button className="h-16 rounded-xl border-2 border-[#CBD3CE] bg-[#FAFBF9] flex items-center justify-center gap-2 hover:border-[#0F5C5A] transition">
              <span className="w-6 h-6 rounded-full bg-blue-500 inline-block" />
              <span className="text-sm font-bold text-[#14211F]">Sky Blue</span>
            </button>
            <button className="h-16 rounded-xl border-2 border-[#0F5C5A] bg-[#FAFBF9] shadow-sm flex items-center justify-center gap-2 ring-2 ring-[#0F5C5A]/20">
              <span className="w-6 h-6 rounded-full bg-amber-500 inline-block" />
              <span className="text-sm font-bold text-[#14211F]">Golden Yellow</span>
            </button>
            <button className="h-16 rounded-xl border-2 border-[#CBD3CE] bg-[#FAFBF9] flex items-center justify-center gap-2 hover:border-[#0F5C5A] transition">
              <span className="w-6 h-6 rounded-full bg-emerald-600 inline-block" />
              <span className="text-sm font-bold text-[#14211F]">Leaf Green</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#4B5B58] px-1">
          <span>Self-paced &bull; No countdown timer &bull; Positive encouragement on every choice</span>
          <span className="text-[#0F5C5A] font-semibold">12 adaptive activities available</span>
        </div>
      </div>

      {/* 5. Family Vault Feature Card (Width: 800px) */}
      <div id="vault-detail-frame" className="w-[800px] bg-white border border-[#CBD3CE] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#CBD3CE] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A]">Familiar Faces & Voices</span>
            <h3 className="text-xl font-serif font-bold text-[#14211F]">Family Voice & Photo Vault</h3>
          </div>
          <span className="text-xs bg-[#F1F3EF] text-[#4B5B58] px-3 py-1 rounded-md border border-[#CBD3CE]">
            Private & Encrypted
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#CBD3CE] flex items-center justify-center text-2xl font-bold text-[#153F45] shrink-0">
              MV
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#0F5C5A]">Daughter</span>
              <h4 className="text-base font-bold text-[#14211F]">Maya Verma</h4>
              <p className="text-xs text-[#4B5B58]">Lives in Guwahati &bull; Calls daily</p>
              <button className="mt-1 px-3 py-1 bg-[#153F45] text-white rounded text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (12s)</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#CBD3CE] flex items-center justify-center text-2xl font-bold text-[#153F45] shrink-0">
              RV
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#0F5C5A]">Grandson</span>
              <h4 className="text-base font-bold text-[#14211F]">Rohan Verma (Age 8)</h4>
              <p className="text-xs text-[#4B5B58]">Loves playing chess with Dadaji</p>
              <button className="mt-1 px-3 py-1 bg-[#153F45] text-white rounded text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (8s)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#4B5B58]">
          Voice recordings offer instant calm when feeling disoriented
        </div>
      </div>

      {/* 6. Safety Zones Feature Card (Width: 800px) */}
      <div id="safety-detail-frame" className="w-[800px] bg-white border border-[#CBD3CE] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#CBD3CE] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A]">Location Safety & SOS</span>
            <h3 className="text-xl font-serif font-bold text-[#14211F]">Active Safety Perimeter</h3>
          </div>
          <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-md">
            Safe Inside Zone
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 h-44 bg-[#E2E8E5] rounded-xl border border-[#CBD3CE] relative overflow-hidden flex items-center justify-center">
            <div className="w-36 h-36 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-emerald-700 ring-4 ring-white" />
            </div>
            <div className="absolute top-2 left-3 bg-white/95 px-2 py-1 rounded border border-[#CBD3CE] text-xs font-medium text-[#14211F]">
              Home Zone: Ulubari, Guwahati
            </div>
            <div className="absolute bottom-2 right-3 bg-white/95 px-2 py-1 rounded border border-[#CBD3CE] text-xs text-[#4B5B58]">
              Radius: 400m &bull; Accuracy: 8m
            </div>
          </div>

          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] flex flex-col justify-between">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-[#B3261E]">Emergency SOS</span>
              <p className="text-xs text-[#4B5B58] leading-relaxed">
                If Anand taps the large red SOS button, an alert with precise coordinates is sent instantly.
              </p>
            </div>
            <div className="pt-2">
              <div className="p-2 bg-white rounded border border-[#CBD3CE] text-center">
                <span className="text-xs font-bold text-[#B3261E]">1-Tap Caregiver SMS & Call</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#4B5B58]">
          Gentle geofence checks preserve battery while providing constant caregiver reassurance
        </div>
      </div>

      {/* 7. Care Circle Feature Card (Width: 800px) */}
      <div id="circle-detail-frame" className="w-[800px] bg-white border border-[#CBD3CE] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#CBD3CE] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0F5C5A]">Care Coordination</span>
            <h3 className="text-xl font-serif font-bold text-[#14211F]">Shared Family & Clinician Circle</h3>
          </div>
          <span className="text-xs bg-[#F1F3EF] text-[#0F5C5A] font-semibold px-3 py-1 rounded-md border border-[#CBD3CE]">
            3 Active Members
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F5C5A]">Primary Caregiver</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Owner</span>
            </div>
            <h4 className="font-bold text-sm text-[#14211F]">Maya Verma</h4>
            <p className="text-xs text-[#4B5B58]">Manages daily routine, reminders, and safe zones</p>
          </div>

          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4B5B58]">Secondary Caregiver</span>
              <span className="text-[10px] bg-[#E2E8E5] text-[#14211F] px-1.5 py-0.5 rounded">Family</span>
            </div>
            <h4 className="font-bold text-sm text-[#14211F]">Sunita Verma</h4>
            <p className="text-xs text-[#4B5B58]">Spouse &bull; Receives reminder updates and SOS alerts</p>
          </div>

          <div className="p-4 bg-[#F1F3EF] rounded-xl border border-[#CBD3CE] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#153F45]">Clinical Review</span>
              <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Doctor</span>
            </div>
            <h4 className="font-bold text-sm text-[#14211F]">Dr. Alok Sen</h4>
            <p className="text-xs text-[#4B5B58]">Neurologist &bull; Reviews weekly cognitive progress</p>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#4B5B58]">
          Granular permissions ensure doctors only see medical metrics approved by the family
        </div>
      </div>
    </div>
  );
}
