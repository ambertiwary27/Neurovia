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
    <div className="bg-[#FBF7EF] p-8 space-y-16 max-w-6xl mx-auto font-sans text-[#14263A]">
      {/* 1. Patient Today Mobile Screen (Phone Container: 390x780) */}
      <div id="patient-phone-frame" className="w-[390px] h-[780px] bg-[#F3EBDD] rounded-[44px] border-[8px] border-[#14263A] p-4 flex flex-col justify-between shadow-2xl relative overflow-hidden select-none">
        {/* Dynamic Island / Speaker notch */}
        <div className="w-32 h-5 bg-[#14263A] rounded-full mx-auto mb-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-2">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-[#435569]">Monday &bull; Today</span>
            <h1 className="text-2xl font-serif font-bold text-[#14263A]">Hello, Anand</h1>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#16324F] text-white flex items-center justify-center font-bold text-sm">
            AV
          </div>
        </div>

        {/* Primary Today Reminder Card */}
        <div className="bg-[#FBF7EF] border border-[#D9CDB6] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B] bg-[#1F5F8B]/10 px-2.5 py-1 rounded-md">
              Next Reminder &bull; 2:30 PM
            </span>
            <span className="text-xs text-[#435569]">Hydration</span>
          </div>
          <h2 className="text-xl font-bold text-[#14263A]">Drink a glass of water</h2>
          <p className="text-sm text-[#435569] leading-relaxed">
            A cool glass of water keeps you refreshed. Maya has kept your favorite pitcher on the counter.
          </p>
          <button className="w-full h-12 bg-[#1F5F8B] text-white rounded-md font-bold text-base flex items-center justify-center shadow-xs">
            I drank it
          </button>
        </div>

        {/* Daily Exercise Prompt */}
        <div className="bg-[#FBF7EF] border border-[#D9CDB6] rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#435569]">Daily Activity</span>
            <h3 className="font-bold text-base text-[#14263A]">Color Recall</h3>
            <span className="text-xs text-[#1F5F8B] font-semibold">Gentle 3-minute session</span>
          </div>
          <button className="h-10 px-4 border border-[#D9CDB6] bg-[#F3EBDD] rounded-md font-bold text-sm text-[#14263A]">
            Begin
          </button>
        </div>

        {/* Family Voice Card */}
        <div className="bg-[#FBF7EF] border border-[#D9CDB6] rounded-2xl p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-[#DCEBF7] flex items-center justify-center text-[#14263A] font-bold text-base shrink-0">
            🎙️
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm text-[#14263A] truncate">Maya&apos;s Voice Note</h4>
            <p className="text-xs text-[#435569] truncate">&ldquo;See you at 5:00 PM for evening tea, Papa.&rdquo;</p>
          </div>
          <button className="h-9 px-3 bg-[#16324F] text-white rounded-md text-xs font-bold shrink-0">
            Listen
          </button>
        </div>

        {/* Bottom SOS Bar */}
        <div className="pt-2 border-t border-[#D9CDB6] flex items-center justify-between px-2">
          <div className="text-[11px] text-[#435569]">
            Care space: <span className="font-semibold text-[#14263A]">Maya (Daughter)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse" />
            <span className="text-xs font-bold text-[#B3261E]">1-Tap SOS Ready</span>
          </div>
        </div>

        {/* Sample data label */}
        <div className="text-[10px] text-center text-[#435569] pb-1">
          Sample data &bull; Real Neurovia patient view
        </div>
      </div>

      {/* 2. Caregiver Laptop Screen (Laptop Frame: 760x480) */}
      <div id="caregiver-laptop-frame" className="w-[760px] h-[480px] bg-[#FBF7EF] rounded-xl border border-[#D9CDB6] shadow-2xl flex flex-col overflow-hidden select-none">
        {/* App Nav / Topbar */}
        <div className="h-12 border-b border-[#D9CDB6] bg-[#F3EBDD] px-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#16324F] text-white flex items-center justify-center font-bold text-xs">
              N
            </div>
            <span className="font-bold text-sm text-[#14263A]">Caregiver Space: Anand Verma</span>
            <span className="text-[11px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded">
              Home Safe Zone Active
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-[#435569]">
            <span className="text-[#1F5F8B] font-bold">Today</span>
            <span>Reminders</span>
            <span>Safety</span>
            <span>Care Circle</span>
            <span className="w-7 h-7 rounded-full bg-[#D9CDB6] text-[#14263A] flex items-center justify-center font-bold">
              M
            </span>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="p-5 grid grid-cols-3 gap-4 flex-1 bg-[#FBF7EF]">
          {/* Card 1: Reminders Progress */}
          <div className="border border-[#D9CDB6] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#435569]">
                <span>Daily Reminders</span>
                <span className="font-bold text-emerald-700">3 of 4 Done</span>
              </div>
              <h3 className="font-bold text-base text-[#14263A] mt-1">Today&apos;s Adherence</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="flex items-center justify-between text-[#14263A]">
                  <span>Morning Medicine</span>
                  <span className="text-emerald-700 font-semibold">✓ 8:15 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#14263A]">
                  <span>Morning Walk</span>
                  <span className="text-emerald-700 font-semibold">✓ 9:30 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#14263A]">
                  <span>Hydration Glass</span>
                  <span className="text-emerald-700 font-semibold">✓ 11:45 AM</span>
                </div>
                <div className="flex items-center justify-between text-[#435569]">
                  <span>Afternoon Water</span>
                  <span className="text-[#1F5F8B] font-semibold">Due 2:30 PM</span>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#D9CDB6] text-[11px] text-[#435569]">
              Updated 8 mins ago
            </div>
          </div>

          {/* Card 2: Location & Safe Zone */}
          <div className="border border-[#D9CDB6] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#435569]">
                <span>Safety Zone</span>
                <span className="text-xs text-emerald-700 font-bold">Inside Boundary</span>
              </div>
              <h3 className="font-bold text-base text-[#14263A] mt-1">Home Perimeter</h3>
              <div className="w-full h-24 bg-[#DCEBF7] rounded-md mt-2 relative overflow-hidden flex items-center justify-center border border-[#D9CDB6]">
                <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
                  <div className="w-3 h-3 rounded-full bg-emerald-700 ring-4 ring-white" />
                </div>
                <span className="absolute bottom-1 right-2 text-[10px] text-[#435569] bg-white/90 px-1 rounded">
                  300m radius
                </span>
              </div>
              <p className="text-[11px] text-[#435569] mt-2">
                Last checked 4 mins ago &bull; GPS accuracy 10m
              </p>
            </div>
            <div className="pt-2 border-t border-[#D9CDB6] text-[11px] text-[#1F5F8B] font-semibold">
              Emergency contacts linked: 2
            </div>
          </div>

          {/* Card 3: Care Circle & Clinic Sync */}
          <div className="border border-[#D9CDB6] rounded-lg p-4 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs text-[#435569]">
                <span>Care Circle</span>
                <span className="font-bold text-[#1F5F8B]">Active</span>
              </div>
              <h3 className="font-bold text-base text-[#14263A] mt-1">Care Team</h3>
              <div className="space-y-2 mt-3 text-xs">
                <div className="p-2 rounded bg-[#F3EBDD] border border-[#D9CDB6]">
                  <div className="font-bold text-[#14263A]">Maya Verma (Primary)</div>
                  <div className="text-[11px] text-[#435569]">Daughter &bull; Managing reminders</div>
                </div>
                <div className="p-2 rounded bg-[#F3EBDD] border border-[#D9CDB6]">
                  <div className="font-bold text-[#14263A]">Dr. Alok Sen</div>
                  <div className="text-[11px] text-[#435569]">Consulting Neurologist &bull; Verified</div>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-[#D9CDB6] text-[11px] text-[#435569]">
              Next appointment: Thursday, 10:30 AM
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="h-7 bg-[#F3EBDD] border-t border-[#D9CDB6] px-5 flex items-center justify-between text-[11px] text-[#435569]">
          <span>Sample data &bull; Neurovia Caregiver Dashboard View</span>
          <span>Encrypted regional storage</span>
        </div>
      </div>

      {/* 3. Detailed Reminders Section Card (Width: 800px) */}
      <div id="reminders-detail-frame" className="w-[800px] bg-white border border-[#D9CDB6] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#D9CDB6] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">Real Patient Interface</span>
            <h3 className="text-xl font-serif font-bold text-[#14263A]">Scheduled Care Prompt</h3>
          </div>
          <span className="text-xs bg-[#F3EBDD] text-[#435569] px-3 py-1 rounded-md border border-[#D9CDB6]">
            Spoken voice prompt enabled
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-[#F3EBDD] rounded-lg border border-[#D9CDB6] space-y-2">
            <span className="text-xs font-semibold text-[#435569]">2:30 PM &bull; Afternoon</span>
            <div className="text-lg font-bold text-[#14263A]">Hydration Reminder</div>
            <p className="text-sm text-[#435569]">
              &ldquo;Please have your afternoon glass of water from the kitchen table.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-[#1F5F8B] text-white text-sm font-bold rounded">
                Tap to confirm
              </span>
            </div>
          </div>

          <div className="p-4 bg-[#F3EBDD] rounded-lg border border-[#D9CDB6] space-y-2">
            <span className="text-xs font-semibold text-[#435569]">7:00 PM &bull; Evening</span>
            <div className="text-lg font-bold text-[#14263A]">Evening Medication</div>
            <p className="text-sm text-[#435569]">
              &ldquo;Take the blue pill with dinner. Maya will also call you.&rdquo;
            </p>
            <div className="pt-2">
              <span className="inline-block px-4 py-2 bg-white text-[#14263A] border border-[#D9CDB6] text-sm font-bold rounded">
                Upcoming
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#435569]">
          Sample data &bull; Designed for elderly touch and high visibility
        </div>
      </div>

      {/* 4. Memory Activities Feature Card (Width: 800px) */}
      <div id="activities-detail-frame" className="w-[800px] bg-white border border-[#D9CDB6] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#D9CDB6] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">Adaptive Cognitive Session</span>
            <h3 className="text-xl font-serif font-bold text-[#14263A]">Color & Word Association</h3>
          </div>
          <span className="text-xs bg-[#F3EBDD] text-[#1F5F8B] font-semibold px-3 py-1 rounded-md border border-[#D9CDB6]">
            Difficulty: Level 2 (Gentle)
          </span>
        </div>

        <div className="p-6 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] space-y-4 text-center">
          <p className="text-sm text-[#435569]">Match the word with the corresponding color disc:</p>
          <div className="text-2xl font-serif font-bold text-[#14263A] py-2">
            &ldquo;Marigold Flower&rdquo;
          </div>
          <div className="grid grid-cols-3 gap-4 max-w-md mx-auto pt-2">
            <button className="h-16 rounded-xl border-2 border-[#D9CDB6] bg-[#FBF7EF] flex items-center justify-center gap-2 hover:border-[#1F5F8B] transition">
              <span className="w-6 h-6 rounded-full bg-blue-500 inline-block" />
              <span className="text-sm font-bold text-[#14263A]">Sky Blue</span>
            </button>
            <button className="h-16 rounded-xl border-2 border-[#1F5F8B] bg-[#FBF7EF] shadow-sm flex items-center justify-center gap-2 ring-2 ring-[#1F5F8B]/20">
              <span className="w-6 h-6 rounded-full bg-amber-500 inline-block" />
              <span className="text-sm font-bold text-[#14263A]">Golden Yellow</span>
            </button>
            <button className="h-16 rounded-xl border-2 border-[#D9CDB6] bg-[#FBF7EF] flex items-center justify-center gap-2 hover:border-[#1F5F8B] transition">
              <span className="w-6 h-6 rounded-full bg-emerald-600 inline-block" />
              <span className="text-sm font-bold text-[#14263A]">Leaf Green</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-[#435569] px-1">
          <span>Self-paced &bull; No countdown timer &bull; Positive encouragement on every choice</span>
          <span className="text-[#1F5F8B] font-semibold">12 adaptive activities available</span>
        </div>
      </div>

      {/* 5. Family Vault Feature Card (Width: 800px) */}
      <div id="vault-detail-frame" className="w-[800px] bg-white border border-[#D9CDB6] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#D9CDB6] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">Familiar Faces & Voices</span>
            <h3 className="text-xl font-serif font-bold text-[#14263A]">Family Voice & Photo Vault</h3>
          </div>
          <span className="text-xs bg-[#F3EBDD] text-[#435569] px-3 py-1 rounded-md border border-[#D9CDB6]">
            Private & Encrypted
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#D9CDB6] flex items-center justify-center text-2xl font-bold text-[#16324F] shrink-0">
              MV
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#1F5F8B]">Daughter</span>
              <h4 className="text-base font-bold text-[#14263A]">Maya Verma</h4>
              <p className="text-xs text-[#435569]">Lives in Guwahati &bull; Calls daily</p>
              <button className="mt-1 px-3 py-1 bg-[#16324F] text-white rounded text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (12s)</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-[#D9CDB6] flex items-center justify-center text-2xl font-bold text-[#16324F] shrink-0">
              RV
            </div>
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#1F5F8B]">Grandson</span>
              <h4 className="text-base font-bold text-[#14263A]">Rohan Verma (Age 8)</h4>
              <p className="text-xs text-[#435569]">Loves playing chess with Dadaji</p>
              <button className="mt-1 px-3 py-1 bg-[#16324F] text-white rounded text-xs font-bold flex items-center gap-1.5">
                <span>Play Voice Note (8s)</span>
              </button>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#435569]">
          Voice recordings offer instant calm when feeling disoriented
        </div>
      </div>

      {/* 6. Safety Zones Feature Card (Width: 800px) */}
      <div id="safety-detail-frame" className="w-[800px] bg-white border border-[#D9CDB6] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#D9CDB6] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">Location Safety & SOS</span>
            <h3 className="text-xl font-serif font-bold text-[#14263A]">Active Safety Perimeter</h3>
          </div>
          <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3 py-1 rounded-md">
            Safe Inside Zone
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 h-44 bg-[#DCEBF7] rounded-xl border border-[#D9CDB6] relative overflow-hidden flex items-center justify-center">
            <div className="w-36 h-36 rounded-full bg-emerald-500/20 border-2 border-emerald-600 flex items-center justify-center">
              <div className="w-4 h-4 rounded-full bg-emerald-700 ring-4 ring-white" />
            </div>
            <div className="absolute top-2 left-3 bg-white/95 px-2 py-1 rounded border border-[#D9CDB6] text-xs font-medium text-[#14263A]">
              Home Zone: Ulubari, Guwahati
            </div>
            <div className="absolute bottom-2 right-3 bg-white/95 px-2 py-1 rounded border border-[#D9CDB6] text-xs text-[#435569]">
              Radius: 400m &bull; Accuracy: 8m
            </div>
          </div>

          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] flex flex-col justify-between">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-[#B3261E]">Emergency SOS</span>
              <p className="text-xs text-[#435569] leading-relaxed">
                If Anand taps the large red SOS button, an alert with precise coordinates is sent instantly.
              </p>
            </div>
            <div className="pt-2">
              <div className="p-2 bg-white rounded border border-[#D9CDB6] text-center">
                <span className="text-xs font-bold text-[#B3261E]">1-Tap Caregiver SMS & Call</span>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#435569]">
          Gentle geofence checks preserve battery while providing constant caregiver reassurance
        </div>
      </div>

      {/* 7. Care Circle Feature Card (Width: 800px) */}
      <div id="circle-detail-frame" className="w-[800px] bg-white border border-[#D9CDB6] rounded-xl p-6 shadow-md select-none space-y-4">
        <div className="flex items-center justify-between border-b border-[#D9CDB6] pb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#1F5F8B]">Care Coordination</span>
            <h3 className="text-xl font-serif font-bold text-[#14263A]">Shared Family & Clinician Circle</h3>
          </div>
          <span className="text-xs bg-[#F3EBDD] text-[#1F5F8B] font-semibold px-3 py-1 rounded-md border border-[#D9CDB6]">
            3 Active Members
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1F5F8B]">Primary Caregiver</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Owner</span>
            </div>
            <h4 className="font-bold text-sm text-[#14263A]">Maya Verma</h4>
            <p className="text-xs text-[#435569]">Manages daily routine, reminders, and safe zones</p>
          </div>

          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#435569]">Secondary Caregiver</span>
              <span className="text-[10px] bg-[#DCEBF7] text-[#14263A] px-1.5 py-0.5 rounded">Family</span>
            </div>
            <h4 className="font-bold text-sm text-[#14263A]">Sunita Verma</h4>
            <p className="text-xs text-[#435569]">Spouse &bull; Receives reminder updates and SOS alerts</p>
          </div>

          <div className="p-4 bg-[#F3EBDD] rounded-xl border border-[#D9CDB6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#16324F]">Clinical Review</span>
              <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded">Doctor</span>
            </div>
            <h4 className="font-bold text-sm text-[#14263A]">Dr. Alok Sen</h4>
            <p className="text-xs text-[#435569]">Neurologist &bull; Reviews weekly cognitive progress</p>
          </div>
        </div>

        <div className="text-[11px] text-center text-[#435569]">
          Granular permissions ensure doctors only see medical metrics approved by the family
        </div>
      </div>
    </div>
  );
}
