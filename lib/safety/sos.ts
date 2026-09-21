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
  fast2smsApiKey?: string;
  callmebotApiKey?: string;
  emergencyInstructions?: string;
  latitude?: number | null;
  longitude?: number | null;
  timestamp?: string;
}

export interface SosDispatchResult {
  ok: boolean;
  sentSilently: boolean;
  provider?: "fast2sms" | "callmebot" | "direct";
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
  const patientName = (input.patientName || "Patient").trim();

  // Strictly single-segment GSM message without emojis:
  // Includes only patient name and location URL.
  // Stays under 140 characters to guarantee only 1 SMS is billed (₹5) and delivered.
  const message = mapsUrl && mapsUrl !== "Location unavailable"
    ? `NEUROVIA SOS: ${patientName} needs help. Location: ${mapsUrl}`
    : `NEUROVIA SOS: ${patientName} needs emergency help. Location unavailable.`;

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
 * Dispatches automated SMS via Fast2SMS API
 */
export async function sendFast2Sms({
  phone,
  message,
  apiKey,
}: {
  phone: string;
  message: string;
  apiKey: string;
}): Promise<{ ok: boolean; message: string; error?: string }> {
  // Support single or comma-separated phone numbers
  const phoneNumbers = phone
    .split(",")
    .map((p) => {
      let clean = normalizePhone(p);
      if (clean.startsWith("91") && clean.length === 12) {
        clean = clean.slice(2);
      }
      return clean;
    })
    .filter((p) => p.length === 10);

  const cleanPhone = [...new Set(phoneNumbers)].join(",");
  if (!cleanPhone) {
    return { ok: false, message: "No valid 10-digit Indian phone number provided for Fast2SMS.", error: "Invalid phone number" };
  }

  // Strictly strip non-ASCII / emojis and cap to 150 characters to guarantee single SMS segment billing
  const cleanMessage = message.replace(/[^\x20-\x7E\n]/g, "").trim().slice(0, 150);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      signal: controller.signal,
      headers: {
        authorization: apiKey.trim(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        route: "q",
        message: cleanMessage,
        language: "english",
        flash: 0,
        numbers: cleanPhone,
      }),
    });
    clearTimeout(timeoutId);

    const data = (await res.json().catch(() => ({}))) as {
      return?: boolean;
      status_code?: number;
      message?: string[] | string;
    };

    if (data.return === true) {
      return { ok: true, message: "Emergency SMS sent to caretaker via Fast2SMS." };
    }

    const errorMsg =
      data.status_code === 999
        ? "Fast2SMS requires an initial ₹100 wallet recharge before automated API route is active."
        : Array.isArray(data.message)
          ? data.message.join(", ")
          : typeof data.message === "string"
            ? data.message
            : "Fast2SMS dispatch failed.";

    return { ok: false, message: errorMsg, error: errorMsg };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Network error contacting Fast2SMS",
      error: err instanceof Error ? err.message : "Network error contacting Fast2SMS",
    };
  }
}

/**
 * Executes or prepares SOS dispatch
 */
export async function dispatchSosAlert(input: SosPayloadInput): Promise<SosDispatchResult> {
  const emergencyNum = normalizePhone(input.emergencyPhone || "");
  const caregiverNum = normalizePhone(input.caregiverPhone || "");
  // Primary target phone for 1-tap WhatsApp and Dialer: prioritize emergencyPhone if set, else caregiverPhone
  const targetPhone = emergencyNum || caregiverNum;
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

  // 1. Fast2SMS Dispatch (Primary direct cellular SMS route)
  // Dispatches to BOTH emergency contact and caregiver if both are configured!
  const allPhones = [emergencyNum, caregiverNum].filter(Boolean);
  const dispatchNumbers = [...new Set(allPhones)].join(",");

  const fast2smsKey = (input.fast2smsApiKey || process.env.FAST2SMS_API_KEY || "").trim();
  if (fast2smsKey) {
    const smsResult = await sendFast2Sms({
      phone: dispatchNumbers,
      message,
      apiKey: fast2smsKey,
    });

    if (smsResult.ok) {
      return {
        ok: true,
        sentSilently: true,
        provider: "fast2sms",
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
        provider: "fast2sms",
        targetPhone,
        message,
        mapsUrl,
        whatsappDirectUrl,
        phoneDialerUrl,
        error: smsResult.error,
      };
    }
  }

  // 2. CallMeBot Dispatch (Secondary optional WhatsApp route)
  const apiKey = (input.callmebotApiKey || "").trim();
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
      if (res.ok && !responseText.toLowerCase().includes("error")) {
        return {
          ok: true,
          sentSilently: true,
          provider: "callmebot",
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
          provider: "callmebot",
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

  // 3. Fallback direct 1-tap WhatsApp and phone dialing
  return {
    ok: true,
    sentSilently: false,
    provider: "direct",
    targetPhone,
    message,
    mapsUrl,
    whatsappDirectUrl,
    phoneDialerUrl,
  };
}
