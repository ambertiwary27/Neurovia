export interface EmergencyContactItem {
  name: string;
  phone: string;
}

export interface EmergencyCardData {
  full_name: string;
  age: string;
  home_address: string;
  emergency_contacts: EmergencyContactItem[];
  doctor_name: string;
  doctor_phone: string;
  medicines: string;
  allergies: string;
  note: string;
  updated_at?: string;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function validateEmergencyCardInput(
  input: unknown
): { success: true; data: EmergencyCardData } | { success: false; error: string } {
  if (!input || typeof input !== "object") {
    return { success: false, error: "Invalid emergency card payload." };
  }
  const obj = input as Record<string, unknown>;
  const full_name = cleanText(obj.full_name, 120);
  const age = cleanText(obj.age, 20);
  const home_address = cleanText(obj.home_address, 300);
  const doctor_name = cleanText(obj.doctor_name, 120);
  const doctor_phone = cleanText(obj.doctor_phone, 40);
  const medicines = cleanText(obj.medicines, 1000);
  const allergies = cleanText(obj.allergies, 500);
  const note = cleanText(obj.note, 500);

  const rawContacts = Array.isArray(obj.emergency_contacts) ? obj.emergency_contacts : [];
  if (rawContacts.length > 5) {
    return { success: false, error: "Up to 5 emergency contacts allowed." };
  }

  const emergency_contacts: EmergencyContactItem[] = [];
  for (const item of rawContacts) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const name = cleanText(rec.name, 80);
    const phone = cleanText(rec.phone, 30);
    if (name || phone) {
      emergency_contacts.push({ name, phone });
    }
  }

  return {
    success: true,
    data: {
      full_name,
      age,
      home_address,
      emergency_contacts,
      doctor_name,
      doctor_phone,
      medicines,
      allergies,
      note,
    },
  };
}

export function formatEmergencyCardPrintLines(card: EmergencyCardData): string[] {
  const lines: string[] = [];
  if (card.full_name) lines.push(`Name: ${card.full_name}${card.age ? ` (Age: ${card.age})` : ""}`);
  if (card.home_address) lines.push(`Home address: ${card.home_address}`);
  if (card.emergency_contacts.length) {
    lines.push(
      `Emergency contacts: ${card.emergency_contacts
        .map((c) => `${c.name} (${c.phone})`)
        .join(", ")}`
    );
  }
  if (card.doctor_name || card.doctor_phone) {
    lines.push(`Doctor: ${[card.doctor_name, card.doctor_phone].filter(Boolean).join(" · ")}`);
  }
  if (card.medicines) lines.push(`Medicines (entered by family): ${card.medicines}`);
  if (card.allergies) lines.push(`Known allergies (entered by family): ${card.allergies}`);
  if (card.note) lines.push(`Note: ${card.note}`);
  return lines;
}
