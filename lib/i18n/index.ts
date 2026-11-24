/**
 * Neurovia Centralized Internationalization (i18n) Engine
 * Supported Languages: English, Hindi, Assamese, Bengali, Khasi, Meitei, Nagamese, Tamil, Marathi
 */

import { useState, useEffect } from "react";

export const SUPPORTED_LANGUAGES = [
  "en",
  "hi",
  "as",
  "bn",
  "kha",
  "mni",
  "nag",
  "ta",
  "mr",
] as const;

export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const LANG_COOKIE = "neurovia-lang";

export interface LanguageMeta {
  code: Language;
  label: string;
  nativeName: string;
  direction?: "ltr" | "rtl";
  fontClass?: string;
}

export const LANGUAGES_META: Record<Language, LanguageMeta> = {
  en: { code: "en", label: "English", nativeName: "English" },
  hi: { code: "hi", label: "Hindi", nativeName: "हिंदी" },
  as: { code: "as", label: "Assamese", nativeName: "অসমীয়া" },
  bn: { code: "bn", label: "Bengali", nativeName: "বাংলা" },
  kha: { code: "kha", label: "Khasi", nativeName: "Khasi" },
  mni: { code: "mni", label: "Meitei", nativeName: "মৈতৈলোন্" },
  nag: { code: "nag", label: "Nagamese", nativeName: "Nagamese" },
  ta: { code: "ta", label: "Tamil", nativeName: "தமிழ்" },
  mr: { code: "mr", label: "Marathi", nativeName: "मराठी" },
};

export function isValidLanguage(code: string): code is Language {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(code);
}

export function getClientLanguage(): Language {
  if (typeof window === "undefined") return "en";
  try {
    const match = document.cookie.match(new RegExp(`(^|;\\s*)${LANG_COOKIE}=([^;]+)`));
    if (match && isValidLanguage(match[2])) {
      return match[2] as Language;
    }
    const stored = localStorage.getItem("neurovia_preferred_language");
    if (stored && isValidLanguage(stored)) {
      return stored as Language;
    }
  } catch {
    // ignore
  }
  return "en";
}

