/**
 * Emergency SOS & Caregiver WhatsApp Routing Engine
 *
 * Provides phone number normalization, emergency payload composition with
 * live Google Maps coordinates, and background CallMeBot WhatsApp dispatching.
 */

export interface SosPayloadInput {
  patientName: string;
  patientCode: string;
  caregiverName?: string;
  caregiverPhone?: string;
  emergencyPhone?: string;
  callmebotApiKey?: string;
  emergencyInstructions?: string;
  latitude?: number | null;
  longitude?: number | null;
  timestamp?: string;
}

export interface SosDispatchResult {
  ok: boolean;
  sentSilently: boolean;
  targetPhone: string;
  message: string;
  mapsUrl: string;
  whatsappDirectUrl: string;
  phoneDialerUrl: string;
  error?: string;
}

/**
 * Normalizes phone numbers to standard E.164 digits format without spaces or symbols.
 * Default assumes Indian country code (+91) if 10 digits are provided.
 */
export function normalizePhone(rawPhone: string, defaultCountryCode = "91"): string {
  if (!rawPhone) return "";
  // Strip all non-digit characters except leading plus
  let cleaned = rawPhone.replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith("0")) {
    cleaned = cleaned.slice(1);
  }

  // If standard 10-digit number without country code, prefix default
  if (cleaned.length === 10) {
    cleaned = `${defaultCountryCode}${cleaned}`;
  }

  return cleaned;
}

/**
 * Builds Google Maps URL from latitude & longitude
 */
export function buildMapsUrl(lat?: number | null, lng?: number | null): string {
  if (typeof lat === "number" && typeof lng === "number" && !isNaN(lat) && !isNaN(lng)) {
    return `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
  }
  return "Location unavailable";
}

/**
 * Composes emergency text message payload
 */
export function composeSosMessage(input: SosPayloadInput): { message: string; mapsUrl: string } {
  const mapsUrl = buildMapsUrl(input.latitude, input.longitude);
  const timeStr = input.timestamp
    ? new Date(input.timestamp).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
    : new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const note = (input.emergencyInstructions || "").trim() || "Immediate attention requested.";

  const message = [
    "🚨 *NEUROVIA EMERGENCY SOS* 🚨",
    `*Patient:* ${input.patientName} (${input.patientCode})`,
    `*Time:* ${timeStr}`,
    `*Live Location:* ${mapsUrl}`,
    `*Medical / Care Note:* ${note}`,
    "-----------------------------",
    "Please check on the patient or contact them immediately.",
  ].join("\n");

  return { message, mapsUrl };
}

/**
 * Builds CallMeBot API dispatch URL
 */
export function buildCallmebotUrl(phone: string, message: string, apiKey: string): string {
  const cleanPhone = normalizePhone(phone);
  const encodedText = encodeURIComponent(message);
  return `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodedText}&apikey=${encodeURIComponent(apiKey.trim())}`;
}

/**
 * Builds direct WhatsApp click-to-chat fallback URL (wa.me)
 */
export function buildWhatsAppDirectUrl(phone: string, message: string): string {
  const cleanPhone = normalizePhone(phone);
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}` : "";
}

/**
 * Executes or prepares SOS dispatch
 */
export async function dispatchSosAlert(input: SosPayloadInput): Promise<SosDispatchResult> {
  const targetPhone = normalizePhone(input.caregiverPhone || input.emergencyPhone || "");
  const { message, mapsUrl } = composeSosMessage(input);
  const whatsappDirectUrl = buildWhatsAppDirectUrl(targetPhone, message);
  const phoneDialerUrl = targetPhone ? `tel:+${targetPhone}` : "";

  if (!targetPhone) {
    return {
      ok: false,
      sentSilently: false,
      targetPhone: "",
      message,
      mapsUrl,
      whatsappDirectUrl: "",
      phoneDialerUrl: "",
      error: "No caretaker phone number configured",
    };
  }

  const apiKey = (input.callmebotApiKey || "").trim();

  // If CallMeBot API key is present, attempt background silent dispatch
  if (apiKey) {
    try {
      const url = buildCallmebotUrl(targetPhone, message, apiKey);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(url, {
        method: "GET",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const responseText = await res.text();
      // CallMeBot returns HTTP 200 with text like "Message queued" or "Success"
      if (res.ok && !responseText.toLowerCase().includes("error")) {
        return {
          ok: true,
          sentSilently: true,
          targetPhone,
          message,
          mapsUrl,
          whatsappDirectUrl,
          phoneDialerUrl,
        };
      } else {
        return {
          ok: true,
          sentSilently: false,
          targetPhone,
          message,
          mapsUrl,
          whatsappDirectUrl,
          phoneDialerUrl,
          error: responseText || "CallMeBot returned an error",
        };
      }
    } catch (err) {
      return {
        ok: true,
        sentSilently: false,
        targetPhone,
        message,
        mapsUrl,
        whatsappDirectUrl,
        phoneDialerUrl,
        error: err instanceof Error ? err.message : "Network timeout contacting WhatsApp gateway",
      };
    }
  }

  // Fallback mode: No API key provided, client uses direct link
  return {
    ok: true,
    sentSilently: false,
    targetPhone,
    message,
    mapsUrl,
    whatsappDirectUrl,
    phoneDialerUrl,
  };
}
