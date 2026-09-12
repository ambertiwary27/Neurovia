export type VoiceLanguage = {
  id: string;
  label: string;
  locale: string;
  speechLabel: string;
};

/** Languages with the requested Indian locale tags. Existing Neurovia languages remain supported elsewhere. */
export const voiceLanguages: VoiceLanguage[] = [
  { id: "en", label: "English", locale: "en-IN", speechLabel: "English" },
  { id: "hi", label: "हिन्दी", locale: "hi-IN", speechLabel: "Hindi" },
  { id: "as", label: "অসমীয়া", locale: "as-IN", speechLabel: "Assamese" },
  { id: "bn", label: "বাংলা", locale: "bn-IN", speechLabel: "Bengali" },
  { id: "mni", label: "মৈতৈলোন্", locale: "mni-IN", speechLabel: "Meitei / Manipuri" },
];

export const voiceLocaleFor = (language: string) => voiceLanguages.find((item) => item.id === language)?.locale || language || "en-IN";

export function voiceUiText(language: string, key: "listening" | "processing" | "speakAgain" | "repeat" | "language") {
  const copy: Record<string, Record<string, string>> = {
    en: { listening: "Listening…", processing: "Processing…", speakAgain: "Speak again", repeat: "Repeat response", language: "Voice language" },
    hi: { listening: "सुन रहा हूँ…", processing: "प्रक्रिया चल रही है…", speakAgain: "फिर बोलें", repeat: "उत्तर दोहराएँ", language: "आवाज़ की भाषा" },
    as: { listening: "শুনি আছোঁ…", processing: "প্ৰক্ৰিয়া চলি আছে…", speakAgain: "পুনৰ কওক", repeat: "উত্তৰ পুনৰ শুনক", language: "কণ্ঠৰ ভাষা" },
    bn: { listening: "শুনছি…", processing: "প্রক্রিয়া চলছে…", speakAgain: "আবার বলুন", repeat: "উত্তর আবার শুনুন", language: "কণ্ঠের ভাষা" },
    mni: { listening: "ঐ তারি…", processing: "থৌরম থোক্লি…", speakAgain: "অমুক হায়বিয়ু", repeat: "খোঞ্জেল অমুক তারো", language: "খোঞ্জেলগী লোন" },
  };
  return copy[language]?.[key] || copy.en[key];
}