export function setLanguageCookie(lang: Language): void {
  if (typeof window === "undefined") return;
  const maxAge = 60 * 60 * 24 * 365; // 1 year
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${maxAge}; SameSite=Lax`;
  try {
    localStorage.setItem("neurovia_preferred_language", lang);
    document.documentElement.lang = lang;
    window.dispatchEvent(new CustomEvent("neurovia-lang-change", { detail: lang }));
  } catch {
    // ignore
  }
}

export function useCurrentLanguage(): Language {
  const [lang, setLang] = useState<Language>(() => {
    if (typeof window === "undefined") return "en";
    return getClientLanguage();
  });

  useEffect(() => {
    const handler = () => {
      setLang(getClientLanguage());
    };
    window.addEventListener("neurovia-lang-change", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("neurovia-lang-change", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  return lang;
}

export const authTranslations: Record<Language, Record<string, string>> = {
  en: {
    backToHome: "Back to home",
    patientCaregiver: "Patient / caregiver",
    doctorPortal: "Doctor portal",
    welcomeBack: "Welcome back",
    signInSubtitle: "Sign in with your Neurovia ID.",
    createAccountTitle: "Create your care space",
    createAccountSubtitle: "Begin your supportive care journey with Neurovia.",
    emailLabel: "Email address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    confirmPasswordLabel: "Confirm password",
    nameLabel: "Your full name",
    namePlaceholder: "Enter your full name",
    signIn: "Sign in",
    createAccount: "Create account",
    continueWithGoogle: "Continue with Google",
    continueWithFacebook: "Continue with Facebook",
    forgotPassword: "Forgot password?",
    newToNeurovia: "New to Neurovia?",
    alreadyRegistered: "Already registered?",
    or: "or",
    careHeroTitle: "Care that remembers what matters.",
    careHeroSubtitle: "Your activities, reminders and care circle stay protected behind your personal account.",
    privateByDesign: "Private by design",
  },
  hi: {
    backToHome: "मुख्य पृष्ठ पर लौटें",
    patientCaregiver: "मरीज़ / देखभालकर्ता",
    doctorPortal: "डॉक्टर पोर्टल",
    welcomeBack: "वापसी पर स्वागत है",
    signInSubtitle: "अपनी न्यूरोविया आईडी से साइन इन करें।",
    createAccountTitle: "अपना देखभाल स्थान बनाएं",
    createAccountSubtitle: "न्यूरोविया के साथ अपनी सहायक देखभाल यात्रा शुरू करें।",
    emailLabel: "ईमेल पता",
    emailPlaceholder: "aapka@email.com",
    passwordLabel: "पासवर्ड",
    passwordPlaceholder: "अपना पासवर्ड दर्ज करें",
    confirmPasswordLabel: "पासवर्ड की पुष्टि करें",
    nameLabel: "आपका पूरा नाम",
    namePlaceholder: "अपना पूरा नाम लिखें",
    signIn: "साइन इन करें",
    createAccount: "खाता बनाएं",
    continueWithGoogle: "Google के साथ जारी रखें",
    continueWithFacebook: "Facebook के साथ जारी रखें",
    forgotPassword: "पासवर्ड भूल गए?",
    newToNeurovia: "न्यूरोविया पर नए हैं?",
    alreadyRegistered: "पहले से पंजीकृत हैं?",
    or: "या",
    careHeroTitle: "ऐसी देखभाल जो महत्वपूर्ण बातें याद रखती है।",
    careHeroSubtitle: "आपकी गतिविधियाँ, रिमाइंडर और देखभाल चक्र आपके व्यक्तिगत खाते में सुरक्षित रहते हैं।",
    privateByDesign: "निजी और सुरक्षित",
  },
  bn: {
    backToHome: "হোম পেজে ফিরুন",
    patientCaregiver: "রোগী / পরিচর্যাকারী",
    doctorPortal: "ডাক্তার পোর্টাল",
    welcomeBack: "স্বাগতম",
    signInSubtitle: "আপনার নিউরোভিয়া আইডি দিয়ে সাইন ইন করুন।",
    createAccountTitle: "আপনার যত্নের স্পেস তৈরি করুন",
    createAccountSubtitle: "নিউরোভিয়ার সাথে আপনার যত্ন নেওয়ার যাত্রা শুরু করুন।",
    emailLabel: "ইমেল ঠিকানা",
    emailPlaceholder: "apnar@email.com",
    passwordLabel: "পাসওয়ার্ড",
    passwordPlaceholder: "পাসওয়ার্ড লিখুন",
    confirmPasswordLabel: "পাসওয়ার্ড নিশ্চিত করুন",
    nameLabel: "আপনার পূর্ণ নাম",
    namePlaceholder: "পূর্ণ নাম লিখুন",
    signIn: "সাইন ইন করুন",
    createAccount: "অ্যাকাউন্ট তৈরি করুন",
    continueWithGoogle: "Google দিয়ে চালিয়ে যান",
    continueWithFacebook: "Facebook দিয়ে চালিয়ে যান",
    forgotPassword: "পাসওয়ার্ড ভুলে গেছেন?",
    newToNeurovia: "নিউরোভিয়াতে নতুন?",
    alreadyRegistered: "ইতিমধ্যে নিবন্ধিত?",
    or: "অথবা",
    careHeroTitle: "যে যত্ন প্রয়োজনীয় সব মনে রাখে।",
    careHeroSubtitle: "আপনার ক্রিয়াকলাপ, রিমাইন্ডার এবং কেয়ার সার্কেল আপনার অ্যাকাউন্টে সুরক্ষিত থাকে।",
    privateByDesign: "সম্পূর্ণ নিরাপদ ও ব্যক্তিগত",
  },
  ta: {
    backToHome: "முகப்புக்குத் திரும்பு",
    patientCaregiver: "நோயாளி / பராமரிப்பாளர்",
    doctorPortal: "மருத்துவர் தளம்",
    welcomeBack: "மீண்டும் வருக",
    signInSubtitle: "உங்கள் நியூரோவியா கணக்கில் உள்நுழைக.",
    createAccountTitle: "உங்கள் கணக்கை உருவாக்கவும்",
    createAccountSubtitle: "நியூரோவியாவுடன் ஆதரவான பராமரிப்புப் பயணத்தைத் தொடங்குங்கள்.",
    emailLabel: "மின்னஞ்சல் முகவரி",
    emailPlaceholder: "ungal@email.com",
    passwordLabel: "கடவுச்சொல்",
    passwordPlaceholder: "கடவுச்சொல்லை உள்ளிடவும்",
    confirmPasswordLabel: "கடவுச்சொல்லை உறுதிப்படுத்தவும்",
    nameLabel: "உங்கள் முழுப் பெயர்",
    namePlaceholder: "முழுப் பெயரை உள்ளிடவும்",
    signIn: "உள்நுழைக",
    createAccount: "கணக்கை உருவாக்கவும்",
    continueWithGoogle: "Google மூலம் தொடரவும்",
    continueWithFacebook: "Facebook மூலம் தொடரவும்",
    forgotPassword: "கடவுச்சொல் மறந்துவிட்டதா?",
    newToNeurovia: "நியூரோவியாவுக்கு புதியவரா?",
    alreadyRegistered: "ஏற்கனவே கணக்கு உள்ளதா?",
    or: "அல்லது",
    careHeroTitle: "முக்கியமானவற்றை நினைவில் கொள்ளும் கவனிப்பு.",
    careHeroSubtitle: "உங்கள் நினைவூட்டல்கள் மற்றும் பராமரிப்பு வட்டம் பாதுகாப்பாக இருக்கும்.",
    privateByDesign: "முழுமையான தனியுரிமை",
  },
  mr: {
    backToHome: "मुख्य पृष्ठावर परत जा",
    patientCaregiver: "रुग्ण / काळजीवाहक",
    doctorPortal: "डॉक्टर पोर्टल",
    welcomeBack: "पुन्हा स्वागत आहे",
    signInSubtitle: "आपल्या न्यूरोव्हिया आयडीने साइन इन करा.",
    createAccountTitle: "आपले केअर स्पेस तयार करा",
    createAccountSubtitle: "न्यूरोव्हियासह आपला काळजी घेण्याचा प्रवास सुरू करा.",
    emailLabel: "ईमेल पत्ता",
    emailPlaceholder: "tumcha@email.com",
    passwordLabel: "पासवर्ड",
    passwordPlaceholder: "पासवर्ड टाका",
    confirmPasswordLabel: "पासवर्डची पुष्टी करा",
    nameLabel: "आपले पूर्ण नाव",
    namePlaceholder: "पूर्ण नाव टाका",
    signIn: "साइन इन करा",
    createAccount: "खाते तयार करा",
    continueWithGoogle: "Google सह सुरू ठेवा",
    continueWithFacebook: "Facebook सह सुरू ठेवा",
    forgotPassword: "पासवर्ड विसरलात?",
    newToNeurovia: "न्यूरोव्हियावर नवीन आहात?",
    alreadyRegistered: "आधीच नोंदणीकृत आहात?",
    or: "किंवा",
    careHeroTitle: "महत्त्वाच्या गोष्टी लक्षात ठेवणारी काळजी.",
    careHeroSubtitle: "आपले स्मरणपत्रे आणि काळजी वर्तुळ सुरक्षित राहते.",
    privateByDesign: "गोपनीयतेची हमी",
  },
  as: {
    backToHome: "মূল পৃষ্ঠালৈ উভতি যাওক",
    patientCaregiver: "ৰোগী / যত্ন লওঁতা",
    doctorPortal: "চিকিৎসক পৰ্টেল",
    welcomeBack: "স্বাগতম",
    signInSubtitle: "আপোনাৰ নিউৰোভিয়া একাউণ্টত প্ৰৱেশ কৰক।",
    createAccountTitle: "আপোনাৰ যত্ন স্থলী সৃষ্টি কৰক",
    createAccountSubtitle: "নিউৰোভিয়াৰ সৈতে আপোনাৰ যত্নৰ যাত্ৰা আৰম্ভ কৰক।",
    emailLabel: "ইমেইল ঠিকনা",
    emailPlaceholder: "aponar@email.com",
    passwordLabel: "পাছৱৰ্ড",
    passwordPlaceholder: "পাছৱৰ্ড প্ৰৱেশ কৰক",
    confirmPasswordLabel: "পাছৱৰ্ড নিশ্চিত কৰক",
    nameLabel: "আপোনাৰ সম্পূৰ্ণ নাম",
    namePlaceholder: "সম্পূৰ্ণ নাম লিখক",
    signIn: "ছাইন ইন কৰক",
    createAccount: "একাউণ্ট খোলক",
    continueWithGoogle: "Google ৰে আগবাঢ়ক",
    continueWithFacebook: "Facebook ৰে আগবাঢ়ক",
    forgotPassword: "পাছৱৰ্ড পাহৰিলে?",
    newToNeurovia: "নিউৰোভিয়াত নতুন নেকি?",
    alreadyRegistered: "ইতিমধ্যে পঞ্জীয়ন কৰা আছে?",
    or: "বা",
    careHeroTitle: "গুৰুত্বপূৰ্ণ কথা মনত ৰখা সযত্ন ব্যৱস্থা।",
    careHeroSubtitle: "আপোনাৰ ৰিমাইণ্ডাৰ আৰু যত্ন চক্ৰ সুৰক্ষিত থাকে।",
    privateByDesign: "সম্পূৰ্ণ ব্যক্তিগত আৰু নিৰাপদ",
  },
  kha: {
    backToHome: "Leit biang sha khmat",
    patientCaregiver: "Nongpang / Nongsumar",
    doctorPortal: "Doctor Portal",
    welcomeBack: "Pdiang burom biang",
    signInSubtitle: "SignIn da ka Neurovia ID jong phi.",
    createAccountTitle: "Shna ïa ka Care Space",
    createAccountSubtitle: "Sdang ïa ka jingjingleit sumar lang bad ka Neurovia.",
    emailLabel: "Email address",
    emailPlaceholder: "email@jongphi.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Kynshew password",
    confirmPasswordLabel: "Pynskhem password",
    nameLabel: "Kyrteng pura",
    namePlaceholder: "Thoh kyrteng pura",
    signIn: "Sign in",
    createAccount: "Shna account",
    continueWithGoogle: "Bteng da Google",
    continueWithFacebook: "Bteng da Facebook",
    forgotPassword: "Klet password?",
    newToNeurovia: "Kiba thymmai ha Neurovia?",
    alreadyRegistered: "La register lypa?",
    or: "lane",
    careHeroTitle: "Jingsumar ba kynmaw ïa kiei kiba kongsan.",
    careHeroSubtitle: "Ki jingkynmaw bad ka kynhun sumar ki don ha ka jingïada ba khlain.",
    privateByDesign: "Ba rieh bad shngain",
  },
  mni: {
    backToHome: "য়ুম্লোইদা হনবা",
    patientCaregiver: "অনা-লায়েংবা / য়োকখৎপীবা",
    doctorPortal: "দোক্তর পোর্তেল",
    welcomeBack: "তরাম্না ওকচরি",
    signInSubtitle: "নহাক্কী নিউরোভিয়া আইডি শিজিন্নদুনা সাইন ইন তৌবিয়ু।",
    createAccountTitle: "নহাক্কী য়োকখৎফম শেম্মু",
    createAccountSubtitle: "নিউরোভিয়াগা লোয়ননা নহাক্কী অনা-লায়েং খোংচৎ হৌদোকউ।",
    emailLabel: "ইমেল এদ্রেস",
    emailPlaceholder: "email@nachom.com",
    passwordLabel: "পাসৱর্দ",
    passwordPlaceholder: "পাসৱর্দ হাপচিল্লু",
    confirmPasswordLabel: "পাসৱর্দ চেতশিনহনবা",
    nameLabel: "নহাক্কী অপুনবা মমিং",
    namePlaceholder: "মমিং হাপচিল্লু",
    signIn: "সাইন ইন তৌবিয়ু",
    createAccount: "একান্ত শেম্মু",
    continueWithGoogle: "Google গা লোয়ননা চৎথবিয়ু",
    continueWithFacebook: "Facebook গা লোয়ননা চৎথবিয়ু",
    forgotPassword: "পাসৱর্দ কাউখোংলে?",
    newToNeurovia: "নিউরোভিয়াদা অনৌবা ওইরিব্রা?",
    alreadyRegistered: "হান্ননা রেজিস্তর তৌখ্রব্রা?",
    or: "নত্রগা",
    careHeroTitle: "মরুওইবা পোৎশকশিং নীংশিংবা অনা-লায়েং।",
    careHeroSubtitle: "নহাক্কী নীংশিং চেফোংশিং লোয়ননা অশেনবা প্রাইভেট একাউন্ত মনুংদা ঙাকথোক্লগা লৈরি।",
    privateByDesign: "অশেনবা ঙাকথোকপা",
  },
  nag: {
    backToHome: "Ghar te vapas jabi",
    patientCaregiver: "Patient / Caregiver",
    doctorPortal: "Doctor portal",
    welcomeBack: "Vapas ahibole welcome",
    signInSubtitle: "Apuni laga Neurovia ID para sign in koribi.",
    createAccountTitle: "Care space bonaibi",
    createAccountSubtitle: "Neurovia logote care journey shuru koribi.",
    emailLabel: "Email address",
    emailPlaceholder: "email@domain.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Password dhalibi",
    confirmPasswordLabel: "Confirm password",
    nameLabel: "Apuni laga pura naam",
    namePlaceholder: "Pura naam dhalibi",
    signIn: "Sign in",
    createAccount: "Account bonaibi",
    continueWithGoogle: "Google para aage barhibi",
    continueWithFacebook: "Facebook para aage barhibi",
    forgotPassword: "Password pahorise?",
    newToNeurovia: "Neurovia te notun aase?",
    alreadyRegistered: "Aagete register ase?",
    or: "or",
    careHeroTitle: "Asol kotha sob yaad thaka care.",
    careHeroSubtitle: "Apuni laga reminders aru care circle account bhitor te safe aase.",
    privateByDesign: "Ekdom private",
  },
};
