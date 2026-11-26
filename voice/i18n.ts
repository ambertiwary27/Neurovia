export type VoiceLanguage = {
  id: string;
  label: string;
  locale: string;
  speechLabel: string;
};

/** Supported Indian regional languages for voice recognition and synthesis */
export const voiceLanguages: VoiceLanguage[] = [
  { id: "en", label: "English", locale: "en-IN", speechLabel: "English" },
  { id: "hi", label: "हिन्दी", locale: "hi-IN", speechLabel: "Hindi" },
  { id: "as", label: "অসমীয়া", locale: "as-IN", speechLabel: "Assamese" },
  { id: "bn", label: "বাংলা", locale: "bn-IN", speechLabel: "Bengali" },
  { id: "ta", label: "தமிழ்", locale: "ta-IN", speechLabel: "Tamil" },
  { id: "mr", label: "मराठी", locale: "mr-IN", speechLabel: "Marathi" },
  { id: "mni", label: "মৈতৈলোন্", locale: "mni-IN", speechLabel: "Meitei / Manipuri" },
  { id: "kha", label: "Khasi", locale: "en-IN", speechLabel: "Khasi" },
  { id: "nag", label: "Nagamese", locale: "en-IN", speechLabel: "Nagamese" },
];

export const voiceLocaleFor = (language: string) =>
  voiceLanguages.find((item) => item.id === language)?.locale || language || "en-IN";

export function voiceUiText(
  language: string,
  key: "listening" | "processing" | "speakAgain" | "repeat" | "language"
) {
  const copy: Record<string, Record<string, string>> = {
    en: { listening: "Listening…", processing: "Processing…", speakAgain: "Speak again", repeat: "Repeat response", language: "Voice language" },
    hi: { listening: "सुन रहा हूँ…", processing: "प्रक्रिया चल रही है…", speakAgain: "फिर बोलें", repeat: "उत्तर दोहराएँ", language: "आवाज़ की भाषा" },
    as: { listening: "শুনি আছোঁ…", processing: "প্ৰক্ৰিয়া চলি আছে…", speakAgain: "পুনৰ কওক", repeat: "উত্তৰ পুনৰ শুনক", language: "কণ্ঠৰ ভাষা" },
    bn: { listening: "শুনছি…", processing: "প্রক্রিয়া চলছে…", speakAgain: "আবার বলুন", repeat: "উত্তর আবার শুনুন", language: "কণ্ঠের ভাষা" },
    ta: { listening: "கேட்கிறேன்…", processing: "செயலாக்குகிறது…", speakAgain: "மீண்டும் பேசுங்கள்", repeat: "பதிலை மீண்டும் கூறு", language: "குரல் மொழி" },
    mr: { listening: "ऐकत आहे…", processing: "प्रक्रिया सुरू आहे…", speakAgain: "पुन्हा बोला", repeat: "उत्तर पुन्हा ऐका", language: "आवाजाची भाषा" },
    mni: { listening: "ঐ তারি…", processing: "থৌরম থোক্লি…", speakAgain: "অমুক হায়বিয়ু", repeat: "খোঞ্জেল অমুক তারো", language: "খোঞ্জেলগী লোন" },
    kha: { listening: "Nga dang sngap…", processing: "Dang pynkhreh…", speakAgain: "Kren biang", repeat: "Ong biang ka jubab", language: "Ktien kren" },
    nag: { listening: "Huni ase…", processing: "Kori ase…", speakAgain: "Aru ekbar kobi", repeat: "Jawab aru hunabi", language: "Kotha bhasha" },
  };
  return copy[language]?.[key] || copy.en[key];
}
