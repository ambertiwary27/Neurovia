"use client";

import React, { useState } from "react";
import { ShieldAlert, Printer, Pencil, Phone, AlertCircle, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
  formatEmergencyCardPrintLines,
  type EmergencyCardData,
} from "@/lib/emergency-card";

interface EmergencyCardViewProps {
  card: EmergencyCardData | null;
  canEdit: boolean;
  isOffline?: boolean;
  cachedAt?: string | null;
  onSave?: (data: EmergencyCardData) => Promise<void>;
  onBack?: () => void;
}

const EMPTY_CARD: EmergencyCardData = {
  full_name: "",
  age: "",
  home_address: "",
  emergency_contacts: [{ name: "", phone: "" }],
  doctor_name: "",
  doctor_phone: "",
  medicines: "",
  allergies: "",
  note: "",
};

export function EmergencyCardView({
  card,
  canEdit,
  isOffline = false,
  cachedAt,
  onSave,
  onBack,
}: EmergencyCardViewProps) {
  const { dict, formatDate } = useTranslation();
  const e = dict.dashboard.emergencyCard;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EmergencyCardData>(() =>
    card
      ? {
          ...card,
          emergency_contacts: card.emergency_contacts?.length
            ? card.emergency_contacts
            : [{ name: "", phone: "" }],
        }
      : EMPTY_CARD
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const activeCard = card || EMPTY_CARD;
  const updatedTime = activeCard.updated_at || cachedAt;
  const isStale =
    Boolean(isOffline) ||
    (updatedTime ? Date.now() - new Date(updatedTime).getTime() > 7 * 24 * 60 * 60 * 1000 : false);

  const handlePrint = async () => {
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      doc.setFontSize(20);
      doc.text(e.title, 44, 56);
      doc.setFontSize(11);
      doc.text(e.enteredByFamilyBadge, 44, 78);
      let y = 112;
      for (const line of formatEmergencyCardPrintLines(activeCard)) {
        const wrapped = doc.splitTextToSize(line, 500) as string[];
        doc.setFontSize(13);
        doc.text(wrapped, 44, y);
        y += wrapped.length * 18 + 10;
      }
      if (updatedTime) {
        doc.setFontSize(10);
        doc.text(`${e.lastUpdatedLabel}: ${formatDate(updatedTime)}`, 44, Math.min(780, y + 20));
      }
      doc.save("Neurovia_Emergency_Card.pdf");
    } catch {
      if (typeof window !== "undefined") window.print();
    }
  };

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!onSave) return;
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await onSave(form);
      setSavedNotice(true);
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save emergency card.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="emergency-card-heading"
      className="bg-white dark:bg-slate-900 border-2 border-rose-300 dark:border-rose-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-rose-50 text-rose-800 border border-rose-200">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{e.enteredByFamilyBadge}</span>
          </span>
          <h2 id="emergency-card-heading" className="text-2xl sm:text-3xl font-bold text-ink dark:text-slate-100 pt-1">
            {e.title}
          </h2>
          {updatedTime && (
            <p className="text-xs text-ink-soft dark:text-slate-400">
              {e.lastUpdatedLabel}: {formatDate(updatedTime)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--control-border)] bg-[var(--surface)] dark:bg-slate-800 text-ink dark:text-slate-100 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{e.printBtn}</span>
          </button>
          {canEdit && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>{e.editBtn}</span>
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--line)] text-xs font-semibold text-ink cursor-pointer"
            >
              {dict.common.back}
            </button>
          )}
        </div>
      </div>

      {isStale && (
        <div role="status" className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950">
          {e.staleWarning}
        </div>
      )}

      {savedNotice && (
        <div role="status" className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4" />
          <span>{e.savedMsg}</span>
        </div>
      )}

      {!editing ? (
        <div className="space-y-4 text-base sm:text-lg">
          {!activeCard.full_name && !activeCard.home_address && !activeCard.medicines && !activeCard.allergies ? (
            <p className="text-sm text-ink-soft dark:text-slate-400">{e.emptyState}</p>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeCard.full_name && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)]">
                  <dt className="text-xs font-bold uppercase text-ink-soft">{e.nameLabel}</dt>
                  <dd className="font-bold text-ink dark:text-slate-100 mt-1">
                    {activeCard.full_name}
                    {activeCard.age ? ` (${e.ageLabel}: ${activeCard.age})` : ""}
                  </dd>
                </div>
              )}
              {activeCard.home_address && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)]">
                  <dt className="text-xs font-bold uppercase text-ink-soft">{e.addressLabel}</dt>
                  <dd className="text-ink dark:text-slate-100 mt-1">{activeCard.home_address}</dd>
                </div>
              )}
              {activeCard.emergency_contacts?.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)] sm:col-span-2">
                  <dt className="text-xs font-bold uppercase text-ink-soft">{e.contactsLabel}</dt>
                  <dd className="mt-2 space-y-2">
                    {activeCard.emergency_contacts.map((c, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink dark:text-slate-100">{c.name}</span>
                        {c.phone && (
                          <a
                            href={`tel:${c.phone}`}
                            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white border border-[var(--control-border)] text-sm font-bold inline-flex items-center gap-1.5 text-ink"
                          >
                            <Phone className="w-4 h-4" />
                            <span>{c.phone}</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </dd>
                </div>
              )}
              {(activeCard.doctor_name || activeCard.doctor_phone) && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)] sm:col-span-2">
                  <dt className="text-xs font-bold uppercase text-ink-soft">{e.doctorLabel}</dt>
                  <dd className="mt-1 text-ink dark:text-slate-100">
                    {activeCard.doctor_name} {activeCard.doctor_phone ? `· ${activeCard.doctor_phone}` : ""}
                  </dd>
                </div>
              )}
              {activeCard.medicines && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)]">
                  <dt className="text-xs font-bold uppercase text-ink-soft">
                    {e.medicinesLabel} ({e.enteredByFamilyBadge})
                  </dt>
                  <dd className="text-ink dark:text-slate-100 mt-1 whitespace-pre-wrap">{activeCard.medicines}</dd>
                </div>
              )}
              {activeCard.allergies && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)]">
                  <dt className="text-xs font-bold uppercase text-ink-soft">
                    {e.allergiesLabel} ({e.enteredByFamilyBadge})
                  </dt>
                  <dd className="text-ink dark:text-slate-100 mt-1 whitespace-pre-wrap">{activeCard.allergies}</dd>
                </div>
              )}
              {activeCard.note && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-[var(--line)] sm:col-span-2">
                  <dt className="text-xs font-bold uppercase text-ink-soft">{e.noteLabel}</dt>
                  <dd className="text-ink dark:text-slate-100 mt-1 whitespace-pre-wrap">{activeCard.note}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">{e.nameLabel}</span>
              <input
                type="text"
                maxLength={120}
                value={form.full_name}
                onChange={(ev) => setForm({ ...form, full_name: ev.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">{e.ageLabel}</span>
              <input
                type="text"
                maxLength={20}
                value={form.age}
                onChange={(ev) => setForm({ ...form, age: ev.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">{e.addressLabel}</span>
            <input
              type="text"
              maxLength={300}
              value={form.home_address}
              onChange={(ev) => setForm({ ...form, home_address: ev.target.value })}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-bold text-ink block">{e.contactsLabel}</span>
            {form.emergency_contacts.map((c, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={80}
                  placeholder={e.contactNamePlaceholder}
                  value={c.name}
                  onChange={(ev) => {
                    const next = [...form.emergency_contacts];
                    next[idx] = { ...next[idx], name: ev.target.value };
                    setForm({ ...form, emergency_contacts: next });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
                />
                <input
                  type="tel"
                  maxLength={30}
                  placeholder={e.contactPhonePlaceholder}
                  value={c.phone}
                  onChange={(ev) => {
                    const next = [...form.emergency_contacts];
                    next[idx] = { ...next[idx], phone: ev.target.value };
                    setForm({ ...form, emergency_contacts: next });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">{e.doctorLabel}</span>
              <input
                type="text"
                maxLength={120}
                value={form.doctor_name}
                onChange={(ev) => setForm({ ...form, doctor_name: ev.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">{e.doctorPhoneLabel}</span>
              <input
                type="tel"
                maxLength={40}
                value={form.doctor_phone}
                onChange={(ev) => setForm({ ...form, doctor_phone: ev.target.value })}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">{e.medicinesLabel}</span>
            <textarea
              rows={2}
              maxLength={1000}
              value={form.medicines}
              onChange={(ev) => setForm({ ...form, medicines: ev.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">{e.allergiesLabel}</span>
            <textarea
              rows={2}
              maxLength={500}
              value={form.allergies}
              onChange={(ev) => setForm({ ...form, allergies: ev.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold text-ink">{e.noteLabel}</span>
            <textarea
              rows={2}
              maxLength={500}
              value={form.note}
              onChange={(ev) => setForm({ ...form, note: ev.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--control-border)] text-sm"
            />
          </label>

          {error && (
            <div role="alert" className="flex items-center gap-2 p-3 rounded-xl border border-rose-300 bg-rose-50 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setEditing(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--line)] text-xs font-bold cursor-pointer"
            >
              {dict.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold cursor-pointer"
            >
              {saving ? e.savingBtn : e.saveBtn}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
