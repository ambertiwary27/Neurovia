"use client";
import "./dashboard-legacy.css";
import dynamic from "next/dynamic";
import { clearLocalUserData, getDisplayPreferences, saveDisplayPreferences } from "@/lib/storage";
import {
  flushOfflineReminderQueue,
  loadOfflineEssentials,
  queueOfflineReminderDone,
  saveOfflineEssentials,
} from "@/lib/offline-essentials";
import { CareLinkApprovals } from "@/components/care-link-approvals";
import { FeatureTile } from "@/components/dashboard/feature-tile";
import { SosAlertBand } from "@/components/dashboard/sos-alert-band";

// Performance Optimization: Code-split heavy game components to load on-demand
const ColorRecallGame = dynamic(() => import("@/components/games/ColorRecallGame").then(m => m.ColorRecallGame), { ssr: false });
const DrawingGame = dynamic(() => import("@/components/games/DrawingGame").then(m => m.DrawingGame), { ssr: false });
const NameThePictureGame = dynamic(() => import("@/components/games/NameThePictureGame").then(m => m.NameThePictureGame), { ssr: false });
const CategoryChallengeGame = dynamic(() => import("@/components/games/CategoryChallengeGame").then(m => m.CategoryChallengeGame), { ssr: false });
const StoryRecallGame = dynamic(() => import("@/components/games/StoryRecallGame").then(m => m.StoryRecallGame), { ssr: false });
const DescribeTheSceneGame = dynamic(() => import("@/components/games/DescribeTheSceneGame").then(m => m.DescribeTheSceneGame), { ssr: false });
const FindTheWayGame = dynamic(() => import("@/components/games/FindTheWayGame").then(m => m.FindTheWayGame), { ssr: false });
const MusicMemoryGame = dynamic(() => import("@/components/games/MusicMemoryGame").then(m => m.MusicMemoryGame), { ssr: false });
const FaceNameGame = dynamic(() => import("@/components/games/FaceNameGame").then(m => m.FaceNameGame), { ssr: false });
const SpotDifferenceGame = dynamic(() => import("@/components/games/SpotDifferenceGame").then(m => m.SpotDifferenceGame), { ssr: false });
const RoutineSequencingGame = dynamic(() => import("@/components/games/RoutineSequencingGame").then(m => m.RoutineSequencingGame), { ssr: false });
const EmotionRecognitionGame = dynamic(() => import("@/components/games/EmotionRecognitionGame").then(m => m.EmotionRecognitionGame), { ssr: false });
import { DailyActivitySection } from "@/components/dashboard/DailyActivitySection";
import { CognitiveAnalysisDashboard } from "@/components/dashboard/CognitiveAnalysisDashboard";
import { CognitiveHeatmapCalendar } from "@/components/dashboard/CognitiveHeatmapCalendar";
import { DomainRadarChart } from "@/components/dashboard/DomainRadarChart";
import { CaregiverBurnoutAssessment } from "@/components/dashboard/CaregiverBurnoutAssessment";
import { CaregiverWellbeingSection } from "@/components/dashboard/CaregiverWellbeingSection";
import { DueReminderCard } from "@/components/dashboard/DueReminderCard";
import { CaregiverReminderToday } from "@/components/dashboard/CaregiverReminderToday";
import { CaregiverEveningSummary } from "@/components/dashboard/CaregiverEveningSummary";
import { EmergencyCardView } from "@/components/dashboard/EmergencyCardView";
import { isReminderDue } from "@/lib/reminders/events";
import { WeeklyReportButton } from "@/components/dashboard/WeeklyReportButton";
import { SpeechInsightsCard } from "@/components/dashboard/SpeechInsightsCard";
import { NotificationPreferences } from "@/components/dashboard/NotificationPreferences";
import { initializeNativeMobileUI, triggerHaptic } from "@/lib/mobile/nativeBridge";
import {
  type ActiveTier,
  type BillingInterval,
  type PlanTier,
  PRICING_PLANS,
  type FeatureKey,
  canAccessFeature,
  isGameAllowed,
  getPrice,
  getStoredActiveTier,
  getStoredSubscription,
  saveStoredSubscription,
  clearStoredSubscription,
  formatINR,
} from "@/lib/pricing";
import { SubscriptionGateDialog } from "@/components/subscription-gate-dialog";
import { InAppPricingModal } from "@/components/in-app-pricing-modal";
import { PhotoCustomizerModal, type CropSettings } from "@/components/photo-customizer-modal";
import { SettingsDialog, type ThemeOption } from "@/components/settings-dialog";
import { AppNavDrawer } from "@/components/app-nav-drawer";
import { MobileForceUpdateDialog } from "@/components/mobile-force-update";
import { LoadingScreen } from "@/components/ui/loading-screen";
import {
  dictionaries,
  getClientLanguage,
  LANGUAGES_META,
  LOCALE_BY_LANGUAGE,
  normalizeLanguage,
  setLanguageCookie,
  SUPPORTED_LANGUAGES,
  translateApiError,
  type Language,
} from "@/lib/i18n";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type ClinicalRiskReport,
  type ClinicalRiskPeriod,
  type RiskLevel,
  type RiskTrend,
  CLINICAL_DISCLAIMER,
} from "@/lib/ml/clinical-risk";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Brain,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Clock3,
  HeartHandshake,
  Images,
  Languages,
  Link2,
  Lock,
  LockKeyhole,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  MapPin,
  Navigation,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
  Upload,
  UserRoundSearch,
  Gamepad2,
  ClipboardCheck,
  Users,
  Video,
  Stethoscope,
  Volume2,
  Wifi,
  Zap,
  Crop,
  RotateCcw,
  Settings,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/lib/supabase";
import { predictDifficulty } from "@/lib/ml/adaptive-difficulty";
import { VoiceAssistant, createSpeechRecognizer, getSpeechSynthesizer, type SpeechRecognizer, type VoiceActionMap } from "@/voice";

type Profile = {
  display_name: string;
  role: "patient" | "caregiver" | "doctor";
  preferred_language: string;
  patient_code: string;
  linked_patient_email: string | null;
  consent_accepted: number;
};
type Reminder = {
  id: number;
  title: string;
  note: string;
  due_at: string;
  type: string;
  completed: number;
};
type Session = {
  id: number;
  activity: string;
  score: number;
  level: number;
  duration_seconds: number;
  completed_at: string;
};
type Cognitive = {
  score: number;
  level: number;
  trend: number;
  rating?: string;
};
type GameProgress = { level: number; bestScore: number; plays: number };
type DashboardView = "overview" | "progress" | "reminders" | "games" | "care-team" | "safety" | "daily-activity" | "burnout" | "emergency-card";
type CareToolkitTab = "memories" | "voice" | "family" | "assistant" | "privacy";
type CognitivePoint = {
  date: string;
  score: number;
  movingAverage: number;
  sessions: number;
  memoryScore: number | null;
  attentionScore: number | null;
};
type GameRecommendation = {
  activity: string;
  confidence: number;
  reason: string;
  algorithm: string;
};
type ModelDecision = {
  id: number;
  activity: string;
  score: number;
  playedLevel: number;
  nextLevel: number;
  delta: -1 | 0 | 1 | 2;
  confidence: number;
  label: "lighter" | "steady" | "harder" | "challenge";
  title: string;
  reason: string;
  completedAt: string;
  model: string;
};
type PatientDetails = {
  date_of_birth: string;
  gender: string;
  height_cm: number | null;
  weight_kg: number | null;
  blood_group: string;
  home_address: string;
  caregiver_name: string;
  caregiver_phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  doctor_name: string;
  doctor_phone: string;
  clinic_name: string;
  last_appointment: string;
  next_appointment: string;
  medications: string;
  allergies: string;
  medical_conditions: string;
  accessibility_needs: string;
  emergency_instructions: string;
  favorite_activities: string;
  favorite_food: string;
  favorite_music: string;
  daily_routine: string;
  comfort_notes: string;
  distress_triggers: string;
  caregiver_notes: string;
  help_instructions: string;
  callmebot_api_key?: string;
  profile_photo_key: string | null;
  profile_photo_crop_settings?: any;
  updated_at: string;
  updated_by: string;
};
type State = {
  careLinks?: import("@/components/care-link-approvals").CareLink[];
  profile: Profile;
  patient: { display_name: string; patient_code: string; preferred_language: string; consent_accepted: number } | null;
  patientDetails: PatientDetails;
  reminders: Reminder[];
  sessions: Session[];
  cognitive: Cognitive;
  gameLevels: Record<string, GameProgress>;
  notifications?: { id: number; kind: string; message: string; created_at: string; read_at: string | null }[];
  family?: FamilyMember[];
  memories?: MemoryItem[];
  cognitiveHistory?: CognitivePoint[];
  clinicalRisk?: ClinicalRiskReport;
  clinicalRiskWeekly?: ClinicalRiskReport;
  ai?: {
    recommendation: GameRecommendation;
    modelPolicy: string;
  };
  aiDecisions?: ModelDecision[];
  doctorProfile?: DoctorProfile | null;
  doctorPatients?: DoctorPatient[];
  doctorDirectory?: Array<DoctorProfile & { doctor_email: string; display_name: string }>;
  doctorLink?: (DoctorProfile & { doctor_email: string; display_name: string; status: string }) | null;
  appointments?: Appointment[];
  safetyZone?: SafetyZone | null;
  lastLocation?: PatientLocation | null;
  safetyAlerts?: SafetyAlert[];
  dailyActivities?: import("@/lib/services/activityService").DailyActivityLog[];
  activityTrends?: import("@/lib/services/activityService").ActivityTrends;
  cognitiveAnalysis?: import("@/lib/ml/cognitive-analysis").CognitiveAnalysisOutput;
  analysisHistory?: import("@/lib/ml/cognitive-analysis").CognitiveAnalysisOutput[];
  baseline?: import("@/lib/ml/features").PatientBaseline | null;
  burnoutAssessments?: import("@/components/dashboard/CaregiverBurnoutAssessment").BurnoutRecord[];
  speechAnalyses?: any[];
};
type DoctorProfile = {
  registration_number: string; hpr_id: string; specialty: string; clinic_name: string;
  city: string; state: string; phone: string; bio: string; verification_status: string;
  doctor_code: string; updated_at: string;
};
type DoctorPatient = { patient_email: string; caregiver_email: string; status: string; display_name: string; patient_code: string };
type Appointment = { id: number; doctor_email: string; patient_email: string; caregiver_email: string; starts_at: string; duration_minutes: number; mode: string; status: string; reason: string; meeting_room: string; doctor_name?: string; patient_name?: string };
type SafetyZone = { label: string; center_lat: number; center_lng: number; radius_meters: number; enabled: number; patient_consent_at: string | null; updated_at: string };
type PatientLocation = { latitude: number; longitude: number; accuracy_meters: number; inside_zone: number; outside_streak: number; outside_since: string | null; recorded_at: string };
type SafetyAlert = { id: number; kind: string; message: string; latitude: number; longitude: number; created_at: string; acknowledged_at: string | null };
type MemoryItem = {
  id: number;
  kind: "photo" | "voice";
  title: string;
  description: string;
  happened_on: string | null;
  family_member: string;
  content_type: string;
  created_at: string;
};
type FamilyMember = {
  id: number;
  name: string;
  relationship: string;
  notes: string;
  photo_key?: string | null;
  photo_settings?: any | null;
  created_at?: string;
};

const copy: Record<string, Record<string, string>> = {
  en: {
    hello: "A gentle day starts here",
    subtitle: "One small step at a time, with your care circle beside you.",
    today: "Today",
    reminders: "Your reminders",
    activities: "Brain garden",
    add: "Add reminder",
    done: "done",
    play: "Play",
    care: "Care overview",
    sessions: "Activities this week",
    comfort: "Average comfort",
    adherence: "Reminder adherence",
    connect: "Connect a patient",
    share: "Your private patient code",
    listen: "Listen",
    privacy: "Private care space",
    signin: "Sign in securely",
    role: "How will you use Neurovia?",
    patient: "I am a patient",
    caregiver: "I am a caregiver",
    continue: "Continue",
    consent:
      "I understand Neurovia provides supportive information and does not replace medical advice.",
    empty: "Nothing scheduled yet",
    timeline: "Recent activity",
    signout: "Sign out",
    upcoming: "Upcoming",
    completedTab: "Completed",
    noUpcoming: "No upcoming reminders",
    noCompleted: "No completed reminders yet",
  },
  hi: {
    hello: "एक शांत दिन की शुरुआत यहाँ से होती है",
    subtitle: "एक समय में एक छोटा कदम, आपके अपनों के साथ।",
    today: "आज",
    reminders: "आपके रिमाइंडर",
    activities: "मस्तिष्क अभ्यास",
    add: "रिमाइंडर जोड़ें",
    done: "पूरा",
    play: "खेलें",
    care: "देखभाल का सारांश",
    sessions: "इस सप्ताह की गतिविधियाँ",
    comfort: "औसत प्रदर्शन",
    adherence: "रिमाइंडर पालन",
    connect: "मरीज़ को जोड़ें",
    share: "आपका निजी मरीज़ कोड",
    listen: "सुनें",
    privacy: "निजी देखभाल स्थान",
    signin: "सुरक्षित साइन इन",
    role: "आप Neurovia का उपयोग कैसे करेंगे?",
    patient: "मैं मरीज़ हूँ",
    caregiver: "मैं देखभालकर्ता हूँ",
    continue: "आगे बढ़ें",
    consent: "मैं समझता/समझती हूँ कि Neurovia सहायक जानकारी देता है और चिकित्सा सलाह का विकल्प नहीं है।",
    empty: "अभी कोई रिमाइंडर निर्धारित नहीं है",
    timeline: "हाल की गतिविधि",
    signout: "साइन आउट",
    upcoming: "आने वाले",
    completedTab: "पूरे हुए",
    noUpcoming: "कोई आगामी रिमाइंडर नहीं है",
    noCompleted: "अभी कोई पूरा रिमाइंडर नहीं है",
  },
  as: {
    hello: "এটা কোমল দিনৰ আৰম্ভণি",
    subtitle: "আপোনাৰ যত্নৰ বৃত্তৰ সৈতে এটা সৰু খোজ।",
    today: "আজি",
    reminders: "আপোনাৰ সোঁৱৰাই দিয়া",
    activities: "মগজুৰ বাগিচা",
    add: "সোঁৱৰাই দিয়া যোগ কৰক",
    done: "সম্পূৰ্ণ",
    play: "খেলক",
    care: "যত্নৰ সাৰাংশ",
    sessions: "এই সপ্তাহৰ কাৰ্যকলাপ",
    comfort: "গড় স্বাচ্ছন্দ্য",
    adherence: "সোঁৱৰাই দিয়া পালন",
    connect: "ৰোগীক সংযোগ কৰক",
    share: "আপোনাৰ ব্যক্তিগত ৰোগী কোড",
    listen: "শুনক",
    privacy: "ব্যক্তিগত যত্ন স্থান",
    signin: "সুৰক্ষিতভাৱে ছাইন ইন",
    role: "আপুনি Neurovia কেনেকৈ ব্যৱহাৰ কৰিব?",
    patient: "মই এজন ৰোগী",
    caregiver: "মই এজন যত্ন লোৱা ব্যক্তি",
    continue: "আগবাঢ়ক",
    consent: "Neurovia-এ চিকিৎসাৰ বিকল্প নহয় বুলি মই বুজি পাওঁ।",
    empty: "আজি একো নিৰ্ধাৰিত নাই",
    timeline: "শেহতীয়া কাৰ্যকলাপ",
    signout: "ছাইন আউট",
  },
  bn: {
    hello: "একটি শান্ত দিনের শুরু",
    subtitle: "আপনার আপনজনদের সঙ্গে, একবারে একটি ছোট পদক্ষেপ।",
    today: "আজ",
    reminders: "আপনার রিমাইন্ডার",
    activities: "মস্তিষ্কের বাগান",
    add: "রিমাইন্ডার যোগ করুন",
    done: "সম্পন্ন",
    play: "খেলুন",
    care: "যত্নের সারাংশ",
    sessions: "এই সপ্তাহের কার্যকলাপ",
    comfort: "গড় স্বাচ্ছন্দ্য",
    adherence: "রিমাইন্ডার পালন",
    connect: "রোগীকে যুক্ত করুন",
    share: "আপনার ব্যক্তিগত রোগী কোড",
    listen: "শুনুন",
    privacy: "ব্যক্তিগত যত্নের স্থান",
    signin: "নিরাপদে সাইন ইন",
    role: "আপনি Neurovia কীভাবে ব্যবহার করবেন?",
    patient: "আমি একজন রোগী",
    caregiver: "আমি একজন পরিচর্যাকারী",
    continue: "এগিয়ে যান",
    consent: "আমি বুঝি Neurovia চিকিৎসা পরামর্শের বিকল্প নয়।",
    empty: "আজ কিছু নির্ধারিত নেই",
    timeline: "সাম্প্রতিক কার্যকলাপ",
    signout: "সাইন আউট",
  },
  kha: {
    hello: "Ka sngi kaba jem ka sdang hangne",
    subtitle: "Shi sien shi sien, ryngkat bad kiba sumar ia phi.",
    today: "Mynta",
    reminders: "Ki jingpynkynmaw",
    activities: "Ka kper jingmut",
    add: "Tambah jingpynkynmaw",
    done: "la pyndep",
    play: "Lehkai",
    care: "Ka jingpeit sumar",
    sessions: "Ki kam mynta ka taiew",
    comfort: "Ka jingsuk",
    adherence: "Jingbud jingpynkynmaw",
    connect: "Pyniasoh ia u nongpang",
    share: "U code shimet",
    listen: "Sngap",
    privacy: "Ka jaka sumar shimet",
    signin: "Sign in da kaba shngain",
    role: "Kumno phin pyndonkam Neurovia?",
    patient: "Nga long u nongpang",
    caregiver: "Nga long u nongsumar",
    continue: "Bteng",
    consent:
      "Nga sngewthuh ba Neurovia kam bujli ia ka jingai jingmut jong doktor.",
    empty: "Ym don ei ei mynta",
    timeline: "Ki kam ba dang shen",
    signout: "Sign out",
  },
  mni: {
    hello: "নুংশিবা নুমিদাং অসি মফম অসিদগী হৌই",
    subtitle: "নহাক্কী কেয়র সার্কলগা লোয়ননা খোংথাং অমমম।",
    today: "ঙসি",
    reminders: "নহাক্কী রিমাইন্দরশিং",
    activities: "ব্রেন গার্দেন",
    add: "রিমাইন্দর হাপচিনবা",
    done: "লোইরে",
    play: "শানবা",
    care: "কেয়র ওভরভিউ",
    sessions: "চয়োল অসিগী এক্তিভিতি",
    comfort: "এভরেজ কম্ফোর্ত",
    adherence: "রিমাইন্দর পালন",
    connect: "পেসেন্ত লিংক তৌবা",
    share: "নহাক্কী প্রাইভেত পেসেন্ত কোদ",
    listen: "তাবা",
    privacy: "প্রাইভেত কেয়র স্পেস",
    signin: "সেক্যুর ওইনা সাইন ইন",
    role: "Neurovia করমনা শিজিন্নগনি?",
    patient: "ঐ পেসেন্তনি",
    caregiver: "ঐ কেয়রগিভরনি",
    continue: "মখা চত্থবা",
    consent: "Neurovia অসি মেদিকেল এদভাইসকী মহুৎ শিন্দে হায়বা ঐ খঙই।",
    empty: "ঙসি করিমত্তা শেদ্যুল তৌদে",
    timeline: "খ্বাইদগী নৌবা এক্তিভিতি",
    signout: "সাইন আউট",
  },
  ta: {
    hello: "அமைதியான நாள் இங்கே தொடங்குகிறது",
    subtitle: "உங்கள் அன்பானவர்களுடன் ஒரு நேரத்தில் ஒரு சிறிய அடி.",
    today: "இன்று",
    reminders: "உங்கள் நினைவூட்டல்கள்",
    activities: "மூளைத் தோட்டம்",
    add: "நினைவூட்டல் சேர்",
    done: "முடிந்தது",
    play: "விளையாடு",
    care: "பராமரிப்பு சுருக்கம்",
    sessions: "இந்த வார செயல்பாடுகள்",
    comfort: "சராசரி செயல்திறன்",
    adherence: "நினைவூட்டல் கடைப்பிடிப்பு",
    connect: "நோயாளியை இணைக்கவும்",
    share: "உங்கள் தனிப்பட்ட நோயாளி குறியீடு",
    listen: "கேள்",
    privacy: "தனிப்பட்ட பராமரிப்பு இடம்",
    signin: "பாதுகாப்பாக உள்நுழையவும்",
    role: "Neurovia-வை எப்படிப் பயன்படுத்துவீர்கள்?",
    patient: "நான் ஒரு நோயாளி",
    caregiver: "நான் ஒரு பராமரிப்பாளர்",
    continue: "தொடரவும்",
    consent: "Neurovia ஆதரவு தகவல்களை மட்டுமே வழங்குகிறது, மருத்துவ ஆலோசனைக்கு மாற்றல்ல என்பதைப் புரிந்துகொள்கிறேன்.",
    empty: "இன்னும் எதுவும் திட்டமிடப்படவில்லை",
    timeline: "சமீபத்திய செயல்பாடு",
    signout: "வெளியேறு",
    upcoming: "வரவிருப்பவை",
    completedTab: "முடிந்தவை",
    noUpcoming: "வரவிருக்கும் நினைவூட்டல்கள் இல்லை",
    noCompleted: "இன்னும் முடிந்த நினைவூட்டல்கள் இல்லை",
  },
  mr: {
    hello: "एक शांत दिवस येथून सुरू होतो",
    subtitle: "एका वेळी एक छोटे पाऊल, तुमच्या प्रियजनांसोबत.",
    today: "आज",
    reminders: "तुमचे स्मरणपत्र",
    activities: "मेंदूचे उपक्रम",
    add: "स्मरणपत्र जोडा",
    done: "पूर्ण",
    play: "खेळा",
    care: "काळजी सारांश",
    sessions: "या आठवड्यातील उपक्रम",
    comfort: "सरासरी कामगिरी",
    adherence: "स्मरणपत्र पालन",
    connect: "रुग्ण जोडा",
    share: "तुमचा खाजगी रुग्ण कोड",
    listen: "ऐका",
    privacy: "खाजगी काळजी कक्ष",
    signin: "सुरक्षित साइन इन",
    role: "तुम्ही Neurovia कसे वापराल?",
    patient: "मी रुग्ण आहे",
    caregiver: "मी काळजीवाहू आहे",
    continue: "पुढे जा",
    consent: "Neurovia केवळ सहाय्यक माहिती देते आणि वैद्यकीय सल्ल्याचा पर्याय नाही हे मला समजते.",
    empty: "अद्याप काहीही नियोजित नाही",
    timeline: "अलीकडील उपक्रम",
    signout: "साइन आउट",
    upcoming: "येणारे",
    completedTab: "पूर्ण झालेले",
    noUpcoming: "कोणतेही येणारे स्मरणपत्र नाहीत",
    noCompleted: "अद्याप कोणतेही स्मरणपत्र पूर्ण झाले नाहीत",
  },
};

const interfaceCopy: Record<string, Record<string, string>> = {
  en: {
    goodMorning: "Good morning", goodAfternoon: "Good afternoon", goodEvening: "Good evening",
    backHome: "Back to home", region: "Cognitive care, together", cognitiveProgress: "Cognitive progress",
    remindersPlan: "Reminders and care plan", adaptiveGames: "Adaptive cognitive games",
    progressIntro: "Review scores, trends and the AI decisions made after each game.",
    remindersIntro: "See upcoming tasks and review completed care activities.",
    gamesIntro: "Choose a focused activity matched to the current level.",
    memoryPerformance: "Memory performance", buildingBaseline: "Building baseline", cognitiveLevel: "Cognitive level",
    averageScore: "Average score", steadyImproving: "Performance is steady or improving.", lighterSession: "A lighter session may help today.",
    startBaseline: "Complete a five-round game to create a personal baseline.", memoriesFamily: "My memories & family",
    emergency: "Emergency — notify caregiver", careSpace: "Your care space", whatDo: "What would you like to do?",
    chooseArea: "Choose one area. Everything else stays out of the way.", insights: "Insights", viewProgress: "View my progress",
    recentAverage: "recent average", openReminders: "Open reminders", brainGarden: "Brain garden", playGame: "Play a cognitive game",
    chooseActivities: "Choose from 12 activities", adaptiveLevels: "50 adaptive levels", aiPick: "AI pick",
    level: "Level", best: "Best", pending: "Pending", tapComplete: "Tap when completed", tasksCompleted: "tasks completed",
    recentFirst: "Most recent completed tasks are shown first.", showFewer: "Show fewer", viewAll: "View all",
    correct: "correct", round: "Round", rememberItem: "Remember this item", rememberOrder: "Remember the items in this exact order",
    rememberCarefully: "Remember carefully—the question appears quickly.", exactQuestion: "Which exact item or order did you see?",
    unscramble: "Unscramble this familiar word", chooseWord: "Choose the correct word before time runs out.", whichWord: "Which word is correct?",
    nextRound: "Next round", seeScore: "See my score", sessionComplete: "Your five-round memory session is complete.",
    outOf100: "out of 100", correctAnswers: "Correct answers", averageResponse: "Average response", difficultyLevel: "Difficulty level",
    nextLevel: "Next level", dailyStreak: "Daily streak", saveFinish: "Save score and finish", continueLevel: "Continue to Level",
    matched: "matched", misses: "misses", matchPairs: "Match", pairs: "pairs", hiddenCard: "Hidden card",
    score: "Score", highestLevel: "You completed the highest level.", gentlePractice: "Replay this level for gentle practice.",
    unlockedPair: "is unlocked with one more pair.", attempt: "Attempt", tapStart: "Tap start for attempt 1 of 5",
    waitGreen: "Wait for green…", tapNow: "TAP NOW!", tooSoon: "Too soon — 700 ms penalty", fiveComplete: "Five attempts complete",
    goodTap: "Good. Tap for attempt", respondGreen: "Respond only when the panel turns green.", averageReaction: "ms average reaction",
    accuracyFirst: "Accuracy matters more than rushing. Try again when ready.", whoIs: "Who is", chooseRelationship: "Choose their relationship to you.",
    recognised: "recognised correctly", question: "Question", relationshipSister: "Sister", relationshipBrother: "Brother",
    relationshipDaughter: "Daughter", relationshipFather: "Father", relationshipMother: "Mother", relationshipFriend: "Friend",
    relationshipWife: "Wife", relationshipHusband: "Husband", supportiveFooter: "Supportive information only — always follow your clinician’s advice.",
    privateDesign: "Private by design"
  },
  hi: {
    goodMorning: "सुप्रभात", goodAfternoon: "नमस्कार", goodEvening: "शुभ संध्या", backHome: "होम पर वापस जाएँ", region: "असम · मेघालय · पूर्वोत्तर देखभाल",
    cognitiveProgress: "संज्ञानात्मक प्रगति", remindersPlan: "रिमाइंडर और देखभाल योजना", adaptiveGames: "अनुकूलित स्मृति खेल",
    progressIntro: "स्कोर, रुझान और हर खेल के बाद AI के निर्णय देखें।", remindersIntro: "आने वाले और पूरे किए गए काम देखें।", gamesIntro: "अपने वर्तमान स्तर के अनुसार खेल चुनें।",
    memoryPerformance: "स्मृति प्रदर्शन", buildingBaseline: "प्रारंभिक स्तर बन रहा है", cognitiveLevel: "संज्ञानात्मक स्तर", averageScore: "औसत स्कोर",
    steadyImproving: "प्रदर्शन स्थिर है या बेहतर हो रहा है।", lighterSession: "आज हल्का अभ्यास सहायक हो सकता है।", startBaseline: "व्यक्तिगत प्रारंभिक स्तर के लिए पाँच राउंड का खेल पूरा करें।",
    memoriesFamily: "मेरी यादें और परिवार", emergency: "आपातकाल — देखभालकर्ता को बताएँ", careSpace: "आपका देखभाल स्थान", whatDo: "आप क्या करना चाहेंगे?",
    chooseArea: "एक भाग चुनें। बाकी चीज़ें रास्ते से हट जाएँगी।", insights: "जानकारी", viewProgress: "मेरी प्रगति देखें", recentAverage: "हाल का औसत",
    openReminders: "रिमाइंडर खोलें", brainGarden: "मस्तिष्क अभ्यास", playGame: "स्मृति खेल खेलें", chooseActivities: "12 गतिविधियों में से चुनें", adaptiveLevels: "50 अनुकूल स्तर", aiPick: "AI की पसंद",
    level: "स्तर", best: "सर्वश्रेष्ठ", pending: "बाकी", tapComplete: "पूरा होने पर टैप करें", tasksCompleted: "काम पूरे", recentFirst: "नए पूरे किए गए काम पहले दिख रहे हैं।",
    showFewer: "कम दिखाएँ", viewAll: "सभी देखें", correct: "सही", round: "राउंड", rememberItem: "इस वस्तु को याद रखें", rememberOrder: "वस्तुओं का यही क्रम याद रखें",
    rememberCarefully: "ध्यान से याद रखें—प्रश्न जल्दी आएगा।", exactQuestion: "आपने कौन-सी वस्तु या क्रम देखा?", unscramble: "इस परिचित शब्द को सही क्रम में लगाएँ",
    chooseWord: "समय खत्म होने से पहले सही शब्द चुनें।", whichWord: "सही शब्द कौन-सा है?", nextRound: "अगला राउंड", seeScore: "मेरा स्कोर देखें",
    sessionComplete: "आपका पाँच राउंड का स्मृति अभ्यास पूरा हुआ।", outOf100: "100 में से", correctAnswers: "सही उत्तर", averageResponse: "औसत समय", difficultyLevel: "कठिनाई स्तर",
    nextLevel: "अगला स्तर", dailyStreak: "दैनिक सिलसिला", saveFinish: "स्कोर सहेजें और समाप्त करें", continueLevel: "अगले स्तर पर जाएँ",
    matched: "जोड़े मिले", misses: "गलतियाँ", matchPairs: "मिलाएँ", pairs: "जोड़े", hiddenCard: "छिपा कार्ड", score: "स्कोर", highestLevel: "आपने सबसे ऊँचा स्तर पूरा कर लिया।",
    gentlePractice: "हल्के अभ्यास के लिए यह स्तर फिर खेलें।", unlockedPair: "एक अतिरिक्त जोड़े के साथ खुल गया है।", attempt: "प्रयास", tapStart: "5 में से पहले प्रयास के लिए टैप करें",
    waitGreen: "हरा होने तक रुकें…", tapNow: "अभी टैप करें!", tooSoon: "बहुत जल्दी — 700 ms जुर्माना", fiveComplete: "पाँच प्रयास पूरे", goodTap: "अच्छा। अगले प्रयास के लिए टैप करें",
    respondGreen: "पैनल हरा होने पर ही जवाब दें।", averageReaction: "ms औसत प्रतिक्रिया", accuracyFirst: "जल्दी से अधिक सही होना जरूरी है। फिर प्रयास करें।",
    whoIs: "कौन हैं", chooseRelationship: "अपने साथ उनका रिश्ता चुनें।", recognised: "को सही पहचाना", question: "प्रश्न", relationshipSister: "बहन", relationshipBrother: "भाई",
    relationshipDaughter: "बेटी", relationshipFather: "पिता", relationshipMother: "माँ", relationshipFriend: "मित्र", relationshipWife: "पत्नी", relationshipHusband: "पति",
    supportiveFooter: "केवल सहायक जानकारी — हमेशा चिकित्सक की सलाह मानें।", privateDesign: "गोपनीयता को ध्यान में रखकर बनाया गया"
  },
  as: {
    goodMorning:"সুপ্ৰভাত",goodAfternoon:"শুভ দুপৰীয়া",goodEvening:"শুভ সন্ধিয়া",backHome:"মূল পৃষ্ঠালৈ ঘূৰি যাওক",region:"একেলগে জ্ঞানীয় যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্ৰগতি",remindersPlan:"সোঁৱৰাই দিয়া আৰু যত্ন পৰিকল্পনা",adaptiveGames:"খাপ খোৱা স্মৃতি খেল",progressIntro:"প্ৰতিটো খেলৰ পাছৰ নম্বৰ, ধাৰা আৰু AI সিদ্ধান্ত চাওক।",remindersIntro:"আগন্তুক আৰু সম্পূৰ্ণ কাম চাওক।",gamesIntro:"বৰ্তমান স্তৰ অনুসৰি এটা খেল বাছক।",memoryPerformance:"স্মৃতিৰ প্ৰদৰ্শন",buildingBaseline:"আৰম্ভণিৰ মান তৈয়াৰ হৈছে",cognitiveLevel:"জ্ঞানীয় স্তৰ",averageScore:"গড় নম্বৰ",steadyImproving:"প্ৰদৰ্শন স্থিৰ বা উন্নত হৈছে।",lighterSession:"আজি পাতল অনুশীলনে সহায় কৰিব পাৰে।",startBaseline:"নিজৰ আৰম্ভণিৰ মান পাবলৈ পাঁচ ৰাউণ্ডৰ খেল শেষ কৰক।",memoriesFamily:"মোৰ স্মৃতি আৰু পৰিয়াল",emergency:"জৰুৰী — যত্ন লোৱা ব্যক্তিক জনাওক",careSpace:"আপোনাৰ যত্ন স্থান",whatDo:"আপুনি কি কৰিব বিচাৰে?",chooseArea:"এটা অংশ বাছক। বাকীখিনি আঁতৰি থাকিব।",insights:"অন্তৰ্দৃষ্টি",viewProgress:"মোৰ অগ্ৰগতি চাওক",recentAverage:"শেহতীয়া গড়",openReminders:"সোঁৱৰাই দিয়াবোৰ খোলক",brainGarden:"মগজুৰ বাগিচা",playGame:"স্মৃতি খেল খেলক",chooseActivities:"১২টা কাৰ্যৰ পৰা বাছক",adaptiveLevels:"৫০টা খাপ খোৱা স্তৰ",aiPick:"AI পছন্দ",level:"স্তৰ",best:"শ্ৰেষ্ঠ",pending:"বাকী",tapComplete:"সম্পূৰ্ণ হলে টেপ কৰক",tasksCompleted:"কাম সম্পূৰ্ণ",recentFirst:"শেহতীয়াকৈ সম্পূৰ্ণ কৰা কাম প্ৰথমে দেখুওৱা হৈছে।",showFewer:"কম দেখুৱাওক",viewAll:"সকলো চাওক",correct:"শুদ্ধ",round:"ৰাউণ্ড",rememberItem:"এই বস্তুটো মনত ৰাখক",rememberOrder:"বস্তুবোৰ ঠিক এই ক্ৰমত মনত ৰাখক",rememberCarefully:"সাৱধানে মনত ৰাখক—প্ৰশ্নটো সোনকালে আহিব।",exactQuestion:"আপুনি কোন বস্তু বা ক্ৰম দেখিছিল?",unscramble:"এই চিনাকি শব্দটো সজাওক",chooseWord:"সময় শেষ হোৱাৰ আগতে শুদ্ধ শব্দ বাছক।",whichWord:"শুদ্ধ শব্দ কোনটো?",nextRound:"পৰৱৰ্তী ৰাউণ্ড",seeScore:"মোৰ নম্বৰ চাওক",sessionComplete:"আপোনাৰ পাঁচ ৰাউণ্ডৰ স্মৃতি অনুশীলন সম্পূৰ্ণ।",outOf100:"১০০ৰ ভিতৰত",correctAnswers:"শুদ্ধ উত্তৰ",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতা স্তৰ",nextLevel:"পৰৱৰ্তী স্তৰ",dailyStreak:"দৈনিক ধাৰা",saveFinish:"নম্বৰ সাঁচি শেষ কৰক",continueLevel:"স্তৰলৈ আগবাঢ়ক",matched:"মিলিছে",misses:"ভুল",matchPairs:"মিলাওক",pairs:"যোৰ",hiddenCard:"ঢকা কাৰ্ড",score:"নম্বৰ",highestLevel:"আপুনি সৰ্বোচ্চ স্তৰ সম্পূৰ্ণ কৰিলে।",gentlePractice:"সহজ অনুশীলনৰ বাবে পুনৰ খেলক।",unlockedPair:"আৰু এটা যোৰৰ সৈতে খোলা হৈছে।",attempt:"চেষ্টা",tapStart:"৫ৰ ভিতৰত প্ৰথম চেষ্টা আৰম্ভ কৰিবলৈ টেপ কৰক",waitGreen:"সেউজীয়া হোৱালৈ অপেক্ষা কৰক…",tapNow:"এতিয়া টেপ কৰক!",tooSoon:"বেছি সোনকাল — ৭০০ ms জৰিমনা",fiveComplete:"পাঁচটা চেষ্টা সম্পূৰ্ণ",goodTap:"ভাল। পৰৱৰ্তী চেষ্টা কৰিবলৈ টেপ কৰক",respondGreen:"পেনেল সেউজীয়া হলেহে সঁহাৰি দিয়ক।",averageReaction:"ms গড় প্ৰতিক্ৰিয়া",accuracyFirst:"খৰখেদাতকৈ শুদ্ধতা গুৰুত্বপূৰ্ণ। পুনৰ চেষ্টা কৰক।",whoIs:"কোন হয়",chooseRelationship:"আপোনাৰ সৈতে সম্পৰ্ক বাছক।",recognised:"জনক শুদ্ধ চিনাক্ত",question:"প্ৰশ্ন",relationshipSister:"ভনী",relationshipBrother:"ভাই",relationshipDaughter:"জীয়ৰী",relationshipFather:"দেউতা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"পত্নী",relationshipHusband:"স্বামী",supportiveFooter:"কেৱল সহায়ক তথ্য — সদায় চিকিৎসকৰ পৰামৰ্শ মানক।",privateDesign:"গোপনীয়তাৰ বাবে নিৰ্মিত"
  },
  bn: {
    goodMorning:"সুপ্রভাত",goodAfternoon:"শুভ দুপুর",goodEvening:"শুভ সন্ধ্যা",backHome:"হোমে ফিরে যান",region:"আসাম · মেঘালয় · উত্তর-পূর্ব যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্রগতি",remindersPlan:"রিমাইন্ডার ও যত্ন পরিকল্পনা",adaptiveGames:"অভিযোজিত স্মৃতি খেলা",progressIntro:"প্রতিটি খেলার পর স্কোর, প্রবণতা ও AI সিদ্ধান্ত দেখুন।",remindersIntro:"আসন্ন ও সম্পন্ন কাজ দেখুন।",gamesIntro:"বর্তমান স্তরের উপযোগী খেলা বেছে নিন।",memoryPerformance:"স্মৃতির পারফরম্যান্স",buildingBaseline:"প্রাথমিক মান তৈরি হচ্ছে",cognitiveLevel:"জ্ঞানীয় স্তর",averageScore:"গড় স্কোর",steadyImproving:"পারফরম্যান্স স্থির বা উন্নত হচ্ছে।",lighterSession:"আজ হালকা অনুশীলন সাহায্য করতে পারে।",startBaseline:"নিজস্ব প্রাথমিক মান পেতে পাঁচ রাউন্ডের খেলা শেষ করুন।",memoriesFamily:"আমার স্মৃতি ও পরিবার",emergency:"জরুরি — পরিচর্যাকারীকে জানান",careSpace:"আপনার যত্নের স্থান",whatDo:"আপনি কী করতে চান?",chooseArea:"একটি বিভাগ বেছে নিন। বাকি সব আড়ালে থাকবে।",insights:"অন্তর্দৃষ্টি",viewProgress:"আমার অগ্রগতি দেখুন",recentAverage:"সাম্প্রতিক গড়",openReminders:"রিমাইন্ডার খুলুন",brainGarden:"মস্তিষ্কের বাগান",playGame:"স্মৃতি খেলা খেলুন",chooseActivities:"১২টি কার্যকলাপ থেকে বেছে নিন",adaptiveLevels:"৫০টি অভিযোজিত স্তর",aiPick:"AI পছন্দ",level:"স্তর",best:"সেরা",pending:"বাকি",tapComplete:"সম্পন্ন হলে ট্যাপ করুন",tasksCompleted:"কাজ সম্পন্ন",recentFirst:"সাম্প্রতিক সম্পন্ন কাজ আগে দেখানো হচ্ছে।",showFewer:"কম দেখান",viewAll:"সব দেখুন",correct:"সঠিক",round:"রাউন্ড",rememberItem:"এই বস্তুটি মনে রাখুন",rememberOrder:"বস্তুগুলো ঠিক এই ক্রমে মনে রাখুন",rememberCarefully:"মন দিয়ে মনে রাখুন—প্রশ্নটি দ্রুত আসবে।",exactQuestion:"আপনি কোন বস্তু বা ক্রম দেখেছিলেন?",unscramble:"পরিচিত শব্দটি সাজান",chooseWord:"সময় শেষ হওয়ার আগে সঠিক শব্দ বেছে নিন।",whichWord:"সঠিক শব্দ কোনটি?",nextRound:"পরের রাউন্ড",seeScore:"আমার স্কোর দেখুন",sessionComplete:"আপনার পাঁচ রাউন্ডের স্মৃতি অনুশীলন সম্পন্ন।",outOf100:"১০০-এর মধ্যে",correctAnswers:"সঠিক উত্তর",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতার স্তর",nextLevel:"পরের স্তর",dailyStreak:"দৈনিক ধারা",saveFinish:"স্কোর সেভ করে শেষ করুন",continueLevel:"স্তরে যান",matched:"মিলেছে",misses:"ভুল",matchPairs:"মেলান",pairs:"জোড়া",hiddenCard:"লুকানো কার্ড",score:"স্কোর",highestLevel:"আপনি সর্বোচ্চ স্তর সম্পন্ন করেছেন।",gentlePractice:"সহজ অনুশীলনের জন্য আবার খেলুন।",unlockedPair:"আরও একটি জোড়াসহ খুলেছে।",attempt:"চেষ্টা",tapStart:"৫টির প্রথম চেষ্টা শুরু করতে ট্যাপ করুন",waitGreen:"সবুজ হওয়া পর্যন্ত অপেক্ষা করুন…",tapNow:"এখন ট্যাপ করুন!",tooSoon:"খুব তাড়াতাড়ি — ৭০০ ms জরিমানা",fiveComplete:"পাঁচটি চেষ্টা সম্পন্ন",goodTap:"ভালো। পরের চেষ্টার জন্য ট্যাপ করুন",respondGreen:"প্যানেল সবুজ হলেই সাড়া দিন।",averageReaction:"ms গড় প্রতিক্রিয়া",accuracyFirst:"তাড়াহুড়োর চেয়ে সঠিকতা গুরুত্বপূর্ণ। আবার চেষ্টা করুন।",whoIs:"কে",chooseRelationship:"আপনার সঙ্গে সম্পর্ক বেছে নিন।",recognised:"জনকে সঠিক চিনেছেন",question:"প্রশ্ন",relationshipSister:"বোন",relationshipBrother:"ভাই",relationshipDaughter:"মেয়ে",relationshipFather:"বাবা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"স্ত্রী",relationshipHusband:"স্বামী",supportiveFooter:"শুধু সহায়ক তথ্য — সবসময় চিকিৎসকের পরামর্শ মানুন।",privateDesign:"গোপনীয়তাকে গুরুত্ব দিয়ে তৈরি"
  },
  kha: {
    goodMorning:"Khublei mynstep",goodAfternoon:"Khublei mynsngi",goodEvening:"Khublei janmiet",backHome:"Phai biang sha home",region: "Cognitive care, together",cognitiveProgress:"Ka jingkiew ha ka jingmut",remindersPlan:"Ki jingpynkynmaw bad ka plan sumar",adaptiveGames:"Ki jingïalehkai jingkynmaw",progressIntro:"Peit ïa ki score, ki jingkylla bad ki rai AI hadien man ka jingïalehkai.",remindersIntro:"Peit ïa ki kam ban wan bad kiba la dep.",gamesIntro:"Jied ka jingïalehkai katkum ka level mynta.",memoryPerformance:"Ka jingtrei ka jingkynmaw",buildingBaseline:"Dang tei ïa ka baseline",cognitiveLevel:"Level jingmut",averageScore:"Average score",steadyImproving:"Ka jingtrei ka neh ne ka nang bha.",lighterSession:"Ka session kaba suk ka lah ban iarap mynta.",startBaseline:"Pyndep ïa ka jingïalehkai san round ban ioh baseline.",memoriesFamily:"Ki jingkynmaw bad ka ïing",emergency:"Emergency — pyntip nongsumar",careSpace:"Ka jaka sumar jong phi",whatDo:"Phi kwah ban leh aiu?",chooseArea:"Jied tang kawei ka bynta.",insights:"Jingtip",viewProgress:"Peit ka jingkiew jong nga",recentAverage:"average ba dang shen",openReminders:"Plie ki jingpynkynmaw",brainGarden:"Ka kper jingmut",playGame:"Lehkai ka memory game",chooseActivities:"Jied na 12 tylli",adaptiveLevels:"50 tylli ki level",aiPick:"AI jied",level:"Level",best:"Ba bha tam",pending:"Dang sah",tapComplete:"Tap ynda la dep",tasksCompleted:"kam la dep",recentFirst:"Ki kam ba dang dep ki paw shwa.",showFewer:"Pynpaw khyndiat",viewAll:"Peit baroh",correct:"dei",round:"Round",rememberItem:"Kynmaw ïa kane",rememberOrder:"Kynmaw ïa kane ka jingïaid ryntih",rememberCarefully:"Kynmaw bha—ka jingkylli kan wan kloi.",exactQuestion:"Kaei kaba phi la iohi?",unscramble:"Pynbeit ïa kane ka kyntien",chooseWord:"Jied ka kyntien kaba dei shwa ban kut por.",whichWord:"Kano ka kyntien kaba dei?",nextRound:"Round ba bud",seeScore:"Peit score",sessionComplete:"Ka memory session san round ka la dep.",outOf100:"na 100",correctAnswers:"Jubab ba dei",averageResponse:"Por average",difficultyLevel:"Level jingeh",nextLevel:"Level ba bud",dailyStreak:"Daily streak",saveFinish:"Save score bad pynkut",continueLevel:"Bteng sha Level",matched:"la ïahap",misses:"bakla",matchPairs:"Pynïahap",pairs:"pair",hiddenCard:"Card ba rieh",score:"Score",highestLevel:"Phi la pyndep ïa ka level ba heh tam.",gentlePractice:"Lehkai biang na ka bynta ka practice kaba suk.",unlockedPair:"la plie bad sa kawei ka pair.",attempt:"Attempt",tapStart:"Tap ban sdang attempt 1 na 5",waitGreen:"Ap haduh ba kan long green…",tapNow:"TAP MYNTA!",tooSoon:"Kloi palat — 700 ms penalty",fiveComplete:"San attempt la dep",goodTap:"Bha. Tap ïa ka attempt ba bud",respondGreen:"Jubab tang ynda ka panel ka long green.",averageReaction:"ms average reaction",accuracyFirst:"Ka jubab ba dei ka kham kongsan. Pyrshang biang.",whoIs:"Uei/Uei ka",chooseRelationship:"Jied ka jingïadei bad phi.",recognised:"la ithuh bha",question:"Jingkylli",relationshipSister:"Para kynthei",relationshipBrother:"Para shynrang",relationshipDaughter:"Khun kynthei",relationshipFather:"Kpa",relationshipMother:"Kmiei",relationshipFriend:"Lok",relationshipWife:"Kmie",relationshipHusband:"Shynrang",supportiveFooter:"Jingtip jingïarap — bud ïa ka jingai jingmut doktor.",privateDesign:"La shna ban long shimet"
  },
  mni: {
    goodMorning:"নুংথাংবা অয়ুক",goodAfternoon:"নুংথাংবা নুমিদাং",goodEvening:"নুংথাংবা নুমিদাং",backHome:"হোমদা হল্লকউ",region:"অসম · মেঘালয় · NER কেয়র",cognitiveProgress:"খঙবা-নিংশিংবগী খোংচৎ",remindersPlan:"রিমাইন্দর অমসুং কেয়র প্লান",adaptiveGames:"খোংচৎ মতুং ইন্না হোংদোকপা মেমোরি গেম",progressIntro:"গেম খুদিংগী মতুংদা স্কোর, ট্রেন্দ অমসুং AI-গী ৱারেপ য়েংবিয়ু।",remindersIntro:"লাক্কদবা অমসুং লোইরবা থবকশিং য়েংবিয়ু।",gamesIntro:"হৌজিক্কী লেভেলগা চান্নবা গেম খল্লু।",memoryPerformance:"মেমোরি পারফোরমেন্স",buildingBaseline:"বেসলাইন শেমগৎলি",cognitiveLevel:"কগনিটিভ লেভেল",averageScore:"এভরেজ স্কোর",steadyImproving:"পারফোরমেন্স লেপ্পা নত্ত্রগা ফগৎলি।",lighterSession:"ঙসি লাইবা প্রেক্তিসনা মতেং পাংগনি।",startBaseline:"পার্সোনেল বেসলাইনগীদমক রাউন্দ মঙা লোইশিনবিয়ু।",memoriesFamily:"ঐগী নীংশিং অমসুং ইমুং",emergency:"ইমর্জেন্সি — কেয়রগিভরদা খঙহল্লু",careSpace:"নহাক্কী কেয়র স্পেস",whatDo:"নহাক করিগুম্বা তৌবা পাম্ব্রা?",chooseArea:"মফম অমা খল্লু। অতৈ অদু লোৎতুনা লৈগনি।",insights:"ইনসাইট",viewProgress:"ঐগী খোংচৎ য়েংবিয়ু",recentAverage:"নৌবা এভরেজ",openReminders:"রিমাইন্দরশিং হাংদোকউ",brainGarden:"ব্রেন গার্দেন",playGame:"মেমোরি গেম শানবিয়ু",chooseActivities:"এক্টিভিটি ১২দগী খল্লু",adaptiveLevels:"এদাপ্টিভ লেভেল ৫০",aiPick:"AI খল্লবা",level:"লেভেল",best:"খ্বাইদগী ফবা",pending:"লোইদ্রি",tapComplete:"লোইরবদা তেপ তৌবিয়ু",tasksCompleted:"থবক লোইরে",recentFirst:"খ্বাইদগী নৌনা লোইরবা থবক হান্না উৎলি।",showFewer:"খরা তম্না উৎলু",viewAll:"পুম্নমক য়েংবিয়ু",correct:"চুম্মি",round:"রাউন্দ",rememberItem:"পোৎ অসি নীংশিংবিয়ু",rememberOrder:"পোৎশিং অসি মথং-মনাও অসিদা নীংশিংবিয়ু",rememberCarefully:"চেকশিন্না নীংশিংবিয়ু—ৱাহং থুনা লাক্কনি।",exactQuestion:"নহাক্না করম্বা পোৎ নত্ত্রগা মথং উরম্বগে?",unscramble:"চঙশিন্নবা ৱাহৈ অসি মথং চুম্না শেম্মু",chooseWord:"মতম লোইদ্রিঙৈদা ৱাহৈ চুম্বা খল্লু।",whichWord:"ৱাহৈ চুম্বা করম্বনো?",nextRound:"মথংগী রাউন্দ",seeScore:"ঐগী স্কোর য়েংবিয়ু",sessionComplete:"নহাক্কী রাউন্দ মঙাগী মেমোরি সেসন লোইরে।",outOf100:"১০০দগী",correctAnswers:"পাউখুম চুম্বা",averageResponse:"এভরেজ মতম",difficultyLevel:"অরুবা লেভেল",nextLevel:"মথংগী লেভেল",dailyStreak:"নুমিদাংগী স্ত্রিক",saveFinish:"স্কোর সেভ তৌদুনা লোইশিনবিয়ু",continueLevel:"লেভেলদা মখা চত্থবিয়ু",matched:"চান্নরে",misses:"অশোয়বা",matchPairs:"চান্নহনবিয়ু",pairs:"পেয়র",hiddenCard:"লোৎলবা কার্দ",score:"স্কোর",highestLevel:"নহাক্না খ্বাইদগী ৱাংবা লেভেল লোইরে।",gentlePractice:"লাইবা প্রেক্তিসগীদমক অমুক শানবিয়ু।",unlockedPair:"পেয়র অমা হেন্না হাপতুনা হাংদোক্লে।",attempt:"হোৎনবা",tapStart:"মঙাদগী অহানবা হোৎনবা হৌনবা তেপ তৌবিয়ু",waitGreen:"অশংবা ওইদ্রিঙৈ ফাওবা ঙাইবিয়ু…",tapNow:"হৌজিক তেপ তৌবিয়ু!",tooSoon:"য়াম্না থুনা — ৭০০ ms পেনাল্টি",fiveComplete:"হোৎনবা মঙা লোইরে",goodTap:"ফরে। মথংগী হোৎনবগীদমক তেপ তৌবিয়ু",respondGreen:"পেনেল অশংবা ওইরবখক্তদা পাউখুম পীবিয়ু।",averageReaction:"ms এভরেজ রিএক্সন",accuracyFirst:"থুনা তৌবদগী চুম্না তৌবা হেন্না মরুওই। অমুক হোৎনবিয়ু।",whoIs:"কনানো",chooseRelationship:"নহাক্কা মখোয়গী মরী খল্লু।",recognised:"মী চুম্না শকখঙলে",question:"ৱাহং",relationshipSister:"নুপী মচা",relationshipBrother:"নুপা মচা",relationshipDaughter:"মচানুপী",relationshipFather:"মপা",relationshipMother:"মমা",relationshipFriend:"মরূপ",relationshipWife:"নুপী",relationshipHusband:"নুপা",supportiveFooter:"মতেংগী ঈপাউখক্তমক — ডোক্তরগী ৱারোল মতম পুম্নমক্তা ইল্লু।",privateDesign:"প্রাইভেসিগীদমক শেম্বা"
  },
  nag: {
    goodMorning:"Good morning",goodAfternoon:"Good afternoon",goodEvening:"Good evening",backHome:"Home te wapas jai",region: "Cognitive care, together",cognitiveProgress:"Monor progress",remindersPlan:"Reminder aru care plan",adaptiveGames:"Level hisab memory games",progressIntro:"Prottek game laga score, trend aru AI decision sabi.",remindersIntro:"Ahibole thaka aru complete kora kaam sabi.",gamesIntro:"Etiya laga level hisab ekta game choose koribi.",memoryPerformance:"Memory performance",buildingBaseline:"Baseline bonai ase",cognitiveLevel:"Monor level",averageScore:"Average score",steadyImproving:"Performance steady ase nohoile improve hoi ase.",lighterSession:"Aji olop easy practice korile bhal hobo.",startBaseline:"Nijor baseline banabole five-round game complete koribi.",memoriesFamily:"Moi laga memories aru family",emergency:"Emergency — caregiver ke jonabi",careSpace:"Apuni laga care space",whatDo:"Apuni ki koribo mon ase?",chooseArea:"Ekta section choose koribi. Baki sob side te thakibo.",insights:"Progress",viewProgress:"Moi laga progress sabi",recentAverage:"recent average",openReminders:"Reminder khulibi",brainGarden:"Brain garden",playGame:"Memory game khelibi",chooseActivities:"12 ta activity pora choose koribi",adaptiveLevels:"50 ta adaptive level",aiPick:"AI choice",level:"Level",best:"Best",pending:"Pending",tapComplete:"Complete hole tap koribi",tasksCompleted:"kaam complete",recentFirst:"Notun complete kora kaam age te dikhai ase.",showFewer:"Kom dikhabi",viewAll:"Sob sabi",correct:"thik",round:"Round",rememberItem:"Eitu item yaad rakhibi",rememberOrder:"Item khan ekdom eitu order te yaad rakhibi",rememberCarefully:"Bhal para yaad rakhibi—question joldi ahibo.",exactQuestion:"Apuni kun item nohoile order dikhise?",unscramble:"Eitu jana word thik order te sajabi",chooseWord:"Time khotom nohoar age thik word choose koribi.",whichWord:"Kun word thik ase?",nextRound:"Next round",seeScore:"Moi laga score sabi",sessionComplete:"Apuni laga five-round memory session complete hoise.",outOf100:"100 pora",correctAnswers:"Thik answer",averageResponse:"Average time",difficultyLevel:"Difficulty level",nextLevel:"Next level",dailyStreak:"Daily streak",saveFinish:"Score save kori finish",continueLevel:"Level te jai",matched:"match hoise",misses:"mistake",matchPairs:"Match",pairs:"pair",hiddenCard:"Lukha card",score:"Score",highestLevel:"Apuni sobse bisi level complete korise.",gentlePractice:"Easy practice nimite eitu level aru ekbar khelibi.",unlockedPair:"aru ekta pair logot unlock hoise.",attempt:"Attempt",tapStart:"5 pora attempt 1 start koribole tap koribi",waitGreen:"Green nohoa tak wait koribi…",tapNow:"ETIYA TAP KORIBI!",tooSoon:"Bisi joldi — 700 ms penalty",fiveComplete:"Five attempt complete",goodTap:"Bhal. Next attempt nimite tap koribi",respondGreen:"Panel green hole he tap koribi.",averageReaction:"ms average reaction",accuracyFirst:"Joldi pora thik answer bisi important. Aru ekbar try koribi.",whoIs:"Kun ase",chooseRelationship:"Apuni logot tai laga relation choose koribi.",recognised:"jon thik para sinise",question:"Question",relationshipSister:"Sister",relationshipBrother:"Brother",relationshipDaughter:"Daughter",relationshipFather:"Father",relationshipMother:"Mother",relationshipFriend:"Friend",relationshipWife:"Wife",relationshipHusband:"Husband",supportiveFooter:"Supportive information he — doctor laga advice hodai follow koribi.",privateDesign:"Privacy nimite bonai ase"
  },
  ta: {
    goodMorning:"காலை வணக்கம்",goodAfternoon:"மதிய வணக்கம்",goodEvening:"மாலை வணக்கம்",backHome:"முகப்புக்குத் திரும்பு",region:"அறிவாற்றல் பராமரிப்பு, ஒன்றாக",cognitiveProgress:"அறிவாற்றல் முன்னேற்றம்",remindersPlan:"நினைவூட்டல்கள் & பராமரிப்புத் திட்டம்",adaptiveGames:"தகவமைப்பு நினைவாற்றல் விளையாட்டுகள்",progressIntro:"ஒவ்வொரு விளையாட்டின் மதிப்பெண், போக்கு மற்றும் AI முடிவுகளைப் பாருங்கள்.",remindersIntro:"வரவிருக்கும் மற்றும் முடித்த பணிகளைப் பாருங்கள்.",gamesIntro:"உங்கள் தற்போதைய நிலைக்கு ஏற்ப ஒரு விளையாட்டைத் தேர்ந்தெடுக்கவும்.",memoryPerformance:"நினைவாற்றல் செயல்பாடு",buildingBaseline:"அடிப்படை நிலை உருவாகிறது",cognitiveLevel:"அறிவாற்றல் நிலை",averageScore:"சராசரி மதிப்பெண்",steadyImproving:"செயல்பாடு சீராக உள்ளது அல்லது மேம்படுகிறது.",lighterSession:"இன்று சற்று எளிய பயிற்சி உதவியாக இருக்கும்.",startBaseline:"உங்கள் அடிப்படை நிலையை உருவாக்க ஐந்து சுற்று விளையாட்டை முடிக்கவும்.",memoriesFamily:"என் நினைவுகள் & குடும்பம்",emergency:"அவசரம் — பராமரிப்பாளருக்குத் தெரிவி",careSpace:"உங்கள் பராமரிப்பு இடம்",whatDo:"நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?",chooseArea:"ஒரு பகுதியைத் தேர்ந்தெடுக்கவும். மற்ற அனைத்தும் அருகிலேயே இருக்கும்.",insights:"முன்னேற்றம்",viewProgress:"என் முன்னேற்றத்தைப் பார்",recentAverage:"சமீபத்திய சராசரி",openReminders:"நினைவூட்டல்களைத் திற",brainGarden:"மூளைத் தோட்டம்",playGame:"நினைவாற்றல் விளையாட்டு விளையாடு",chooseActivities:"12 செயல்பாடுகளிலிருந்து தேர்வு செய்",adaptiveLevels:"50 தகவமைப்பு நிலைகள்",aiPick:"AI தேர்வு",level:"நிலை",best:"சிறந்தது",pending:"நிலுவையில்",tapComplete:"முடிந்ததும் தட்டவும்",tasksCompleted:"பணிகள் முடிந்தன",recentFirst:"சமீபத்தில் முடித்த பணிகள் முதலில் காட்டப்படும்.",showFewer:"குறைவாகக் காட்டு",viewAll:"அனைத்தையும் பார்",correct:"சரி",round:"சுற்று",rememberItem:"இந்தப் பொருளை நினைவில் கொள்ளுங்கள்",rememberOrder:"பொருட்களை இதே வரிசையில் நினைவில் கொள்ளுங்கள்",rememberCarefully:"கவனமாக நினைவில் கொள்ளுங்கள்—கேள்வி விரைவில் வரும்.",exactQuestion:"நீங்கள் எந்தப் பொருளை அல்லது வரிசையைப் பார்த்தீர்கள்?",unscramble:"இந்தப் பழக்கமான சொல்லைச் சரியான வரிசையில் அடுக்குங்கள்",chooseWord:"நேரம் முடிவதற்குள் சரியான சொல்லைத் தேர்ந்தெடுங்கள்.",whichWord:"எந்தச் சொல் சரியானது?",nextRound:"அடுத்த சுற்று",seeScore:"என் மதிப்பெண்ணைப் பார்",sessionComplete:"உங்கள் ஐந்து சுற்று நினைவாற்றல் பயிற்சி முடிந்தது.",outOf100:"100-க்கு",correctAnswers:"சரியான பதில்கள்",averageResponse:"சராசரி நேரம்",difficultyLevel:"கடின நிலை",nextLevel:"அடுத்த நிலை",dailyStreak:"தினசரி தொடர்ச்சி",saveFinish:"மதிப்பெண்ணைச் சேமித்து முடி",continueLevel:"நிலைக்குத் தொடர்",matched:"பொருந்தியது",misses:"தவறுகள்",matchPairs:"பொருத்து",pairs:"ஜோடிகள்",hiddenCard:"மறைக்கப்பட்ட அட்டை",score:"மதிப்பெண்",highestLevel:"நீங்கள் மிக உயர்ந்த நிலையை முடித்துவிட்டீர்கள்.",gentlePractice:"மென்மையான பயிற்சிக்காக இந்த நிலையை மீண்டும் விளையாடுங்கள்.",unlockedPair:"கூடுதல் ஜோடியுடன் திறக்கப்பட்டது.",attempt:"முயற்சி",tapStart:"5-இல் முதல் முயற்சியைத் தொடங்கத் தட்டவும்",waitGreen:"பச்சை நிறமாக மாறும் வரை காத்திருக்கவும்…",tapNow:"இப்போது தட்டவும்!",tooSoon:"மிக விரைவு — 700 ms அபராதம்",fiveComplete:"ஐந்து முயற்சிகள் முடிந்தன",goodTap:"நன்று. அடுத்த முயற்சிக்குத் தட்டவும்",respondGreen:"பலகை பச்சையாக மாறும்போது மட்டும் பதிலளிக்கவும்.",averageReaction:"ms சராசரி எதிர்வினை",accuracyFirst:"வேகத்தை விட துல்லியம் முக்கியம். மீண்டும் முயற்சிக்கவும்.",whoIs:"யார் இவர்",chooseRelationship:"உங்களுடனான இவரது உறவைத் தேர்ந்தெடுக்கவும்.",recognised:"சரியாக அடையாளம் காணப்பட்டது",question:"கேள்வி",relationshipSister:"சகோதரி",relationshipBrother:"சகோதரர்",relationshipDaughter:"மகள்",relationshipFather:"தந்தை",relationshipMother:"தாய்",relationshipFriend:"நண்பர்",relationshipWife:"மனைவி",relationshipHusband:"கணவர்",supportiveFooter:"ஆதரவுத் தகவல் மட்டுமே — எப்போதும் மருத்துவ ஆலோசனையைப் பின்பற்றவும்.",privateDesign:"தனியுரிமைக்காக வடிவமைக்கப்பட்டது"
  },
  mr: {
    goodMorning:"सुप्रभात",goodAfternoon:"शुभ दुपार",goodEvening:"शुभ संध्याकाळ",backHome:"मुख्यपृष्ठावर परत जा",region:"संज्ञानात्मक काळजी, एकत्रितपणे",cognitiveProgress:"संज्ञानात्मक प्रगती",remindersPlan:"स्मरणपत्रे आणि काळजी योजना",adaptiveGames:"अनुकूल स्मृती खेळ",progressIntro:"प्रत्येक खेळाचे गुण, कल आणि AI निर्णय पहा.",remindersIntro:"आगामी आणि पूर्ण झालेली कामे पहा.",gamesIntro:"तुमच्या सध्याच्या पातळीनुसार खेळ निवडा.",memoryPerformance:"स्मृती कामगिरी",buildingBaseline:"पायाभूत पातळी तयार होत आहे",cognitiveLevel:"संज्ञानात्मक पातळी",averageScore:"सरासरी गुण",steadyImproving:"कामगिरी स्थिर आहे किंवा सुधारत आहे.",lighterSession:"आज थोडा सोपा सराव उपयुक्त ठरेल.",startBaseline:"तुमची पायाभूत पातळी तयार करण्यासाठी पाच फेऱ्यांचा खेळ पूर्ण करा.",memoriesFamily:"माझ्या आठवणी आणि कुटुंब",emergency:"आणीबाणी — काळजीवाहूला कळवा",careSpace:"तुमची काळजी जागा",whatDo:"तुम्हाला काय करायचे आहे?",chooseArea:"एक विभाग निवडा. बाकी सर्व जवळच राहील.",insights:"प्रगती",viewProgress:"माझी प्रगती पहा",recentAverage:"अलीकडील सरासरी",openReminders:"स्मरणपत्रे उघडा",brainGarden:"मेंदूची बाग",playGame:"स्मृती खेळ खेळा",chooseActivities:"12 उपक्रमांमधून निवडा",adaptiveLevels:"50 अनुकूल पातळ्या",aiPick:"AI निवड",level:"पातळी",best:"सर्वोत्तम",pending:"प्रलंबित",tapComplete:"पूर्ण झाल्यावर टॅप करा",tasksCompleted:"कामे पूर्ण",recentFirst:"अलीकडे पूर्ण झालेली कामे आधी दिसत आहेत.",showFewer:"कमी दाखवा",viewAll:"सर्व पहा",correct:"बरोबर",round:"फेरी",rememberItem:"ही वस्तू लक्षात ठेवा",rememberOrder:"वस्तू याच क्रमाने लक्षात ठेवा",rememberCarefully:"नीट लक्षात ठेवा—प्रश्न लवकरच येईल.",exactQuestion:"तुम्ही कोणती वस्तू किंवा क्रम पाहिला?",unscramble:"हा ओळखीचा शब्द योग्य क्रमाने लावा",chooseWord:"वेळ संपण्यापूर्वी योग्य शब्द निवडा.",whichWord:"कोणता शब्द बरोबर आहे?",nextRound:"पुढील फेरी",seeScore:"माझे गुण पहा",sessionComplete:"तुमचे पाच फेऱ्यांचे स्मृती सत्र पूर्ण झाले.",outOf100:"100 पैकी",correctAnswers:"बरोबर उत्तरे",averageResponse:"सरासरी वेळ",difficultyLevel:"कठीण पातळी",nextLevel:"पुढील पातळी",dailyStreak:"दैनिक सातत्य",saveFinish:"गुण जतन करून पूर्ण करा",continueLevel:"पातळीवर सुरू ठेवा",matched:"जुळले",misses:"चुका",matchPairs:"जोड्या जुळवा",pairs:"जोड्या",hiddenCard:"लपलेले कार्ड",score:"गुण",highestLevel:"तुम्ही सर्वोच्च पातळी पूर्ण केली आहे.",gentlePractice:"हलक्या सरावासाठी ही पातळी पुन्हा खेळा.",unlockedPair:"एका अतिरिक्त जोडीसह उघडले आहे.",attempt:"प्रयत्न",tapStart:"5 पैकी पहिला प्रयत्न सुरू करण्यासाठी टॅप करा",waitGreen:"हिरवा रंग येईपर्यंत थांबा…",tapNow:"आता टॅप करा!",tooSoon:"खूप लवकर — 700 ms दंड",fiveComplete:"पाच प्रयत्न पूर्ण",goodTap:"छान. पुढच्या प्रयत्नासाठी टॅप करा",respondGreen:"फक्त पॅनेल हिरवे झाल्यावरच प्रतिसाद द्या.",averageReaction:"ms सरासरी प्रतिसाद",accuracyFirst:"वेगापेक्षा अचूकता महत्त्वाची आहे. पुन्हा प्रयत्न करा.",whoIs:"हे कोण आहेत",chooseRelationship:"तुमच्याशी त्यांचे नाते निवडा.",recognised:"अचूक ओळखले",question:"प्रश्न",relationshipSister:"बहीण",relationshipBrother:"भाऊ",relationshipDaughter:"मुलगी",relationshipFather:"वडील",relationshipMother:"आई",relationshipFriend:"मित्र",relationshipWife:"पत्नी",relationshipHusband:"पती",supportiveFooter:"केवळ सहाय्यक माहिती — नेहमी डॉक्टरांचा सल्ला पाळा.",privateDesign:"गोपनीयतेसाठी तयार केलेले"
  }
};
const languageEssentials: Record<string, Record<string, string>> = {
  en: { secureFamily:"Secure care for every family",landingTitle:"Memory care feels lighter when you’re together.",landingSubtitle:"Neurovia connects gentle cognitive activities, daily reminders and trusted caregivers in one calm, private space.",encrypted:"Encrypted care records",controlAccess:"You control who connects",calmPath:"A calmer path forward",builtFor:"Built for patients and the people who care for them",footerDisclaimer:"Supportive information only — not a substitute for medical care.",northeast:"Made for families everywhere" },
  hi: { secureFamily:"हर परिवार के लिए सुरक्षित देखभाल",landingTitle:"साथ होने पर स्मृति की देखभाल आसान लगती है।",landingSubtitle:"Neurovia शांत और निजी स्थान में स्मृति अभ्यास, दैनिक रिमाइंडर और भरोसेमंद देखभालकर्ताओं को जोड़ता है।",encrypted:"एन्क्रिप्टेड देखभाल रिकॉर्ड",controlAccess:"कौन जुड़ेगा, यह आप तय करते हैं",calmPath:"आगे बढ़ने का शांत रास्ता",builtFor:"मरीज़ों और उनकी देखभाल करने वालों के लिए बनाया गया",footerDisclaimer:"केवल सहायक जानकारी — चिकित्सा देखभाल का विकल्प नहीं।",northeast:"हर जगह के परिवारों के लिए बनाया गया",upcoming:"आने वाले",completedTab:"पूरे हुए",noUpcoming:"कोई आगामी रिमाइंडर नहीं",noCompleted:"अभी कोई पूरा रिमाइंडर नहीं" },
  as: { secureFamily:"প্ৰতিটো পৰিয়ালৰ বাবে সুৰক্ষিত যত্ন",landingTitle:"একে লগে থাকিলে স্মৃতিৰ যত্ন সহজ হয়।",landingSubtitle:"Neurovia-এ কোমল স্মৃতি অনুশীলন, দৈনিক সোঁৱৰাই দিয়া আৰু বিশ্বাসযোগ্য যত্ন লোৱা লোকক এটা শান্ত ব্যক্তিগত স্থানত সংযোগ কৰে।",encrypted:"এনক্ৰিপ্ট কৰা যত্নৰ নথি",controlAccess:"কোন সংযোগ কৰিব সেয়া আপুনি ঠিক কৰে",calmPath:"আগলৈ যোৱাৰ শান্ত পথ",builtFor:"ৰোগী আৰু যত্ন লোৱা লোকৰ বাবে নিৰ্মিত",footerDisclaimer:"কেৱল সহায়ক তথ্য — চিকিৎসাৰ বিকল্প নহয়।",northeast:"সকলো ঠাইৰ পৰিয়ালৰ বাবে নিৰ্মিত",upcoming:"আগন্তুক",completedTab:"সম্পূৰ্ণ",noUpcoming:"কোনো আগন্তুক সোঁৱৰাই দিয়া নাই",noCompleted:"এতিয়াও কোনো সম্পূৰ্ণ সোঁৱৰাই দিয়া নাই" },
  bn: { secureFamily:"প্রতিটি পরিবারের জন্য নিরাপদ যত্ন",landingTitle:"একসঙ্গে থাকলে স্মৃতির যত্ন সহজ হয়।",landingSubtitle:"Neurovia কোমল স্মৃতি অনুশীলন, দৈনিক রিমাইন্ডার ও বিশ্বস্ত পরিচর্যাকারীদের একটি শান্ত ব্যক্তিগত স্থানে যুক্ত করে।",encrypted:"এনক্রিপ্ট করা যত্নের রেকর্ড",controlAccess:"কে যুক্ত হবে তা আপনি ঠিক করেন",calmPath:"সামনে এগোনোর শান্ত পথ",builtFor:"রোগী ও তাদের পরিচর্যাকারীদের জন্য তৈরি",footerDisclaimer:"শুধু সহায়ক তথ্য — চিকিৎসার বিকল্প নয়।",northeast:"সব জায়গার পরিবারের জন্য তৈরি",upcoming:"আসন্ন",completedTab:"সম্পন্ন",noUpcoming:"কোনো আসন্ন রিমাইন্ডার নেই",noCompleted:"এখনও কোনো সম্পন্ন রিমাইন্ডার নেই" },
  kha: { secureFamily:"Ka jingsumar kaba shngain ïa man ka ïing",landingTitle:"Ka jingsumar jingkynmaw ka kham suk haba ngi don lang.",landingSubtitle:"Neurovia ka pynïasoh ïa ki jingïalehkai jingmut, ki jingpynkynmaw bad ki nongsumar ha ka jaka kaba jai jai bad shimet.",encrypted:"Ki record sumar ba la kyrshan",controlAccess:"Phi jied mano ban pynïasoh",calmPath:"Ka lynti kaba jai jai sha khmat",builtFor:"La shna na ka bynta ki nongpang bad nongsumar",footerDisclaimer:"Jingtip jingïarap — kam bujli ïa ka jingsumar doktor.",northeast:"La shna na ka bynta ki ïing ha baroh ki jaka",upcoming:"Ban wan",completedTab:"La dep",noUpcoming:"Ym don jingpynkynmaw ban wan",noCompleted:"Ym pat don jingpynkynmaw ba la dep" },
  mni: { secureFamily:"ইমুং খুদিংগীদমক শোয়দনা ঙম্লবা কেয়র",landingTitle:"লয়ননা লৈমিন্নরবদি নীংশিংবগী কেয়র লাইথোকই।",landingSubtitle:"Neurovia-না লাইবা মেমোরি এক্টিভিটি, নুমিৎসিগী রিমাইন্দর অমসুং থাজবা কেয়রগিভরশিং প্রাইভেত মফম অমদা পুনশিল্লি।",encrypted:"এনক্রিপ্ত তৌরবা কেয়র রেকোর্দ",controlAccess:"কনা লিংক তৌগদগে নহাক্না খল্লি",calmPath:"মাঙজৌননা চৎনবগী শান্ত লম্বী",builtFor:"পেসেন্ত অমসুং কেয়রগিভরশিংগীদমক শেম্বা",footerDisclaimer:"মতেংগী ঈপাউখক্তমক — মেদিকেল কেয়রগী মহুৎ শিন্দে।",northeast:"মফম খুদিংগী ইমুংশিংগীদমক শেম্বা",upcoming:"লাক্কদবা",completedTab:"লোইরবা",noUpcoming:"লাক্কদবা রিমাইন্দর লৈতে",noCompleted:"লোইরবা রিমাইন্দর লৈত্রি" },
  nag: { hello:"Aji ekta shanti laga din start koribi",subtitle:"Ekta ekta chutu step, apuni laga care circle logot.",today:"Aji",reminders:"Apuni laga reminder",activities:"Brain garden",add:"Reminder add koribi",done:"complete",play:"Khelibi",care:"Care overview",sessions:"Eitu hafta laga activity",comfort:"Average performance",adherence:"Reminder follow kora",connect:"Patient connect koribi",share:"Apuni laga private patient code",listen:"Hunibi",privacy:"Private care space",signin:"Secure sign in",role:"Apuni Neurovia kineka use koribo?",patient:"Moi patient ase",caregiver:"Moi caregiver ase",continue:"Agete jai",consent:"Moi bujise Neurovia supportive information diye, medical advice laga replacement nohoi.",empty:"Etiya eku schedule nai",timeline:"Notun activity",signout:"Sign out",upcoming:"Ahibole ase",completedTab:"Complete",noUpcoming:"Ahibole reminder nai",noCompleted:"Etiya complete reminder nai",secureFamily:"Prottek family nimite secure care",landingTitle:"Ekloge thakile memory care olop easy lage.",landingSubtitle:"Neurovia gentle memory activity, daily reminder aru trusted caregiver ke ekta shanti private space te connect kore.",encrypted:"Encrypted care record",controlAccess:"Kun connect koribo apuni decide kore",calmPath:"Agete jabole shanti laga rasta",builtFor:"Patient aru care kora manu nimite bonai ase",footerDisclaimer:"Supportive information he — medical care laga replacement nohoi.",northeast:"Sob jaga laga family nimite bonai ase" },
  ta: { secureFamily:"ஒவ்வொரு குடும்பத்திற்கும் பாதுகாப்பான பராமரிப்பு",landingTitle:"ஒன்றாக இருக்கும்போது நினைவாற்றல் பராமரிப்பு எளிதாகிறது.",landingSubtitle:"Neurovia அமைதியான தனிப்பட்ட இடத்தில் அறிவாற்றல் செயல்பாடுகள், தினசரி நினைவூட்டல்கள் மற்றும் நம்பகமான பராமரிப்பாளர்களை இணைக்கிறது.",encrypted:"மறையாக்கப்பட்ட பராமரிப்பு பதிவுகள்",controlAccess:"யார் இணைவதை நீங்கள் தீர்மானிக்கிறீர்கள்",calmPath:"முன்னே செல்ல அமைதியான பாதை",builtFor:"நோயாளிகளுக்கும் அவர்களைப் பராமரிப்பவர்களுக்கும் உருவாக்கப்பட்டது",footerDisclaimer:"ஆதரவுத் தகவல் மட்டுமே — மருத்துவ சிகிச்சைக்கு மாற்றல்ல.",northeast:"எல்லா இடங்களிலும் உள்ள குடும்பங்களுக்காக உருவாக்கப்பட்டது",upcoming:"வரவிருப்பவை",completedTab:"முடிந்தவை",noUpcoming:"வரவிருக்கும் நினைவூட்டல்கள் இல்லை",noCompleted:"முடிந்த நினைவூட்டல்கள் இல்லை" },
  mr: { secureFamily:"प्रत्येक कुटुंबासाठी सुरक्षित काळजी",landingTitle:"एकत्र असताना स्मृती काळजी अधिक हलकी वाटते.",landingSubtitle:"Neurovia एका शांत, खाजगी जागेत संज्ञानात्मक उपक्रम, दैनंदिन स्मरणपत्रे आणि विश्वासू काळजीवाहूंना जोडते.",encrypted:"एनक्रिप्टेड काळजी नोंदी",controlAccess:"कोण जोडले जावे हे तुम्ही ठरवता",calmPath:"पुढे जाण्याचा शांत मार्ग",builtFor:"रुग्ण आणि त्यांची काळजी घेणाऱ्यांसाठी तयार केलेले",footerDisclaimer:"केवळ सहाय्यक माहिती — वैद्यकीय उपचाराचा पर्याय नाही.",northeast:"सर्व ठिकाणच्या कुटुंबांसाठी तयार केलेले",upcoming:"येणारे",completedTab:"पूर्ण झालेले",noUpcoming:"येणारे स्मरणपत्र नाही",noCompleted:"अद्याप कोणतेही पूर्ण स्मरणपत्र नाही" }
};
const careSafetyCopy: Record<string, Record<string, string>> = {
  en: {
    careTeam:"Care team",doctorAppointments:"Doctor & appointments",connectDoctor:"Connect with a doctor",safety:"Safety",mySafetyZone:"My safety zone",sharingActive:"Sharing is active",consentNeeded:"Consent needed",notActive:"Not active",selectDoctor:"Select doctor",noDoctor:"No doctor connected",setSafetyZone:"Set safety zone",boundaryActive:"Boundary active",notConfigured:"Not configured",careTeamIntro:"Manage trusted care connections, appointments and calls.",safetyZone:"Safety zone",safetyIntro:"A consent-based boundary and clear alerts for the care circle.",doctorSelection:"Doctor selection",connectedDoctor:"Connected doctor",connectADoctor:"Connect a doctor",doctorSearchHelp:"Search registered profiles across India or enter a doctor’s Neurovia code. Verification status is always shown.",searchDoctors:"Search by doctor, specialty, city or state",orPrivateCode:"or use a private code",connect:"Connect",myCareTeam:"My care team",caregiverConnectHelp:"Your caregiver can connect a doctor using the doctor’s private code.",scheduling:"Scheduling",newAppointment:"New appointment",connectBeforeScheduling:"Connect a doctor before scheduling.",dateTime:"Date and time",consultationType:"Consultation type",videoCall:"Video call",voiceCall:"Voice call",inPerson:"In person",reasonBrief:"Reason (keep it brief)",reasonPlaceholder:"Follow-up or concern",schedulingNow:"Scheduling…",scheduleAppointment:"Schedule appointment",consultations:"Consultations",appointments:"Appointments",careAppointment:"Care appointment",join:"Join",noAppointments:"No appointments scheduled.",verifiedRegistration:"HPR / registration verified",verificationPending:"Verification pending",appointmentScheduled:"Appointment scheduled.",safetyBoundary:"Safety boundary",familiarSafeArea:"Set a familiar safe area",live:"Live",notTracking:"Not tracking",safetyMap:"Safety zone map",setSafeBoundary:"Set a safe boundary",setupIntro:"Follow these three steps. The teal pin is the centre and can be dragged.",findCentre:"Find the correct centre",findCentreHelp:"Search the home/address, use the patient's last position, or tap the map.",searchHome:"Search home, landmark or address",search:"Search",searching:"Searching…",usePatientLocation:"Use patient location",useMyLocation:"Use my location",mapHelp:"You can also tap anywhere on the map or drag the teal pin to fine-tune the centre.",chooseAreaSize:"Choose the area size",circleUpdates:"The circle updates instantly.",zoneName:"Zone name",customRadius:"Custom radius",metres:"metres",checkSave:"Check and save",consentRemains:"The patient's one-time consent remains active when a boundary is edited.",saveSafetyZone:"Save safety zone",saveChanges:"Save changes",safetyZoneSaved:"Safety zone saved",locationSharing:"Location sharing",caregiverSetBoundary:"Your caregiver set this boundary. Neurovia stores only the latest location and boundary alerts.",noZone:"Your caregiver has not configured a safety zone.",allowOnce:"Allow only once",futureTracking:"Your consent is saved. On future visits, tracking starts automatically if this browser still has location permission.",allowLocation:"Allow location and start",outsideBoundary:"Outside boundary",insideBoundary:"Inside boundary",waitingLocation:"Waiting for location",startTracking:"Start tracking when leaving home.",locationBlocked:"Location is blocked",locationHelp:"Open browser settings → this website → Location → Allow, then return here.",pauseDevice:"Pause on this device",enableTracking:"Enable automatic tracking",resumeTracking:"Resume tracking",withdrawConsent:"Withdraw consent and delete latest location",boundaryAlerts:"Boundary alerts",reviewed:"Reviewed",needsAttention:"Needs attention",openMaps:"Open in Google Maps",markReviewed:"Mark reviewed",trackingHow:"How automatic tracking works",trackingExplanation:"Consent is requested once and tracking resumes whenever Neurovia is open. Web browsers stop sharing after the app/tab is closed; reliable always-on tracking requires the future native Android/iOS app."
  },
  hi: {
    careTeam:"देखभाल टीम",doctorAppointments:"डॉक्टर और अपॉइंटमेंट",connectDoctor:"डॉक्टर से जुड़ें",safety:"सुरक्षा",mySafetyZone:"मेरा सुरक्षा क्षेत्र",sharingActive:"स्थान साझा हो रहा है",consentNeeded:"अनुमति आवश्यक",notActive:"सक्रिय नहीं",selectDoctor:"डॉक्टर चुनें",noDoctor:"कोई डॉक्टर जुड़ा नहीं",setSafetyZone:"सुरक्षा क्षेत्र तय करें",boundaryActive:"सीमा सक्रिय है",notConfigured:"अभी तय नहीं",careTeamIntro:"विश्वसनीय डॉक्टर, अपॉइंटमेंट और कॉल प्रबंधित करें।",safetyZone:"सुरक्षा क्षेत्र",safetyIntro:"सहमति-आधारित सुरक्षित सीमा और देखभालकर्ता के लिए स्पष्ट अलर्ट।",doctorSelection:"डॉक्टर का चयन",connectedDoctor:"जुड़ा हुआ डॉक्टर",connectADoctor:"डॉक्टर जोड़ें",doctorSearchHelp:"भारत भर के पंजीकृत डॉक्टर खोजें या उनका Neurovia कोड दर्ज करें। सत्यापन स्थिति हमेशा दिखाई जाएगी।",searchDoctors:"डॉक्टर, विशेषज्ञता, शहर या राज्य खोजें",orPrivateCode:"या निजी कोड का उपयोग करें",connect:"जोड़ें",myCareTeam:"मेरी देखभाल टीम",caregiverConnectHelp:"आपका देखभालकर्ता डॉक्टर के निजी कोड से उन्हें जोड़ सकता है।",scheduling:"समय तय करना",newAppointment:"नया अपॉइंटमेंट",connectBeforeScheduling:"समय तय करने से पहले डॉक्टर जोड़ें।",dateTime:"तारीख और समय",consultationType:"परामर्श का प्रकार",videoCall:"वीडियो कॉल",voiceCall:"वॉइस कॉल",inPerson:"आमने-सामने",reasonBrief:"कारण (संक्षेप में)",reasonPlaceholder:"फॉलो-अप या चिंता",schedulingNow:"समय तय हो रहा है…",scheduleAppointment:"अपॉइंटमेंट तय करें",consultations:"परामर्श",appointments:"अपॉइंटमेंट",careAppointment:"देखभाल अपॉइंटमेंट",join:"जुड़ें",noAppointments:"कोई अपॉइंटमेंट तय नहीं है।",verifiedRegistration:"HPR / पंजीकरण सत्यापित",verificationPending:"सत्यापन बाकी",appointmentScheduled:"अपॉइंटमेंट तय हो गया।",safetyBoundary:"सुरक्षा सीमा",familiarSafeArea:"परिचित सुरक्षित क्षेत्र तय करें",live:"लाइव",notTracking:"ट्रैकिंग बंद",safetyMap:"सुरक्षा क्षेत्र का नक्शा",setSafeBoundary:"सुरक्षित सीमा तय करें",setupIntro:"ये तीन चरण पूरे करें। हरे-नीले पिन को खींचकर केंद्र बदल सकते हैं।",findCentre:"सही केंद्र खोजें",findCentreHelp:"घर/पता खोजें, मरीज़ का अंतिम स्थान लें या नक्शे पर टैप करें।",searchHome:"घर, पहचान-चिह्न या पता खोजें",search:"खोजें",searching:"खोज रहे हैं…",usePatientLocation:"मरीज़ का स्थान लें",useMyLocation:"मेरा स्थान लें",mapHelp:"केंद्र ठीक करने के लिए नक्शे पर टैप करें या पिन खींचें।",chooseAreaSize:"क्षेत्र का आकार चुनें",circleUpdates:"वृत्त तुरंत बदलता है।",zoneName:"क्षेत्र का नाम",customRadius:"अपनी त्रिज्या",metres:"मीटर",checkSave:"जाँचें और सहेजें",consentRemains:"सीमा बदलने पर मरीज़ की एक बार दी गई अनुमति सक्रिय रहती है।",saveSafetyZone:"सुरक्षा क्षेत्र सहेजें",locationSharing:"स्थान साझा करना",caregiverSetBoundary:"आपके देखभालकर्ता ने यह सीमा तय की है। Neurovia केवल नवीनतम स्थान और सीमा अलर्ट रखता है।",noZone:"देखभालकर्ता ने अभी सुरक्षा क्षेत्र तय नहीं किया है।",allowOnce:"केवल एक बार अनुमति दें",futureTracking:"आपकी सहमति सहेजी गई है। ब्राउज़र की अनुमति रहने पर अगली बार ट्रैकिंग अपने आप शुरू होगी।",allowLocation:"स्थान की अनुमति देकर शुरू करें",outsideBoundary:"सीमा के बाहर",insideBoundary:"सीमा के अंदर",waitingLocation:"स्थान की प्रतीक्षा",startTracking:"घर से निकलते समय ट्रैकिंग शुरू करें।",locationBlocked:"स्थान की अनुमति बंद है",locationHelp:"ब्राउज़र सेटिंग → यह वेबसाइट → स्थान → अनुमति दें, फिर वापस आएँ।",pauseDevice:"इस डिवाइस पर रोकें",enableTracking:"स्वचालित ट्रैकिंग चालू करें",resumeTracking:"ट्रैकिंग फिर शुरू करें",withdrawConsent:"सहमति हटाएँ और नवीनतम स्थान मिटाएँ",boundaryAlerts:"सीमा अलर्ट",reviewed:"देख लिया",needsAttention:"ध्यान आवश्यक",openMaps:"Google Maps में खोलें",markReviewed:"देखा हुआ चिन्हित करें",trackingHow:"स्वचालित ट्रैकिंग कैसे काम करती है",trackingExplanation:"अनुमति एक बार ली जाती है और Neurovia खुलने पर ट्रैकिंग फिर शुरू होती है। ऐप या टैब बंद होने पर वेब ब्राउज़र स्थान साझा करना रोक देते हैं; हमेशा चालू ट्रैकिंग के लिए भविष्य का Android/iOS ऐप आवश्यक होगा।"
  },
  as: {careTeam:"যত্ন দল",doctorAppointments:"চিকিৎসক আৰু সাক্ষাৎ",connectDoctor:"চিকিৎসকৰ সৈতে সংযোগ কৰক",safety:"সুৰক্ষা",mySafetyZone:"মোৰ সুৰক্ষা অঞ্চল",sharingActive:"স্থান ভাগ-বতৰা সক্ৰিয়",consentNeeded:"অনুমতি প্ৰয়োজন",notActive:"সক্ৰিয় নহয়",selectDoctor:"চিকিৎসক বাছক",noDoctor:"কোনো চিকিৎসক সংযুক্ত নাই",setSafetyZone:"সুৰক্ষা অঞ্চল নিৰ্ধাৰণ কৰক",boundaryActive:"সীমা সক্ৰিয়",notConfigured:"নিৰ্ধাৰণ কৰা নাই",careTeamIntro:"বিশ্বাসযোগ্য চিকিৎসক, সাক্ষাৎ আৰু কল পৰিচালনা কৰক।",safetyZone:"সুৰক্ষা অঞ্চল",safetyIntro:"সন্মতি-ভিত্তিক সীমা আৰু যত্ন দলৰ বাবে স্পষ্ট সতৰ্কতা।",doctorSelection:"চিকিৎসক বাছনি",connectedDoctor:"সংযুক্ত চিকিৎসক",connectADoctor:"চিকিৎসক সংযোগ কৰক",searchDoctors:"চিকিৎসক, বিশেষত্ব, চহৰ বা ৰাজ্য বিচাৰক",connect:"সংযোগ কৰক",myCareTeam:"মোৰ যত্ন দল",scheduling:"সময় নিৰ্ধাৰণ",newAppointment:"নতুন সাক্ষাৎ",dateTime:"তাৰিখ আৰু সময়",consultationType:"পৰামৰ্শৰ ধৰণ",videoCall:"ভিডিঅ’ কল",voiceCall:"ভইচ কল",inPerson:"সশৰীৰে",reasonBrief:"কাৰণ (চমুকৈ)",scheduleAppointment:"সাক্ষাৎ নিৰ্ধাৰণ কৰক",consultations:"পৰামৰ্শ",appointments:"সাক্ষাৎ",noAppointments:"কোনো সাক্ষাৎ নিৰ্ধাৰিত নাই।",verificationPending:"যাচাই বাকী",safetyBoundary:"সুৰক্ষা সীমা",familiarSafeArea:"চিনাকি সুৰক্ষিত অঞ্চল নিৰ্ধাৰণ কৰক",live:"লাইভ",notTracking:"ট্ৰেকিং বন্ধ",setSafeBoundary:"সুৰক্ষিত সীমা নিৰ্ধাৰণ কৰক",findCentre:"সঠিক কেন্দ্ৰ বিচাৰক",searchHome:"ঘৰ, চিন বা ঠিকনা বিচাৰক",search:"বিচাৰক",usePatientLocation:"ৰোগীৰ স্থান লওক",useMyLocation:"মোৰ স্থান লওক",chooseAreaSize:"অঞ্চলৰ আকাৰ বাছক",zoneName:"অঞ্চলৰ নাম",customRadius:"নিজা ব্যাসাৰ্ধ",metres:"মিটাৰ",checkSave:"পৰীক্ষা কৰি সাঁচক",saveSafetyZone:"সুৰক্ষা অঞ্চল সাঁচক",locationSharing:"স্থান ভাগ-বতৰা",noZone:"এতিয়াও সুৰক্ষা অঞ্চল নিৰ্ধাৰণ কৰা নাই।",allowOnce:"কেৱল এবাৰ অনুমতি দিয়ক",allowLocation:"স্থানৰ অনুমতি দি আৰম্ভ কৰক",outsideBoundary:"সীমাৰ বাহিৰত",insideBoundary:"সীমাৰ ভিতৰত",waitingLocation:"স্থানৰ অপেক্ষা",locationBlocked:"স্থান বন্ধ আছে",pauseDevice:"এই ডিভাইচত ৰখাওক",enableTracking:"স্বয়ংক্ৰিয় ট্ৰেকিং চালু কৰক",resumeTracking:"ট্ৰেকিং পুনৰ আৰম্ভ কৰক",withdrawConsent:"সন্মতি আঁতৰাই শেহতীয়া স্থান মচক",boundaryAlerts:"সীমা সতৰ্কতা",reviewed:"চোৱা হৈছে",needsAttention:"মনোযোগ প্ৰয়োজন",openMaps:"Google Maps-ত খোলক",markReviewed:"চোৱা বুলি চিহ্নিত কৰক",trackingHow:"স্বয়ংক্ৰিয় ট্ৰেকিং কেনেকৈ কাম কৰে"},
  bn: {careTeam:"যত্ন দল",doctorAppointments:"ডাক্তার ও অ্যাপয়েন্টমেন্ট",connectDoctor:"ডাক্তারের সঙ্গে যুক্ত হন",safety:"নিরাপত্তা",mySafetyZone:"আমার নিরাপত্তা অঞ্চল",sharingActive:"লোকেশন শেয়ার সক্রিয়",consentNeeded:"অনুমতি প্রয়োজন",notActive:"সক্রিয় নয়",selectDoctor:"ডাক্তার বাছুন",noDoctor:"কোনো ডাক্তার যুক্ত নেই",setSafetyZone:"নিরাপত্তা অঞ্চল ঠিক করুন",boundaryActive:"সীমা সক্রিয়",notConfigured:"ঠিক করা হয়নি",careTeamIntro:"বিশ্বস্ত ডাক্তার, অ্যাপয়েন্টমেন্ট ও কল পরিচালনা করুন।",safetyZone:"নিরাপত্তা অঞ্চল",safetyIntro:"সম্মতি-ভিত্তিক সীমা ও পরিচর্যাকারীর জন্য স্পষ্ট সতর্কতা।",doctorSelection:"ডাক্তার নির্বাচন",connectedDoctor:"যুক্ত ডাক্তার",connectADoctor:"ডাক্তার যুক্ত করুন",searchDoctors:"ডাক্তার, বিশেষত্ব, শহর বা রাজ্য খুঁজুন",connect:"যুক্ত করুন",myCareTeam:"আমার যত্ন দল",scheduling:"সময় নির্ধারণ",newAppointment:"নতুন অ্যাপয়েন্টমেন্ট",dateTime:"তারিখ ও সময়",consultationType:"পরামর্শের ধরন",videoCall:"ভিডিও কল",voiceCall:"ভয়েস কল",inPerson:"সশরীরে",reasonBrief:"কারণ (সংক্ষেপে)",scheduleAppointment:"অ্যাপয়েন্টমেন্ট ঠিক করুন",consultations:"পরামর্শ",appointments:"অ্যাপয়েন্টমেন্ট",noAppointments:"কোনো অ্যাপয়েন্টমেন্ট নেই।",verificationPending:"যাচাই বাকি",safetyBoundary:"নিরাপত্তা সীমা",familiarSafeArea:"পরিচিত নিরাপদ এলাকা ঠিক করুন",live:"লাইভ",notTracking:"ট্র্যাকিং বন্ধ",setSafeBoundary:"নিরাপদ সীমা ঠিক করুন",findCentre:"সঠিক কেন্দ্র খুঁজুন",searchHome:"বাড়ি, ল্যান্ডমার্ক বা ঠিকানা খুঁজুন",search:"খুঁজুন",usePatientLocation:"রোগীর লোকেশন নিন",useMyLocation:"আমার লোকেশন নিন",chooseAreaSize:"এলাকার আকার বাছুন",zoneName:"এলাকার নাম",customRadius:"নিজস্ব ব্যাসার্ধ",metres:"মিটার",checkSave:"যাচাই করে সেভ করুন",saveSafetyZone:"নিরাপত্তা অঞ্চল সেভ করুন",locationSharing:"লোকেশন শেয়ারিং",noZone:"পরিচর্যাকারী নিরাপত্তা অঞ্চল ঠিক করেননি।",allowOnce:"শুধু একবার অনুমতি দিন",allowLocation:"লোকেশন অনুমতি দিয়ে শুরু করুন",outsideBoundary:"সীমার বাইরে",insideBoundary:"সীমার ভিতরে",waitingLocation:"লোকেশনের অপেক্ষা",locationBlocked:"লোকেশন বন্ধ আছে",pauseDevice:"এই ডিভাইসে থামান",enableTracking:"স্বয়ংক্রিয় ট্র্যাকিং চালু করুন",resumeTracking:"ট্র্যাকিং আবার চালু করুন",withdrawConsent:"সম্মতি তুলে সর্বশেষ লোকেশন মুছুন",boundaryAlerts:"সীমা সতর্কতা",reviewed:"দেখা হয়েছে",needsAttention:"মনোযোগ প্রয়োজন",openMaps:"Google Maps-এ খুলুন",markReviewed:"দেখা হয়েছে চিহ্নিত করুন",trackingHow:"স্বয়ংক্রিয় ট্র্যাকিং কীভাবে কাজ করে"},
  kha: {careTeam:"Ka kynhun sumar",doctorAppointments:"Doktor bad ki appointment",connectDoctor:"Pynïasoh bad doktor",safety:"Jingshngain",mySafetyZone:"Ka thaiñ jingshngain jong nga",sharingActive:"Ka jingïasam jaka ka treikam",consentNeeded:"Donkam jingmynjur",notActive:"Kam treikam",selectDoctor:"Jied doktor",noDoctor:"Ym pat pynïasoh doktor",setSafetyZone:"Burom ïa ka thaiñ jingshngain",boundaryActive:"Ka pud ka treikam",notConfigured:"Ym pat buh",careTeamIntro:"Pynïaid ïa ki doktor, appointment bad call ba shaniah.",safetyZone:"Ka thaiñ jingshngain",safetyIntro:"Ka pud ba don jingmynjur bad ki jingmaham kiba shai.",doctorSelection:"Jied doktor",connectedDoctor:"Doktor ba la pynïasoh",connectADoctor:"Pynïasoh doktor",searchDoctors:"Wad doktor, specialty, shnong ne jylla",connect:"Pynïasoh",myCareTeam:"Ka kynhun sumar jong nga",scheduling:"Buh por",newAppointment:"Appointment thymmai",dateTime:"Tarik bad por",consultationType:"Jait jingïakynduh",videoCall:"Video call",voiceCall:"Voice call",inPerson:"Face to face",reasonBrief:"Daw (lyngkot)",scheduleAppointment:"Buh appointment",consultations:"Ki jingïakynduh",appointments:"Ki appointment",noAppointments:"Ym don appointment.",verificationPending:"Dang ap jingpynshisha",safetyBoundary:"Ka pud jingshngain",familiarSafeArea:"Buh ka jaka ba shngain",live:"Live",notTracking:"Ym tracking",setSafeBoundary:"Buh ka pud ba shngain",findCentre:"Wad ïa ka pdeng",searchHome:"Wad ïing, landmark ne address",search:"Wad",usePatientLocation:"Py_n_donkam jaka nongpang",useMyLocation:"Pyndonkam jaka jong nga",chooseAreaSize:"Jied jingheh ka jaka",zoneName:"Kyrteng ka jaka",customRadius:"Radius",metres:"metre",checkSave:"Peit bad save",saveSafetyZone:"Save safety zone",locationSharing:"Sam jaka",noZone:"Ym pat buh safety zone.",allowOnce:"Ai jingbit tang shisien",allowLocation:"Ai jingbit jaka bad sdang",outsideBoundary:"Shabar pud",insideBoundary:"Hapoh pud",waitingLocation:"Ap ïa ka jaka",locationBlocked:"La khang location",pauseDevice:"Pynsangeh ha kane ka device",enableTracking:"Pynmeh automatic tracking",resumeTracking:"Sdang biang tracking",withdrawConsent:"Weng jingmynjur bad delete jaka",boundaryAlerts:"Ki jingmaham pud",reviewed:"La peit",needsAttention:"Donkam jingpeit",openMaps:"Plie ha Google Maps",markReviewed:"Mark ba la peit",trackingHow:"Kumno automatic tracking ka treikam"},
  mni: {careTeam:"কেয়র তীম",doctorAppointments:"দোক্তর অমসুং এপোইন্তমেন্ত",connectDoctor:"দোক্তরগা লিংক তৌবা",safety:"শোয়দনা লেইবা",mySafetyZone:"ঐগী সেফ্তি জোন",sharingActive:"লোকেসন শেয়র তৌরি",consentNeeded:"অয়াবা দরকার",notActive:"এক্টিভ নত্তে",selectDoctor:"দোক্তর খনবা",noDoctor:"দোক্তর লিংক তৌদ্রি",setSafetyZone:"সেফ্তি জোন শেম্বা",boundaryActive:"বাউন্দরি এক্টিভ ওই",notConfigured:"শেমদ্রি",careTeamIntro:"থাজবা দোক্তর, এপোইন্তমেন্ত অমসুং কোল মেনেজ তৌরো।",safetyZone:"সেফ্তি জোন",safetyIntro:"কনসেন্তগী মতুং ইন্না বাউন্দরি অমসুং কেয়রগিভরগী এলার্ত।",doctorSelection:"দোক্তর খনবা",connectedDoctor:"লিংক তৌরবা দোক্তর",connectADoctor:"দোক্তর লিংক তৌবা",searchDoctors:"দোক্তর, স্পেসিএলিতি, সহর নত্রগা স্তেত থিবা",connect:"লিংক তৌবা",myCareTeam:"ঐগী কেয়র তীম",scheduling:"মতম লেপ্পা",newAppointment:"অনৌবা এপোইন্তমেন্ত",dateTime:"তারিখ অমসুং মতম",consultationType:"কনসলতেসনগী মখল",videoCall:"ভিদিও কোল",voiceCall:"ভোইস কোল",inPerson:"মীৎয়েংনা",reasonBrief:"মরম (অতেনবা)",scheduleAppointment:"এপোইন্তমেন্ত শেদ্যুল তৌবা",consultations:"কনসলতেসন",appointments:"এপোইন্তমেন্ত",noAppointments:"এপোইন্তমেন্ত লেইতে।",verificationPending:"ভেরিফিকেসন লোইদ্রি",safetyBoundary:"সেফ্তি বাউন্দরি",familiarSafeArea:"চঙনবা সেফ এরিয়া শেম্বা",live:"লাইভ",notTracking:"ত্রেক তৌদে",setSafeBoundary:"সেফ বাউন্দরি শেম্বা",findCentre:"অচুম্বা সেন্তর থিবা",searchHome:"য়ুম, লেন্দমার্ক নত্রগা এদ্রেস থিবা",search:"থিবা",usePatientLocation:"পেসেন্তকী লোকেসন শিজিন্নবা",useMyLocation:"ঐগী লোকেসন শিজিন্নবা",chooseAreaSize:"এরিয়াগী চাওবা খনবা",zoneName:"জোনগী মমিং",customRadius:"রেদিয়স",metres:"মিতর",checkSave:"য়েংসিনদুনা সেভ তৌবা",saveSafetyZone:"সেফ্তি জোন সেভ তৌবা",locationSharing:"লোকেসন শেয়রিং",noZone:"কেয়রগিভরনা সেফ্তি জোন শেমদ্রি।",allowOnce:"অমুক্তং অয়াবা পীবা",allowLocation:"লোকেসন অয়াবা পীদুনা হৌবা",outsideBoundary:"বাউন্দরি মপান্দা",insideBoundary:"বাউন্দরি মনুংদা",waitingLocation:"লোকেসন ঙাইরি",locationBlocked:"লোকেসন ব্লোক তৌরে",pauseDevice:"দিভাইস অসিদা লেপ্পা",enableTracking:"ওতোমেতিক ত্রেকিং হৌবা",resumeTracking:"ত্রেকিং অমুক হৌবা",withdrawConsent:"কনসেন্ত লৌথোকদুনা লোকেসন মুথত্পা",boundaryAlerts:"বাউন্দরি এলার্ত",reviewed:"য়েংলে",needsAttention:"খন্নবা দরকার",openMaps:"Google Maps-তা হাংবা",markReviewed:"য়েংলে হায়না মার্ক তৌবা",trackingHow:"ওতোমেতিক ত্রেকিং করম্না তৌবগে"},
  nag: {careTeam:"Care team",doctorAppointments:"Doctor aru appointment",connectDoctor:"Doctor logot connect koribi",safety:"Safety",mySafetyZone:"Moi laga safety zone",sharingActive:"Location share hoi ase",consentNeeded:"Permission lage",notActive:"Active nai",selectDoctor:"Doctor choose koribi",noDoctor:"Doctor connect nai",setSafetyZone:"Safety zone set koribi",boundaryActive:"Boundary active ase",notConfigured:"Set kora nai",careTeamIntro:"Trusted doctor, appointment aru call manage koribi.",safetyZone:"Safety zone",safetyIntro:"Permission logot boundary aru caregiver nimite clear alert.",doctorSelection:"Doctor selection",connectedDoctor:"Connected doctor",connectADoctor:"Doctor connect koribi",searchDoctors:"Doctor, specialty, city nohoile state bisaribi",connect:"Connect",myCareTeam:"Moi laga care team",scheduling:"Time set kora",newAppointment:"Notun appointment",dateTime:"Date aru time",consultationType:"Consultation type",videoCall:"Video call",voiceCall:"Voice call",inPerson:"Samna-samni",reasonBrief:"Karon (short te)",scheduleAppointment:"Appointment set koribi",consultations:"Consultation",appointments:"Appointment",noAppointments:"Appointment schedule nai.",verificationPending:"Verification baki ase",safetyBoundary:"Safety boundary",familiarSafeArea:"Jana safe area set koribi",live:"Live",notTracking:"Tracking nai",setSafeBoundary:"Safe boundary set koribi",findCentre:"Thik centre bisaribi",searchHome:"Ghor, landmark nohoile address bisaribi",search:"Bisaribi",usePatientLocation:"Patient laga location use koribi",useMyLocation:"Moi laga location use koribi",chooseAreaSize:"Area size choose koribi",zoneName:"Zone laga naam",customRadius:"Custom radius",metres:"metre",checkSave:"Check kori save koribi",saveSafetyZone:"Safety zone save koribi",locationSharing:"Location sharing",noZone:"Caregiver etiya safety zone set kora nai.",allowOnce:"Ekbar permission dibi",allowLocation:"Location allow kori start",outsideBoundary:"Boundary bahar te",insideBoundary:"Boundary bhitor te",waitingLocation:"Location wait kori ase",locationBlocked:"Location block ase",pauseDevice:"Eitu device te pause",enableTracking:"Automatic tracking on koribi",resumeTracking:"Tracking aru start koribi",withdrawConsent:"Permission hatai latest location delete koribi",boundaryAlerts:"Boundary alert",reviewed:"Sabi loise",needsAttention:"Attention lage",openMaps:"Google Maps te khulibi",markReviewed:"Reviewed mark koribi",trackingHow:"Automatic tracking kineka kaam kore"},
  ta: {careTeam:"பராமரிப்பு குழு",doctorAppointments:"மருத்துவர் & சந்திப்புகள்",connectDoctor:"மருத்துவருடன் இணையவும்",safety:"பாதுகாப்பு",mySafetyZone:"என் பாதுகாப்பு மண்டலம்",sharingActive:"இருப்பிடப் பகிர்வு இயக்கத்தில் உள்ளது",consentNeeded:"ஒப்புதல் தேவை",notActive:"செயலில் இல்லை",selectDoctor:"மருத்துவரைத் தேர்ந்தெடு",noDoctor:"மருத்துவர் இணைக்கப்படவில்லை",setSafetyZone:"பாதுகாப்பு மண்டலம் அமைக்கவும்",boundaryActive:"எல்லை செயலில் உள்ளது",notConfigured:"அமைக்கப்படவில்லை",careTeamIntro:"நம்பகமான பராமரிப்பு இணைப்புகள், சந்திப்புகள் மற்றும் அழைப்புகளை நிர்வகிக்கவும்.",safetyZone:"பாதுகாப்பு மண்டலம்",safetyIntro:"ஒப்புதல் அடிப்படையிலான எல்லை மற்றும் பராமரிப்பாளருக்கான தெளிவான எச்சரிக்கைகள்.",doctorSelection:"மருத்துவர் தேர்வு",connectedDoctor:"இணைக்கப்பட்ட மருத்துவர்",connectADoctor:"மருத்துவரை இணை",doctorSearchHelp:"இந்தியா முழுவதும் உள்ள பதிவு செய்யப்பட்ட மருத்துவர்களைத் தேடவும் அல்லது தனிப்பட்ட குறியீட்டை உள்ளிடவும்.",searchDoctors:"மருத்துவர், சிறப்பு, நகரம் அல்லது மாநிலம் தேடு",orPrivateCode:"அல்லது தனிப்பட்ட குறியீட்டைப் பயன்படுத்து",connect:"இணை",myCareTeam:"என் பராமரிப்பு குழு",caregiverConnectHelp:"உங்கள் பராமரிப்பாளர் மருத்துவரின் தனிப்பட்ட குறியீட்டைப் பயன்படுத்தி இணைக்கலாம்.",scheduling:"நேரம் திட்டமிடல்",newAppointment:"புதிய சந்திப்பு",connectBeforeScheduling:"நேரம் ஒதுக்கும் முன் மருத்துவரை இணைக்கவும்.",dateTime:"தேதி மற்றும் நேரம்",consultationType:"ஆலோசனை வகை",videoCall:"வீடியோ அழைப்பு",voiceCall:"குரல் அழைப்பு",inPerson:"நேரில்",reasonBrief:"காரணம் (சுருக்கமாக)",reasonPlaceholder:"தொடர் பரிசோதனை அல்லது கவலை",schedulingNow:"திட்டமிடப்படுகிறது…",scheduleAppointment:"சந்திப்பைத் திட்டமிடு",consultations:"ஆலோசனைகள்",appointments:"சந்திப்புகள்",careAppointment:"பராமரிப்பு சந்திப்பு",join:"சேர்",noAppointments:"சந்திப்புகள் எதுவும் திட்டமிடப்படவில்லை.",verifiedRegistration:"HPR / பதிவு சரிபார்க்கப்பட்டது",verificationPending:"சரிபார்ப்பு நிலுவையில்",appointmentScheduled:"சந்திப்பு திட்டமிடப்பட்டது.",safetyBoundary:"பாதுகாப்பு எல்லை",familiarSafeArea:"பழக்கமான பாதுகாப்பான பகுதியை அமைக்கவும்",live:"நேரலை",notTracking:"கண்காணிக்கவில்லை",safetyMap:"பாதுகாப்பு மண்டல வரைபடம்",setSafeBoundary:"பாதுகாப்பான எல்லையை அமை",setupIntro:"இந்த மூன்று படிகளைப் பின்பற்றவும். நீலப் பின்னை இழுத்து மையத்தை மாற்றலாம்.",findCentre:"சரியான மையத்தைக் கண்டறி",findCentreHelp:"வீடு/முகவரியைத் தேடவும், நோயாளியின் கடைசி இருப்பிடத்தைப் பயன்படுத்தவும் அல்லது வரைபடத்தைத் தட்டவும்.",searchHome:"வீடு, அடையாளம் அல்லது முகவரியைத் தேடு",search:"தேடு",searching:"தேடுகிறது…",usePatientLocation:"நோயாளி இருப்பிடத்தைப் பயன்படுத்து",useMyLocation:"என் இருப்பிடத்தைப் பயன்படுத்து",mapHelp:"மையத்தைச் சரிசெய்ய வரைபடத்தில் தட்டவும் அல்லது பின்னை இழுக்கவும்.",chooseAreaSize:"பகுதியின் அளவைத் தேர்ந்தெடு",circleUpdates:"வட்டம் உடனடியாகப் புதுப்பிக்கப்படும்.",zoneName:"மண்டலத்தின் பெயர்",customRadius:"விருப்ப ஆரம்",metres:"மீட்டர்",checkSave:"சரிபார்த்துச் சேமி",consentRemains:"எல்லையைத் திருத்தும்போது நோயாளியின் ஒப்புதல் செயலில் இருக்கும்.",saveSafetyZone:"பாதுகாப்பு மண்டலத்தைச் சேமி",saveChanges:"மாற்றங்களைச் சேமி",safetyZoneSaved:"பாதுகாப்பு மண்டலம் சேமிக்கப்பட்டது",locationSharing:"இருப்பிடப் பகிர்வு",caregiverSetBoundary:"உங்கள் பராமரிப்பாளர் இந்த எல்லையை அமைத்தார். சமீபத்திய இருப்பிடம் மட்டுமே சேமிக்கப்படும்.",noZone:"பராமரிப்பாளர் இன்னும் பாதுகாப்பு மண்டலத்தை அமைக்கவில்லை.",allowOnce:"ஒருமுறை மட்டும் அனுமதி",futureTracking:"உங்கள் ஒப்புதல் சேமிக்கப்பட்டது. உலாவி அனுமதி இருந்தால் தானாகக் கண்காணிக்கப்படும்.",allowLocation:"இருப்பிடத்தை அனுமதித்துத் தொடங்கு",outsideBoundary:"எல்லைக்கு வெளியே",insideBoundary:"எல்லைக்கு உள்ளே",waitingLocation:"இருப்பிடத்திற்காகக் காத்திருக்கிறது",startTracking:"வீட்டை விட்டு வெளியேறும்போது கண்காணிப்பைத் தொடங்குங்கள்.",locationBlocked:"இருப்பிடம் தடுக்கப்பட்டுள்ளது",locationHelp:"உலாவி அமைப்புகள் → இந்த தளம் → இருப்பிடம் → அனுமதி.",pauseDevice:"இந்தச் சாதனத்தில் நிறுத்து",enableTracking:"தானியங்கி கண்காணிப்பை இயக்கு",resumeTracking:"கண்காணிப்பைத் தொடர்",withdrawConsent:"ஒப்புதலைத் திரும்பப் பெற்று இருப்பிடத்தை அழி",boundaryAlerts:"எல்லை எச்சரிக்கைகள்",reviewed:"பார்க்கப்பட்டது",needsAttention:"கவனம் தேவை",openMaps:"Google Maps-இல் திற",markReviewed:"பார்த்ததாகக் குறி",trackingHow:"தானியங்கி கண்காணிப்பு எப்படி வேலை செய்கிறது",trackingExplanation:"ஒப்புதல் ஒருமுறை கோரப்பட்டு Neurovia திறந்திருக்கும் போது கண்காணிப்பு தொடரும்."},
  mr: {careTeam:"काळजी पथक",doctorAppointments:"डॉक्टर आणि भेटी",connectDoctor:"डॉक्टरांशी जोडा",safety:"सुरक्षा",mySafetyZone:"माझे सुरक्षा क्षेत्र",sharingActive:"स्थान सामायिकरण सक्रिय आहे",consentNeeded:"परवानगी आवश्यक",notActive:"सक्रिय नाही",selectDoctor:"डॉक्टर निवडा",noDoctor:"कोणतेही डॉक्टर जोडलेले नाहीत",setSafetyZone:"सुरक्षा क्षेत्र निश्चित करा",boundaryActive:"सीमा सक्रिय आहे",notConfigured:"निश्चित केलेले नाही",careTeamIntro:"विश्वासू काळजी संपर्क, भेटी आणि कॉल व्यवस्थापित करा.",safetyZone:"सुरक्षा क्षेत्र",safetyIntro:"संमती-आधारित सीमा आणि काळजीवाहूसाठी स्पष्ट सूचना.",doctorSelection:"डॉक्टर निवड",connectedDoctor:"जोडलेले डॉक्टर",connectADoctor:"डॉक्टर जोडा",doctorSearchHelp:"भारतभरातील नोंदणीकृत डॉक्टर शोधा किंवा त्यांचा Neurovia कोड प्रविष्ट करा.",searchDoctors:"डॉक्टर, तज्ञता, शहर किंवा राज्य शोधा",orPrivateCode:"किंवा खाजगी कोड वापरा",connect:"जोडा",myCareTeam:"माझे काळजी पथक",caregiverConnectHelp:"तुमचे काळजीवाहू डॉक्टरांच्या खाजगी कोडने त्यांना जोडू शकतात.",scheduling:"वेळ ठरवणे",newAppointment:"नवीन भेट",connectBeforeScheduling:"वेळ ठरवण्यापूर्वी डॉक्टर जोडा.",dateTime:"तारीख आणि वेळ",consultationType:"सल्ला प्रकार",videoCall:"व्हिडिओ कॉल",voiceCall:"व्हॉईस कॉल",inPerson:"प्रत्यक्ष भेट",reasonBrief:"कारण (थोडक्यात)",reasonPlaceholder:"फॉलो-अप किंवा तक्रार",schedulingNow:"निश्चित होत आहे…",scheduleAppointment:"भेट निश्चित करा",consultations:"सल्ले",appointments:"भेटी",careAppointment:"काळजी भेट",join:"सामील व्हा",noAppointments:"कोणत्याही भेटी ठरलेल्या नाहीत.",verifiedRegistration:"HPR / नोंदणी सत्यापित",verificationPending:"सत्यापन प्रलंबित",appointmentScheduled:"भेट निश्चित झाली.",safetyBoundary:"सुरक्षा सीमा",familiarSafeArea:"परिचित सुरक्षित क्षेत्र सेट करा",live:"थेट",notTracking:"ट्रॅकिंग बंद",safetyMap:"सुरक्षा क्षेत्र नकाशा",setSafeBoundary:"सुरक्षित सीमा सेट करा",setupIntro:"हे तीन टप्पे पूर्ण करा. केंद्र बदलण्यासाठी पिन ड्रॅग करा.",findCentre:"योग्य केंद्र शोधा",findCentreHelp:"घर/पत्ता शोधा, रुग्णाचे शेवटचे स्थान वापरा किंवा नकाशावर टॅप करा.",searchHome:"घर, खूण किंवा पत्ता शोधा",search:"शोधा",searching:"शोधत आहे…",usePatientLocation:"रुग्णाचे स्थान वापरा",useMyLocation:"माझे स्थान वापरा",mapHelp:"केंद्र ठीक करण्यासाठी नकाशावर टॅप करा किंवा पिन ओढा.",chooseAreaSize:"क्षेत्राचा आकार निवडा",circleUpdates:"वर्तुळ लगेच अद्ययावत होते.",zoneName:"क्षेत्राचे नाव",customRadius:"कस्टम त्रिज्या",metres:"मीटर",checkSave:"तपासा आणि जतन करा",consentRemains:"सीमा बदलताना रुग्णाची एकदा दिलेली संमती कायम राहते.",saveSafetyZone:"सुरक्षा क्षेत्र जतन करा",saveChanges:"बदल जतन करा",safetyZoneSaved:"सुरक्षा क्षेत्र जतन केले",locationSharing:"स्थान सामायिकरण",caregiverSetBoundary:"तुमच्या काळजीवाहूने ही सीमा सेट केली आहे. Neurovia फक्त ताजे स्थान जतन करते.",noZone:"काळजीवाहूने अद्याप सुरक्षा क्षेत्र सेट केलेले नाही.",allowOnce:"फक्त एकदा परवानगी द्या",futureTracking:"तुमची संमती जतन केली आहे. ब्राउझर परवानगी असल्यास ट्रॅकिंग आपोआप सुरू होईल.",allowLocation:"स्थानाची परवानगी देऊन सुरू करा",outsideBoundary:"सीमेबाहेर",insideBoundary:"सीमेआत",waitingLocation:"स्थानाची प्रतीक्षा",startTracking:"घरातून बाहेर पडताना ट्रॅकिंग सुरू करा.",locationBlocked:"स्थान अवरोधित आहे",locationHelp:"ब्राउझर सेटिंग्ज → ही वेबसाइट → स्थान → परवानगी द्या.",pauseDevice:"या डिव्हाइसवर थांबवा",enableTracking:"स्वयंचलित ट्रॅकिंग सुरू करा",resumeTracking:"ट्रॅकिंग पुन्हा सुरू करा",withdrawConsent:"संमती मागे घ्या आणि स्थान हटवा",boundaryAlerts:"सीमा सूचना",reviewed:"पाहिले",needsAttention:"लक्ष आवश्यक",openMaps:"Google Maps मध्ये उघडा",markReviewed:"पाहिले म्हणून चिन्हांकित करा",trackingHow:"स्वयंचलित ट्रॅकिंग कसे कार्य करते",trackingExplanation:"संमती एकदा मागितली जाते आणि Neurovia उघडे असताना ट्रॅकिंग पुन्हा सुरू होते."}
};
Object.entries(careSafetyCopy).forEach(([language, values]) => Object.assign((interfaceCopy[language] ??= {}), values));
const careStatusCopy: Record<string, Record<string, string>> = {
  en: { appointmentMinute:"minute",statusScheduled:"Scheduled",statusCompleted:"Completed",statusCancelled:"Cancelled",homeSafetyZone:"Home safety zone" },
  hi: { appointmentMinute:"मिनट",statusScheduled:"निर्धारित",statusCompleted:"पूरा",statusCancelled:"रद्द",homeSafetyZone:"घर का सुरक्षा क्षेत्र" },
  as: { appointmentMinute:"মিনিট",statusScheduled:"নিৰ্ধাৰিত",statusCompleted:"সম্পূৰ্ণ",statusCancelled:"বাতিল",homeSafetyZone:"ঘৰৰ সুৰক্ষা অঞ্চল" },
  bn: { appointmentMinute:"মিনিট",statusScheduled:"নির্ধারিত",statusCompleted:"সম্পন্ন",statusCancelled:"বাতিল",homeSafetyZone:"বাড়ির নিরাপত্তা অঞ্চল" },
  kha: { appointmentMinute:"minit",statusScheduled:"La buh",statusCompleted:"La dep",statusCancelled:"La pynduh",homeSafetyZone:"Ka thaiñ jingshngain ïing" },
  mni: { appointmentMinute:"মিনিত",statusScheduled:"মতম লেপ্পা",statusCompleted:"লোইরে",statusCancelled:"কেনসেল তৌরে",homeSafetyZone:"য়ুমগী সেফ্তি জোন" },
  nag: { appointmentMinute:"minute",statusScheduled:"Schedule hoise",statusCompleted:"Complete",statusCancelled:"Cancel",homeSafetyZone:"Ghor laga safety zone" },
  ta: { appointmentMinute:"நிமிடம்",statusScheduled:"திட்டமிடப்பட்டது",statusCompleted:"முடிந்தது",statusCancelled:"ரத்து செய்யப்பட்டது",homeSafetyZone:"வீட்டு பாதுகாப்பு மண்டலம்" },
  mr: { appointmentMinute:"मिनिट",statusScheduled:"निश्चित",statusCompleted:"पूर्ण",statusCancelled:"रद्द",homeSafetyZone:"घर सुरक्षा क्षेत्र" }
};
Object.entries(careStatusCopy).forEach(([language, values]) => Object.assign((interfaceCopy[language] ??= {}), values));
const toolkitCopy: Record<string, Record<string, string>> = {
  en: {lifeStory:"Your private life story",lifeStoryIntro:"Photos, voices and family details stay linked to this patient ID.",photos:"Photos",voice:"Voice",family:"Family",myAI:"My AI",privacyTab:"Privacy",addMoment:"Add a life moment",momentHelp:"Marriage, children, celebrations, school days or any meaningful memory.",photo:"Photo",memoryTitle:"Memory title",memoryTitlePlaceholder:"Our wedding day",dateYear:"Date or year",whoHere:"Who is here?",whoHerePlaceholder:"Maya and Arun",whatHappened:"What happened?",storyPlaceholder:"Tell the story in simple words",saving:"Saving…",savePhoto:"Save photo privately",recordVoice:"Record a familiar voice",recordVoiceHelp:"Save a story, name, song, reassurance or family message.",recordingTitle:"Recording title",recordingPlaceholder:"Daughter’s welcome message",helpfulContext:"Helpful context",contextPlaceholder:"Who is speaking and what this means",stopSave:"Stop and save",startRecording:"Start voice recording",chooseAudio:"Or choose an audio file",addFamilyTree:"Add to the family tree",name:"Name",relationship:"Relationship",helpfulDetails:"Helpful details",detailsPlaceholder:"Lives in Guwahati, loves gardening",addFamily:"Add family member",familyEmpty:"Your family tree will appear here.",onlineAI:"Online AI",privateAssistant:"Private assistant",onlineHelp:"Using secure online help with your saved context.",privateHelp:"Working now with saved memories and on-device voice.",stopListening:"Stop listening",talkTo:"Talk to Neurovia",listeningNow:"I’m listening…",assistantHelp:"Speak naturally about your day, worries, family or memories. You can also type below.",yourQuestion:"Your question",questionPlaceholder:"Who is Maya? What happened at our wedding?",thinking:"Thinking…",askNeurovia:"Ask Neurovia",listenAgain:"Listen again",cognitiveScore:"Cognitive score",buildingBaselineShort:"Building baseline",adaptiveTracking:"Adaptive level {level}. Supportive pattern tracking only—not a medical diagnosis.",privacyControls:"Patient privacy controls",privacyOne:"Every request requires a valid signed-in account.",privacyTwo:"Photos and recordings are private and checked against the linked patient ID.",privacyThree:"Caregivers only see data after entering the patient’s private code.",privacyFour:"Face recognition enrollment needs the patient’s clear consent.",allowFace:"Allow encrypted face profile setup",allowFaceHelp:"Use only to recognize trusted family in this private care space. Never for surveillance.",addFace:"Add consented face photo",faceNote:"Face matching is prepared as a consent-based cloud integration. It will remain off until a verified recognition provider is connected.",savedPrivately:"Saved privately",couldNotSave:"Could not save",micNeeded:"Microphone permission is needed to record.",voiceCouldNotStart:"Voice input could not start. You can still type your question.",deleteMemory:"Delete",deleteConfirm:"Delete this memory permanently?",tapOpen:"Tap to open",noMemories:"No memories here yet. Add as many as you like."},
  hi: {lifeStory:"आपकी निजी जीवन कहानी",lifeStoryIntro:"फोटो, आवाज़ें और परिवार की जानकारी इसी मरीज़ आईडी से सुरक्षित जुड़ी रहती हैं।",photos:"फोटो",voice:"आवाज़",family:"परिवार",myAI:"मेरा AI",privacyTab:"गोपनीयता",addMoment:"जीवन का एक पल जोड़ें",momentHelp:"शादी, बच्चे, उत्सव, स्कूल के दिन या कोई भी खास याद।",photo:"फोटो",memoryTitle:"याद का शीर्षक",memoryTitlePlaceholder:"हमारी शादी का दिन",dateYear:"तारीख या वर्ष",whoHere:"यहाँ कौन है?",whoHerePlaceholder:"माया और अरुण",whatHappened:"क्या हुआ था?",storyPlaceholder:"कहानी आसान शब्दों में लिखें",saving:"सहेजा जा रहा है…",savePhoto:"फोटो निजी रूप से सहेजें",recordVoice:"पहचानी आवाज़ रिकॉर्ड करें",recordVoiceHelp:"कोई कहानी, नाम, गीत, भरोसा देने वाली बात या परिवार का संदेश सहेजें।",recordingTitle:"रिकॉर्डिंग का शीर्षक",recordingPlaceholder:"बेटी का स्वागत संदेश",helpfulContext:"सहायक जानकारी",contextPlaceholder:"कौन बोल रहा है और इसका क्या अर्थ है",stopSave:"रोकें और सहेजें",startRecording:"आवाज़ रिकॉर्ड करना शुरू करें",chooseAudio:"या ऑडियो फ़ाइल चुनें",addFamilyTree:"परिवार वृक्ष में जोड़ें",name:"नाम",relationship:"रिश्ता",helpfulDetails:"सहायक विवरण",detailsPlaceholder:"गुवाहाटी में रहती हैं, बागवानी पसंद है",addFamily:"परिवार का सदस्य जोड़ें",familyEmpty:"आपका परिवार वृक्ष यहाँ दिखाई देगा।",onlineAI:"ऑनलाइन AI",privateAssistant:"निजी सहायक",onlineHelp:"आपकी सहेजी जानकारी के साथ सुरक्षित ऑनलाइन सहायता का उपयोग हो रहा है।",privateHelp:"सहेजी यादों और डिवाइस की आवाज़ के साथ काम कर रहा है।",stopListening:"सुनना बंद करें",talkTo:"Neurovia से बात करें",listeningNow:"मैं सुन रहा हूँ…",assistantHelp:"अपने दिन, चिंता, परिवार या यादों के बारे में सहजता से बोलें। नीचे लिख भी सकते हैं।",yourQuestion:"आपका प्रश्न",questionPlaceholder:"माया कौन है? हमारी शादी में क्या हुआ था?",thinking:"सोच रहा हूँ…",askNeurovia:"Neurovia से पूछें",listenAgain:"फिर से सुनें",cognitiveScore:"संज्ञानात्मक स्कोर",buildingBaselineShort:"प्रारंभिक स्तर बन रहा है",adaptiveTracking:"अनुकूल स्तर {level}। यह केवल सहायक पैटर्न ट्रैकिंग है, चिकित्सकीय निदान नहीं।",privacyControls:"मरीज़ की गोपनीयता नियंत्रण",privacyOne:"हर अनुरोध के लिए सुरक्षित साइन-इन खाता आवश्यक है।",privacyTwo:"फोटो और रिकॉर्डिंग निजी हैं तथा जुड़ी मरीज़ आईडी से जाँची जाती हैं।",privacyThree:"देखभालकर्ता निजी मरीज़ कोड डालने के बाद ही डेटा देख सकते हैं।",privacyFour:"चेहरा पहचान प्रोफ़ाइल के लिए मरीज़ की स्पष्ट सहमति आवश्यक है।",allowFace:"एन्क्रिप्टेड चेहरा प्रोफ़ाइल की अनुमति दें",allowFaceHelp:"केवल इस निजी स्थान में भरोसेमंद परिवार को पहचानने के लिए। निगरानी के लिए कभी नहीं।",addFace:"सहमति वाली चेहरे की फोटो जोड़ें",faceNote:"चेहरा मिलान सहमति-आधारित क्लाउड सुविधा के रूप में तैयार है। सत्यापित प्रदाता जुड़ने तक यह बंद रहेगा।",savedPrivately:"निजी रूप से सहेजा गया",couldNotSave:"सहेजा नहीं जा सका",micNeeded:"रिकॉर्ड करने के लिए माइक्रोफोन की अनुमति आवश्यक है।",voiceCouldNotStart:"आवाज़ इनपुट शुरू नहीं हुआ। आप प्रश्न लिख सकते हैं।",deleteMemory:"मिटाएँ",deleteConfirm:"क्या इस याद को हमेशा के लिए मिटाना है?",tapOpen:"खोलने के लिए टैप करें",noMemories:"अभी यहाँ कोई याद नहीं है। आप जितनी चाहें जोड़ें।"},
  as: {lifeStory:"আপোনাৰ ব্যক্তিগত জীৱন কাহিনী",lifeStoryIntro:"ফটো, কণ্ঠ আৰু পৰিয়ালৰ তথ্য এই ৰোগী ID-ৰ সৈতে সুৰক্ষিত থাকে।",photos:"ফটো",voice:"কণ্ঠ",family:"পৰিয়াল",myAI:"মোৰ AI",privacyTab:"গোপনীয়তা",addMoment:"জীৱনৰ এটা মুহূৰ্ত যোগ কৰক",photo:"ফটো",memoryTitle:"স্মৃতিৰ শিৰোনাম",dateYear:"তাৰিখ বা বছৰ",whoHere:"ইয়াত কোন আছে?",whatHappened:"কি হৈছিল?",savePhoto:"ফটো গোপনে সাঁচক",recordVoice:"চিনাকি কণ্ঠ ৰেকৰ্ড কৰক",recordingTitle:"ৰেকৰ্ডিঙৰ শিৰোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"ৰখাই সাঁচক",startRecording:"কণ্ঠ ৰেকৰ্ড আৰম্ভ কৰক",chooseAudio:"বা অডিঅ’ ফাইল বাছক",addFamilyTree:"পৰিয়াল বৃক্ষত যোগ কৰক",name:"নাম",relationship:"সম্পৰ্ক",helpfulDetails:"সহায়ক বিৱৰণ",addFamily:"পৰিয়ালৰ সদস্য যোগ কৰক",familyEmpty:"আপোনাৰ পৰিয়াল বৃক্ষ ইয়াত দেখা যাব।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-ৰ সৈতে কথা পাতক",listeningNow:"মই শুনি আছোঁ…",yourQuestion:"আপোনাৰ প্ৰশ্ন",thinking:"ভাবি আছে…",askNeurovia:"Neurovia-ক সোধক",listenAgain:"পুনৰ শুনক",privacyControls:"ৰোগীৰ গোপনীয়তা নিয়ন্ত্ৰণ",deleteMemory:"মচক",deleteConfirm:"এই স্মৃতি স্থায়ীভাৱে মচিবনে?",tapOpen:"খোলিবলৈ টেপ কৰক",noMemories:"এতিয়াও কোনো স্মৃতি নাই। ইচ্ছামতে যোগ কৰক।"},
  bn: {lifeStory:"আপনার ব্যক্তিগত জীবনকথা",lifeStoryIntro:"ছবি, কণ্ঠ ও পরিবারের তথ্য এই রোগী ID-র সঙ্গে নিরাপদে যুক্ত থাকে।",photos:"ছবি",voice:"কণ্ঠ",family:"পরিবার",myAI:"আমার AI",privacyTab:"গোপনীয়তা",addMoment:"জীবনের একটি মুহূর্ত যোগ করুন",photo:"ছবি",memoryTitle:"স্মৃতির শিরোনাম",dateYear:"তারিখ বা বছর",whoHere:"এখানে কে আছেন?",whatHappened:"কী ঘটেছিল?",savePhoto:"ছবি ব্যক্তিগতভাবে সেভ করুন",recordVoice:"পরিচিত কণ্ঠ রেকর্ড করুন",recordingTitle:"রেকর্ডিংয়ের শিরোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"থামিয়ে সেভ করুন",startRecording:"কণ্ঠ রেকর্ড শুরু করুন",chooseAudio:"অথবা অডিও ফাইল বাছুন",addFamilyTree:"পরিবারের গাছে যোগ করুন",name:"নাম",relationship:"সম্পর্ক",helpfulDetails:"সহায়ক বিবরণ",addFamily:"পরিবারের সদস্য যোগ করুন",familyEmpty:"আপনার পরিবার এখানে দেখা যাবে।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-র সঙ্গে কথা বলুন",listeningNow:"আমি শুনছি…",yourQuestion:"আপনার প্রশ্ন",thinking:"ভাবছি…",askNeurovia:"Neurovia-কে জিজ্ঞাসা করুন",listenAgain:"আবার শুনুন",privacyControls:"রোগীর গোপনীয়তা নিয়ন্ত্রণ",deleteMemory:"মুছুন",deleteConfirm:"এই স্মৃতি স্থায়ীভাবে মুছবেন?",tapOpen:"খুলতে ট্যাপ করুন",noMemories:"এখনও কোনো স্মৃতি নেই। ইচ্ছেমতো যোগ করুন।"},
  kha: {lifeStory:"Ka jingïathuhkhana shimet jong phi",lifeStoryIntro:"Ki dur, ki sur bad ka jingtip ïing ki neh bad kane ka patient ID.",photos:"Ki dur",voice:"Sur",family:"Ka ïing",myAI:"AI jong nga",privacyTab:"Privacy",addMoment:"Pynrung kawei ka jingkynmaw",photo:"Dur",memoryTitle:"Kyrteng jingkynmaw",dateYear:"Tarik ne snem",whoHere:"Mano ba don hangne?",whatHappened:"Kaei kaba jia?",savePhoto:"Save dur shimet",recordVoice:"Record ïa ka sur ba ju tip",recordingTitle:"Kyrteng recording",helpfulContext:"Jingtip jingïarap",stopSave:"Pynsangeh bad save",startRecording:"Sdang voice recording",chooseAudio:"Ne jied audio file",addFamilyTree:"Pynrung ha family tree",name:"Kyrteng",relationship:"Jingïadei",helpfulDetails:"Ki detail jingïarap",addFamily:"Pynrung family member",familyEmpty:"Ka family tree kan paw hangne.",privateAssistant:"Private assistant",talkTo:"Kren bad Neurovia",listeningNow:"Nga dang sngap…",yourQuestion:"Ka jingkylli jong phi",thinking:"Dang pyrkhat…",askNeurovia:"Kylli Neurovia",listenAgain:"Sngap biang",privacyControls:"Patient privacy controls",deleteMemory:"Delete",deleteConfirm:"Delete ïa kane ka memory junom?",tapOpen:"Tap ban plie",noMemories:"Ym pat don memory hangne. Pynrung katba phi kwah."},
  mni: {lifeStory:"নহাক্কী প্রাইভেত পুন্সি ৱারী",lifeStoryIntro:"ফোতো, খোনজেল অমসুং ইমুংগী ঈপাউ পেসেন্ত ID অসিগা লোয়ননা সেফ ওইনা লৈ।",photos:"ফোতো",voice:"খোনজেল",family:"ইমুং",myAI:"ঐগী AI",privacyTab:"প্রাইভেসি",addMoment:"পুন্সিগী নীংশিংবা অমা হাপচিল্লু",photo:"ফোতো",memoryTitle:"নীংশিংবগী মমিং",dateYear:"তারিখ নত্রগা চহী",whoHere:"মফম অসিদা কনা লৈ?",whatHappened:"করি থোকখিবগে?",savePhoto:"ফোতো প্রাইভেত ওইনা সেভ তৌরো",recordVoice:"শকখঙবা খোনজেল রেকোর্দ তৌরো",recordingTitle:"রেকোর্দিংগী মমিং",helpfulContext:"মতেং ঈপাউ",stopSave:"লেপ্পা অমসুং সেভ",startRecording:"ভোইস রেকোর্দিং হৌরো",chooseAudio:"নত্রগা অদিও ফাইল খল্লু",addFamilyTree:"ইমুংগী ত্রীদা হাপচিল্লু",name:"মমিং",relationship:"মরী",helpfulDetails:"মতেং ঈপাউ",addFamily:"ইমুং মী হাপচিল্লু",familyEmpty:"নহাক্কী ইমুং ত্রী মফম অসিদা উগনি।",privateAssistant:"প্রাইভেত এসিস্তেন্ত",talkTo:"Neurovia-গা ৱারী শান্নৌ",listeningNow:"ঐ তারি…",yourQuestion:"নহাক্কী ৱাহং",thinking:"খল্লি…",askNeurovia:"Neurovia-দা হংউ",listenAgain:"অমুক তারো",privacyControls:"পেসেন্ত প্রাইভেসি কন্ত্রোল",deleteMemory:"মুথৎউ",deleteConfirm:"নীংশিংবা অসি মতম চুপ্পগীদমক মুথৎকদ্রা?",tapOpen:"হাংনবা তেপ তৌরো",noMemories:"হৌজিক ফাওবা নীংশিংবা লৈতে। পাম্বা মখৈ হাপচিল্লু।"},
  nag: {lifeStory:"Apuni laga private life story",lifeStoryIntro:"Photo, voice aru family details eitu patient ID logot safe thake.",photos:"Photo",voice:"Voice",family:"Family",myAI:"Moi laga AI",privacyTab:"Privacy",addMoment:"Life laga moment add koribi",photo:"Photo",memoryTitle:"Memory title",dateYear:"Date nohoile year",whoHere:"Yate kun ase?",whatHappened:"Ki hoise?",savePhoto:"Photo privately save koribi",recordVoice:"Jana voice record koribi",recordingTitle:"Recording title",helpfulContext:"Helpful context",stopSave:"Stop kori save",startRecording:"Voice recording start",chooseAudio:"Nohoile audio file choose koribi",addFamilyTree:"Family tree te add koribi",name:"Naam",relationship:"Relation",helpfulDetails:"Helpful detail",addFamily:"Family member add koribi",familyEmpty:"Apuni laga family tree yate dikhabo.",privateAssistant:"Private assistant",talkTo:"Neurovia logot kotha koribi",listeningNow:"Moi huni ase…",yourQuestion:"Apuni laga question",thinking:"Bhabi ase…",askNeurovia:"Neurovia ke hudibi",listenAgain:"Aru ekbar hunibi",privacyControls:"Patient privacy control",deleteMemory:"Delete",deleteConfirm:"Eitu memory permanently delete koribo?",tapOpen:"Khulibole tap koribi",noMemories:"Etiya memory nai. Jitna mon jai add koribi."},
  ta: {lifeStory:"உங்கள் தனிப்பட்ட வாழ்க்கைக்கதை",lifeStoryIntro:"புகைப்படங்கள், குரல்கள் மற்றும் குடும்ப விவரங்கள் இந்த நோயாளி குறியீட்டுடன் பாதுகாப்பாக இணைக்கப்பட்டுள்ளன.",photos:"படங்கள்",voice:"குரல்",family:"குடும்பம்",myAI:"என் AI",privacyTab:"தனியுரிமை",addMoment:"வாழ்க்கை தருணத்தைச் சேர்",momentHelp:"திருமணம், குழந்தைகள், கொண்டாட்டங்கள், பள்ளி நாட்கள் அல்லது எந்த முக்கிய நினைவும்.",photo:"புகைப்படம்",memoryTitle:"நினைவுத் தலைப்பு",memoryTitlePlaceholder:"எங்கள் திருமண நாள்",dateYear:"தேதி அல்லது ஆண்டு",whoHere:"இங்கே யார் இருக்கிறார்கள்?",whoHerePlaceholder:"மாயா மற்றும் அருண்",whatHappened:"என்ன நடந்தது?",storyPlaceholder:"கதையை எளிய வார்த்தைகளில் எழுதுங்கள்",saving:"சேமிக்கிறது…",savePhoto:"படத்தைத் தனிப்பட்ட முறையில் சேமி",recordVoice:"பழக்கமான குரலைப் பதிவு செய்",recordVoiceHelp:"கதை, பெயர், பாடல், ஆறுதல் அல்லது குடும்பச் செய்தியைச் சேமிக்கவும்.",recordingTitle:"பதிவின் தலைப்பு",recordingPlaceholder:"மகளின் வரவேற்புச் செய்தி",helpfulContext:"உதவும் சூழல்",contextPlaceholder:"யார் பேசுகிறார்கள், இதன் பொருள் என்ன",stopSave:"நிறுத்தி சேமி",startRecording:"குரல் பதிவைத் தொடங்கு",chooseAudio:"அல்லது ஆடியோ கோப்பைத் தேர்ந்தெடு",addFamilyTree:"குடும்ப மரத்தில் சேர்",name:"பெயர்",relationship:"உறவு",helpfulDetails:"உதவும் விவரங்கள்",detailsPlaceholder:"சென்னையில் வசிக்கிறார், தோட்டக்கலை பிடிக்கும்",addFamily:"குடும்ப உறுப்பினரைச் சேர்",familyEmpty:"உங்கள் குடும்ப மரம் இங்கே தோன்றும்.",onlineAI:"ஆன்லைன் AI",privateAssistant:"தனிப்பட்ட உதவியாளர்",onlineHelp:"சேமித்த தகவலுடன் பாதுகாப்பான ஆன்லைன் உதவி பயன்படுகிறது.",privateHelp:"சேமித்த நினைவுகள் மற்றும் சாதனக் குரலுடன் செயல்படுகிறது.",stopListening:"கேட்பதை நிறுத்து",talkTo:"Neurovia உடன் பேசு",listeningNow:"நான் கேட்கிறேன்…",assistantHelp:"உங்கள் நாள், கவலைகள், குடும்பம் அல்லது நினைவுகள் பற்றிப் பேசுங்கள் அல்லது கீழே தட்டச்சு செய்யுங்கள்.",yourQuestion:"உங்கள் கேள்வி",questionPlaceholder:"மாயா யார்? எங்கள் திருமணத்தில் என்ன நடந்தது?",thinking:"சிந்திக்கிறது…",askNeurovia:"Neurovia-விடம் கேள்",listenAgain:"மீண்டும் கேள்",cognitiveScore:"அறிவாற்றல் மதிப்பெண்",buildingBaselineShort:"அடிப்படை நிலை உருவாகிறது",adaptiveTracking:"தகவமைப்பு நிலை {level}. ஆதரவுப் போக்கு கண்காணிப்பு மட்டுமே—மருத்துவ நோயறிதல் அல்ல.",privacyControls:"நோயாளி தனியுரிமைக் கட்டுப்பாடுகள்",privacyOne:"ஒவ்வொரு கோரிக்கைக்கும் சரியான உள்நுழைவு கணக்கு தேவை.",privacyTwo:"புகைப்படங்களும் பதிவுகளும் தனிப்பட்டவை மற்றும் இணைக்கப்பட்ட நோயாளி குறியீட்டுடன் சரிபார்க்கப்படுகின்றன.",privacyThree:"நோயாளியின் தனிப்பட்ட குறியீட்டை உள்ளிட்ட பிறகே பராமரிப்பாளர்கள் தரவைப் பார்க்க முடியும்.",privacyFour:"முக அடையாளப் பதிவுக்கு நோயாளியின் தெளிவான ஒப்புதல் தேவை.",allowFace:"மறையாக்கப்பட்ட முக சுயவிவரத்தை அனுமதி",allowFaceHelp:"இந்தத் தனிப்பட்ட பராமரிப்பு இடத்தில் நம்பகமான குடும்பத்தை அடையாளம் காண மட்டுமே பயன்படுத்தவும்.",addFace:"ஒப்புதல் பெற்ற முகப் படத்தைச் சேர்",faceNote:"முகப் பொருத்தம் ஒப்புதல் அடிப்படையிலான ஒருங்கிணைப்பாகத் தயார் செய்யப்பட்டுள்ளது.",savedPrivately:"தனிப்பட்ட முறையில் சேமிக்கப்பட்டது",couldNotSave:"சேமிக்க முடியவில்லை",micNeeded:"பதிவு செய்ய மைக்ரோஃபோன் அனுமதி தேவை.",voiceCouldNotStart:"குரல் உள்ளீட்டைத் தொடங்க முடியவில்லை. உங்கள் கேள்வியைத் தட்டச்சு செய்யலாம்.",deleteMemory:"நீக்கு",deleteConfirm:"இந்த நினைவை நிரந்தரமாக நீக்கவா?",tapOpen:"திறக்க தட்டவும்",noMemories:"இங்கே இன்னும் நினைவுகள் இல்லை. விரும்பும் அளவு சேர்க்கலாம்."},
  mr: {lifeStory:"तुमची खाजगी जीवनकथा",lifeStoryIntro:"फोटो, आवाज आणि कौटुंबिक माहिती या रुग्ण आयडीशी सुरक्षितपणे जोडलेली राहते.",photos:"फोटो",voice:"आवाज",family:"कुटुंब",myAI:"माझा AI",privacyTab:"गोपनीयता",addMoment:"जीवनाचा एक क्षण जोडा",momentHelp:"लग्न, मुले, सण, शाळेचे दिवस किंवा कोणतीही खास आठवण.",photo:"फोटो",memoryTitle:"आठवणीचे शीर्षक",memoryTitlePlaceholder:"आमचा लग्नाचा दिवस",dateYear:"तारीख किंवा वर्ष",whoHere:"येथे कोण आहे?",whoHerePlaceholder:"माया आणि अरुण",whatHappened:"काय घडले?",storyPlaceholder:"कथा सोप्या शब्दांत लिहा",saving:"जतन होत आहे…",savePhoto:"फोटो खाजगीरित्या जतन करा",recordVoice:"ओळखीचा आवाज रेकॉर्ड करा",recordVoiceHelp:"गोष्ट, नाव, गाणे, धीर देणारा संदेश किंवा कौटुंबिक निरोप जतन करा.",recordingTitle:"रेकॉर्डिंगचे शीर्षक",recordingPlaceholder:"मुलीचा स्वागत संदेश",helpfulContext:"उपयुक्त माहिती",contextPlaceholder:"कोण बोलत आहे आणि याचा अर्थ काय",stopSave:"थांबवा आणि जतन करा",startRecording:"आवाज रेकॉर्डिंग सुरू करा",chooseAudio:"किंवा ऑडिओ फाइल निवडा",addFamilyTree:"कुटुंब वृक्षात जोडा",name:"नाव",relationship:"नाते",helpfulDetails:"उपयुक्त तपशील",detailsPlaceholder:"पुण्यात राहतात, बागकामाची आवड आहे",addFamily:"कुटुंब सदस्य जोडा",familyEmpty:"तुमचा कुटुंब वृक्ष येथे दिसेल.",onlineAI:"ऑनलाइन AI",privateAssistant:"खाजगी सहाय्यक",onlineHelp:"तुमच्या जतन केलेल्या संदर्भासह सुरक्षित ऑनलाइन मदत वापरली जात आहे.",privateHelp:"जतन केलेल्या आठवणी आणि डिव्हाइसच्या आवाजासह कार्य करत आहे.",stopListening:"ऐकणे थांबवा",talkTo:"Neurovia शी बोला",listeningNow:"मी ऐकत आहे…",assistantHelp:"तुमचा दिवस, चिंता, कुटुंब किंवा आठवणींबद्दल मोकळेपणाने बोला. खाली टाइपही करू शकता.",yourQuestion:"तुमचा प्रश्न",questionPlaceholder:"माया कोण आहे? आमच्या लग्नात काय झाले होते?",thinking:"विचार करत आहे…",askNeurovia:"Neurovia ला विचारा",listenAgain:"पुन्हा ऐका",cognitiveScore:"संज्ञानात्मक गुण",buildingBaselineShort:"पायाभूत पातळी तयार होत आहे",adaptiveTracking:"अनुकूल पातळी {level}. केवळ सहाय्यक नमुना ट्रॅकिंग—वैद्यकीय निदान नाही.",privacyControls:"रुग्ण गोपनीयता नियंत्रणे",privacyOne:"प्रत्येक विनंतीसाठी वैध साइन-इन खाते आवश्यक आहे.",privacyTwo:"फोटो आणि रेकॉर्डिंग खाजगी आहेत आणि जोडलेल्या रुग्ण आयडीशी तपासल्या जातात.",privacyThree:"रुग्णाचा खाजगी कोड टाकल्यानंतरच काळजीवाहू डेटा पाहू शकतात.",privacyFour:"चेहरा ओळख प्रोफाइलसाठी रुग्णाची स्पष्ट संमती आवश्यक आहे.",allowFace:"एनक्रिप्टेड चेहरा प्रोफाइल सेटअपला परवानगी द्या",allowFaceHelp:"फक्त या खाजगी काळजी जागेत विश्वासू कुटुंब ओळखण्यासाठी वापरा.",addFace:"संमती असलेला चेहऱ्याचा फोटो जोडा",faceNote:"चेहरा जुळवणी संमती-आधारित क्लाउड एकत्रीकरण म्हणून तयार आहे.",savedPrivately:"खाजगीरित्या जतन केले",couldNotSave:"जतन करता आले नाही",micNeeded:"रेकॉर्ड करण्यासाठी मायक्रोफोन परवानगी आवश्यक आहे.",voiceCouldNotStart:"व्हॉईस इनपुट सुरू होऊ शकले नाही. तुम्ही प्रश्न टाइप करू शकता.",deleteMemory:"हटवा",deleteConfirm:"ही आठवण कायमची हटवायची का?",tapOpen:"उघडण्यासाठी टॅप करा",noMemories:"येथे अद्याप आठवणी नाहीत. तुम्हाला हव्या तितक्या जोडा."}
};
Object.entries(toolkitCopy).forEach(([language, values]) => Object.assign((interfaceCopy[language] ??= {}), values));
Object.entries(languageEssentials).forEach(([language, values]) => Object.assign((interfaceCopy[language] ??= {}), values));
const clinicalRiskCopy: Record<string, Record<string, string>> = {
  en: {
    clinicallyInformedStaging: "Clinically Informed AI Staging",
    cognitiveRiskProgression: "Cognitive-Risk Progression Tracking",
    patientProgressionSuffix: "’s Cognitive-Risk Progression",
    clinicalRiskIntro: "AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs.",
    clinicalRiskEmptyIntro: "Longitudinal cognitive risk tracking based on clinical dementia staging benchmarks (OASIS-2 cohort & CDR scale analogs).",
    baselineProgressTitle: "Baseline assessment in progress",
    baselineProgressDesc: "Play cognitive games to begin weekly and monthly longitudinal risk tracking. The AI model will compare performance periods to identify improving, stable, or declining trajectories.",
    clinicalSafetyNotice: "Clinical Framing & Safety Notice:",
    monthlyTimeline: "Monthly timeline",
    weeklyTimeline: "Weekly timeline",
    aiRiskScore: "AI Risk Score",
    lowerRiskScoreHint: "Lower score = lower cognitive risk",
    memoryRetention: "Memory Retention",
    recallRecognitionHint: "Recall & recognition tasks",
    attentionExecutive: "Attention & Executive",
    speedVisualHint: "Speed & visual sequencing",
    performanceStability: "Performance Stability",
    lowFatigueHint: "Low fatigue variance",
    periodMilestonesTitle: "Period-by-Period Risk Milestones",
    periodMilestonesDesc: "Chronological cognitive-risk classifications. Click any milestone to inspect clinical details.",
    riskReductionSinceBaseline: "pt risk reduction since baseline",
    riskIncreaseSinceBaseline: "pt risk increase since baseline",
    taskScore: "Task score",
    riskScore: "Risk score",
    sessions: "Sessions",
    initialBaselineRecorded: "Initial baseline recorded",
    initialBaselineNote: "As you continue engaging in daily and weekly exercises, Neurovia will track multi-period comparisons (e.g. Month 1 → High Risk, Month 2 → High Risk (slight improvement), Month 3 → Moderate Risk (improved), Month 4 → Low Risk (significant improvement)).",
    longitudinalTimelineTitle: "Longitudinal Risk & Accuracy Timeline",
    longitudinalTimelineDesc: "Risk Score (inverted gauge, lower is safer) compared to task performance over time.",
    riskScoreLegend: "Risk Score (0-100)",
    taskAccuracyLegend: "Task Accuracy (0-100)",
    lowRiskZoneLegend: "Low Risk (≤28)",
    lowRiskThreshold: "Low Risk Threshold",
    moderateMciThreshold: "Moderate / MCI Threshold",
    clinicalFrameworkTitle: "Clinical Staging Framework (OASIS-2 & CDR Scale Analogs)",
    clinicalFrameworkDesc: "How Neurovia translates longitudinal task interactions into clinical risk estimates:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Normal task engagement with high recall and executive stability. Minimal risk pattern.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Mild Cognitive Impairment analog showing subtle memory delays or response latency.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Elevated functional challenge across dual domains, requiring closer caregiver support.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Your longitudinal progress",
    patientLongitudinalProgressSuffix: "’s longitudinal progress",
    cognitiveAiSubtitle: "Game performance over time. Supportive tracking only—not a diagnosis.",
    pointTrend: "point trend",
    allTime: "All",
    days: "days",
    baselineLabel: "Baseline",
    latestCheckIn: "Latest check-in",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Overall score",
    sevenDayTrend: "7-day trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Overall",
    sessionsCompleted: "completed",
    moreGamesNeeded: "More games needed",
    recommendedNext: "Recommended next",
    playRecommendedGame: "Play recommended game",
    confidence: "confidence",
    howToReadThis: "How to read this",
    chartExplainerText: "Higher lines mean stronger scores in completed games. Compare the colored lines to see which type of practice is changing.",
    chartStartsFirst: "Your chart starts after the first completed game.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "What changed after each game",
    patientProgressChangesSuffix: "’s progress changes",
    whatChangedSubtitle: "See the score, level adjustment and reason used by the adaptive model.",
    gameScore: "Game score",
    levelChange: "Level change",
    modelConfidence: "Model confidence",
    whyReason: "Why:",
    recently: "Recently",
    noDecisionsYet: "No AI decisions yet",
    completeGamePrompt: "Complete a game to see why Neurovia keeps, raises or lowers its level.",
    careOverview: "Care overview",
    caregiverChooseArea: "Choose an area to review",
    caregiverFocusView: "Open one focused view at a time.",
    patientInsights: "Patient insights",
    reviewProgress: "Review progress",
    carePlan: "Care plan",
    reviewReminders: "Review reminders",
    upcomingTasks: "upcoming tasks",
    careNotifications: "Care notifications",
    emergencyAlert: "Emergency alert",
    noCompletedActivities: "No completed activities yet.",
    clinicalWorkspace: "Clinical workspace",
    completeDoctorProfile: "Complete your doctor profile",
    doctorProfileHelp: "Add your registration and practice details before connecting patients.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Share only with a patient’s caregiver",
    identityVerified: "Identity verified",
    clinicalRiskReview: "Clinical Risk Review",
    patientTrajectorySuffix: "’s Trajectory",
    shareCaregiverOnly: "Share only with a caregiver you trust.",
    taskAccuracy: "Task Accuracy",
    memory: "Memory",
    attention: "Attention"
  },
  hi: {
    clinicallyInformedStaging: "नैदानिक रूप से सूचित AI स्टेजिंग",
    cognitiveRiskProgression: "संज्ञानात्मक जोखिम प्रगति ट्रैकिंग",
    patientProgressionSuffix: "की संज्ञानात्मक जोखिम प्रगति",
    clinicalRiskIntro: "OASIS-2 दीर्घकालिक मनोभ्रंश बेंचमार्क और CDR स्टेजिंग एनालॉग्स पर आधारित AI-संचालित अंतराल जोखिम वर्गीकरण।",
    clinicalRiskEmptyIntro: "नैदानिक मनोभ्रंश स्टेजिंग बेंचमार्क (OASIS-2 कोहोर्ट और CDR स्केल एनालॉग्स) पर आधारित दीर्घकालिक संज्ञानात्मक जोखिम ट्रैकिंग।",
    baselineProgressTitle: "प्रारंभिक आधार मूल्यांकन जारी है",
    baselineProgressDesc: "साप्ताहिक और मासिक दीर्घकालिक जोखिम ट्रैकिंग शुरू करने के लिए संज्ञानात्मक खेल खेलें। AI मॉडल सुधार, स्थिरता या गिरावट के रुझानों की पहचान करेगा।",
    clinicalSafetyNotice: "नैदानिक दायरा और सुरक्षा सूचना:",
    monthlyTimeline: "मासिक समय-रेखा",
    weeklyTimeline: "साप्ताहिक समय-रेखा",
    aiRiskScore: "AI जोखिम स्कोर",
    lowerRiskScoreHint: "कम स्कोर = कम संज्ञानात्मक जोखिम",
    memoryRetention: "स्मृति अवधारण",
    recallRecognitionHint: "पुनः स्मरण और पहचान कार्य",
    attentionExecutive: "एकाग्रता और कार्य कौशल",
    speedVisualHint: "गति और दृश्य अनुक्रमण",
    performanceStability: "प्रदर्शन स्थिरता",
    lowFatigueHint: "थकान में कम विचलन",
    periodMilestonesTitle: "अवधि-दर-अवधि जोखिम मील के पत्थर",
    periodMilestonesDesc: "कालानुक्रमिक संज्ञानात्मक-जोखिम वर्गीकरण। नैदानिक विवरण देखने के लिए किसी भी मील के पत्थर पर क्लिक करें।",
    riskReductionSinceBaseline: "अंक जोखिम में कमी (आधार से)",
    riskIncreaseSinceBaseline: "अंक जोखिम में वृद्धि (आधार से)",
    taskScore: "कार्य स्कोर",
    riskScore: "जोखिम स्कोर",
    sessions: "सत्र",
    initialBaselineRecorded: "प्रारंभिक आधार रेखा दर्ज की गई",
    initialBaselineNote: "जैसे-जैसे आप दैनिक और साप्ताहिक अभ्यास जारी रखेंगे, Neurovia बहु-अवधि तुलना ट्रैक करेगा (उदा. माह 1 → उच्च जोखिम, माह 2 → उच्च जोखिम (मामूली सुधार), माह 3 → मध्यम जोखिम (सुधार), माह 4 → कम जोखिम (महत्वपूर्ण सुधार))।",
    longitudinalTimelineTitle: "दीर्घकालिक जोखिम एवं सटीकता समय-रेखा",
    longitudinalTimelineDesc: "जोखिम स्कोर (उल्टा पैमाना, कम सुरक्षित है) समय के साथ कार्य सटीकता की तुलना में।",
    riskScoreLegend: "जोखिम स्कोर (0-100)",
    taskAccuracyLegend: "कार्य सटीकता (0-100)",
    lowRiskZoneLegend: "कम जोखिम (≤28)",
    lowRiskThreshold: "कम जोखिम सीमा",
    moderateMciThreshold: "मध्यम / MCI सीमा",
    clinicalFrameworkTitle: "नैदानिक स्टेजिंग ढाँचा (OASIS-2 और CDR स्केल एनालॉग्स)",
    clinicalFrameworkDesc: "Neurovia कैसे दीर्घकालिक अभ्यासों को नैदानिक जोखिम अनुमानों में बदलता है:",
    cdr0Title: "CDR 0 एनालॉग (स्कोर 80–100)",
    cdr0Desc: "उच्च स्मृति स्मरण और कार्य स्थिरता के साथ सामान्य जुड़ाव। न्यूनतम जोखिम पैटर्न।",
    cdr05Title: "CDR 0.5 MCI पैटर्न (स्कोर 58–79)",
    cdr05Desc: "हल्का संज्ञानात्मक क्षीणता एनालॉग जो हल्की स्मृति देरी या प्रतिक्रिया विलंब दर्शाता है।",
    cdr1Title: "CDR 1+ कमी एनालॉग (स्कोर < 58)",
    cdr1Desc: "दोनों क्षेत्रों में बढ़ी हुई कार्यात्मक चुनौती, जिसके लिए देखभालकर्ता के अधिक सहयोग की आवश्यकता है।",
    cognitiveAiTitle: "संज्ञानात्मक AI",
    yourLongitudinalProgress: "आपकी दीर्घकालिक प्रगति",
    patientLongitudinalProgressSuffix: "की दीर्घकालिक प्रगति",
    cognitiveAiSubtitle: "समय के साथ खेल का प्रदर्शन। केवल सहायक ट्रैकिंग—कोई चिकित्सकीय निदान नहीं।",
    pointTrend: "अंक का रुझान",
    allTime: "सभी",
    days: "दिन",
    baselineLabel: "प्रारंभिक स्तर",
    latestCheckIn: "नवीनतम जांच",
    memoryGames: "स्मृति खेल",
    attentionGames: "एकाग्रता खेल",
    overallScore: "कुल स्कोर",
    sevenDayTrend: "7-दिवसीय रुझान",
    memoryLabel: "स्मृति",
    attentionLabel: "एकाग्रता",
    overallLabel: "कुल",
    sessionsCompleted: "पूरे हुए",
    moreGamesNeeded: "और खेल आवश्यक हैं",
    recommendedNext: "आगे के लिए अनुशंसित",
    playRecommendedGame: "अनुशंसित खेल खेलें",
    confidence: "विश्वसनीयता",
    howToReadThis: "इसे कैसे समझें",
    chartExplainerText: "ऊँची रेखाएँ पूरे किए गए खेलों में बेहतर स्कोर दर्शाती हैं। रंगीन रेखाओं की तुलना करके देखें कि किस प्रकार का अभ्यास बदल रहा है।",
    chartStartsFirst: "आपका चार्ट पहला खेल पूरा करने के बाद शुरू होगा।",
    aiDecisionHistory: "AI निर्णय इतिहास",
    whatChangedTitle: "प्रत्येक खेल के बाद क्या बदला",
    patientProgressChangesSuffix: "के प्रगति परिवर्तन",
    whatChangedSubtitle: "अनुकूली मॉडल द्वारा उपयोग किए गए स्कोर, स्तर समायोजन और कारण को देखें।",
    gameScore: "खेल स्कोर",
    levelChange: "स्तर परिवर्तन",
    modelConfidence: "मॉडल विश्वास",
    whyReason: "कारण:",
    recently: "हाल ही में",
    noDecisionsYet: "अभी तक कोई AI निर्णय नहीं",
    completeGamePrompt: "यह देखने के लिए खेल पूरा करें कि Neurovia अपना स्तर क्यों बनाए रखता है, बढ़ाता है या घटाता है।",
    careOverview: "देखभाल का सारांश",
    caregiverChooseArea: "समीक्षा के लिए एक क्षेत्र चुनें",
    caregiverFocusView: "एक समय में एक ही मुख्य भाग देखें।",
    patientInsights: "मरीज़ की जानकारी",
    reviewProgress: "प्रगति की समीक्षा करें",
    carePlan: "देखभाल योजना",
    reviewReminders: "रिमाइंडर देखें",
    upcomingTasks: "आगामी कार्य",
    careNotifications: "देखभाल सूचनाएँ",
    emergencyAlert: "आपातकालीन अलर्ट",
    noCompletedActivities: "अभी कोई पूर्ण गतिविधि नहीं है।",
    clinicalWorkspace: "चिकित्सकीय कार्यक्षेत्र",
    completeDoctorProfile: "अपनी डॉक्टर प्रोफ़ाइल पूरी करें",
    doctorProfileHelp: "मरीज़ों को जोड़ने से पहले अपना पंजीकरण और अभ्यास विवरण जोड़ें।",
    doctorCodeLabel: "डॉक्टर कनेक्शन कोड",
    doctorCodeShareHelp: "केवल मरीज़ के देखभालकर्ता के साथ साझा करें",
    identityVerified: "पहचान सत्यापित",
    clinicalRiskReview: "नैदानिक जोखिम समीक्षा",
    patientTrajectorySuffix: "की प्रगति",
    shareCaregiverOnly: "केवल उस देखभालकर्ता के साथ साझा करें जिस पर आप भरोसा करते हैं।",
    taskAccuracy: "कार्य सटीकता",
    memory: "स्मृति",
    attention: "एकाग्रता"
  },
  as: {
    clinicallyInformedStaging: "চিকিৎসাভিত্তিক AI পৰ্য্যায় নিৰ্ণয়",
    cognitiveRiskProgression: "জ্ঞানীয় বিপদ অগ্ৰগতি নিৰীক্ষণ",
    patientProgressionSuffix: "ৰ জ্ঞানীয় বিপদ অগ্ৰগতি",
    clinicalRiskIntro: "OASIS-2 ডিমেনচিয়া বেঞ্চমাৰ্ক আৰু CDR পৰ্যায়ৰ ওপৰত ভিত্তি কৰি AI-দ্বাৰা নিৰূপিত বিপদ শ্ৰেণীবিভাজন।",
    clinicalRiskEmptyIntro: "ক্লিনিকেল ডিমেনচিয়া পৰ্যায়ৰ নিৰিখ (OASIS-2 আৰু CDR স্কেল) অনুসৰি দীৰ্ঘম্যাদী জ্ঞানীয় বিপদ ট্ৰেকিং।",
    baselineProgressTitle: "প্ৰাথমিক মূল্যায়ন চলি আছে",
    baselineProgressDesc: "সাপ্তাহিক আৰু মাহেকীয়া ট্ৰেকিং আৰম্ভ কৰিবলৈ খেল খেলক। AI-য়ে উন্নতি, স্থিৰতা বা অৱনতি নিৰ্ণয় কৰিব।",
    clinicalSafetyNotice: "ক্লিনিকেল পৰিসৰ আৰু সুৰক্ষা জাননী:",
    monthlyTimeline: "মাহেকীয়া সময়ৰেখা",
    weeklyTimeline: "সাপ্তাহিক সময়ৰেখা",
    aiRiskScore: "AI বিপদ নম্বৰ",
    lowerRiskScoreHint: "কম নম্বৰ = কম জ্ঞানীয় বিপদ",
    memoryRetention: "স্মৃতি ধৰি ৰখা",
    recallRecognitionHint: "মনত পেলোৱা আৰু চিনাক্তকৰণ কাৰ্য্য",
    attentionExecutive: "মনোযোগ আৰু কাৰ্য্যকৰী দক্ষতা",
    speedVisualHint: "গতি আৰু দৃষ্টি ক্ৰমবদ্ধতা",
    performanceStability: "প্ৰদৰ্শনৰ স্থিৰতা",
    lowFatigueHint: "কম ভাগৰৰ তাৰতম্য",
    periodMilestonesTitle: "সময়ভিত্তিক বিপদৰ মাইলৰ খুঁটি",
    periodMilestonesDesc: "ক্ৰমানুসাৰিক জ্ঞানীয় বিপদ শ্ৰেণীবিভাজন। তথ্য চাবলৈ যিকোনো মাইলৰ খুঁটিত ক্লিক কৰক।",
    riskReductionSinceBaseline: "পইণ্ট বিপদ হ্ৰাস (প্ৰাৰম্ভিক মানৰ পৰা)",
    riskIncreaseSinceBaseline: "পইণ্ট বিপদ বৃদ্ধি (প্ৰাৰম্ভিক মানৰ পৰা)",
    taskScore: "কাৰ্য্য নম্বৰ",
    riskScore: "বিপদ নম্বৰ",
    sessions: "সত্ৰ",
    initialBaselineRecorded: "প্ৰাৰম্ভিক মান সংৰক্ষণ কৰা হ’ল",
    initialBaselineNote: "দৈনিক আৰু সাপ্তাহিক অনুশীলন অব্যাহত ৰাখিলে, Neurovia-এ সময়ভিত্তিক তুলনা কৰিব।",
    longitudinalTimelineTitle: "দীৰ্ঘম্যাদী বিপদ আৰু নিখুঁততাৰ সময়ৰেখা",
    longitudinalTimelineDesc: "বিপদ নম্বৰ আৰু কাৰ্য্যদক্ষতাৰ সময়ভিত্তিক তুলনা।",
    riskScoreLegend: "বিপদ নম্বৰ (০-১০০)",
    taskAccuracyLegend: "কাৰ্য্যৰ নিখুঁততা (০-১০০)",
    lowRiskZoneLegend: "কম বিপদ (≤২৮)",
    lowRiskThreshold: "কম বিপদৰ সীমা",
    moderateMciThreshold: "মধ্যম / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকেল পৰ্য্যায় কাঠামো (OASIS-2 আৰু CDR স্কেল অনুৰূপ)",
    clinicalFrameworkDesc: "Neurovia-এ কেনেকৈ দীৰ্ঘম্যাদী অনুশীলনসমূহক ক্লিনিকেল বিপদৰ হিচাপলৈ ৰূপান্তৰ কৰে:",
    cdr0Title: "CDR 0 অনুৰূপ (নম্বৰ ৮০–১০০)",
    cdr0Desc: "উচ্চ স্মৃতি আৰু স্থিৰতাৰ সৈতে স্বাভাৱিক অংশগ্ৰহণ। নূন্যতম বিপদ আৰ্হি।",
    cdr05Title: "CDR 0.5 MCI আৰ্হি (নম্বৰ ৫৮–৭৯)",
    cdr05Desc: "মৃদু জ্ঞানীয় দুৰ্বলতাৰ আৰ্হি যিয়ে সামান্য স্মৃতি পলম বা সঁহাৰিৰ বিলম্ব দেখুৱায়।",
    cdr1Title: "CDR 1+ ঘাটি অনুৰূপ (নম্বৰ < ৫৮)",
    cdr1Desc: "দুয়োটা ক্ষেত্ৰতে বৰ্ধিত কাৰ্য্যকৰী প্ৰত্যাহ্বান, যত্ন লোৱা ব্যক্তিৰ অধিক সহায়ৰ প্ৰয়োজন।",
    cognitiveAiTitle: "জ্ঞানীয় AI",
    yourLongitudinalProgress: "আপোনাৰ দীৰ্ঘম্যাদী অগ্ৰগতি",
    patientLongitudinalProgressSuffix: "ৰ দীৰ্ঘম্যাদী অগ্ৰগতি",
    cognitiveAiSubtitle: "সময়ৰ লগে লগে খেলৰ প্ৰদৰ্শন। সহায়ক ট্ৰেকিংহে—চিকিৎসা নিদান নহয়।",
    pointTrend: "পইণ্টৰ ধাৰা",
    allTime: "সকলো",
    days: "দিন",
    baselineLabel: "প্ৰাৰম্ভিক মান",
    latestCheckIn: "শেহতীয়া পৰীক্ষা",
    memoryGames: "স্মৃতি খেল",
    attentionGames: "মনোযোগ খেল",
    overallScore: "সামগ্ৰিক নম্বৰ",
    sevenDayTrend: "৭ দিনৰ ধাৰা",
    memoryLabel: "স্মৃতি",
    attentionLabel: "মনোযোগ",
    overallLabel: "সামগ্ৰিক",
    sessionsCompleted: "সম্পূৰ্ণ",
    moreGamesNeeded: "অধিক খেলৰ প্ৰয়োজন",
    recommendedNext: "পৰৱৰ্তী বাবে পৰামৰ্শিত",
    playRecommendedGame: "পৰামৰ্শিত খেল খেলক",
    confidence: "বিশ্বাসযোগ্যতা",
    howToReadThis: "ইয়াক কেনেকৈ বুজিব",
    chartExplainerText: "ওখ ৰেখাই সম্পূৰ্ণ কৰা খেলত ভাল নম্বৰ সূচায়।",
    chartStartsFirst: "প্ৰথম খেল শেষ কৰাৰ পিছত আপোনাৰ চাৰ্ট আৰম্ভ হ’ব।",
    aiDecisionHistory: "AI সিদ্ধান্তৰ ইতিহাস",
    whatChangedTitle: "প্ৰতিটো খেলৰ পিছত কি সলনি হ’ল",
    patientProgressChangesSuffix: "ৰ অগ্ৰগতি পৰিবৰ্তন",
    whatChangedSubtitle: "এডাপ্টিভ মডেলে ব্যৱহাৰ কৰা নম্বৰ, স্তৰ আৰু কাৰণ চাওক।",
    gameScore: "খেল নম্বৰ",
    levelChange: "স্তৰ সলনি",
    modelConfidence: "মডেলৰ বিশ্বাসযোগ্যতা",
    whyReason: "কাৰণ:",
    recently: "শেহতীয়াকৈ",
    noDecisionsYet: "এতিয়ালৈকে কোনো AI সিদ্ধান্ত নাই",
    completeGamePrompt: "Neurovia-এ স্তৰ কিয় একে ৰাখে বা সলনি কৰে চাবলৈ খেল শেষ কৰক।",
    careOverview: "যত্নৰ সাৰাংশ",
    caregiverChooseArea: "পৰ্যালোচনাৰ বাবে এটা অংশ বাছক",
    caregiverFocusView: "এটা সময়ত এটা অংশ চাওক।",
    patientInsights: "ৰোগীৰ তথ্য",
    reviewProgress: "অগ্ৰগতি পুনৰীক্ষণ কৰক",
    carePlan: "যত্ন পৰিকল্পনা",
    reviewReminders: "সোঁৱৰাই দিয়া চাওক",
    upcomingTasks: "আগন্তুক কাম",
    careNotifications: "যত্ন জাননী",
    emergencyAlert: "জৰুৰীকালীন সতৰ্কতা",
    noCompletedActivities: "এতিয়ালৈকে কোনো সম্পূৰ্ণ কাম নাই।",
    clinicalWorkspace: "ক্লিনিকেল কৰ্মক্ষেত্ৰ",
    completeDoctorProfile: "চিকিৎসক প্ৰফাইল সম্পূৰ্ণ কৰক",
    doctorProfileHelp: "ৰোগীক সংযোগ কৰাৰ আগতে পঞ্জীয়ন তথ্য দিয়ক।",
    doctorCodeLabel: "চিকিৎসক কোড",
    doctorCodeShareHelp: "কেৱল বিশ্বাসযোগ্য যত্ন লোৱা লোকক দিয়ক",
    identityVerified: "পৰিচয় পৰীক্ষিত",
    clinicalRiskReview: "ক্লিনিকেল বিপদ পুনৰীক্ষণ",
    patientTrajectorySuffix: "ৰ অগ্ৰগতি",
    shareCaregiverOnly: "কেৱল বিশ্বাসযোগ্য যত্ন লোৱা ব্যক্তিৰ সৈতে শ্বেয়াৰ কৰক।",
    taskAccuracy: "কাৰ্য্যৰ নিখুঁততা",
    memory: "স্মৃতি",
    attention: "মনোযোগ"
  },
  bn: {
    clinicallyInformedStaging: "ক্লিনিকালভাবে অবহিত AI স্টেজিং",
    cognitiveRiskProgression: "জ্ঞানীয় ঝুঁকি অগ্রগতি ট্র্যাকিং",
    patientProgressionSuffix: "-এর জ্ঞানীয় ঝুঁকি অগ্রগতি",
    clinicalRiskIntro: "OASIS-2 ডিমেনশিয়া বেঞ্চমার্ক এবং CDR স্টেজিং অনুরূপ মানের ওপর ভিত্তি করে AI-চালিত ঝুঁকি মূল্যায়ন।",
    clinicalRiskEmptyIntro: "ক্লিনিকাল ডিমেনশিয়া স্টেজিং বেঞ্চমার্কের (OASIS-2 ও CDR স্কেল) ওপর ভিত্তি করে দীর্ঘমেয়াদী জ্ঞানীয় ঝুঁকি ট্র্যাকিং।",
    baselineProgressTitle: "প্রাথমিক মূল্যায়ন প্রক্রিয়াধীন",
    baselineProgressDesc: "সাপ্তাহিক ও মাসিক ট্র্যাকিং শুরু করতে স্মৃতি খেলা খেলুন। AI মডেল উন্নতি, স্থিরতা বা অবনতির গতিপথ শনাক্ত করবে।",
    clinicalSafetyNotice: "ক্লিনিকাল কাঠামো ও নিরাপত্তা বিজ্ঞপ্তি:",
    monthlyTimeline: "মাসিক সময়রেখা",
    weeklyTimeline: "সাপ্তাহিক সময়রেখা",
    aiRiskScore: "AI ঝুঁকি স্কোর",
    lowerRiskScoreHint: "কম স্কোর = কম জ্ঞানীয় ঝুঁকি",
    memoryRetention: "স্মৃতি ধারণ ক্ষমতা",
    recallRecognitionHint: "স্মরণ ও শনাক্তকরণ কাজ",
    attentionExecutive: "মনোযোগ ও কর্মদক্ষতা",
    speedVisualHint: "গতি ও চাক্ষুষ ক্রমবিন্যাস",
    performanceStability: "কার্যক্ষমতার স্থিরতা",
    lowFatigueHint: "ক্লান্তির কম ওঠানামা",
    periodMilestonesTitle: "পর্যায়ভিত্তিক ঝুঁকির মাইলফলক",
    periodMilestonesDesc: "কালানুক্রমিক জ্ঞানীয় ঝুঁকি শ্রেণীবিন্যাস। ক্লিনিকাল বিবরণ দেখতে যেকোনো মাইলফলকে ক্লিক করুন।",
    riskReductionSinceBaseline: "পয়েন্ট ঝুঁকি হ্রাস (বেসলাইন থেকে)",
    riskIncreaseSinceBaseline: "পয়েন্ট ঝুঁকি বৃদ্ধি (বেসলাইন থেকে)",
    taskScore: "কাজের স্কোর",
    riskScore: "ঝুঁকি স্কোর",
    sessions: "সেশন",
    initialBaselineRecorded: "প্রাথমিক বেসলাইন রেকর্ড করা হয়েছে",
    initialBaselineNote: "দৈনিক এবং সাপ্তাহিক অনুশীলন অব্যাহত রাখলে, Neurovia পর্যায়ক্রমিক তুলনা ট্র্যাক করবে।",
    longitudinalTimelineTitle: "দীর্ঘমেয়াদী ঝুঁকি ও নির্ভুলতা সময়রেখা",
    longitudinalTimelineDesc: "ঝুঁকি স্কোর এবং সময়ের সাথে সাথে কাজের নির্ভুলতার তুলনা।",
    riskScoreLegend: "ঝুঁকি স্কোর (০-১০০)",
    taskAccuracyLegend: "কাজের নির্ভুলতা (০-১০০)",
    lowRiskZoneLegend: "কম ঝুঁকি (≤২৮)",
    lowRiskThreshold: "কম ঝুঁকির সীমা",
    moderateMciThreshold: "মাঝারি / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকাল স্টেজিং কাঠামো (OASIS-2 ও CDR স্কেল অনুরূপ)",
    clinicalFrameworkDesc: "কীভাবে Neurovia দীর্ঘমেয়াদী কার্যপদ্ধতিকে ক্লিনিকাল ঝুঁকির অনুমানে রূপান্তর করে:",
    cdr0Title: "CDR 0 অনুরূপ (স্কোর ৮০–১০০)",
    cdr0Desc: "উচ্চ স্মৃতিশক্তি ও স্থিতিশীলতার সাথে স্বাভাবিক সম্পৃক্ততা। ন্যূনতম ঝুঁকি প্যাটার্ন।",
    cdr05Title: "CDR 0.5 MCI প্যাটার্ন (স্কোর ৫৮–৭৯)",
    cdr05Desc: "মৃদু জ্ঞানীয় দুর্বলতার অনুরূপ যা সূক্ষ্ম স্মৃতি বিলম্ব বা প্রতিক্রিয়া বিলম্ব দেখায়।",
    cdr1Title: "CDR 1+ ঘাটতি অনুরূপ (স্কোর < ৫৮)",
    cdr1Desc: "উভয় ক্ষেত্রে বর্ধিত কার্যকরী চ্যালেঞ্জ, যার জন্য পরিচর্যাকারীর নিবিড় সহায়তা প্রয়োজন।",
    cognitiveAiTitle: "জ্ঞানীয় AI",
    yourLongitudinalProgress: "আপনার দীর্ঘমেয়াদী অগ্রগতি",
    patientLongitudinalProgressSuffix: "-এর দীর্ঘমেয়াদী অগ্রগতি",
    cognitiveAiSubtitle: "সময়ের সাথে সাথে খেলার পারফরম্যান্স। শুধুমাত্র সহায়ক ট্র্যাকিং—চিকিৎসা নির্ণয় নয়।",
    pointTrend: "পয়েন্টের প্রবণতা",
    allTime: "সব",
    days: "দিন",
    baselineLabel: "প্রাথমিক স্তর",
    latestCheckIn: "সাম্প্রতিক চেক-ইন",
    memoryGames: "স্মৃতি খেলা",
    attentionGames: "মনোযোগ খেলা",
    overallScore: "সামগ্রিক স্কোর",
    sevenDayTrend: "৭ দিনের প্রবণতা",
    memoryLabel: "স্মৃতি",
    attentionLabel: "মনোযোগ",
    overallLabel: "সামগ্রিক",
    sessionsCompleted: "সম্পন্ন",
    moreGamesNeeded: "আরও খেলা প্রয়োজন",
    recommendedNext: "পরবর্তীতে খেলার পরামর্শ",
    playRecommendedGame: "পরামর্শিত খেলা খেলুন",
    confidence: "নির্ভরযোগ্যতা",
    howToReadThis: "কীভাবে এটি পড়বেন",
    chartExplainerText: "উঁচু রেখা মানে সম্পন্ন খেলায় ভালো স্কোর।",
    chartStartsFirst: "প্রথম খেলা সম্পন্ন করার পর আপনার চার্ট শুরু হবে।",
    aiDecisionHistory: "AI সিদ্ধান্তের ইতিহাস",
    whatChangedTitle: "প্রতিটি খেলার পর কী পরিবর্তন হলো",
    patientProgressChangesSuffix: "-এর অগ্রগতি পরিবর্তন",
    whatChangedSubtitle: "অ্যাডাপ্টিভ মডেল দ্বারা ব্যবহৃত স্কোর, স্তর সমন্বয় এবং কারণ দেখুন।",
    gameScore: "খেলার স্কোর",
    levelChange: "স্তর পরিবর্তন",
    modelConfidence: "মডেলের আত্মবিশ্বাস",
    whyReason: "কারণ:",
    recently: "সম্প্রতি",
    noDecisionsYet: "এখনও কোনো AI সিদ্ধান্ত নেই",
    completeGamePrompt: "Neurovia স্তর কেন বজায় রাখে বা পরিবর্তন করে তা দেখতে একটি খেলা সম্পূর্ণ করুন।",
    careOverview: "যত্নের সারাংশ",
    caregiverChooseArea: "পর্যালোচনার জন্য একটি ক্ষেত্র বেছে নিন",
    caregiverFocusView: "একবারে একটি বিভাগ দেখুন।",
    patientInsights: "রোগীর অন্তর্দৃষ্টি",
    reviewProgress: "অগ্রগতি পর্যালোচনা করুন",
    carePlan: "যত্ন পরিকল্পনা",
    reviewReminders: "রিমাইন্ডার দেখুন",
    upcomingTasks: "আসন্ন কাজ",
    careNotifications: "যত্ন বিজ্ঞপ্তি",
    emergencyAlert: "জরুরি সতর্কতা",
    noCompletedActivities: "এখনও কোনো সম্পন্ন কার্যকলাপ নেই।",
    clinicalWorkspace: "ক্লিনিকাল ওয়ার্কস্পেস",
    completeDoctorProfile: "ডাক্তার প্রোফাইল সম্পূর্ণ করুন",
    doctorProfileHelp: "রোগী যুক্ত করার আগে আপনার নিবন্ধনের বিবরণ যোগ করুন।",
    doctorCodeLabel: "ডাক্তার সংযোগ কোড",
    doctorCodeShareHelp: "শুধুমাত্র রোগীর পরিচর্যাকারীর সাথে শেয়ার করুন",
    identityVerified: "পরিচয় যাচাইকৃত",
    clinicalRiskReview: "ক্লিনিকাল ঝুঁকি পর্যালোচনা",
    patientTrajectorySuffix: "-এর অগ্রগতি",
    shareCaregiverOnly: "শুধুমাত্র আপনার বিশ্বস্ত পরিচর্যাকারীর সাথে শেয়ার করুন।",
    taskAccuracy: "কাজের নির্ভুলতা",
    memory: "স্মৃতি",
    attention: "মনোযোগ"
  },
  kha: {
    clinicallyInformedStaging: "AI Staging ba la ai jingmut da ki doktor",
    cognitiveRiskProgression: "Tracking jingma ka jingmut",
    patientProgressionSuffix: "ka jingma ka jingmut",
    clinicalRiskIntro: "Ka jingbuh jingma da ka AI katkum ki nongrim OASIS-2 bad CDR scale.",
    clinicalRiskEmptyIntro: "Longitudinal cognitive risk tracking katkum ka OASIS-2 bad CDR scale.",
    baselineProgressTitle: "Dang pynlong baseline assessment",
    baselineProgressDesc: "Lehkai ki game ban sdang tracking. Ka AI kan peit la ka nang bha, sah kumjuh, ne hiar.",
    clinicalSafetyNotice: "Ka jingtip sumar bad jingshngain:",
    monthlyTimeline: "Jingïaid man ka bnai",
    weeklyTimeline: "Jingïaid man ka taiew",
    aiRiskScore: "AI Risk Score",
    lowerRiskScoreHint: "Kham duna score = kham duna jingma",
    memoryRetention: "Ka jingsan ka jingkynmaw",
    recallRecognitionHint: "Ki kam kynmaw bad ithuh",
    attentionExecutive: "Jingphikir bad jingleh",
    speedVisualHint: "Jingkloi bad jingpeit ryntih",
    performanceStability: "Jingneh ka jingtrei",
    lowFatigueHint: "Duna ka jingthait",
    periodMilestonesTitle: "Ki dak jingma katkum ki por",
    periodMilestonesDesc: "Ki jingbuh jingma katkum ka por. Kynriah ha kino kino ki dak ban peit bniah.",
    riskReductionSinceBaseline: "point la duna ka jingma na ka baseline",
    riskIncreaseSinceBaseline: "point la kiew ka jingma na ka baseline",
    taskScore: "Score jingtrei",
    riskScore: "Risk score",
    sessions: "Ki session",
    initialBaselineRecorded: "La pynrung ïa ka baseline ba nyngkong",
    initialBaselineNote: "Haba phi nang lehkai man ka sngi, Neurovia kan pynïasoh ïa ki jingïaid katkum ki bnai.",
    longitudinalTimelineTitle: "Ka jingïaid ka jingma bad ka jingshisha ha ka por",
    longitudinalTimelineDesc: "Ka risk score haba pynïasoh bad ka jingtrei ha ki por.",
    riskScoreLegend: "Risk Score (0-100)",
    taskAccuracyLegend: "Task Accuracy (0-100)",
    lowRiskZoneLegend: "Duna jingma (≤28)",
    lowRiskThreshold: "Low Risk Threshold",
    moderateMciThreshold: "Moderate / MCI Threshold",
    clinicalFrameworkTitle: "Ka rukom buh jingma katkum ka OASIS-2 bad CDR Scale",
    clinicalFrameworkDesc: "Kumno Neurovia ka pynkylla ïa ki jingïalehkai sha ki jingbuh jingma:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Ka jingïalehkai kaba bha bad jingkynmaw kaba skhem. Duna jingma.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Khyndiat ka jingthut ha ka jingkynmaw ne por jubab.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Jingeh ha ki kam, donkam ka jingïarap kaba kham jan na u nongsumar.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Ka jingkiew ka jingmut jong phi",
    patientLongitudinalProgressSuffix: "ka jingkiew ka jingmut",
    cognitiveAiSubtitle: "Ka jingtrei ha ki game. Ka long tang ban ïarap—kam dei medical diagnosis.",
    pointTrend: "point trend",
    allTime: "Baroh",
    days: "sngi",
    baselineLabel: "Baseline",
    latestCheckIn: "Check-in ba dang shen",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Score baroh",
    sevenDayTrend: "7-sngi trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Baroh",
    sessionsCompleted: "la dep",
    moreGamesNeeded: "Donkam kham bun ki game",
    recommendedNext: "Ba la ai jingmut ban lehkai",
    playRecommendedGame: "Lehkai ïa ka game ba la ai jingmut",
    confidence: "confidence",
    howToReadThis: "Kumno ban pule ïa kane",
    chartExplainerText: "Ki line ba kiew ki mut score ba kham bha ha ki game.",
    chartStartsFirst: "Ka chart jong phi kan sdang hadien ka game ba nyngkong.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "Kaei kaba kylla hadien man ka game",
    patientProgressChangesSuffix: "ki jingkylla ha ka jingkiew",
    whatChangedSubtitle: "Peit score, jingpynkylla level bad daw ba pyndonkam da ka model.",
    gameScore: "Game score",
    levelChange: "Jingkylla level",
    modelConfidence: "Model confidence",
    whyReason: "Daw:",
    recently: "Dang shen",
    noDecisionsYet: "Ym pat don rai AI",
    completeGamePrompt: "Pyndep kawei ka game ban iohi balei Neurovia ka neh, kiew ne hiar level.",
    careOverview: "Ka jingpeit sumar",
    caregiverChooseArea: "Jied ka jaka ban peit",
    caregiverFocusView: "Plie tang kawei ka view.",
    patientInsights: "Jingtip nongpang",
    reviewProgress: "Peit biang ka jingkiew",
    carePlan: "Plan sumar",
    reviewReminders: "Peit ki jingpynkynmaw",
    upcomingTasks: "ki kam ban wan",
    careNotifications: "Ki jingpyntip sumar",
    emergencyAlert: "Jingmaham emergency",
    noCompletedActivities: "Ym pat don kam ba la dep.",
    clinicalWorkspace: "Jaka treikam doktor",
    completeDoctorProfile: "Pyndep doctor profile",
    doctorProfileHelp: "Pynrung registration shwa ban pynïasoh nongpang.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Sam tang bad nongsumar ba shaniah",
    identityVerified: "La pynshisha identity",
    clinicalRiskReview: "Clinical Risk Review",
    patientTrajectorySuffix: "ka trajectory",
    shareCaregiverOnly: "Sam tang bad u nongsumar ba phi shaniah.",
    taskAccuracy: "Task Accuracy",
    memory: "Memory",
    attention: "Attention"
  },
  mni: {
    clinicallyInformedStaging: "ক্লিনিকেল ওইনা AI স্তেজিং",
    cognitiveRiskProgression: "কগনিটিভ রিস্ক খোংচৎ ত্রেকিং",
    patientProgressionSuffix: "গী কগনিটিভ রিস্ক খোংচৎ",
    clinicalRiskIntro: "OASIS-2 অমসুং CDR স্তেজ এনালগশিংগী মতুং ইন্না AI-না কগনিটিভ রিস্ক খায়দোকপা।",
    clinicalRiskEmptyIntro: "OASIS-2 অমসুং CDR স্কেলগী মতুং ইন্না কগনিটিভ রিস্ক ত্রেক তৌবা।",
    baselineProgressTitle: "বেসলাইন এসেসমেন্ত চত্থরি",
    baselineProgressDesc: "চয়োল অমসুং থাগী ত্রেকিং হৌনবা গেম শানবিয়ু। AI মোদেলনা ফগৎপা, লেপ্পা নত্রগা হন্থবগী ট্রেন্দ য়েংগনি।",
    clinicalSafetyNotice: "ক্লিনিকেল সেফ্তি নোতিস:",
    monthlyTimeline: "থাগী তাইমলাইন",
    weeklyTimeline: "চয়োলগী তাইমলাইন",
    aiRiskScore: "AI রিস্ক স্কোর",
    lowerRiskScoreHint: "স্কোর হন্থবা = রিস্ক হন্থবা",
    memoryRetention: "নীংশিংবা ঙম্বা",
    recallRecognitionHint: "নীংশিংবা অমসুং শকখঙবগী থবক",
    attentionExecutive: "মিৎয়েং অমসুং থবক তৌবা",
    speedVisualHint: "য়াংবা অমসুং উবগী মথং",
    performanceStability: "পারফোরমেন্স লেপ্পা",
    lowFatigueHint: "থবক্তা শোন্থদবা",
    periodMilestonesTitle: "মতমগী মতুং ইন্না রিস্ক মাইলেস্তোন",
    periodMilestonesDesc: "মতমগী মতুং ইন্না রিস্ক ক্লাসিফিকেসন। অকুপ্পা য়েংনবা তেপ তৌবিয়ু।",
    riskReductionSinceBaseline: "পয়েন্ত রিস্ক হন্থরে",
    riskIncreaseSinceBaseline: "পয়েন্ত রিস্ক হেনগৎলে",
    taskScore: "থবক স্কোর",
    riskScore: "রিস্ক স্কোর",
    sessions: "সেসন",
    initialBaselineRecorded: "অহানবা বেসলাইন রেকোর্দ তৌরে",
    initialBaselineNote: "নহাক্না নুমিৎ খুদিংগী অমসুং চয়োলগী এক্সরসাইজ তৌরকপগা লোয়ননা, Neurovia-না মসি ত্রেক তৌগনি।",
    longitudinalTimelineTitle: "রিস্ক অমসুং এক্যুরেসিগী তাইমলাইন",
    longitudinalTimelineDesc: "রিস্ক স্কোর অমসুং মতমগী মতুং ইন্না থবক তৌবগী চাংদম্নবা।",
    riskScoreLegend: "রিস্ক স্কোর (০-১০০)",
    taskAccuracyLegend: "থবক এক্যুরেসি (০-১০০)",
    lowRiskZoneLegend: "অচম্বা রিস্ক (≤২৮)",
    lowRiskThreshold: "অচম্বা রিস্ককী সীমা",
    moderateMciThreshold: "ময়ায় ওইবা / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকেল স্তেজিং ফ্রেমৱার্ক (OASIS-2 অমসুং CDR স্কেল)",
    clinicalFrameworkDesc: "Neurovia-না করম্না খোংচৎ অসিদগী রিস্ক এসেসমেন্ত তৌবগে:",
    cdr0Title: "CDR 0 এনালগ (স্কোর ৮০–১০০)",
    cdr0Desc: "নীংশিংবা অমসুং লেপ্পা পারফোরমেন্সগা লোয়ননা নোর্মােল এক্তিবিতি।",
    cdr05Title: "CDR 0.5 MCI পেতর্ন (স্কোর ৫৮–৭৯)",
    cdr05Desc: "তপ্না খঙবগী অৱাবা, নীংশিংবদা অমসুং পাউখুম পীবদা মতম খরা চঙবা।",
    cdr1Title: "CDR 1+ দেফিসিত এনালগ (স্কোর < ৫৮)",
    cdr1Desc: "থবক্তা খুদোংচাদবা হেনগৎলকপা, কেয়রগিভরগী মতেং হেন্না দরকার ওইবা।",
    cognitiveAiTitle: "কগনিটিভ AI",
    yourLongitudinalProgress: "নহাক্কী খোংচৎ",
    patientLongitudinalProgressSuffix: "গী খোংচৎ",
    cognitiveAiSubtitle: "গেম পারফোরমেন্স। মতেং পাংবা ত্রেকিংখক্তনি—দোক্তরগী দাইগ্নোসিস নত্তে।",
    pointTrend: "পয়েন্ত ট্রেন্দ",
    allTime: "পুম্নমক",
    days: "নুমিৎ",
    baselineLabel: "বেসলাইন",
    latestCheckIn: "নৌবা চেক-ইন",
    memoryGames: "মেমোরি গেম",
    attentionGames: "মিৎয়েং গেম",
    overallScore: "অপুন্বা স্কোর",
    sevenDayTrend: "নুমিৎ ৭গী ট্রেন্দ",
    memoryLabel: "মেমোরি",
    attentionLabel: "মিৎয়েং",
    overallLabel: "অপুন্বা",
    sessionsCompleted: "লোইরে",
    moreGamesNeeded: "গেম হেন্না দরকার লেই",
    recommendedNext: "মথং শাননবা খল্লবা",
    playRecommendedGame: "খল্লবা গেম শানবিয়ু",
    confidence: "কনফিডেন্স",
    howToReadThis: "মসি করম্না পাবগে",
    chartExplainerText: "ৱাংবা লাইননা গেমশিংদা ফবা স্কোর উৎলি।",
    chartStartsFirst: "অহানবা গেম লোইরবদা চার্ত হৌগনি।",
    aiDecisionHistory: "AI ৱারেপ ইতিহাস",
    whatChangedTitle: "গেম খুদিংগী মতুংদা করি হোংলিবগে",
    patientProgressChangesSuffix: "গী হোংলকপশিং",
    whatChangedSubtitle: "স্কোর, লেভেল হোংবা অমসুং মোদেলগী মরম য়েংবিয়ু।",
    gameScore: "গেম স্কোর",
    levelChange: "লেভেল হোংবা",
    modelConfidence: "মোদেল কনফিডেন্স",
    whyReason: "মরম:",
    recently: "হন্দক্তা",
    noDecisionsYet: "AI ৱারেপ লৈত্রি",
    completeGamePrompt: "Neurovia-না লেভেল কদোমদা থম্বগে খঙনবা গেম অমা লোইশিনবিয়ু।",
    careOverview: "কেয়র ওভরভিউ",
    caregiverChooseArea: "য়েংনবা মফম অমা খল্লু",
    caregiverFocusView: "মতম অমদা মফম অমা হাংদোকউ।",
    patientInsights: "পেসেন্ত ইনসাইত",
    reviewProgress: "খোংচৎ অমুক য়েংবা",
    carePlan: "কেয়র প্লান",
    reviewReminders: "রিমাইন্দর য়েংবা",
    upcomingTasks: "লাক্কদবা থবক",
    careNotifications: "কেয়র নোতিফিকেসন",
    emergencyAlert: "ইমর্জেন্সি এলার্ত",
    noCompletedActivities: "হৌজিক ফাওবা লোইরবা থবক লৈতে।",
    clinicalWorkspace: "ক্লিনিকেল ৱার্কস্পেস",
    completeDoctorProfile: "দোক্তর প্রোফাইল শেম্বা",
    doctorProfileHelp: "পেসেন্তগা লিংক তৌদ্রিঙৈদা রেজিস্ত্রেসন ঈপাউ হাপচিল্লু।",
    doctorCodeLabel: "দোক্তর কোদ",
    doctorCodeShareHelp: "থাজবা কেয়রগিভরদখক্তা পীরো",
    identityVerified: "শকখঙলে",
    clinicalRiskReview: "ক্লিনিকেল রিস্ক য়েংবা",
    patientTrajectorySuffix: "গী খোংচৎ",
    shareCaregiverOnly: "নহাক্না থাজবা কেয়রগিভরগা খক্তা শেয়র তৌবিয়ু।",
    taskAccuracy: "থবক এক্যুরেসি",
    memory: "মেমোরি",
    attention: "মিৎয়েং"
  },
  nag: {
    clinicallyInformedStaging: "Clinically informed AI staging",
    cognitiveRiskProgression: "Cognitive-risk progress tracking",
    patientProgressionSuffix: "laga cognitive risk progress",
    clinicalRiskIntro: "OASIS-2 dementia benchmark aru CDR scale hisab AI risk classification.",
    clinicalRiskEmptyIntro: "OASIS-2 aru CDR scale laga benchmark hisab longitudinal risk tracking.",
    baselineProgressTitle: "Baseline assessment choli ase",
    baselineProgressDesc: "Hafta aru month laga tracking start koribole game khelibi. AI model trajectory check koribo.",
    clinicalSafetyNotice: "Clinical safety notice:",
    monthlyTimeline: "Monthly timeline",
    weeklyTimeline: "Weekly timeline",
    aiRiskScore: "AI risk score",
    lowerRiskScoreHint: "Kom score = kom cognitive risk",
    memoryRetention: "Memory retention",
    recallRecognitionHint: "Yaad kora aru sinishe task",
    attentionExecutive: "Attention aru executive",
    speedVisualHint: "Speed aru visual sequencing",
    performanceStability: "Performance stability",
    lowFatigueHint: "Kom fatigue variance",
    periodMilestonesTitle: "Time hisab risk milestone",
    periodMilestonesDesc: "Chronological cognitive-risk classification. Details sabole milestone te click koribi.",
    riskReductionSinceBaseline: "pt risk drop baseline pora",
    riskIncreaseSinceBaseline: "pt risk bishi hoise baseline pora",
    taskScore: "Task score",
    riskScore: "Risk score",
    sessions: "Session khan",
    initialBaselineRecorded: "Prothom baseline record hoise",
    initialBaselineNote: "Daily aru weekly exercise korile Neurovia multi-period comparison track koribo.",
    longitudinalTimelineTitle: "Longitudinal risk aru accuracy timeline",
    longitudinalTimelineDesc: "Risk score aru task performance time hisab compare kora ase.",
    riskScoreLegend: "Risk score (0-100)",
    taskAccuracyLegend: "Task accuracy (0-100)",
    lowRiskZoneLegend: "Kom risk (≤28)",
    lowRiskThreshold: "Low risk threshold",
    moderateMciThreshold: "Moderate / MCI threshold",
    clinicalFrameworkTitle: "Clinical staging framework (OASIS-2 aru CDR scale)",
    clinicalFrameworkDesc: "Neurovia kineka long-term game interactions pora clinical risk hisab kore:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Normal performance, high recall aru executive stability. Minimal risk pattern.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Mild cognitive impairment analog, olop memory delay nohoile response late.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Functional challenge bishi, caregiver laga close support lage.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Apuni laga progress",
    patientLongitudinalProgressSuffix: "laga progress",
    cognitiveAiSubtitle: "Game performance time hisab. Supportive tracking he—medical diagnosis nohoi.",
    pointTrend: "point trend",
    allTime: "Sob",
    days: "din",
    baselineLabel: "Baseline",
    latestCheckIn: "Notun check-in",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Overall score",
    sevenDayTrend: "7-day trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Overall",
    sessionsCompleted: "complete hoise",
    moreGamesNeeded: "Aru game khelibole lage",
    recommendedNext: "Next khelibole advice",
    playRecommendedGame: "Recommended game khelibi",
    confidence: "confidence",
    howToReadThis: "Kineka porhibo",
    chartExplainerText: "Upor line matlab bhal score. Line khan compare koribi.",
    chartStartsFirst: "Prothom game complete hole chart start hobo.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "Game pichete ki change hoise",
    patientProgressChangesSuffix: "laga progress changes",
    whatChangedSubtitle: "Score, level adjustment aru model laga reason sabi.",
    gameScore: "Game score",
    levelChange: "Level change",
    modelConfidence: "Model confidence",
    whyReason: "Karon:",
    recently: "Recently",
    noDecisionsYet: "Etiya AI decision nai",
    completeGamePrompt: "Game complete korile bujhibo Neurovia kiyo level change kore.",
    careOverview: "Care overview",
    caregiverChooseArea: "Review koribole area choose koribi",
    caregiverFocusView: "Ekbar te ekta view khulibi.",
    patientInsights: "Patient insights",
    reviewProgress: "Progress review koribi",
    carePlan: "Care plan",
    reviewReminders: "Reminder review koribi",
    upcomingTasks: "ahibole thaka kaam",
    careNotifications: "Care notification",
    emergencyAlert: "Emergency alert",
    noCompletedActivities: "Etiya activity complete nai.",
    clinicalWorkspace: "Clinical workspace",
    completeDoctorProfile: "Doctor profile complete koribi",
    doctorProfileHelp: "Patient connect kora age registration detail add koribi.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Patient laga trusted caregiver logot he share koribi",
    identityVerified: "Identity verified",
    clinicalRiskReview: "Clinical risk review",
    patientTrajectorySuffix: "laga trajectory",
    shareCaregiverOnly: "Apuni bhal paya caregiver logot he share koribi.",
    taskAccuracy: "Task accuracy",
    memory: "Memory",
    attention: "Attention"
  },
  ta: {
    clinicallyInformedStaging: "மருத்துவ தகவலறிந்த AI நிலைப்படுத்தல்",
    cognitiveRiskProgression: "அறிவாற்றல் அபாய முன்னேற்றக் கண்காணிப்பு",
    patientProgressionSuffix: "இன் அறிவாற்றல் அபாய முன்னேற்றம்",
    clinicalRiskIntro: "OASIS-2 மற்றும் CDR அளவுகோல்களை அடிப்படையாகக் கொண்ட AI இடைவெளி அபாய வகைப்பாடு.",
    clinicalRiskEmptyIntro: "மருத்துவ டிமென்ஷியா நிலை அளவுகோல்களை (OASIS-2 & CDR) அடிப்படையாகக் கொண்ட நீண்டகால அபாயக் கண்காணிப்பு.",
    baselineProgressTitle: "அடிப்படை மதிப்பீடு நடைபெறுகிறது",
    baselineProgressDesc: "வாராந்திர மற்றும் மாதாந்திர கண்காணிப்பைத் தொடங்க அறிவாற்றல் விளையாட்டுகளை விளையாடுங்கள்.",
    clinicalSafetyNotice: "மருத்துவ பாதுகாப்பு அறிவிப்பு:",
    monthlyTimeline: "மாதாந்திர காலவரிசை",
    weeklyTimeline: "வாராந்திர காலவரிசை",
    aiRiskScore: "AI அபாய மதிப்பெண்",
    lowerRiskScoreHint: "குறைந்த மதிப்பெண் = குறைந்த அறிவாற்றல் அபாயம்",
    memoryRetention: "நினைவாற்றல் தக்கவைப்பு",
    recallRecognitionHint: "நினைவுகூரல் & அடையாளம் காணும் பணிகள்",
    attentionExecutive: "கவனம் & செயல்பாடு",
    speedVisualHint: "வேகம் & காட்சி வரிசைப்படுத்தல்",
    performanceStability: "செயல்திறன் நிலைத்தன்மை",
    lowFatigueHint: "குறைந்த சோர்வு மாறுபாடு",
    periodMilestonesTitle: "காலவாரியான அபாய மைல்கற்கள்",
    periodMilestonesDesc: "காலவரிசைப்படியான அறிவாற்றல் அபாய வகைப்பாடுகள். விவரங்களுக்கு எந்த மைல்கல்லையும் கிளிக் செய்யவும்.",
    riskReductionSinceBaseline: "அடிப்படையிலிருந்து புள்ளி அபாயக் குறைப்பு",
    riskIncreaseSinceBaseline: "அடிப்படையிலிருந்து புள்ளி அபாய அதிகரிப்பு",
    taskScore: "பணி மதிப்பெண்",
    riskScore: "அபாய மதிப்பெண்",
    sessions: "அமர்வுகள்",
    initialBaselineRecorded: "ஆரம்ப அடிப்படை நிலை பதிவு செய்யப்பட்டது",
    initialBaselineNote: "தினசரி மற்றும் வாராந்திரப் பயிற்சிகளைத் தொடரும்போது, Neurovia பல கால ஒப்பீடுகளைக் கண்காணிக்கும்.",
    longitudinalTimelineTitle: "நீண்டகால அபாயம் & துல்லிய காலவரிசை",
    longitudinalTimelineDesc: "காலப்போக்கில் பணி செயல்திறனுடன் ஒப்பிடப்பட்ட அபாய மதிப்பெண் (குறைவது பாதுகாப்பானது).",
    riskScoreLegend: "அபாய மதிப்பெண் (0-100)",
    taskAccuracyLegend: "பணி துல்லியம் (0-100)",
    lowRiskZoneLegend: "குறைந்த அபாயம் (≤28)",
    lowRiskThreshold: "குறைந்த அபாய வரம்பு",
    moderateMciThreshold: "மிதமான / MCI வரம்பு",
    clinicalFrameworkTitle: "மருத்துவ நிலைப்படுத்தல் கட்டமைப்பு (OASIS-2 & CDR)",
    clinicalFrameworkDesc: "நீண்டகால செயல்பாடுகளை Neurovia எவ்வாறு மருத்துவ அபாய மதிப்பீடுகளாக மாற்றுகிறது:",
    cdr0Title: "CDR 0 ஒப்புமை (மதிப்பெண் 80–100)",
    cdr0Desc: "சீரான நினைவுகூரல் மற்றும் செயல்பாட்டு நிலைத்தன்மை. குறைந்தபட்ச அபாய முறை.",
    cdr05Title: "CDR 0.5 MCI முறை (மதிப்பெண் 58–79)",
    cdr05Desc: "சிறிய நினைவாற்றல் தாமதம் காட்டும் மிதமான அறிவாற்றல் அபாய ஒப்புமை.",
    cdr1Title: "CDR 1+ குறைபாடு ஒப்புமை (மதிப்பெண் < 58)",
    cdr1Desc: "இரு பிரிவுகளிலும் உயர்ந்த சவால்; கூடுதல் பராமரிப்பாளர் ஆதரவு தேவை.",
    cognitiveAiTitle: "அறிவாற்றல் AI",
    yourLongitudinalProgress: "உங்கள் நீண்டகால முன்னேற்றம்",
    patientLongitudinalProgressSuffix: "இன் நீண்டகால முன்னேற்றம்",
    cognitiveAiSubtitle: "காலப்போக்கில் விளையாட்டு செயல்திறன். ஆதரவு கண்காணிப்பு மட்டுமே—நோயறிதல் அல்ல.",
    pointTrend: "புள்ளி போக்கு",
    allTime: "அனைத்தும்",
    days: "நாட்கள்",
    baselineLabel: "அடிப்படை",
    latestCheckIn: "சமீபத்திய சரிபார்ப்பு",
    memoryGames: "நினைவாற்றல் விளையாட்டுகள்",
    attentionGames: "கவன விளையாட்டுகள்",
    overallScore: "ஒட்டுமொத்த மதிப்பெண்",
    sevenDayTrend: "7-நாள் போக்கு",
    memoryLabel: "நினைவாற்றல்",
    attentionLabel: "கவனம்",
    overallLabel: "ஒட்டுமொத்தம்",
    sessionsCompleted: "முடிந்தவை",
    moreGamesNeeded: "மேலும் விளையாட்டுகள் தேவை",
    recommendedNext: "அடுத்த பரிந்துரை",
    playRecommendedGame: "பரிந்துரைக்கப்பட்ட விளையாட்டை விளையாடு",
    confidence: "நம்பகத்தன்மை",
    howToReadThis: "இதைப் படிப்பது எப்படி",
    chartExplainerText: "உயர்ந்த கோடுகள் சிறந்த மதிப்பெண்களைக் குறிக்கின்றன. எந்தப் பயிற்சி மேம்படுகிறது என்பதைப் பார்க்க வண்ணக் கோடுகளை ஒப்பிடுங்கள்.",
    chartStartsFirst: "முதல் விளையாட்டை முடித்த பிறகு உங்கள் வரைபடம் தொடங்கும்.",
    aiDecisionHistory: "AI முடிவு வரலாறு",
    whatChangedTitle: "ஒவ்வொரு விளையாட்டுக்குப் பிறகும் மாறியவை",
    patientProgressChangesSuffix: "இன் முன்னேற்ற மாற்றங்கள்",
    whatChangedSubtitle: "தகவமைப்பு மாதிரி பயன்படுத்திய மதிப்பெண், நிலை மாற்றம் மற்றும் காரணத்தைப் பாருங்கள்.",
    gameScore: "விளையாட்டு மதிப்பெண்",
    levelChange: "நிலை மாற்றம்",
    modelConfidence: "மாதிரி நம்பகத்தன்மை",
    whyReason: "காரணம்:",
    recently: "சமீபத்தில்",
    noDecisionsYet: "இன்னும் AI முடிவுகள் இல்லை",
    completeGamePrompt: "Neurovia ஏன் நிலையை மாற்றுகிறது என்பதை அறிய ஒரு விளையாட்டை முடிக்கவும்.",
    careOverview: "பராமரிப்பு சுருக்கம்",
    caregiverChooseArea: "மதிப்பாய்வு செய்ய ஒரு பகுதியைத் தேர்ந்தெடுக்கவும்",
    caregiverFocusView: "ஒரு நேரத்தில் ஒரு கவனப் பார்வையைத் திறக்கவும்.",
    patientInsights: "நோயாளி நுண்ணறிவுகள்",
    reviewProgress: "முன்னேற்றத்தை மதிப்பாய்வு செய்",
    carePlan: "பராமரிப்பு திட்டம்",
    reviewReminders: "நினைவூட்டல்களை மதிப்பாய்வு செய்",
    upcomingTasks: "வரவிருக்கும் பணிகள்",
    careNotifications: "பராமரிப்பு அறிவிப்புகள்",
    emergencyAlert: "அவசர எச்சரிக்கை",
    noCompletedActivities: "இன்னும் முடிந்த செயல்பாடுகள் இல்லை.",
    clinicalWorkspace: "மருத்துவ பணியிடம்",
    completeDoctorProfile: "உங்கள் மருத்துவர் சுயவிவரத்தை நிரப்பவும்",
    doctorProfileHelp: "நோயாளிகளை இணைக்கும் முன் பதிவு மற்றும் மருத்துவமனை விவரங்களைச் சேர்க்கவும்.",
    doctorCodeLabel: "மருத்துவர் இணைப்பு குறியீடு",
    doctorCodeShareHelp: "நோயாளியின் பராமரிப்பாளருடன் மட்டும் பகிரவும்",
    identityVerified: "அடையாளம் சரிபார்க்கப்பட்டது",
    clinicalRiskReview: "மருத்துவ அபாய மதிப்பாய்வு",
    patientTrajectorySuffix: "இன் பாதை",
    shareCaregiverOnly: "நம்பகமான பராமரிப்பாளருடன் மட்டும் பகிரவும்.",
    taskAccuracy: "பணி துல்லியம்",
    memory: "நினைவாற்றல்",
    attention: "கவனம்"
  },
  mr: {
    clinicallyInformedStaging: "वैद्यकीयदृष्ट्या माहितीपूर्ण AI टप्पे",
    cognitiveRiskProgression: "संज्ञानात्मक जोखीम प्रगती ट्रॅकिंग",
    patientProgressionSuffix: "ची संज्ञानात्मक जोखीम प्रगती",
    clinicalRiskIntro: "OASIS-2 आणि CDR मानकांवर आधारित AI अंतराळ जोखीम वर्गीकरण.",
    clinicalRiskEmptyIntro: "वैद्यकीय स्मृतिभ्रंश टप्प्यांच्या मानकांवर (OASIS-2 आणि CDR) आधारित दीर्घकालीन जोखीम ट्रॅकिंग.",
    baselineProgressTitle: "पायाभूत मूल्यमापन सुरू आहे",
    baselineProgressDesc: "साप्ताहिक आणि मासिक ट्रॅकिंग सुरू करण्यासाठी संज्ञानात्मक खेळ खेळा.",
    clinicalSafetyNotice: "वैद्यकीय सुरक्षा सूचना:",
    monthlyTimeline: "मासिक वेळापत्रक",
    weeklyTimeline: "साप्ताहिक वेळापत्रक",
    aiRiskScore: "AI जोखीम गुण",
    lowerRiskScoreHint: "कमी गुण = कमी संज्ञानात्मक जोखीम",
    memoryRetention: "स्मृती धारणा",
    recallRecognitionHint: "आठवण आणि ओळख कामे",
    attentionExecutive: "लक्ष आणि कार्यकारी कौशल्ये",
    speedVisualHint: "वेग आणि दृश्य क्रमवारी",
    performanceStability: "कामगिरी स्थिरता",
    lowFatigueHint: "थकव्यातील कमी चढ-उतार",
    periodMilestonesTitle: "कालावधीनुसार जोखीम टप्पे",
    periodMilestonesDesc: "कालक्रमानुसार संज्ञानात्मक जोखीम वर्गीकरण. तपशिलांसाठी कोणत्याही टप्प्यावर क्लिक करा.",
    riskReductionSinceBaseline: "पायाभूत पातळीपासून जोखीम घट",
    riskIncreaseSinceBaseline: "पायाभूत पातळीपासून जोखीम वाढ",
    taskScore: "कार्य गुण",
    riskScore: "जोखीम गुण",
    sessions: "सत्रे",
    initialBaselineRecorded: "प्रारंभिक पायाभूत पातळी नोंदवली गेली",
    initialBaselineNote: "तुम्ही दैनंदिन आणि साप्ताहिक सराव सुरू ठेवताच, Neurovia बहु-कालावधी तुलना ट्रॅक करेल.",
    longitudinalTimelineTitle: "दीर्घकालीन जोखीम आणि अचूकता वेळापत्रक",
    longitudinalTimelineDesc: "काळानुसार कार्य कामगिरीशी तुलना केलेले जोखीम गुण (कमी म्हणजे अधिक सुरक्षित).",
    riskScoreLegend: "जोखीम गुण (0-100)",
    taskAccuracyLegend: "कार्य अचूकता (0-100)",
    lowRiskZoneLegend: "कमी जोखीम (≤28)",
    lowRiskThreshold: "कमी जोखीम मर्यादा",
    moderateMciThreshold: "मध्यम / MCI मर्यादा",
    clinicalFrameworkTitle: "वैद्यकीय टप्पा आराखडा (OASIS-2 आणि CDR)",
    clinicalFrameworkDesc: "Neurovia दीर्घकालीन कार्यांचे वैद्यकीय जोखीम अंदाजात कसे रूपांतर करते:",
    cdr0Title: "CDR 0 समकक्ष (गुण ८०–१००)",
    cdr0Desc: "उच्च स्मरण आणि कार्यकारी स्थिरतेसह सामान्य सहभाग. किमान जोखीम.",
    cdr05Title: "CDR 0.5 MCI नमुना (गुण ५८–७९)",
    cdr05Desc: "सौम्य संज्ञानात्मक जोखीम आणि किंचित स्मृती विलंब दर्शवणारा टप्पा.",
    cdr1Title: "CDR 1+ उणीव समकक्ष (गुण < ५८)",
    cdr1Desc: "दोन्ही क्षेत्रांमध्ये वाढलेले आव्हान, काळजीवाहूची अधिक मदत आवश्यक.",
    cognitiveAiTitle: "संज्ञानात्मक AI",
    yourLongitudinalProgress: "तुमची दीर्घकालीन प्रगती",
    patientLongitudinalProgressSuffix: "ची दीर्घकालीन प्रगती",
    cognitiveAiSubtitle: "काळानुसार खेळातील कामगिरी. केवळ सहाय्यक ट्रॅकिंग—वैद्यकीय निदान नाही.",
    pointTrend: "गुण कल",
    allTime: "सर्व",
    days: "दिवस",
    baselineLabel: "पायाभूत",
    latestCheckIn: "ताजी तपासणी",
    memoryGames: "स्मृती खेळ",
    attentionGames: "लक्ष खेळ",
    overallScore: "एकूण गुण",
    sevenDayTrend: "७-दिवसांचा कल",
    memoryLabel: "स्मृती",
    attentionLabel: "लक्ष",
    overallLabel: "एकूण",
    sessionsCompleted: "पूर्ण झाले",
    moreGamesNeeded: "आणखी खेळ आवश्यक",
    recommendedNext: "पुढील शिफारस",
    playRecommendedGame: "शिफारस केलेला खेळ खेळा",
    confidence: "विश्वासार्हता",
    howToReadThis: "हे कसे वाचावे",
    chartExplainerText: "वरच्या रेषा चांगले गुण दर्शवतात. कोणता सराव बदलत आहे ते पाहण्यासाठी रंगीत रेषांची तुलना करा.",
    chartStartsFirst: "पहिला खेळ पूर्ण केल्यानंतर तुमचा तक्ता सुरू होईल.",
    aiDecisionHistory: "AI निर्णय इतिहास",
    whatChangedTitle: "प्रत्येक खेळानंतर काय बदलले",
    patientProgressChangesSuffix: "चे प्रगती बदल",
    whatChangedSubtitle: "अनुकूल मॉडेलने वापरलेले गुण, पातळी बदल आणि कारण पहा.",
    gameScore: "खेळ गुण",
    levelChange: "पातळी बदल",
    modelConfidence: "मॉडेल विश्वासार्हता",
    whyReason: "कारण:",
    recently: "नुकतेच",
    noDecisionsYet: "अद्याप AI निर्णय नाहीत",
    completeGamePrompt: "Neurovia पातळी का वाढवते किंवा कमी करते हे पाहण्यासाठी एक खेळ पूर्ण करा.",
    careOverview: "काळजी सारांश",
    caregiverChooseArea: "पुनरावलोकनासाठी विभाग निवडा",
    caregiverFocusView: "एका वेळी एक केंद्रित दृश्य उघडा.",
    patientInsights: "रुग्ण निरीक्षणे",
    reviewProgress: "प्रगती पहा",
    carePlan: "काळजी योजना",
    reviewReminders: "स्मरणपत्रे पहा",
    upcomingTasks: "येणारी कामे",
    careNotifications: "काळजी सूचना",
    emergencyAlert: "आणीबाणी इशारा",
    noCompletedActivities: "अद्याप कोणतेही पूर्ण उपक्रम नाहीत.",
    clinicalWorkspace: "वैद्यकीय कार्यक्षेत्र",
    completeDoctorProfile: "तुमचे डॉक्टर प्रोफाइल पूर्ण करा",
    doctorProfileHelp: "रुग्णांना जोडण्यापूर्वी नोंदणी आणि क्लिनिक तपशील भरा.",
    doctorCodeLabel: "डॉक्टर जोडणी कोड",
    doctorCodeShareHelp: "फक्त रुग्णाच्या काळजीवाहूसोबत सामायिक करा",
    identityVerified: "ओळख सत्यापित",
    clinicalRiskReview: "वैद्यकीय जोखीम आढावा",
    patientTrajectorySuffix: "चा प्रगती मार्ग",
    shareCaregiverOnly: "फक्त विश्वासू काळजीवाहूसोबत सामायिक करा.",
    taskAccuracy: "कार्य अचूकता",
    memory: "स्मृती",
    attention: "लक्ष"
  }
};
Object.entries(clinicalRiskCopy).forEach(([language, values]) => Object.assign((interfaceCopy[language] ??= {}), values));
Object.entries(interfaceCopy).forEach(([language, values]) => {
  copy[language] = { ...(copy.en || {}), ...(copy[language] || {}), ...values };
});
const languages = [
  { id: "en", name: "English" },
  { id: "hi", name: "हिन्दी" },
  { id: "ta", name: "தமிழ்" },
  { id: "mr", name: "मराठी" },
  { id: "as", name: "অসমীয়া" },
  { id: "bn", name: "বাংলা" },
  { id: "kha", name: "Khasi" },
  { id: "mni", name: "মৈতৈলোন্" },
  { id: "nag", name: "Nagamese" },
];
const languageLocales: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  mr: "mr-IN",
  as: "as-IN",
  bn: "bn-IN",
  kha: "en-IN",
  mni: "mni-IN",
  nag: "en-IN",
};
const activities = [
  { name: "Family Recognition", desc: "Recognise familiar family members", icon: "👨‍👩‍👧‍👦", tone: "mint" },
  {
    name: "Mahjong Memories",
    desc: "Match familiar Mahjong tiles",
    icon: "🀄",
    tone: "mint",
  },
  {
    name: "Sequence Steps",
    desc: "Recall an increasing sequence",
    icon: "123",
    tone: "blue",
  },
  {
    name: "Word Trail",
    desc: "Find a familiar word",
    icon: "Aa",
    tone: "amber",
  },
  {
    name: "Pattern Recall",
    desc: "Repeat an expanding colour pattern",
    icon: "🎵",
    tone: "rose",
  },
  {
    name: "Grid Sequence",
    desc: "Recall highlighted grid positions in order",
    icon: "🔲",
    tone: "blue",
  },
  {
    name: "Word Scramble",
    desc: "Unscramble familiar words against time",
    icon: "🔤",
    tone: "amber",
  },
  {
    name: "Reaction Time",
    desc: "Wait for green, then respond quickly",
    icon: "⚡",
    tone: "mint",
  },
  {
    name: "Photo Memories",
    desc: "Match pictures from your own life story",
    icon: "🖼️",
    tone: "rose",
  },
  {
    name: "What Changed?",
    desc: "Spot the picture that changed",
    icon: "👀",
    tone: "blue",
  },
  {
    name: "Picture Path",
    desc: "Remember familiar pictures in order",
    icon: "🏡",
    tone: "amber",
  },
  {
    name: "Color Recall",
    desc: "Memorise and recreate coloured grid squares",
    icon: "🎨",
    tone: "rose",
  },
  {
    name: "Copy The Drawing",
    desc: "Draw and replicate guided shapes on canvas",
    icon: "✏️",
    tone: "blue",
  },
  {
    name: "Name The Picture",
    desc: "Name the displayed picture using voice or typing",
    icon: "📸",
    tone: "mint",
  },
  {
    name: "Category Challenge",
    desc: "Speak or type items belonging to a category",
    icon: "⏱️",
    tone: "amber",
  },
  {
    name: "Story Recall",
    desc: "Listen to a short story and answer recall questions",
    icon: "📖",
    tone: "rose",
  },
  {
    name: "Describe The Scene",
    desc: "Observe a scene and describe what you notice",
    icon: "🌄",
    tone: "mint",
  },
  {
    name: "Find The Way",
    desc: "Navigate through the maze from start to goal",
    icon: "🧭",
    tone: "blue",
  },
  {
    name: "Music Memory",
    desc: "Listen to soothing chime melodies and repeat the sequence",
    icon: "🎵",
    tone: "mint",
  },
  {
    name: "Face & Name",
    desc: "Memorize friendly faces and match names accurately",
    icon: "👥",
    tone: "rose",
  },
  {
    name: "Spot The Difference",
    desc: "Observe two scenes and find subtle differences",
    icon: "🔍",
    tone: "amber",
  },
  {
    name: "Routine Sequencing",
    desc: "Arrange everyday morning and tea routines in order",
    icon: "📋",
    tone: "blue",
  },
  {
    name: "Emotion Reading",
    desc: "Identify emotional expressions and social cues",
    icon: "💖",
    tone: "rose",
  },
];

const activityTranslations: Record<string, Record<string, { name: string; desc: string }>> = {
  hi: {
    "Family Recognition": { name: "परिवार पहचान", desc: "अपने परिवार के सदस्यों को पहचानें" },
    "Mahjong Memories": { name: "माहजोंग स्मृति", desc: "एक जैसे माहजोंग टाइल मिलाएँ" },
    "My Day": { name: "मेरा दिन", desc: "दैनिक कामों को सही क्रम में लगाएँ" },
    "Colour Garden": { name: "रंगों का बगीचा", desc: "परिचित क्रम को पूरा करें" },
    "Sequence Steps": { name: "क्रम के कदम", desc: "बढ़ते हुए क्रम को याद करें" },
    "Word Trail": { name: "शब्द यात्रा", desc: "परिचित शब्द पहचानें" },
    "Pattern Recall": { name: "पैटर्न याद करें", desc: "बढ़ते रंग क्रम को दोहराएँ" },
    "Grid Sequence": { name: "ग्रिड क्रम", desc: "चमके हुए खाने सही क्रम में याद करें" },
    "Word Scramble": { name: "शब्द सजाएँ", desc: "समय के भीतर अक्षरों को सही क्रम में लगाएँ" },
    "Reaction Time": { name: "प्रतिक्रिया समय", desc: "हरा होने की प्रतीक्षा करें, फिर तुरंत टैप करें" },
    "Photo Memories": { name: "फोटो यादें", desc: "अपनी जीवन-कहानी की तस्वीरों के जोड़े मिलाएँ" },
    "What Changed?": { name: "क्या बदला?", desc: "बदली हुई तस्वीर पहचानें" },
    "Picture Path": { name: "तस्वीरों का क्रम", desc: "परिचित तस्वीरों का क्रम याद रखें" },
    "Color Recall": { name: "रंग याद रखें", desc: "ग्रिड पर रंगों के स्थान याद रखें और दोहराएँ" },
    "Copy The Drawing": { name: "चित्र बनाएँ", desc: "दिखाए गए आकार को कैनवास पर बनाएँ" },
    "Name The Picture": { name: "चित्र पहचानें", desc: "दिखाई गई वस्तु का नाम बोलें या लिखें" },
    "Category Challenge": { name: "श्रेणी चुनौती", desc: "दी गई श्रेणी से संबंधित शब्द बताएं" },
    "Story Recall": { name: "कहानी याद रखें", desc: "कहानी सुनें और प्रश्नों के उत्तर दें" },
    "Describe The Scene": { name: "दृश्य का वर्णन", desc: "दृश्य देखें और जो दिखे उसे बताएं" },
    "Find The Way": { name: "रास्ता खोजें", desc: "शुरुआत से अंत तक भूलभुलैया पार करें" },
    "Music Memory": { name: "संगीत स्मृति", desc: "शांत धुनों को सुनें और उसी क्रम में दोहराएँ" },
    "Face & Name": { name: "चेहरा और नाम", desc: "चेहरों को पहचानें और सही नाम मिलाएँ" },
    "Spot The Difference": { name: "अंतर पहचानें", desc: "दोनों दृश्यों को देखकर सूक्ष्म अंतर खोजें" },
    "Routine Sequencing": { name: "दिनचर्या क्रम", desc: "दैनिक कार्यों को सही क्रम में लगाएँ" },
    "Emotion Reading": { name: "भाव पहचान", desc: "चेहरे के भावों और भावनाओं को समझें" },
  },
  ta: {
    "Family Recognition": { name: "குடும்ப அங்கீகாரம்", desc: "குடும்ப உறுப்பினர்களை அடையாளம் காணவும்" },
    "Mahjong Memories": { name: "மஹ்ஜோங் நினைவுகள்", desc: "பொருத்தமான டைல்களை இணைக்கவும்" },
    "My Day": { name: "எனது நாள்", desc: "அன்றாடப் பணிகளை வரிசைப்படுத்துங்கள்" },
    "Colour Garden": { name: "வண்ணத் தோட்டம்", desc: "வண்ண வரிசையை முடிக்கவும்" },
    "Sequence Steps": { name: "வரிசைப் படிகள்", desc: "வளரும் வரிசையை நினைவில் கொள்ளுங்கள்" },
    "Word Trail": { name: "சொல் பாதை", desc: "தெரிந்த வார்த்தைகளைக் கண்டறியவும்" },
    "Pattern Recall": { name: "வடிவ நினைவு", desc: "வண்ண அமைப்பை மீண்டும் செய்யவும்" },
    "Grid Sequence": { name: "கட்ட வரிசை", desc: "ஒளிரும் கட்டங்களை நினைவில் வைக்கவும்" },
    "Word Scramble": { name: "சொல் புதிர்கள்", desc: "எழுத்துக்களைச் சரியான வரிசையில் ஒழுங்குபடுத்துங்கள்" },
    "Reaction Time": { name: "எதிர்வினை நேரம்", desc: "பச்சை நிறத்தைக் கண்டதும் உடனே தொடவும்" },
    "Photo Memories": { name: "புகைப்பட நினைவுகள்", desc: "குடும்பப் புகைப்படங்களைப் பொருத்தவும்" },
    "What Changed?": { name: "என்ன மாறியது?", desc: "மாறிய படத்தை அடையாளம் காணவும்" },
    "Picture Path": { name: "படப் பாதை", desc: "படங்களின் வரிசையை நினைவில் வைக்கவும்" },
    "Color Recall": { name: "வண்ண நினைவு", desc: "கட்டங்களில் வண்ணங்களின் நிலைகளை நினைவில் வைக்கவும்" },
    "Copy The Drawing": { name: "வரைபட நகல்", desc: "திரையில் உள்ள வடிவத்தை வரையவும்" },
    "Name The Picture": { name: "படத்திற்குப் பெயரிடு", desc: "காட்டப்படும் பொருளைப் பெயரிடுங்கள்" },
    "Category Challenge": { name: "வகை சவால்", desc: "கொடுக்கப்பட்ட பிரிவின் சொற்களைக் கூறுங்கள்" },
    "Story Recall": { name: "கதை நினைவு", desc: "கதையைக் கேட்டு கேள்விகளுக்குப் பதிலளிக்கவும்" },
    "Describe The Scene": { name: "காட்சியை விவரி", desc: "காட்சியை உற்றுநோக்கி விவரிக்கவும்" },
    "Find The Way": { name: "வழி கண்டறி", desc: "புதிர்வழியில் பாதையைக் கண்டுபிடிக்கவும்" },
    "Music Memory": { name: "இசை நினைவு", desc: "இசை ஒலிகளைக் கேட்டு மீண்டும் செய்யவும்" },
    "Face & Name": { name: "முகம் மற்றும் பெயர்", desc: "முகங்களை நினைவில் வைத்துப் பெயர்களைப் பொருத்தவும்" },
    "Spot The Difference": { name: "வித்தியாசங்களைக் கண்டறி", desc: "இரு காட்சிகளுக்கு இடையே உள்ள வித்தியாசங்களைக் கண்டறியவும்" },
    "Routine Sequencing": { name: "வழக்கமான வரிசை", desc: "தினசரி பணிகளை வரிசைப்படுத்தவும்" },
    "Emotion Reading": { name: "உணர்வு வாசிப்பு", desc: "முகபாவனைகளை அடையாளம் காணவும்" },
  },
  mr: {
    "Family Recognition": { name: "कुटुंब ओळख", desc: "कुटुंबातील सदस्यांना ओळखा" },
    "Mahjong Memories": { name: "माहजोंग आठवणी", desc: "सारख्या फरशा जुळवा" },
    "My Day": { name: "माझा दिवस", desc: "दैनंदिन कामे योग्य क्रमाने लावा" },
    "Colour Garden": { name: "रंगांची बाग", desc: "रंगांचा क्रम पूर्ण करा" },
    "Sequence Steps": { name: "क्रमांची पावले", desc: "वाढणारा क्रम लक्षात ठेवा" },
    "Word Trail": { name: "शब्द वाट", desc: "ओळखीचे शब्द शोधा" },
    "Pattern Recall": { name: "रंग क्रम आठवा", desc: "रंगांची मालिका पुन्हा करा" },
    "Grid Sequence": { name: "ग्रिड क्रम", desc: "उजळलेले चौकोन क्रमाने आठवा" },
    "Word Scramble": { name: "शब्द कोडे", desc: "अक्षरे योग्य क्रमाने जुळवा" },
    "Reaction Time": { name: "प्रतिक्रिया वेळ", desc: "हिरवा रंग दिसताच लगेच टॅप करा" },
    "Photo Memories": { name: "फोटो आठवणी", desc: "जीवनातील फोटोंच्या जोड्या लावा" },
    "What Changed?": { name: "काय बदलले?", desc: "बदलेले चित्र ओळखा" },
    "Picture Path": { name: "चित्रांचा मार्ग", desc: "चित्रांचा क्रम आठवा" },
    "Color Recall": { name: "रंग आठवा", desc: "चौकटीतील रंगांचे स्थान लक्षात ठेवा" },
    "Copy The Drawing": { name: "चित्र काढा", desc: "दाखवलेला आकार कॅनव्हासवर काढा" },
    "Name The Picture": { name: "चित्र ओळखा", desc: "वस्तूचे नाव सांगा किंवा लिहा" },
    "Category Challenge": { name: "वर्ग आव्हान", desc: "संबंधित गटातील शब्द सांगा" },
    "Story Recall": { name: "गोष्ट आठवा", desc: "गोष्ट ऐका आणि प्रश्नांची उत्तरे द्या" },
    "Describe The Scene": { name: "दृश्याचे वर्णन", desc: "दृश्य पाहून त्याचे वर्णन करा" },
    "Find The Way": { name: "मार्ग शोधा", desc: "सुरुवातीपासून शेवटपर्यंत वाट काढा" },
    "Music Memory": { name: "संगीत आठवण", desc: "शांत धून ऐका आणि क्रमाने वाजवा" },
    "Face & Name": { name: "चेहरा आणि नाव", desc: "चेहरे ओळखून योग्य नावे जुळवा" },
    "Spot The Difference": { name: "फरक ओळखा", desc: "दोन चित्रांमधील सूक्ष्म फरक शोधा" },
    "Routine Sequencing": { name: "दिनचर्या क्रम", desc: "दैनंदिन कामे योग्य क्रमाने लावा" },
    "Emotion Reading": { name: "भावना वाचन", desc: "चेहऱ्यावरील भाव ओळखा" },
  },
  as: {
    "Family Recognition":{name:"পৰিয়াল চিনাক্তকৰণ",desc:"চিনাকি পৰিয়ালৰ সদস্যক চিনাক্ত কৰক"},"Mahjong Memories":{name:"মাহজং স্মৃতি",desc:"একে মাহজং টাইল মিলাওক"},"My Day":{name:"মোৰ দিন",desc:"দৈনিক কামবোৰ ক্ৰমত ৰাখক"},"Colour Garden":{name:"ৰঙৰ বাগিচা",desc:"চিনাকি আৰ্হি সম্পূৰ্ণ কৰক"},"Sequence Steps":{name:"ক্ৰমৰ খোজ",desc:"বাঢ়ি অহা ক্ৰম মনত ৰাখক"},"Word Trail":{name:"শব্দৰ পথ",desc:"চিনাকি শব্দ চিনাক্ত কৰক"},"Pattern Recall":{name:"আৰ্হি স্মৰণ",desc:"বাঢ়ি অহা ৰঙৰ ক্ৰম পুনৰাওক"},"Grid Sequence":{name:"গ্ৰিড ক্ৰম",desc:"উজলি উঠা ঘৰবোৰ ক্ৰমত মনত ৰাখক"},"Word Scramble":{name:"শব্দ সজোৱা",desc:"সময়ৰ ভিতৰত আখৰবোৰ সজাওক"},"Reaction Time":{name:"প্ৰতিক্ৰিয়া সময়",desc:"সেউজীয়া হোৱালৈ ৰৈ তৎক্ষণাত টেপ কৰক"}
  },
  bn: {
    "Family Recognition":{name:"পরিবার চেনা",desc:"পরিচিত পরিবারের সদস্যদের চিনুন"},"Mahjong Memories":{name:"মাহজং স্মৃতি",desc:"একই মাহজং টাইল মেলান"},"My Day":{name:"আমার দিন",desc:"দৈনিক কাজগুলো সঠিক ক্রমে সাজান"},"Colour Garden":{name:"রঙের বাগান",desc:"পরিচিত নকশাটি সম্পূর্ণ করুন"},"Sequence Steps":{name:"ক্রমের ধাপ",desc:"বাড়তে থাকা ক্রম মনে রাখুন"},"Word Trail":{name:"শব্দের পথ",desc:"পরিচিত শব্দ খুঁজুন"},"Pattern Recall":{name:"নকশা মনে রাখা",desc:"বাড়তে থাকা রঙের ক্রম পুনরাবৃত্তি করুন"},"Grid Sequence":{name:"গ্রিডের ক্রম",desc:"আলোকিত ঘরগুলোর ক্রম মনে রাখুন"},"Word Scramble":{name:"শব্দ সাজান",desc:"সময়ের মধ্যে অক্ষরগুলো সঠিকভাবে সাজান"},"Reaction Time":{name:"প্রতিক্রিয়ার সময়",desc:"সবুজ হওয়া পর্যন্ত অপেক্ষা করে দ্রুত ট্যাপ করুন"}
  },
  kha: {
    "Family Recognition":{name:"Ithuh ïa ka ïing",desc:"Ithuh ïa kiba ha ka ïing"},"Mahjong Memories":{name:"Mahjong jingkynmaw",desc:"Pynïahap ïa ki Mahjong tile"},"My Day":{name:"Ka sngi jong nga",desc:"Pynbeit ïa ki kam man ka sngi"},"Colour Garden":{name:"Kper rong",desc:"Pyndep ïa ka pattern ba ju tip"},"Sequence Steps":{name:"Ki mawjam ryntih",desc:"Kynmaw ïa ka sequence kaba nang jrong"},"Word Trail":{name:"Lynti kyntien",desc:"Wad ïa ka kyntien ba ju tip"},"Pattern Recall":{name:"Kynmaw pattern",desc:"Pynbud ïa ki rong ryntih"},"Grid Sequence":{name:"Grid ryntih",desc:"Kynmaw ïa ki jaka ba thaba"},"Word Scramble":{name:"Pynbeit kyntien",desc:"Pynbeit ïa ki dak hapoh ka por"},"Reaction Time":{name:"Por jubab",desc:"Ap ïa ka green, nangta tap kloi"}
  },
  mni: {
    "Family Recognition":{name:"ইমুং শকখঙবা",desc:"ইমুংগী শকখঙবা মীওইশিং শকখঙবিয়ু"},"Mahjong Memories":{name:"মাহজং নীংশিংবা",desc:"চান্নবা মাহজং টাইলশিং চান্নহনবিয়ু"},"My Day":{name:"ঐগী নুমিৎ",desc:"নুমিৎসিগী থবকশিং মথং চুম্না শেম্বিয়ু"},"Colour Garden":{name:"মচুগী লৈবাক",desc:"শকখঙবা পেতর্ন লোইশিনবিয়ু"},"Sequence Steps":{name:"মথংগী খোংথাং",desc:"চাওখৎলকপা মথং নীংশিংবিয়ু"},"Word Trail":{name:"ৱাহৈগী লম্বী",desc:"শকখঙবা ৱাহৈ থিবিয়ু"},"Pattern Recall":{name:"পেতর্ন নীংশিংবা",desc:"মচুগী মথং অমুক তৌবিয়ু"},"Grid Sequence":{name:"গ্রিদ মথং",desc:"মঙাল তাবা মফমশিং মথংদা নীংশিংবিয়ু"},"Word Scramble":{name:"ৱাহৈ শেম্বা",desc:"মতমগী মনুংদা ময়েকশিং মথং চুম্না শেম্বিয়ু"},"Reaction Time":{name:"পাউখুমগী মতম",desc:"অশংবা ওইবদা থুনা তেপ তৌবিয়ু"}
  },
  nag: {
    "Family Recognition":{name:"Family ke sinibi",desc:"Nijor family member khan ke sinibi"},"Mahjong Memories":{name:"Mahjong memory",desc:"Ekei Mahjong tile match koribi"},"My Day":{name:"Moi laga din",desc:"Daily kaam khan thik order te sajabi"},"Colour Garden":{name:"Colour garden",desc:"Jana pattern complete koribi"},"Sequence Steps":{name:"Sequence steps",desc:"Bari jai thaka sequence yaad rakhibi"},"Word Trail":{name:"Word trail",desc:"Jana word bisaribi"},"Pattern Recall":{name:"Pattern yaad",desc:"Colour pattern repeat koribi"},"Grid Sequence":{name:"Grid sequence",desc:"Jola grid position khan order te yaad rakhibi"},"Word Scramble":{name:"Word sajabi",desc:"Time bhitor te word thik para sajabi"},"Reaction Time":{name:"Reaction time",desc:"Green hobole wait kori joldi tap koribi"}
  }
};
const pictureGameTranslations: Record<string, Record<string, { name: string; desc: string }>> = {
  as: {
    "Photo Memories": { name: "ফটো স্মৃতি", desc: "নিজৰ জীৱন কাহিনীৰ ফটো মিলাওক" },
    "What Changed?": { name: "কি সলনি হ'ল?", desc: "সলনি হোৱা ছবিখন চিনাক্ত কৰক" },
    "Picture Path": { name: "ছবিৰ ক্ৰম", desc: "চিনাকি ছবিৰ ক্ৰম মনত ৰাখক" },
  },
  bn: {
    "Photo Memories": { name: "ছবির স্মৃতি", desc: "নিজের জীবনকথার ছবি মেলান" },
    "What Changed?": { name: "কী বদলেছে?", desc: "বদলে যাওয়া ছবিটি খুঁজুন" },
    "Picture Path": { name: "ছবির ক্রম", desc: "পরিচিত ছবির ক্রম মনে রাখুন" },
  },
  kha: {
    "Photo Memories": { name: "Ki dur jingkynmaw", desc: "Pynïahap ïa ki dur na ka life story" },
    "What Changed?": { name: "Kaei ba kylla?", desc: "Wad ïa ka dur ba kylla" },
    "Picture Path": { name: "Lynti ki dur", desc: "Kynmaw ïa ki dur ryntih" },
  },
  mni: {
    "Photo Memories": { name: "ফোতো নীংশিংবা", desc: "পুন্সি ৱারীগী ফোতোশিং চান্নহনবিয়ু" },
    "What Changed?": { name: "করি হোংলিবগে?", desc: "হোংলবা ফোতো থিয়ু" },
    "Picture Path": { name: "ফোতোগী মথং", desc: "শকখঙবা ফোতোগী মথং নীংশিংবিয়ু" },
  },
  nag: {
    "Photo Memories": { name: "Photo memory", desc: "Nijor life story laga photo match koribi" },
    "What Changed?": { name: "Ki change hoise?", desc: "Change hua picture bisaribi" },
    "Picture Path": { name: "Picture path", desc: "Jana picture laga order yaad rakhibi" },
  },
};
Object.entries(pictureGameTranslations).forEach(([language, values]) => {
  activityTranslations[language] = { ...(activityTranslations[language] || {}), ...values };
});
function activityText(name: string, language: string) {
  const base = activities.find((activity) => activity.name === name);
  return activityTranslations[language]?.[name] || { name, desc: base?.desc || "" };
}

const clinicalTermTranslations: Record<string, Record<string, string>> = {
  hi: {
    month: "माह",
    week: "सप्ताह",
    "Low Risk": "कम जोखिम",
    "Moderate Risk": "मध्यम जोखिम",
    "High Risk": "उच्च जोखिम",
    "Improving / Risk Decreasing": "सुधार / जोखिम घट रहा है",
    Stable: "स्थिर",
    "Declining / Risk Increasing": "गिरावट / जोखिम बढ़ रहा है",
    "significant improvement": "महत्वपूर्ण सुधार",
    improved: "सुधार हुआ",
    "slight improvement": "मामूली सुधार",
    "slight decline": "मामूली गिरावट",
    declined: "गिरावट आई",
    stable: "स्थिर",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "सामान्य / न्यूनतम कार्य दुर्बलता (CDR 0 एनालॉग)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "हल्का संज्ञानात्मक जोखिम (MCI पैटर्न / CDR 0.5 एनालॉग)",
    "Elevated Functional Risk (CDR 1+ Analog)": "बढ़ा हुआ कार्यात्मक जोखिम (CDR 1+ एनालॉग)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "बढ़ा हुआ कार्यात्मक घाटा (CDR 1+ एनालॉग)",
    "High task accuracy with stable response patterns across memory and attention domains.": "स्मृति और एकाग्रता दोनों क्षेत्रों में उच्च सटीकता और स्थिर प्रतिक्रिया।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "मध्यम कार्य प्रदर्शन, बीच-बीच में विलंब या स्मृति अवधारण में हल्की कमी।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "स्मृति स्मरण और कार्यकारी प्रसंस्करण अभ्यासों में लगातार कठिनाई देखी गई।",
    "Consistent task response patterns observed across memory and attention exercises.": "स्मृति और एकाग्रता अभ्यासों में सुसंगत प्रतिक्रिया पैटर्न देखे गए।",
    "Baseline: Play your first game to start longitudinal tracking.": "प्रारंभिक आधार: दीर्घकालिक ट्रैकिंग शुरू करने के लिए अपना पहला खेल खेलें।",
    [CLINICAL_DISCLAIMER]: "AI-अनुमानित संज्ञानात्मक जोखिम और प्रदर्शन ट्रैकिंग दीर्घकालिक कार्य प्रदर्शन और मान्य नैदानिक मनोभ्रंश स्टेजिंग सिद्धांतों (OASIS-2/CDR स्केल एनालॉग्स) पर आधारित है। परिवर्तन संज्ञानात्मक कार्यों में कार्यात्मक प्रगति दर्शाते हैं, न कि कोई चिकित्सीय निदान, उपचार या मनोभ्रंश विकृति का जैविक उलटाव।",
    "Level advanced": "स्तर बढ़ाया गया",
    "Level maintained": "स्तर बनाए रखा गया",
    "Level lowered": "स्तर घटाया गया",
    "Consistent accuracy above 80%": "80% से अधिक निरंतर सटीकता",
    "Steady performance, practicing current level": "स्थिर प्रदर्शन, वर्तमान स्तर का अभ्यास जारी",
    "Supportive adjustment to build confidence": "आत्मविश्वास बढ़ाने के लिए सहायक स्तर समायोजन",
  },
  as: {
    month: "মাহ",
    week: "সপ্তাহ",
    "Low Risk": "কম বিপদ",
    "Moderate Risk": "মধ্যম বিপদ",
    "High Risk": "উচ্চ বিপদ",
    "Improving / Risk Decreasing": "উন্নতি / বিপদ কমিছে",
    Stable: "স্থিৰ",
    "Declining / Risk Increasing": "অৱনতি / বিপদ বাঢ়িছে",
    "significant improvement": "উল্লেখযোগ্য উন্নতি",
    improved: "উন্নতি হৈছে",
    "slight improvement": "সামান্য উন্নতি",
    "slight decline": "সামান্য অৱনতি",
    declined: "অৱনতি ঘটিছে",
    stable: "স্থিৰ",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "স্বাভাৱিক / নূন্যতম কাৰ্য্যগত দুৰ্বলতা (CDR 0 অনুৰূপ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "মৃদু জ্ঞানীয় বিপদ (MCI আৰ্হি / CDR 0.5 অনুৰূপ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "উচ্চ কাৰ্য্যকৰী বিপদ (CDR 1+ অনুৰূপ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "উচ্চ কাৰ্য্যকৰী ঘাটি (CDR 1+ অনুৰূপ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "স্মৃতি আৰু মনোযোগ দুয়োটা ক্ষেত্ৰতে উচ্চ নিখুঁততা আৰু স্থিৰ সঁহাৰি।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "মধ্যম কাৰ্য্যদক্ষতা, মাজে সময়ে পলম বা স্মৃতি হ্ৰাস।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "স্মৃতি আৰু কাৰ্য্যকৰী প্ৰক্ৰিয়াকৰণত ধাৰাবাহিক প্ৰত্যাহ্বান।",
    "Consistent task response patterns observed across memory and attention exercises.": "স্মৃতি আৰু মনোযোগৰ কাৰ্য্যত স্থিৰ সঁহাৰি দেখা গৈছে।",
    "Baseline: Play your first game to start longitudinal tracking.": "আৰম্ভণিৰ মান: দীৰ্ঘম্যাদী ট্ৰেকিং আৰম্ভ কৰিবলৈ প্ৰথম খেল খেলক।",
    [CLINICAL_DISCLAIMER]: "AI-অনুমিত জ্ঞানীয় বিপদ আৰু প্ৰদৰ্শন ট্ৰেকিং কাৰ্য্যসম্পাদন আৰু ক্লিনিকেল ডিমেনচিয়া পৰ্যায়ৰ নীতি (OASIS-2/CDR স্কেল অনুৰূপ)ৰ ওপৰত ভিত্তি কৰি কৰা হৈছে। পৰিবৰ্তনে কাৰ্য্যগত অগ্ৰগতিহে বুজায়, চিকিৎসা নিদান নহয়।",
    "Level advanced": "স্তৰ বৃদ্ধি কৰা হ’ল",
    "Level maintained": "স্তৰ একে ৰখা হ’ল",
    "Level lowered": "স্তৰ হ্ৰাস কৰা হ’ল",
    "Consistent accuracy above 80%": "৮০%তকৈ অধিক ধাৰাবাহিক নিখুঁততা",
    "Steady performance, practicing current level": "স্থিৰ প্ৰদৰ্শন, বৰ্তমান স্তৰৰ অনুশীলন",
    "Supportive adjustment to build confidence": "আত্মবিশ্বাস গঢ়িবলৈ সহায়ক সমাযোজন",
  },
  bn: {
    month: "মাস",
    week: "সপ্তাহ",
    "Low Risk": "কম ঝুঁকি",
    "Moderate Risk": "মাঝারি ঝুঁকি",
    "High Risk": "উচ্চ ঝুঁকি",
    "Improving / Risk Decreasing": "উন্নতি / ঝুঁকি কমছে",
    Stable: "স্থির",
    "Declining / Risk Increasing": "অবনতি / ঝুঁকি বাড়ছে",
    "significant improvement": "উল্লেখযোগ্য উন্নতি",
    improved: "উন্নতি হয়েছে",
    "slight improvement": "সামান্য উন্নতি",
    "slight decline": "সামান্য অবনতি",
    declined: "অবনতি ঘটেছে",
    stable: "স্থির",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "স্বাভাবিক / ন্যূনতম কার্যকরী দুর্বলতা (CDR 0 অনুরূপ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "হালকা জ্ঞানীয় ঝুঁকি (MCI প্যাটার্ন / CDR 0.5 অনুরূপ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "উচ্চ কার্যগত ঝুঁকি (CDR 1+ অনুরূপ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "উচ্চ কার্যগত ঘাটতি (CDR 1+ অনুরূপ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "স্মৃতি ও মনোযোগ উভয় ক্ষেত্রেই উচ্চ নির্ভুলতা এবং স্থির প্রতিক্রিয়া।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "মাঝারি কার্যদক্ষতা, মাঝে মাঝে বিলম্ব বা স্মৃতি ধারণে ঘাটতি।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "স্মৃতি স্মরণ ও কার্যনির্বাহী প্রক্রিয়ায় ধারাবাহিক চ্যালেঞ্জ।",
    "Consistent task response patterns observed across memory and attention exercises.": "স্মৃতি ও মনোযোগ অনুশীলনে সামঞ্জস্যপূর্ণ প্রতিক্রিয়া দেখা গেছে।",
    "Baseline: Play your first game to start longitudinal tracking.": "প্রাথমিক মান: দীর্ঘমেয়াদী ট্র্যাকিং শুরু করতে আপনার প্রথম খেলা খেলুন।",
    [CLINICAL_DISCLAIMER]: "AI-ভিত্তিক জ্ঞানীয় ঝুঁকি ও কর্মক্ষমতা ট্র্যাকিং দীর্ঘমেয়াদী কার্যক্ষমতা এবং ক্লিনিকাল ডিমেনশিয়া স্টেজিং নীতির (OASIS-2/CDR স্কেল অনুরূপ) ওপর প্রতিষ্ঠিত। পরিবর্তনগুলি কার্যকরী অগ্রগতি নির্দেশ করে, কোনো চিকিৎসা নির্ণয় বা রোগ নিরাময় নয়।",
    "Level advanced": "স্তর বাড়ানো হয়েছে",
    "Level maintained": "স্তর অপরিবর্তিত রাখা হয়েছে",
    "Level lowered": "স্তর কমানো হয়েছে",
    "Consistent accuracy above 80%": "৮০%-এর বেশি ধারাবাহিক নির্ভুলতা",
    "Steady performance, practicing current level": "স্থিতিশীল পারফরম্যান্স, বর্তমান স্তরের অনুশীলন",
    "Supportive adjustment to build confidence": "আত্মবিশ্বাস বাড়াতে সহায়ক স্তর বিন্যাস",
  },
  kha: {
    month: "Bnai",
    week: "Taiew",
    "Low Risk": "Jingshngain",
    "Moderate Risk": "Pdeng ka jingma",
    "High Risk": "Jingma kaba heh",
    "Improving / Risk Decreasing": "Nang bha / Duna jingma",
    Stable: "Neh kumjuh",
    "Declining / Risk Increasing": "Nang hiar / Khraw jingma",
    "significant improvement": "bha shibun",
    improved: "la nang bha",
    "slight improvement": "bha khyndiat",
    "slight decline": "hiar khyndiat",
    declined: "la hiar",
    stable: "skhem",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "Bha / Duna jingthut (CDR 0)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "Khyndiat ka jingthut jingmut (CDR 0.5)",
    "Elevated Functional Risk (CDR 1+ Analog)": "Jingma kaba heh ha ka treikam (CDR 1+)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "Jingma kaba heh ha ka treikam (CDR 1+)",
    "High task accuracy with stable response patterns across memory and attention domains.": "Bha ka jingtrei ha ka kynmaw bad phikir.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "Pdeng ka jingtrei, don por ba suki ka jingmut.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "Don jingeh kaba neh ha ka jingkynmaw.",
    "Consistent task response patterns observed across memory and attention exercises.": "Ka jingtrei kaba neh ha ki jingïalehkai.",
    "Baseline: Play your first game to start longitudinal tracking.": "Sdang: Lehkai ka game ba nyngkong ban sdang tracking.",
    [CLINICAL_DISCLAIMER]: "AI-estimated cognitive risk tracking ka pynshong nongrim ha ki clinical staging (OASIS-2/CDR scale). Kane kam dei ka medical diagnosis.",
    "Level advanced": "Level la kiew",
    "Level maintained": "Level neh kumjuh",
    "Level lowered": "Level la hiar",
    "Consistent accuracy above 80%": "Accuracy palat 80%",
    "Steady performance, practicing current level": "Jingtrei kaba neh, practice ïa kane ka level",
    "Supportive adjustment to build confidence": "Jingpynbeit ban tei jingshaniah",
  },
  mni: {
    month: "থা",
    week: "চয়োল",
    "Low Risk": "অচম্বা রিস্ক",
    "Moderate Risk": "ময়ায় ওইবা রিস্ক",
    "High Risk": "য়াম্না ৱাংবা রিস্ক",
    "Improving / Risk Decreasing": "ফগৎলকপা / রিস্ক হন্থরকপা",
    Stable: "লেপ্পা",
    "Declining / Risk Increasing": "হন্থরকপা / রিস্ক হেনগৎলকপা",
    "significant improvement": "য়াম্না ফগৎলকপা",
    improved: "ফগৎলে",
    "slight improvement": "খরা ফগৎলকপা",
    "slight decline": "খরা হন্থরকপা",
    declined: "হন্থরে",
    stable: "লেপ্পা",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "নরমাল / অপীকপা থবক খঙবা (CDR 0 এনালগ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "তপ্না খঙবা রিস্ক (MCI পেতর্ন / CDR 0.5 এনালগ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "থবক্তা ৱাবা রিস্ক (CDR 1+ এনালগ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "থবক্তা ৱাবা রিস্ক (CDR 1+ এনালগ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "নীংশিংবা অমসুং মিৎয়েংদা য়াম্না চপ চাবা রেসপন্স।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "ময়ায় ওইবা পারফোরমেন্স, মতম খরা লেট তৌবা।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "নীংশিংবা অমসুং থবক তৌবদা লেপ্পা নাইনা খুদোংচাদবা উবা ফংই।",
    "Consistent task response patterns observed across memory and attention exercises.": "নীংশিংবা অমসুং মিৎয়েংগী এক্সরসাইজদা চান্নবা পেতর্ন উবা ফংলে।",
    "Baseline: Play your first game to start longitudinal tracking.": "অহানবা বেসলাইন: খোংচৎ ত্রেক তৌনবা অহানবা গেম শানবিয়ু।",
    [CLINICAL_DISCLAIMER]: "AI-না খল্লবা কগনিটিভ রিস্ক অসি ক্লিনিকেল দিমেঞ্চিয়া স্তেজিং (OASIS-2/CDR স্কেল)গী মতুং ইন্না শেম্বনি। অসি দোক্তরগী দাইগ্নোসিস নত্তে।",
    "Level advanced": "লেভেল হেনগৎলে",
    "Level maintained": "লেভেল লেপ্পা",
    "Level lowered": "লেভেল হন্থরে",
    "Consistent accuracy above 80%": "৮০% হেন্না এক্যুরেসি",
    "Steady performance, practicing current level": "লেপ্পা পারফোরমেন্স, হৌজিক্কী লেভেল শানবা",
    "Supportive adjustment to build confidence": "কনফিডেন্স হেনগৎনবা মতেং",
  },
  nag: {
    month: "Month",
    week: "Hafta",
    "Low Risk": "Kom risk",
    "Moderate Risk": "Misa-misi risk",
    "High Risk": "Dangor risk",
    "Improving / Risk Decreasing": "Improve hoi ase / Risk komise",
    Stable: "Steady ase",
    "Declining / Risk Increasing": "Komti hoi ase / Risk bishi hoi ase",
    "significant improvement": "bisi bhal improvement",
    improved: "improve hoise",
    "slight improvement": "olop improvement",
    "slight decline": "olop drop",
    declined: "drop hoise",
    stable: "steady",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "Normal / Olop deficit (CDR 0 Analog)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "Olop memory risk (MCI Pattern / CDR 0.5 Analog)",
    "Elevated Functional Risk (CDR 1+ Analog)": "Functional risk bishi (CDR 1+ Analog)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "Functional deficit bishi (CDR 1+ Analog)",
    "High task accuracy with stable response patterns across memory and attention domains.": "Memory aru attention te bhal performance aru steady response.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "Misa-misi performance, keti-keti late response aru memory drop.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "Memory aru executive processing te sustained challenge dikhise.",
    "Consistent task response patterns observed across memory and attention exercises.": "Memory aru attention exercise te consistent response pattern dikhise.",
    "Baseline: Play your first game to start longitudinal tracking.": "Baseline: Longitudinal tracking start koribole prothom game khelibi.",
    [CLINICAL_DISCLAIMER]: "AI cognitive risk tracking OASIS-2 aru CDR clinical scale hisab banai ase. Eitu functional progress he dikhai, medical diagnosis nohoi.",
    "Level advanced": "Level bishi hoise",
    "Level maintained": "Level steady ase",
    "Level lowered": "Level drop hoise",
    "Consistent accuracy above 80%": "Accuracy 80% pora bishi",
    "Steady performance, practicing current level": "Steady performance, eitu level practice koribi",
    "Supportive adjustment to build confidence": "Confidence banabole supportive adjustment",
  },
  ta: {
    month: "மாதம்",
    week: "வாரம்",
    "Low Risk": "குறைந்த அபாயம்",
    "Moderate Risk": "மிதமான அபாயம்",
    "High Risk": "அதிக அபாயம்",
    "Improving / Risk Decreasing": "முன்னேற்றம் / அபாயம் குறைகிறது",
    Stable: "நிலையானது",
    "Declining / Risk Increasing": "குறைவு / அபாயம் அதிகரிக்கிறது",
    "significant improvement": "குறிப்பிடத்தக்க முன்னேற்றம்",
    improved: "மேம்பட்டது",
    "slight improvement": "சிறிய முன்னேற்றம்",
    "slight decline": "சிறிய குறைவு",
    declined: "குறைந்தது",
    stable: "நிலையானது",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "இயல்பான / குறைந்தபட்ச செயல்பாட்டுச் சிக்கல் (CDR 0 ஒப்புமை)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "மிதமான அறிவாற்றல் அபாயம் (MCI / CDR 0.5 ஒப்புமை)",
    "Elevated Functional Risk (CDR 1+ Analog)": "உயர்ந்த செயல்பாட்டு அபாயம் (CDR 1+ ஒப்புமை)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "உயர்ந்த செயல்பாட்டுக் குறைபாடு (CDR 1+ ஒப்புமை)",
    "High task accuracy with stable response patterns across memory and attention domains.": "நினைவாற்றல் மற்றும் கவனப் பிரிவுகளில் உயர்ந்த துல்லியமும் நிலையான பதில்களும்.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "மிதமான செயல்திறன், இடையிடையே தாமதம் அல்லது நினைவாற்றல் குறைவு.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "நினைவுகூரல் மற்றும் செயல்பாட்டுப் பயிற்சிகளில் தொடர் சவால் காணப்பட்டது.",
    "Consistent task response patterns observed across memory and attention exercises.": "நினைவாற்றல் மற்றும் கவனப் பயிற்சிகளில் நிலையான பதில் முறை காணப்பட்டது.",
    "Baseline: Play your first game to start longitudinal tracking.": "அடிப்படை: நீண்டகாலக் கண்காணிப்பைத் தொடங்க முதல் விளையாட்டை விளையாடுங்கள்.",
    [CLINICAL_DISCLAIMER]: "AI மதிப்பிட்ட அறிவாற்றல் அபாயமும் செயல்திறன் கண்காணிப்பும் மருத்துவ டிமென்ஷியா நிலை அளவுகோல்களை (OASIS-2/CDR) அடிப்படையாகக் கொண்டவை. இது மருத்துவ நோயறிதல் அல்ல.",
    "Level advanced": "நிலை உயர்த்தப்பட்டது",
    "Level maintained": "நிலை தக்கவைக்கப்பட்டது",
    "Level lowered": "நிலை குறைக்கப்பட்டது",
    "Consistent accuracy above 80%": "80%-க்கு மேல் நிலையான துல்லியம்",
    "Steady performance, practicing current level": "நிலையான செயல்திறன், தற்போதைய நிலைப் பயிற்சி",
    "Supportive adjustment to build confidence": "நம்பிக்கையை வளர்க்க ஆதரவான நிலை அமைப்பு",
  },
  mr: {
    month: "महिना",
    week: "आठवडा",
    "Low Risk": "कमी जोखीम",
    "Moderate Risk": "मध्यम जोखीम",
    "High Risk": "उच्च जोखीम",
    "Improving / Risk Decreasing": "सुधारणा / जोखीम कमी होत आहे",
    Stable: "स्थिर",
    "Declining / Risk Increasing": "घसरण / जोखीम वाढत आहे",
    "significant improvement": "लक्षणीय सुधारणा",
    improved: "सुधारणा झाली",
    "slight improvement": "थोडी सुधारणा",
    "slight decline": "थोडी घसरण",
    declined: "घसरण झाली",
    stable: "स्थिर",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "सामान्य / किमान कार्य अडचण (CDR 0 समकक्ष)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "सौम्य संज्ञानात्मक जोखीम (MCI / CDR 0.5 समकक्ष)",
    "Elevated Functional Risk (CDR 1+ Analog)": "वाढलेली कार्यात्मक जोखीम (CDR 1+ समकक्ष)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "वाढलेली कार्यात्मक उणीव (CDR 1+ समकक्ष)",
    "High task accuracy with stable response patterns across memory and attention domains.": "स्मृती आणि लक्ष दोन्ही क्षेत्रांमध्ये उच्च अचूकता आणि स्थिर प्रतिसाद.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "मध्यम कार्य कामगिरी, मधूनमधून विलंब किंवा स्मृती धारणा कमी.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "स्मृती आणि कार्यकारी सरावांमध्ये सातत्यपूर्ण आव्हान दिसून आले.",
    "Consistent task response patterns observed across memory and attention exercises.": "स्मृती आणि लक्ष सरावांमध्ये सुसंगत प्रतिसाद नमुने दिसून आले.",
    "Baseline: Play your first game to start longitudinal tracking.": "पायाभूत: दीर्घकालीन ट्रॅकिंग सुरू करण्यासाठी तुमचा पहिला खेळ खेळा.",
    [CLINICAL_DISCLAIMER]: "AI-अंदाजित संज्ञानात्मक जोखीम आणि कामगिरी ट्रॅकिंग वैद्यकीय स्मृतिभ्रंश टप्प्यांच्या मानकांवर (OASIS-2/CDR) आधारित आहे. हे वैद्यकीय निदान किंवा उपचार नाही.",
    "Level advanced": "पातळी वाढवली",
    "Level maintained": "पातळी कायम ठेवली",
    "Level lowered": "पातळी कमी केली",
    "Consistent accuracy above 80%": "८०% पेक्षा जास्त सातत्यपूर्ण अचूकता",
    "Steady performance, practicing current level": "स्थिर कामगिरी, सध्याच्या पातळीचा सराव सुरू",
    "Supportive adjustment to build confidence": "आत्मविश्वास वाढवण्यासाठी सहाय्यक समायोजन",
  },
};

function translateClinicalRisk(text: string | null | undefined, language: string = "en"): string {
  if (!text) return "";
  if (language === "en") return text;
  const dict = clinicalTermTranslations[language];
  if (!dict) return text;

  if (dict[text]) return dict[text];

  const periodMatch = text.match(/^(Month|Week)\s+(\d+)$/i);
  if (periodMatch) {
    const unit = periodMatch[1].toLowerCase() === "month" ? (dict.month || "Month") : (dict.week || "Week");
    return `${unit} ${periodMatch[2]}`;
  }

  const trendMatch = text.match(/^(Month|Week)\s+(\d+)\s+→\s+(Low Risk|Moderate Risk|High Risk)(?:\s+\(([^)]+)\))?$/i);
  if (trendMatch) {
    const unit = trendMatch[1].toLowerCase() === "month" ? (dict.month || "Month") : (dict.week || "Week");
    const num = trendMatch[2];
    const risk = dict[trendMatch[3]] || trendMatch[3];
    const qualifier = trendMatch[4];
    if (qualifier) {
      const transQualifier = dict[qualifier] || qualifier;
      return `${unit} ${num} → ${risk} (${transQualifier})`;
    }
    return `${unit} ${num} → ${risk}`;
  }

  return text;
}

const DEFAULT_DEV_STATE: State = {
  profile: {
    display_name: "Simran Kaur",
    role: "caregiver",
    preferred_language: "en",
    patient_code: "48291035",
    linked_patient_email: "patient@neurovia.care",
    consent_accepted: 1,
  },
  patient: {
    display_name: "Harpreet Singh",
    patient_code: "48291035",
    preferred_language: "en",
    consent_accepted: 1,
  },
  patientDetails: {
    date_of_birth: "1954-05-12",
    gender: "Male",
    height_cm: 172,
    weight_kg: 68,
    blood_group: "O+",
    home_address: "14 Sector 9, Chandigarh",
    caregiver_name: "Simran Kaur",
    caregiver_phone: "919876543210",
    emergency_contact_name: "Simran Kaur",
    emergency_contact_phone: "919876543210",
    doctor_name: "Dr. A. Verma",
    doctor_phone: "919876543211",
    clinic_name: "Fortis Hospital",
    last_appointment: "2026-11-10T10:00",
    next_appointment: "2026-12-15T11:00",
    medications: "Donepezil 5mg once daily",
    allergies: "Penicillin",
    medical_conditions: "Mild Cognitive Impairment",
    accessibility_needs: "Reading glasses",
    emergency_instructions: "Call primary caretaker",
    favorite_activities: "Gardening, Morning walks",
    favorite_food: "Dal and roti",
    favorite_music: "Classical ragas",
    daily_routine: "Wake up at 7am, walk at 8am",
    comfort_notes: "Comfortable with family photos",
    distress_triggers: "Loud sudden noises",
    caregiver_notes: "Very cheerful in mornings",
    help_instructions: "Speak slowly and clearly",
    profile_photo_key: null,
    updated_at: new Date().toISOString(),
    updated_by: "caregiver",
  },
  reminders: [
    {
      id: 1,
      title: "Morning Medicine",
      due_at: new Date(Date.now() + 3600000).toISOString(),
      note: "After breakfast",
      type: "medicine",
      completed: 0,
    },
  ],
  sessions: [],
  cognitive: {
    score: 85,
    level: 12,
    trend: 3,
    rating: "Steady",
  },
  gameLevels: {},
  family: [
    {
      id: 1,
      name: "Maya Singh",
      relationship: "Daughter",
      notes: "Lives in Chandigarh, visits on weekends",
      photo_key: null,
    },
    {
      id: 2,
      name: "Arun Singh",
      relationship: "Son",
      notes: "Call on Wednesdays",
      photo_key: null,
    },
  ],
  memories: [],
};

export default function NeuroviaApp({
  protectedMode = false,
  initialToken = "",
  initialAuthReady = false,
}: {
  protectedMode?: boolean;
  initialToken?: string;
  initialAuthReady?: boolean;
}) {
  const [accessToken, setAccessToken] = useState(initialToken),
    [authReady, setAuthReady] = useState(initialAuthReady || !protectedMode);
  const [state, setState] = useState<State | null>(null),
    [loading, setLoading] = useState(protectedMode),
    [error, setError] = useState("");
  const loadingRef = useRef(false);
  const inFlightPostsRef = useRef(new Map<string, Promise<Record<string, unknown>>>());
  const [language, setLanguageState] = useState<Language>(() => (typeof window !== "undefined" ? getClientLanguage() : "en"));

  const setLanguage = useCallback((newLang: string) => {
    const normalized = normalizeLanguage(newLang);
    setLanguageState(normalized);
    if (typeof window !== "undefined") {
      setLanguageCookie(normalized);
      saveDisplayPreferences({ language: normalized });
    }
  }, []);
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const appLocale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";

  useEffect(() => {
    const handleLangChange = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      const next = (customEvent.detail || getClientLanguage()) as Language;
      if (next && next !== language) {
        setLanguageState(next);
      }
    };
    window.addEventListener("neurovia-lang-change", handleLangChange);
    return () => window.removeEventListener("neurovia-lang-change", handleLangChange);
  }, [language]);

  const [setup, setSetup] = useState(false);
  const [role, setRole] = useState<"patient" | "caregiver" | "doctor">("patient");
  const [consent, setConsent] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false),
    [linkOpen, setLinkOpen] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [navDrawerOpen, setNavDrawerOpen] = useState(false),
    [settingsOpen, setSettingsOpen] = useState(false),
    [game, setGame] = useState<string | null>(null),
    [toolkitOpen, setToolkitOpen] = useState(false),
    [toolkitTab, setToolkitTab] = useState<CareToolkitTab>("memories");
  const [currentTheme, setCurrentTheme] = useState<ThemeOption>("system");

  useEffect(() => {
    try {
      const saved = (localStorage.getItem("neurovia_theme") as ThemeOption) || "system";
      setCurrentTheme(saved);
      applyTheme(saved);
    } catch {}
  }, []);

  const applyTheme = (theme: ThemeOption) => {
    try {
      localStorage.setItem("neurovia_theme", theme);
      const resolved = theme === "system"
        ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : theme;
      document.documentElement.setAttribute("data-theme", resolved);
      if (resolved === "dark") document.documentElement.classList.add("dark");
      else document.documentElement.classList.remove("dark");
    } catch {}
  };

  const handleThemeChange = (newTheme: ThemeOption) => {
    setCurrentTheme(newTheme);
    applyTheme(newTheme);
  };

  const [lowData, setLowData] = useState<boolean>(() => Boolean(getDisplayPreferences()?.lowData));
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  );
  const [offlineSavedAt, setOfflineSavedAt] = useState<string | null>(null);
  const [willSyncOnline, setWillSyncOnline] = useState(false);

  const handleLowDataChange = (enabled: boolean) => {
    setLowData(enabled);
    const prev = getDisplayPreferences() || {};
    saveDisplayPreferences({ ...prev, lowData: enabled });
    if (typeof document !== "undefined") {
      document.documentElement.dataset.lowData = enabled ? "true" : "false";
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.lowData = lowData ? "true" : "false";
    }
  }, [lowData]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onOnline = () => {
      setIsOnline(true);
      const uid = state?.profile?.patient_code || "";
      if (uid) {
        void flushOfflineReminderQueue(uid, async (item) => {
          await post({ action: "reminder:confirm", id: item.id, status: "done", actedAt: item.actedAt });
        }).then((flushed) => {
          if (flushed > 0) {
            setWillSyncOnline(false);
            void load();
          }
        });
      }
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [state?.profile?.patient_code]);

  const [dashboardView, setDashboardView] = useState<DashboardView>("overview");
  const [pendingReminderIds, setPendingReminderIds] = useState<Set<number>>(() => new Set());
  const [emergencySending, setEmergencySending] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [activeTier, setActiveTier] = useState<ActiveTier>("none");
  const [activeInterval, setActiveInterval] = useState<BillingInterval | null>(null);
  const [subscriptionExpiresAt, setSubscriptionExpiresAt] = useState<string | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planModalTier, setPlanModalTier] = useState<PlanTier | undefined>(undefined);
  const [gateModal, setGateModal] = useState<{
    open: boolean;
    featureTitle: string;
    requiredTier: PlanTier;
  }>({
    open: false,
    featureTitle: "",
    requiredTier: "normal",
  });

  const applyStoredSubscription = useCallback(() => {
    const stored = getStoredSubscription();
    if (stored) {
      setActiveTier(stored.tier);
      setActiveInterval(stored.interval);
      setSubscriptionExpiresAt(stored.expiresAt || null);
    } else {
      setActiveTier("none");
      setActiveInterval(null);
      setSubscriptionExpiresAt(null);
    }
  }, []);

  const syncSubscription = useCallback(async (token?: string) => {
    if (!protectedMode) return;
    try {
      let activeToken = typeof token === "string" && token ? token : accessToken;
      if (!activeToken) {
        const { data } = await supabase.auth.getSession();
        activeToken = data?.session?.access_token || "";
      }
      const headers: Record<string, string> = activeToken
        ? { Authorization: `Bearer ${activeToken}` }
        : {};
      const res = await fetch("/api/subscription/status", {
        headers,
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.subscription) {
        const sub = {
          tier: data.subscription.tier as PlanTier,
          interval: data.subscription.interval as BillingInterval,
          expiresAt: String(data.subscription.expiresAt),
        };
        saveStoredSubscription(sub);
        setActiveTier(sub.tier);
        setActiveInterval(sub.interval);
        setSubscriptionExpiresAt(sub.expiresAt);
      } else {
        clearStoredSubscription();
        setActiveTier("none");
        setActiveInterval(null);
        setSubscriptionExpiresAt(null);
      }
    } catch {
      // Keep current subscription on transient offline errors
    }
  }, [accessToken, protectedMode]);

  useEffect(() => {
    applyStoredSubscription();
    window.addEventListener("storage", applyStoredSubscription);
    const onFocus = () => {
      if (protectedMode) void syncSubscription();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && protectedMode) {
        void syncSubscription();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("storage", applyStoredSubscription);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [applyStoredSubscription, protectedMode, syncSubscription]);

  useEffect(() => {
    if (protectedMode && accessToken) {
      void syncSubscription(accessToken);
    }
  }, [accessToken, protectedMode, syncSubscription]);

  const triggerGate = useCallback((featureTitle: string, requiredTier: PlanTier = "normal") => {
    setGateModal({
      open: true,
      featureTitle,
      requiredTier,
    });
  }, []);

  const t = copy[language] || copy.en;
  useEffect(() => {
    const root = document.documentElement;
    const updateVisibleViewport = () => {
      const view = window.visualViewport;
      const isMobileDevice =
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
        navigator.maxTouchPoints > 0 ||
        window.screen.width <= 820 ||
        (view?.width || window.innerWidth) <= 820;
      root.dataset.mobileDevice = isMobileDevice ? "true" : "false";
      root.style.setProperty("--app-vw", `${view?.width || window.innerWidth}px`);
      root.style.setProperty("--app-vh", `${view?.height || window.innerHeight}px`);
      root.style.setProperty("--app-vx", `${view?.offsetLeft || 0}px`);
      root.style.setProperty("--app-vy", `${view?.offsetTop || 0}px`);
    };
    updateVisibleViewport();
    initializeNativeMobileUI();
    window.addEventListener("resize", updateVisibleViewport);
    window.visualViewport?.addEventListener("resize", updateVisibleViewport);
    window.visualViewport?.addEventListener("scroll", updateVisibleViewport);
    return () => {
      window.removeEventListener("resize", updateVisibleViewport);
      window.visualViewport?.removeEventListener("resize", updateVisibleViewport);
      window.visualViewport?.removeEventListener("scroll", updateVisibleViewport);
      delete root.dataset.mobileDevice;
    };
  }, []);
  const load = async (token?: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    setError("");
    try {
      let activeToken =
        typeof token === "string" && token ? token : accessToken;
      const isDev = typeof document !== "undefined" && document.cookie.includes("neurovia_dev_preview=1");
      if (!activeToken && isDev) {
        setState(DEFAULT_DEV_STATE);
        setRole("caregiver");
        return;
      }
      if (!activeToken)
        throw new Error("Please sign in again to open your care space.");
      let r = await fetch("/api/state", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (r.status === 401 && isDev) {
        setState(DEFAULT_DEV_STATE);
        setRole("caregiver");
        return;
      }
      if (r.status === 401) {
        const { data, error: refreshError } =
          await supabase.auth.refreshSession();
        if (refreshError || !data.session) {
          if (isDev) {
            setState(DEFAULT_DEV_STATE);
            setRole("caregiver");
            return;
          }
          throw new Error("Your session expired. Please sign in again.");
        }
        activeToken = data.session.access_token;
        setAccessToken(activeToken);
        r = await fetch("/api/state", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
      if (!r.ok) {
        if (isDev) {
          setState(DEFAULT_DEV_STATE);
          setRole("caregiver");
          return;
        }
        throw new Error(
          r.status === 401
            ? "Your session expired. Please sign in again."
            : "Your care space could not be loaded.",
        );
      }
      const data = await r.json();
      setState(data);
      setOfflineSavedAt(null);
      if (data.profile?.patient_code) {
        saveOfflineEssentials({
          userId: data.profile.patient_code,
          savedAt: new Date().toISOString(),
          remindersToday: Array.isArray(data.reminders) ? data.reminders : [],
          emergencyCard: data.emergencyCard || null,
          caregiverToday:
            data.profile.role === "caregiver"
              ? {
                  reminders: Array.isArray(data.reminders) ? data.reminders : [],
                  reminderEvents: Array.isArray(data.reminderEvents) ? data.reminderEvents : [],
                }
              : null,
        });
      }
      const clientLang = getClientLanguage();
      const dbLang = data.profile?.preferred_language
        ? normalizeLanguage(data.profile.preferred_language)
        : null;
      const effectiveLang =
        dbLang && (dbLang !== "en" || clientLang === "en" || Boolean(data.profile?.consent_accepted))
          ? dbLang
          : clientLang;
      setLanguage(effectiveLang);
      const doctorPortal = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("portal") === "doctor";
      setRole(!data.profile.consent_accepted && doctorPortal ? "doctor" : data.profile.role);
      setSetup(!data.profile.consent_accepted);
    } catch (e) {
      const uid = state?.profile?.patient_code || "";
      const cached = typeof navigator !== "undefined" && !navigator.onLine && uid ? loadOfflineEssentials(uid) : null;
      if (cached) {
        setOfflineSavedAt(cached.savedAt);
        setState((prev) =>
          prev
            ? {
                ...prev,
                reminders: cached.remindersToday as any,
                ...(cached.caregiverToday ? { reminderEvents: cached.caregiverToday.reminderEvents } : {}),
                emergencyCard: cached.emergencyCard,
              }
            : prev
        );
      } else {
        setError(e instanceof Error ? translateApiError(getClientLanguage(), e.message) : dictionaries[getClientLanguage()].errors.somethingWentWrong);
      }
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!protectedMode) return;
    let active = true;

    const isDev = typeof document !== "undefined" && document.cookie.includes("neurovia_dev_preview=1");
    if (initialToken || isDev) {
      load(initialToken);
    }

    const authTimer = setTimeout(() => {
      if (active) setAuthReady(true);
    }, 1000);

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        let session = data?.session;
        if (!session) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: { session: null } }));
          if (!active) return;
          session = refreshed?.session ?? null;
        }
        clearTimeout(authTimer);
        if (session) {
          setAccessToken(session.access_token);
          if (protectedMode && (!initialToken || initialToken !== session.access_token)) {
            load(session.access_token);
          }
        } else if (protectedMode && !initialToken) {
          const isDev = typeof document !== "undefined" && document.cookie.includes("neurovia_dev_preview=1");
          if (!isDev) {
            window.location.replace("/auth");
          }
        }
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        clearTimeout(authTimer);
        setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (session) {
        setAccessToken(session.access_token);
      } else if (protectedMode && event === "SIGNED_OUT") {
        window.location.replace("/auth");
      }
    });
    return () => {
      active = false;
      clearTimeout(authTimer);
      subscription.unsubscribe();
    };
  }, [protectedMode]);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const post = useCallback((body: Record<string, unknown>) => {
    const requestKey = JSON.stringify(body);
    const existingRequest = inFlightPostsRef.current.get(requestKey);
    if (existingRequest) return existingRequest;

    const request = (async () => {
      const r = await fetch("/api/state", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
          Authorization: `Bearer ${accessToken}`,
        },
        body: requestKey,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(translateApiError(getClientLanguage(), data.error || "Could not save"));
      return data as Record<string, unknown>;
    })().finally(() => {
      inFlightPostsRef.current.delete(requestKey);
    });

    inFlightPostsRef.current.set(requestKey, request);
    return request;
  }, [accessToken]);
  const saveSetup = async () => {
    if (!consent) return;
    await post({ action: "profile", role, language, consent: true });
    setSetup(false);
    await load();
  };
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? t.goodMorning : h < 18 ? t.goodAfternoon : t.goodEvening;
  }, [t]);
  const date = new Intl.DateTimeFormat(appLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const speak = () => {
    const pageSpeech = dashboardView === "progress"
      ? `${t.cognitiveProgress}. ${t.progressIntro}`
      : dashboardView === "reminders"
        ? `${t.remindersPlan}. ${t.remindersIntro}`
        : dashboardView === "games"
          ? `${t.adaptiveGames}. ${t.gamesIntro}`
          : `${t.hello}. ${t.subtitle}. ${t.whatDo}. ${t.viewProgress}. ${t.openReminders}. ${t.playGame}.`;
    void getSpeechSynthesizer().speak(`${greeting}. ${pageSpeech}`, {
      locale: appLocale,
      rate: 0.9,
    });
  };

  if (!protectedMode)
    return <Landing t={t} language={language} setLanguage={setLanguage} />;
  if (!authReady && !state)
    return (
      <LoadingScreen
        message={dict.loading.openingSpace}
        submessage={dict.loading.loadingWorkspace}
      />
    );
  if (loading && !state)
    return (
      <LoadingScreen
        message={dict.loading.openingSpace}
        submessage={dict.loading.preparingData}
      />
    );
  if (error && !state)
    return (
      <div className="loading">
        <ShieldCheck />
        <h1>{dict.errors.couldNotLoad}</h1>
        <p>{error}</p>
        <button className="primary" onClick={() => load()}>
          {dict.errors.tryAgain}
        </button>
        <button
          className="text-link"
          onClick={async () => {
            clearLocalUserData();
            await supabase.auth.signOut();
            window.location.replace("/auth");
          }}
        >
          {dict.errors.signInAgain}
        </button>
      </div>
    );
  if (!state) return null;
  const isCaregiver = state.profile.role === "caregiver",
    isDoctor = state.profile.role === "doctor",
    patientName =
      state.patient?.display_name?.split(" ")[0] || dict.drawer.rolePatient;
  const completed = state.reminders.filter((r) => r.completed).length,
    adherence = state.reminders.length
      ? Math.round((completed / state.reminders.length) * 100)
      : 0;
  const avg = state.sessions.length
    ? Math.round(
        state.sessions.reduce((a, s) => a + s.score, 0) / state.sessions.length,
      )
    : 0;
  const toggleReminder = (id: number) => {
    if (pendingReminderIds.has(id)) return;
    const previous = state;
    setPendingReminderIds((current) => new Set(current).add(id));
    setState({
      ...state,
      reminders: state.reminders.map((reminder) =>
        reminder.id === id
          ? { ...reminder, completed: reminder.completed ? 0 : 1 }
          : reminder,
      ),
    });
    void post({ action: "reminder:toggle", id })
      .catch(() => {
        setState(previous);
        setError(dict.errors.somethingWentWrong);
      })
      .finally(() => {
        setPendingReminderIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
      });
  };
  const sendEmergency = () => {
    triggerHaptic("heavy");
    setSosModalOpen(true);
  };
  const voicePageSummary = dashboardView === "progress"
    ? `${t.cognitiveProgress}. ${t.averageScore} ${state.cognitive.score}/100. ${t.cognitiveLevel} ${state.cognitive.level}/50. ${state.cognitive.rating ? translateClinicalRisk(state.cognitive.rating, normLang) : t.progressIntro}`
    : dashboardView === "reminders"
      ? `${t.reminders}. ${state.reminders.filter((item) => !item.completed).length} ${t.upcoming}, ${completed} ${t.completedTab}. ${t.remindersIntro}`
      : dashboardView === "games"
        ? `${t.adaptiveGames}. ${t.gamesIntro}`
        : dashboardView === "care-team"
          ? `${t.doctorAppointments}. ${t.careTeamIntro}`
          : dashboardView === "safety"
            ? `${t.safetyZone}. ${state.safetyZone?.enabled ? t.boundaryActive : t.notConfigured}`
            : `${greeting} ${state.profile.display_name.split(" ")[0]}. ${t.averageScore} ${state.cognitive.score}/100. ${t.cognitiveLevel} ${state.cognitive.level}/50. ${t.subtitle}`;
  const voiceResultsSummary = `${t.averageScore} ${state.cognitive.score}/100. ${t.cognitiveLevel} ${state.cognitive.level}/50. ${state.cognitive.rating ? translateClinicalRisk(state.cognitive.rating, normLang) : t.buildingBaseline} ${t.supportiveFooter}`;
  const goToView = (view: DashboardView, message: string) => () => {
    setDashboardView(view);
    window.setTimeout(() => {
      const heading = document.querySelector("main h1") as HTMLElement | null;
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return { message };
  };
  const openToolkit = (tab: CareToolkitTab, message: string) => () => {
    setToolkitTab(tab);
    setToolkitOpen(true);
    return { message };
  };
  const voiceConversation = async (question: string) => {
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
      body: JSON.stringify({ question, language }),
    });
    const data = await response.json() as { answer?: string; error?: string };
    if (!response.ok || !data.answer) throw new Error(translateApiError(normLang, data.error || dict.voice.responses.couldNotAnswer));
    return { message: data.answer };
  };
  const voiceActions: VoiceActionMap = {
    GO_HOME: goToView("overview", t.backHome),
    OPEN_DASHBOARD: goToView("overview", t.care),
    GO_BACK: () => {
      if (profileOpen) setProfileOpen(false);
      else if (toolkitOpen) setToolkitOpen(false);
      else if (reminderOpen) setReminderOpen(false);
      else if (game) setGame(null);
      else if (dashboardView !== "overview") setDashboardView("overview");
      else window.history.back();
      return { message: t.backHome };
    },
    OPEN_ANALYSIS: goToView("progress", t.cognitiveProgress),
    OPEN_RESULTS: goToView("progress", t.cognitiveProgress),
    SHOW_RESULTS: goToView("progress", t.cognitiveProgress),
    SHOW_PREVIOUS_RESULTS: goToView("progress", t.aiDecisionHistory),
    OPEN_PROFILE: () => { setProfileOpen(true); return { message: isDoctor ? dict.appExtras.doctorProfileTitle : dict.appExtras.patientInfoHeading }; },
    OPEN_REMINDERS: goToView("reminders", t.remindersPlan),
    OPEN_GAMES: goToView("games", t.adaptiveGames),
    OPEN_CARE_TEAM: goToView("care-team", t.doctorAppointments),
    OPEN_SAFETY: goToView("safety", t.safetyZone),
    LOGOUT: async () => { clearLocalUserData(); await supabase.auth.signOut(); window.location.replace("/"); return { message: t.signout }; },
    ...(isDoctor ? {} : {
      ADD_REMINDER: () => { setReminderOpen(true); return { message: t.add }; },
    }),
    ...(!isDoctor && !isCaregiver ? {
      OPEN_MEMORIES: openToolkit("memories", t.photos),
      OPEN_VOICE_MEMORIES: openToolkit("voice", t.voice),
      OPEN_FAMILY: openToolkit("family", t.family),
      OPEN_PERSONAL_ASSISTANT: openToolkit("assistant", t.myAI),
      OPEN_MEMORY_PRIVACY: openToolkit("privacy", t.privacyTab),
      UPLOAD_FILE: openToolkit("memories", t.addMoment),
      SEND_EMERGENCY: () => { setSosModalOpen(true); return { message: t.emergency }; },
      START_ANALYSIS: () => { setDashboardView("games"); return { message: t.gamesIntro }; },
      ...(state.ai?.recommendation?.activity ? {
        START_RECOMMENDED_GAME: () => { setGame(state.ai!.recommendation.activity); return { message: `${activityText(state.ai!.recommendation.activity, language).name}` }; },
      } : {}),
    } : {}),
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-menu">
          <button
            className="menu-button"
            onClick={() => setNavDrawerOpen(true)}
            aria-label={dict.nav.openMenu}
            aria-expanded={navDrawerOpen}
          >
            <Menu />
          </button>
          <Brand language={normLang} />
        </div>
        <div className="top-actions">
          {activeTier === "none" ? (
            <button
              type="button"
              onClick={() => {
                setPlanModalTier(undefined);
                setPlanModalOpen(true);
              }}
              className="topbar-plan-pill none cursor-pointer"
              title={dict.appExtras.noPlanTitle}
            >
              <Lock style={{ width: 14, height: 14 }} />
              <span className="hidden sm:inline">{dict.appExtras.noPlanLockedBadge}</span>
              <span className="sm:hidden">{dict.appExtras.noPlanLockedShort}</span>
            </button>
          ) : (() => {
            const billingInterval = activeInterval || "monthly";
            const planPrice = getPrice(activeTier, billingInterval);
            const intervalSuffix = billingInterval === "yearly" ? dict.pricing.yearly : dict.pricing.perMonth;
            const localizedTierName = activeTier === "normal" ? dict.pricing.normalName : activeTier === "lite" ? dict.pricing.liteName : dict.pricing.proName;
            return (
              <button
                type="button"
                onClick={() => {
                  setPlanModalTier(activeTier);
                  setPlanModalOpen(true);
                }}
                className={`topbar-plan-pill ${activeTier} cursor-pointer`}
                title={`${localizedTierName} (${formatINR(planPrice)} ${intervalSuffix})`}
              >
                {activeTier === "normal" && <Sparkles style={{ width: 14, height: 14 }} />}
                {activeTier === "lite" && <Zap style={{ width: 14, height: 14 }} />}
                {activeTier === "pro" && <ShieldCheck style={{ width: 14, height: 14 }} />}
                <span>{localizedTierName} ({formatINR(planPrice)})</span>
              </button>
            );
          })()}
          <span className="secure hidden md:inline-flex">
            <ShieldCheck /> {t.privacy}
          </span>
          <button className="icon-text hidden md:inline-flex" onClick={speak} aria-label={dict.nav.readPageSummary}>
            <Volume2 /> <span>{t.listen}</span>
          </button>
          <button
            className="avatar cursor-pointer"
            onClick={() => setSettingsOpen(true)}
            aria-label={dict.nav.settings}
            title={dict.appExtras.settingsTitle}
          >
            <Settings style={{ width: 18, height: 18 }} />
          </button>
        </div>
      </header>

      {/* Navigation Drawer */}
      <AppNavDrawer
        open={navDrawerOpen}
        onOpenChange={setNavDrawerOpen}
        currentView={dashboardView}
        onNavigate={(view) => setDashboardView(view as DashboardView)}
        onOpenPatientProfile={() => setProfileOpen(true)}
        onOpenMemories={() => {
          setToolkitTab("memories");
          setToolkitOpen(true);
        }}
        onOpenFamilyTree={() => {
          setToolkitTab("family");
          setToolkitOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenPlanModal={() => {
          setPlanModalTier(activeTier !== "none" ? activeTier : undefined);
          setPlanModalOpen(true);
        }}
        activeTier={activeTier}
        patientName={state.patient?.display_name || state.profile?.display_name}
        patientCode={!isDoctor ? (state.patient?.patient_code || (state.profile?.role === "patient" ? state.profile?.patient_code : undefined)) : state.doctorProfile?.doctor_code}
        userRole={state.profile?.role}
        isDoctor={isDoctor}
      />

      {/* Settings Dialog (Appearance, Language, Plan, Logout) */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
        lowData={lowData}
        onLowDataChange={handleLowDataChange}
        currentLanguage={language}
        languages={languages}
        onLanguageChange={(newLang) => {
          setLanguage(newLang);
          void post({
            action: "profile",
            role: state.profile.role,
            language: newLang,
            consent: true,
          }).catch(() => {});
        }}
        activeTier={activeTier}
        activeInterval={activeInterval}
        subscriptionExpiresAt={subscriptionExpiresAt}
        onOpenPricingModal={() => {
          setPlanModalTier(activeTier !== "none" ? activeTier : undefined);
          setPlanModalOpen(true);
        }}
        onLogout={async () => {
          clearLocalUserData();
          await supabase.auth.signOut();
          window.location.replace("/");
        }}
        onDeactivateAccount={async () => {
          const res = await fetch("/api/account/deactivate", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            body: JSON.stringify({ confirmation: "DEACTIVATE_MY_ACCOUNT" }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "Could not deactivate account.");
          clearLocalUserData();
          await supabase.auth.signOut();
          window.location.replace("/");
        }}
        onDeleteAccount={async () => {
          const res = await fetch("/api/account/delete", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
            },
            body: JSON.stringify({ confirmation: "DELETE_MY_ACCOUNT" }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || "Could not delete account.");
          clearLocalUserData();
          await supabase.auth.signOut();
          window.location.replace("/");
        }}
        userEmail={state.profile?.patient_code ? `${dict.appExtras.linkDialog.codeLabel}: ${state.profile.patient_code}` : dict.common.privacyBadge}
        userName={state.profile?.display_name || state.patient?.display_name || dict.common.appName}
        userRole={state.profile?.role || "patient"}
      />
      <main className={`main-wrap ${dashboardView === "overview" && !isDoctor ? `overview-composition ${isCaregiver ? "caregiver-overview" : "patient-overview"}` : ""}`}>
        {!isOnline && offlineSavedAt && (
          <div role="status" className="mb-4 p-3 rounded-2xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-950">
            {dict.dashboard.offlineBarPrefix} {new Date(offlineSavedAt).toLocaleString()}
            {willSyncOnline ? ` · ${dict.dashboard.willSyncOnline}` : ""}
          </div>
        )}
        {role === "patient" && <CareLinkApprovals links={state.careLinks || []} save={post} reload={() => load()} />}
        {dashboardView !== "overview" && (
          <button className="back-home" onClick={() => setDashboardView("overview")}>
            <ChevronLeft /> {t.backHome}
          </button>
        )}
        <section className={`welcome ${dashboardView !== "overview" ? "compact" : ""}`}>
          <div>
            <p className="eyebrow">
              {isDoctor ? t.doctorAppointments : isCaregiver ? t.care : t.region}
            </p>
            <h1>
              {dashboardView === "overview"
                ? `${greeting}, ${state.profile.display_name.split(" ")[0]}.`
                : dashboardView === "progress"
                  ? t.cognitiveProgress
                  : dashboardView === "reminders"
                    ? t.remindersPlan
                    : dashboardView === "care-team"
                      ? t.doctorAppointments
                      : dashboardView === "safety"
                        ? t.safetyZone
                        : dashboardView === "daily-activity"
                          ? dict.dashboard.dailyActivity.eyebrow
                          : t.adaptiveGames}
            </h1>
            <p>
              {dashboardView === "progress"
                ? t.progressIntro
                : dashboardView === "reminders"
                  ? t.remindersIntro
                : dashboardView === "games"
                  ? t.gamesIntro
                  : dashboardView === "care-team"
                    ? t.careTeamIntro
                    : dashboardView === "safety"
                      ? t.safetyIntro
                      : dashboardView === "daily-activity"
                        ? dict.dashboard.dailyActivity.subtitle
                    : isCaregiver
                ? `${patientName} — ${t.care}`
                : t.subtitle}
            </p>
            {dashboardView === "overview" && !isDoctor && (
              <div className="hero-actions">
                <button className="primary" onClick={() => setDashboardView(isCaregiver ? "progress" : "games")}>
                  {isCaregiver ? <BarChart3 /> : <Gamepad2 />}
                  {isCaregiver ? t.viewProgress : t.playGame}
                  <ChevronRight />
                </button>
                <button className="secondary" onClick={() => setDashboardView("reminders")}>
                  <ClipboardCheck /> {t.openReminders}
                </button>
                <WeeklyReportButton
                  reportParams={{
                    patientName: state.patient?.display_name || state.profile?.display_name || dict.drawer.rolePatient,
                    patientEmail: state.patient?.display_name,
                    caregiverName: isCaregiver ? state.profile.display_name : dict.drawer.roleCaregiver,
                    doctorName: state.doctorLink?.display_name,
                    sessions: state.sessions,
                    dailyActivities: state.dailyActivities,
                    cognitiveAnalysis: state.cognitiveAnalysis,
                    baseline: state.baseline,
                    burnout: state.burnoutAssessments?.[0],
                  }}
                  label={dict.appExtras.downloadClinicalPdfLabel}
                  variant="outline"
                />
              </div>
            )}
          </div>
          <div className="date-card">
            <CalendarDays />
            <div>
              <b>{t.today}</b>
              <span>{date}</span>
            </div>
          </div>
        </section>
        {isDoctor ? (
          <DoctorDashboard state={state} t={t} language={language} save={post} reload={() => load()} />
        ) : isCaregiver ? (
          <Caregiver
            state={state}
            t={t}
            language={language}
            avg={avg}
            adherence={adherence}
            setLinkOpen={setLinkOpen}
            setReminderOpen={setReminderOpen}
            notifications={state.notifications || []}
            view={dashboardView}
            setView={setDashboardView}
            save={post}
            reload={() => load()}
            token={accessToken}
            activeTier={activeTier}
            triggerGate={triggerGate}
          />
        ) : (
          <Patient
            state={state}
            t={t}
            completed={completed}
            setReminderOpen={setReminderOpen}
            setGame={setGame}
            openToolkit={() => setToolkitOpen(true)}
            toggle={toggleReminder}
            pendingReminderIds={pendingReminderIds}
            sendEmergency={sendEmergency}
            emergencySending={emergencySending}
            view={dashboardView}
            setView={setDashboardView}
            language={language}
            save={post}
            reload={() => load()}
            activeTier={activeTier}
            triggerGate={triggerGate}
          />
        )}
      </main>
      <footer>
        <span>Neurovia</span>
        <p>{t.supportiveFooter}</p>
        <span>{t.privateDesign}</span>
      </footer>
      <Setup
        open={setup}
        t={t}
        role={role}
        setRole={setRole}
        language={language}
        setLanguage={setLanguage}
        consent={consent}
        setConsent={setConsent}
        save={saveSetup}
      />
      {isDoctor ? <DoctorProfileSheet
        open={profileOpen}
        setOpen={setProfileOpen}
        profile={state.doctorProfile || null}
        displayName={state.profile.display_name}
        language={language}
        save={async (details) => { await post({ action: "doctor-profile:update", ...details }); await load(); }}
      /> : <PatientProfileSheet
        open={profileOpen}
        setOpen={setProfileOpen}
        patientName={state.patient?.display_name || state.profile.display_name}
        role={state.profile.role as "patient" | "caregiver"}
        preferredLanguage={state.patient?.preferred_language || state.profile.preferred_language}
        language={language}
        consentAccepted={Boolean(state.patient?.consent_accepted ?? state.profile.consent_accepted)}
        details={state.patientDetails}
        token={accessToken}
        connected={Boolean(state.patient)}
        save={async (details) => {
          await post({ action: "patient-details:update", details });
          await load();
        }}
        reload={() => load()}
        activeTier={activeTier}
        activeInterval={activeInterval}
        subscriptionExpiresAt={subscriptionExpiresAt}
        onOpenPlanModal={() => setPlanModalOpen(true)}
      />}
      <SosEmergencyModal
        open={sosModalOpen}
        setOpen={setSosModalOpen}
        patientName={state.profile.display_name}
        fallbackPhone={state.patientDetails?.emergency_contact_phone || state.patientDetails?.caregiver_phone || ""}
        fallbackName={state.patientDetails?.caregiver_name || dict.appExtras.primaryCaretakerLabel}
        language={language}
        onSosDispatched={() => {
          void load();
        }}
        post={post}
      />
      <ReminderDialog
        open={reminderOpen}
        setOpen={setReminderOpen}
        language={language}
        save={async (form) => {
          await post({ action: "reminder:add", ...form });
          setReminderOpen(false);
          await load();
        }}
      />
      <LinkDialog
        open={linkOpen}
        setOpen={setLinkOpen}
        language={language}
        save={async (code) => {
          await post({ action: "link", code });
          setLinkOpen(false);
          await load();
        }}
      />
      <GameDialog
        name={game}
        level={game ? state.gameLevels?.[game]?.level || 1 : 1}
        language={language}
        t={t}
        close={() => setGame(null)}
            save={async (score, duration, rawMetrics) => {
          const activity = game;
          if (!activity) return;
          const previousProgress = state.gameLevels?.[activity];
          const playedLevel = previousProgress?.level || 1;
          const adaptive = predictDifficulty({
            currentScore: score,
            currentLevel: playedLevel,
            durationSeconds: duration,
            plays: previousProgress?.plays || 0,
            history: state.sessions
              .filter((session) => session.activity === activity)
              .slice(0, 10)
              .map((session) => ({
                score: session.score,
                level: session.level,
                durationSeconds: session.duration_seconds,
              })),
          });
          const optimisticLevel = adaptive.nextLevel;

          setState((current) =>
            current
              ? {
                  ...current,
                  gameLevels: {
                    ...current.gameLevels,
                    [activity]: {
                      level: optimisticLevel,
                      bestScore: Math.max(previousProgress?.bestScore || 0, score),
                      plays: (previousProgress?.plays || 0) + 1,
                    },
                  },
                  aiDecisions: [
                    {
                      id: -Date.now(),
                      activity,
                      score,
                      playedLevel,
                      nextLevel: adaptive.nextLevel,
                      delta: adaptive.delta,
                      confidence: adaptive.confidence,
                      label: adaptive.label,
                      title:
                        adaptive.delta < 0
                          ? "Difficulty reduced"
                          : adaptive.delta === 0
                            ? "Level kept steady"
                            : adaptive.delta === 1
                              ? "Next level unlocked"
                              : "Two-level challenge unlocked",
                      reason: adaptive.reason,
                      completedAt: new Date().toISOString(),
                      model: adaptive.model,
                    },
                    ...(current.aiDecisions || []),
                  ].slice(0, 12),
                }
              : current,
          );
          setGame(null);

          void post({
            action: "session:add",
            activity,
            score,
            duration,
            ...(rawMetrics ? { rawMetrics } : {}),
          })
            .then((result) => {
              setState((current) => {
                if (!current) return current;
                const progress = current.gameLevels?.[activity];
                return {
                  ...current,
                  gameLevels: {
                    ...current.gameLevels,
                    [activity]: {
                      level: Number(result.nextLevel) || optimisticLevel,
                      bestScore: Math.max(progress?.bestScore || 0, score),
                      plays: progress?.plays || (previousProgress?.plays || 0) + 1,
                    },
                  },
                };
              });
              void load();
            })
            .catch(() => {
              setState((current) => {
                if (!current) return current;
                const gameLevels = { ...current.gameLevels };
                if (previousProgress) gameLevels[activity] = previousProgress;
                else delete gameLevels[activity];
                return { ...current, gameLevels };
              });
              setError(dict.errors.somethingWentWrong);
            });
          }}
        family={state.family || []}
        memories={state.memories || []}
        accessToken={accessToken}
      />
      <CareToolkit
        open={toolkitOpen}
        setOpen={setToolkitOpen}
        token={accessToken}
        cognitive={state.cognitive}
        language={language}
        requestedTab={toolkitTab}
        setRequestedTab={setToolkitTab}
        activeTier={activeTier}
        triggerGate={triggerGate}
      />
      <VoiceAssistant
        context={{
          view: dashboardView,
          role: state.profile.role,
          language,
          locale: appLocale,
          pageSummary: voicePageSummary,
          resultsSummary: voiceResultsSummary,
          actions: voiceActions,
          converse: voiceConversation,
          onLanguageChange: async (next) => {
            setLanguage(next);
            await post({ action: "profile", role: state.profile.role, language: next, consent: true });
          },
        }}
      />
      <SubscriptionGateDialog
        open={gateModal.open}
        onOpenChange={(open) => setGateModal((prev) => ({ ...prev, open }))}
        featureTitle={gateModal.featureTitle}
        requiredTier={gateModal.requiredTier}
        currentTier={activeTier}
        onOpenPlansModal={(tier) => {
          setPlanModalTier(tier);
          setPlanModalOpen(true);
        }}
      />
      <InAppPricingModal
        open={planModalOpen}
        onOpenChange={setPlanModalOpen}
        activeTier={activeTier}
        activeInterval={activeInterval}
        subscriptionExpiresAt={subscriptionExpiresAt}
        token={accessToken}
        initialSelectedTier={planModalTier}
        onSubscriptionUpdated={(sub) => {
          setActiveTier(sub.tier);
          setActiveInterval(sub.interval);
          setSubscriptionExpiresAt(sub.expiresAt || null);
          void syncSubscription(accessToken);
        }}
      />
      <MobileForceUpdateDialog />
    </div>
  );
}

function Brand({ language = "en" }: { language?: string }) {
  const dict = dictionaries[normalizeLanguage(language)];
  return (
    <div className="brand">
      <span className="brand-mark">
        <Brain />
      </span>
      <span>
        <b>{dict.common.appName}</b>
        <small>{dict.common.tagline}</small>
      </span>
    </div>
  );
}
function Landing({
  t,
  language,
  setLanguage,
}: {
  t: Record<string, string>;
  language: string;
  setLanguage: (v: string) => void;
}) {
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const pr = dict.pricing;
  const mv = dict.marketing.homeView;
  return (
    <main className="landing">
      <nav>
        <Brand language={normLang} />
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <a
            href="/overview"
            style={{ fontSize: "14px", fontWeight: 600, color: "#615443", textDecoration: "none" }}
          >
            {dict.nav.overview}
          </a>
          <a
            href="/pricing"
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#29231d",
              background: "#efe8de",
              padding: "7px 15px",
              borderRadius: "100px",
              border: "1px solid #ded5c6",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 1px 4px rgba(41, 35, 29, 0.05)",
            }}
          >
            <Sparkles style={{ width: 14, height: 14, color: "#857159" }} />
            <span>{dict.nav.upgradePlan} (₹49)</span>
          </a>
          <label className="language">
            <Languages />
            <select
              aria-label={dict.nav.switchLanguage}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </nav>
      <section className="landing-grid">
        <div className="hero-copy">
          <span className="privacy-pill">
            <ShieldCheck /> {t.secureFamily}
          </span>
          <h1>{t.landingTitle}</h1>
          <p>{t.landingSubtitle}</p>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
            <a className="primary sign-in" href="/auth">
              {t.signin}
              <ChevronRight />
            </a>
            <a
              href="/pricing"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 20px",
                borderRadius: "14px",
                background: "#29231d",
                color: "#faf8f5",
                fontWeight: 700,
                fontSize: "14px",
                textDecoration: "none",
                boxShadow: "0 4px 14px rgba(41, 35, 29, 0.15)",
              }}
            >
              <Sparkles style={{ width: 16, height: 16, color: "#d8c3a5" }} />
              {dict.appExtras.viewCarePlansFrom1}
            </a>
            <a className="doctor-entry" href="/auth?portal=doctor"><Stethoscope /> {dict.nav.doctorPortal}</a>
          </div>
          <div className="trust">
            <span>
              <Check />
              {t.encrypted}
            </span>
            <span>
              <Check />
              {t.controlAccess}
            </span>
          </div>
        </div>
        <div className="hero-orbit">
          <div className="orbit one">
            <HeartHandshake />
          </div>
          <div className="orbit two">
            <Bell />
          </div>
          <div className="brain-card">
            <div className="glow">
              <Brain />
            </div>
            <b>{t.calmPath}</b>
            <span>{t.builtFor}</span>
          </div>
        </div>
      </section>

      {/* Embedded Subscription & Care Plans Section Directly on Homepage */}
      <section
        id="subscription-plans"
        style={{
          maxWidth: "1140px",
          margin: "40px auto 60px",
          padding: "0 20px",
          textAlign: "center",
        }}
      >
        <div style={{ maxWidth: "680px", margin: "0 auto 36px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "100px",
              background: "#efe8de",
              border: "1px solid #ded5c6",
              color: "#524433",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "12px",
            }}
          >
            <Sparkles style={{ width: 14, height: 14, color: "#857159" }} />
            <span>{pr.homeTiersEyebrow}</span>
          </div>
          <h2
            style={{
              fontFamily: "var(--font-display, Georgia, serif)",
              fontSize: "clamp(28px, 4vw, 42px)",
              fontWeight: 800,
              color: "#29231d",
              letterSpacing: "-0.02em",
              margin: "0 0 10px",
              lineHeight: 1.2,
            }}
          >
            {pr.homeTiersTitle}
          </h2>
          <p style={{ color: "#665846", fontSize: "15px", margin: 0, lineHeight: 1.6 }}>
            {pr.homeTiersSubtitle}
          </p>
        </div>

        {/* 3 Pricing Cards Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: "24px",
            alignItems: "stretch",
            textAlign: "left",
          }}
        >
          {/* Card 1: Normal */}
          <div
            style={{
              background: "#fffdfa",
              border: "1px solid #ded5c6",
              borderRadius: "24px",
              padding: "28px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 4px 20px rgba(41, 35, 29, 0.04)",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  padding: "4px 10px",
                  borderRadius: "100px",
                  background: "#f0ebe2",
                  color: "#524433",
                  border: "1px solid #ddd3c2",
                  display: "inline-block",
                  marginBottom: "12px",
                }}
              >
                {pr.homeTiersTokenBadge}
              </span>
              <h3 style={{ fontFamily: "Georgia, serif", fontSize: "24px", fontWeight: 700, color: "#29231d", margin: "0 0 6px" }}>
                {pr.normalName}
              </h3>
              <p style={{ fontSize: "13px", color: "#665846", margin: "0 0 18px", lineHeight: 1.5 }}>
                {pr.normalTagline}
              </p>
              <div style={{ borderTop: "1px solid #eee8dc", paddingTop: "14px", marginBottom: "18px" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                  <span style={{ fontFamily: "Georgia, serif", fontSize: "36px", fontWeight: 800, color: "#29231d" }}>₹49</span>
                  <span style={{ fontSize: "13px", color: "#786b59" }}>{pr.perMonth}</span>
                </div>
                <div style={{ fontSize: "11px", color: "#786b59", marginTop: "2px" }}>{pr.normalPriceDesc}</div>
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: "12px", color: "#524433", display: "flex", flexDirection: "column", gap: "8px" }}>
                {pr.normalFeatures.slice(0, 5).map((feat) => (
                  <li key={feat} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Check style={{ width: 14, height: 14, color: "#423527", flexShrink: 0 }} /> {feat}
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ marginTop: "28px" }}>
              <a
                href="/pricing"
                style={{
                  display: "block",
                  textAlign: "center",
                  padding: "12px",
                  borderRadius: "14px",
                  background: "#efe8de",
                  border: "1px solid #d6cbba",
                  color: "#29231d",
                  fontWeight: 700,
                  fontSize: "13px",
                  textDecoration: "none",
                }}
              >
                {pr.normalCta}
              </a>
            </div>
          </div>

          {/* Card 2: Lite (Featured) */}
          <div
            style={{
              background: "#ffffff",
              border: "2px solid #806c57",
              borderRadius: "24px",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 8px 30px rgba(41, 35, 29, 0.08)",
            }}
          >
            <div
              style={{
                background: "#332a21",
                color: "#faf8f5",
                padding: "8px 16px",
                textAlign: "center",
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <Zap style={{ width: 14, height: 14, color: "#d8c3a5" }} />
              {pr.homeTiersMostPopular}
            </div>
            <div style={{ padding: "24px 28px 28px", display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    padding: "4px 10px",
                    borderRadius: "100px",
                    background: "#ede5d8",
                    color: "#42372a",
                    border: "1px solid #ded4c5",
                    display: "inline-block",
                    marginBottom: "12px",
                  }}
                >
                  {pr.liteSubtitle}
                </span>
                <h3 style={{ fontFamily: "Georgia, serif", fontSize: "24px", fontWeight: 700, color: "#29231d", margin: "0 0 6px" }}>
                  {pr.liteName}
                </h3>
                <p style={{ fontSize: "13px", color: "#665846", margin: "0 0 18px", lineHeight: 1.5 }}>
                  {pr.liteTagline}
                </p>
                <div style={{ borderTop: "1px solid #eee8dc", paddingTop: "14px", marginBottom: "18px" }}>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                    <span style={{ fontFamily: "Georgia, serif", fontSize: "36px", fontWeight: 800, color: "#29231d" }}>₹199</span>
                    <span style={{ fontSize: "13px", color: "#786b59" }}>{pr.perMonth}</span>
                  </div>
                  <div style={{ fontSize: "11px", color: "#5c4e3f", marginTop: "2px" }}>₹1,499 {pr.homeTiersAnnualNote}</div>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: "12px", color: "#524433", display: "flex", flexDirection: "column", gap: "8px" }}>
                  {pr.liteFeatures.slice(0, 4).map((feat) => (
                    <li key={feat} style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
                      <Check style={{ width: 14, height: 14, color: "#423527", flexShrink: 0 }} /> {feat}
                    </li>
                  ))}
                  <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Check style={{ width: 14, height: 14, color: "#423527", flexShrink: 0 }} /> {mv.nineLanguages}
                  </li>
                </ul>
              </div>
              <div style={{ marginTop: "28px" }}>
                <a
                  href="/pricing"
                  style={{
                    display: "block",
                    textAlign: "center",
                    padding: "12px",
                    borderRadius: "14px",
                    background: "#332a21",
                    color: "#faf8f5",
                    fontWeight: 700,
                    fontSize: "13px",
                    textDecoration: "none",
                    boxShadow: "0 2px 8px rgba(51, 42, 33, 0.2)",
                  }}
                >
                  {pr.liteCta} →
                </a>
              </div>
            </div>
          </div>

          {/* Card 3: Pro */}
          <div
            style={{
              background: "#faf6ee",
              border: "2px solid #806c57",
              borderRadius: "24px",
              padding: "28px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 4px 20px rgba(41, 35, 29, 0.05)",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  padding: "4px 10px",
                  borderRadius: "100px",
                  background: "#ebdcc8",
                  color: "#382c1e",
                  border: "1px solid #dac7b0",
                  display: "inline-block",
                  marginBottom: "12px",
                }}
              >
                {pr.homeTiersClinicalBadge}
              </span>
              <h3 style={{ fontFamily: "Georgia, serif", fontSize: "24px", fontWeight: 700, color: "#29231d", margin: "0 0 6px" }}>
                {pr.proName}
              </h3>
              <p style={{ fontSize: "13px", color: "#665846", margin: "0 0 18px", lineHeight: 1.5 }}>
                {pr.proTagline}
              </p>
              <div style={{ borderTop: "1px solid #eee8dc", paddingTop: "14px", marginBottom: "18px" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                  <span style={{ fontFamily: "Georgia, serif", fontSize: "36px", fontWeight: 800, color: "#29231d" }}>₹299</span>
                  <span style={{ fontSize: "13px", color: "#786b59" }}>{pr.perMonth}</span>
                </div>
                <div style={{ fontSize: "11px", color: "#5c4e3f", marginTop: "2px" }}>₹2,399 {pr.homeTiersAnnualNote}</div>
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: "12px", color: "#524433", display: "flex", flexDirection: "column", gap: "8px" }}>
                {pr.proFeatures.slice(0, 5).map((feat) => (
                  <li key={feat} style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
                    <Check style={{ width: 14, height: 14, color: "#423527", flexShrink: 0 }} /> {feat}
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ marginTop: "28px" }}>
              <a
                href="/pricing"
                style={{
                  display: "block",
                  textAlign: "center",
                  padding: "12px",
                  borderRadius: "14px",
                  background: "#1c1611",
                  color: "#faf8f5",
                  fontWeight: 700,
                  fontSize: "13px",
                  textDecoration: "none",
                  boxShadow: "0 2px 8px rgba(28, 22, 17, 0.2)",
                }}
              >
                {pr.proCta} →
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Callout link to full pricing */}
        <div style={{ marginTop: "32px", textAlign: "center" }}>
          <a
            href="/pricing"
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: "#5c4e3f",
              textDecoration: "underline",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span>{pr.homeTiersCompareLink}</span>
            <ArrowRight style={{ width: 16, height: 16 }} />
          </a>
        </div>
      </section>
      <footer style={{ borderTop: "1px solid #e5dfd4", padding: "24px 20px", textAlign: "center", fontSize: "13px", color: "#786b59" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "20px", marginBottom: "12px", fontWeight: 600 }}>
          <a href="/pricing" style={{ color: "#29231d", textDecoration: "none" }}>{dict.pricing.badge}</a>
          <a href="/overview" style={{ color: "#615443", textDecoration: "none" }}>{dict.marketing.footer.overviewLink}</a>
          <a href="/auth" style={{ color: "#615443", textDecoration: "none" }}>{dict.auth.signIn}</a>
          <a href="/auth?portal=doctor" style={{ color: "#615443", textDecoration: "none" }}>{dict.auth.doctorPortal}</a>
        </div>
        <span>{dict.common.appName}</span>
        <p>{t.footerDisclaimer}</p>
        <span>{t.northeast}</span>
      </footer>
    </main>
  );
}
function Patient({
  state,
  t,
  completed,
  setReminderOpen,
  setGame,
  openToolkit,
  toggle,
  pendingReminderIds,
  sendEmergency,
  emergencySending,
  view,
  setView,
  language,
  save,
  reload,
  activeTier = "none",
  triggerGate,
}: {
  state: State;
  t: Record<string, string>;
  completed: number;
  setReminderOpen: (v: boolean) => void;
  setGame: (v: string) => void;
  openToolkit: () => void;
  toggle: (id: number) => void;
  pendingReminderIds: Set<number>;
  sendEmergency: () => void;
  emergencySending: boolean;
  view: DashboardView;
  setView: (view: DashboardView) => void;
  language: string;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  activeTier?: ActiveTier;
  triggerGate: (title: string, requiredTier: PlanTier) => void;
}) {
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  const [reminderView, setReminderView] = useState<"upcoming" | "completed">("upcoming");
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [dismissedDueIds, setDismissedDueIds] = useState<Set<number>>(() => new Set());
  const upcomingReminders = state.reminders.filter((r) => !r.completed);
  const completedReminders = state.reminders
    .filter((r) => r.completed)
    .sort((a, b) => new Date(b.due_at).getTime() - new Date(a.due_at).getTime());
  const reminderList = (items: Reminder[], emptyText: string, canAdd = false) =>
    items.length ? (
      items.map((r) => (
        <button
          key={r.id}
          className={`reminder ${r.completed ? "complete" : ""} ${pendingReminderIds.has(r.id) ? "is-pending" : ""}`}
          disabled={pendingReminderIds.has(r.id)}
          aria-busy={pendingReminderIds.has(r.id)}
          onClick={() => toggle(r.id)}
        >
          <span className="check-ring">
            {r.completed ? <Check /> : <Clock3 />}
          </span>
          <span>
            <time>
              {new Intl.DateTimeFormat(locale, {
                hour: "numeric",
                minute: "2-digit",
              }).format(new Date(r.due_at))}
            </time>
            <b>{r.title}</b>
            <small>{r.completed ? t.done : r.note || t.tapComplete}</small>
          </span>
        </button>
      ))
    ) : (
      <div className="empty reminder-empty">
        {canAdd ? <Bell /> : <Check />}
        <p>{emptyText}</p>
        {canAdd && <button onClick={() => setReminderOpen(true)}>{t.add}</button>}
      </div>
    );
  const progressAccess = canAccessFeature("clinical_cdr", activeTier);
  const remindersAccess = canAccessFeature("reminders_basic", activeTier);
  const gamesAccess = canAccessFeature("game_core", activeTier);
  const careTeamAccess = canAccessFeature("doctor_portal", activeTier);
  const safetyAccess = canAccessFeature("geofence_sms", activeTier);
  const sosAccess = canAccessFeature("sos_manual", activeTier);
  const memoriesAccess = canAccessFeature("memories_basic", activeTier);
  const planDisplayName = (reqTier: PlanTier) =>
    reqTier === "normal" ? dict.pricing.normalName : reqTier === "lite" ? dict.pricing.liteName : dict.pricing.proName;

  return (
    <>
      {view === "overview" && (
      <>
      {(() => {
        const dueReminder = (state.reminders || []).find((r: any) => !dismissedDueIds.has(r.id) && isReminderDue(r));
        if (!dueReminder) return null;
        return (
          <DueReminderCard
            reminder={dueReminder}
            onConfirm={async (id, status) => {
              const actedAt = new Date().toISOString();
              const uid = state.profile?.patient_code || "";
              const markDismissed = () =>
                setDismissedDueIds((prev) => {
                  const next = new Set(prev);
                  next.add(id);
                  return next;
                });
              if (status === "done" && typeof navigator !== "undefined" && !navigator.onLine) {
                if (uid) queueOfflineReminderDone(uid, id, actedAt);
                markDismissed();
                return;
              }
              try {
                await save({ action: "reminder:confirm", id, status, actedAt });
                markDismissed();
                await reload();
              } catch (err) {
                const isNetworkFailure =
                  (typeof navigator !== "undefined" && !navigator.onLine) ||
                  err instanceof TypeError;
                if (status === "done" && uid && isNetworkFailure) {
                  queueOfflineReminderDone(uid, id, actedAt);
                  markDismissed();
                  return;
                }
                throw err;
              }
            }}
          />
        );
      })()}
      <section className="cognitive-banner">
        <div className="score-orb">
          <Brain />
          <strong>{state.cognitive.score || "—"}</strong>
        </div>
        <div>
          <p className="eyebrow">{t.memoryPerformance}</p>
          <h2>
            {state.cognitive.rating ? translateClinicalRisk(state.cognitive.rating, normLang) : t.buildingBaseline} · {t.cognitiveLevel}{" "}
            {state.cognitive.level} / 50
          </h2>
          <p>
            {state.cognitive.score
              ? `${t.averageScore} ${state.cognitive.score}/100. ${state.cognitive.trend >= 0 ? t.steadyImproving : t.lighterSession}`
              : t.startBaseline}
          </p>
        </div>
        <button
          className="primary big-action"
          onClick={() => !memoriesAccess.allowed ? triggerGate(t.lifeStory, "normal") : openToolkit()}
        >
          {!memoriesAccess.allowed ? <Lock style={{ width: 14, height: 14 }} /> : <Images />}
          <span>{t.memoriesFamily}{!memoriesAccess.allowed ? ` (🔒 ${dict.appExtras.unlockBtn})` : ""}</span>
        </button>
        <button
          className="emergency-button"
          disabled={emergencySending}
          aria-busy={emergencySending}
          onClick={() => !sosAccess.allowed ? triggerGate(dict.appExtras.sosModal.title, "normal") : sendEmergency()}
        >
          {!sosAccess.allowed ? `🔒 ${dict.appExtras.sosModal.title} (${dict.appExtras.unlockBtn})` : `🚨 ${emergencySending ? dict.common.saving : t.emergency}`}
        </button>
      </section>
      <nav className="care-signal-strip" aria-label={t.careSpace}>
        <button onClick={() => !remindersAccess.allowed ? triggerGate(t.remindersPlan, "normal") : setView("reminders")}>
          <span>{t.today} {!remindersAccess.allowed ? "🔒" : ""}</span>
          <strong>{upcomingReminders.length} {t.upcoming}</strong>
        </button>
        <button onClick={() => !gamesAccess.allowed ? triggerGate(t.adaptiveGames, "normal") : setView("games")}>
          <span>{t.aiPick} {!gamesAccess.allowed ? "🔒" : ""}</span>
          <strong>{state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}</strong>
        </button>
        <button onClick={() => !careTeamAccess.allowed ? triggerGate(t.doctorAppointments, "pro") : setView("care-team")}>
          <span>{t.careTeam} {!careTeamAccess.allowed ? "🔒" : ""}</span>
          <strong>{state.doctorLink?.display_name || t.connectDoctor}</strong>
        </button>
      </nav>
      <section className="home-launches mb-8" aria-labelledby="home-launches-title">
        <div className="home-launches-head mb-6">
          <div>
            <h2 id="home-launches-title" className="text-2xl sm:text-3xl font-bold text-ink">
              {t.whatDo}
            </h2>
            <p className="text-base text-ink-soft mt-1">{t.chooseArea}</p>
          </div>
        </div>

        {/* Dedicated Standalone Full-Width SOS Alert Band */}
        <div className="mb-6 space-y-3">
          <SosAlertBand
            onTriggerSos={() => !sosAccess.allowed ? triggerGate(dict.appExtras.sosModal.title, "normal") : sendEmergency()}
            title={t.emergency || dict.appExtras.sosModal.title}
            description={dict.appExtras.sosModal.notifyingDesc}
            buttonLabel={dict.appExtras.sosModal.sendNowBtn}
            isLocked={!sosAccess.allowed}
          />
          <button
            type="button"
            onClick={() => setView("emergency-card")}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl border-2 border-rose-300 bg-white hover:bg-rose-50 text-rose-900 font-bold text-sm flex items-center justify-between transition cursor-pointer"
          >
            <span>{dict.dashboard.emergencyCard.title} — {dict.dashboard.emergencyCard.tileSubtitle}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* 5 Distinct Feature Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <FeatureTile
            title={t.viewProgress}
            detail={`${state.cognitive.score || "—"}/100 ${t.recentAverage}`}
            icon={<BarChart3 className="w-5 h-5" />}
            isLocked={!progressAccess.allowed}
            requiredPlan="pro"
            onClick={() => !progressAccess.allowed ? triggerGate(t.cognitiveProgress, "pro") : setView("progress")}
          />
          <FeatureTile
            title={t.openReminders}
            detail={`${upcomingReminders.length} ${t.upcoming} · ${completedReminders.length} ${t.completedTab}`}
            icon={<ClipboardCheck className="w-5 h-5" />}
            isLocked={!remindersAccess.allowed}
            requiredPlan="normal"
            onClick={() => !remindersAccess.allowed ? triggerGate(t.remindersPlan, "normal") : setView("reminders")}
          />
          <FeatureTile
            title={t.playGame}
            detail={state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}
            icon={<Gamepad2 className="w-5 h-5" />}
            isLocked={!gamesAccess.allowed}
            requiredPlan="normal"
            onClick={() => !gamesAccess.allowed ? triggerGate(t.adaptiveGames, "normal") : setView("games")}
          />
          <FeatureTile
            title={t.doctorAppointments}
            detail={state.doctorLink?.display_name || t.connectDoctor}
            icon={<Stethoscope className="w-5 h-5" />}
            isLocked={!careTeamAccess.allowed}
            requiredPlan="pro"
            onClick={() => !careTeamAccess.allowed ? triggerGate(t.doctorAppointments, "pro") : setView("care-team")}
          />
          <FeatureTile
            title={t.mySafetyZone}
            detail={state.safetyZone?.enabled ? (state.safetyZone.patient_consent_at ? t.sharingActive : t.consentNeeded) : t.notActive}
            icon={<MapPin className="w-5 h-5" />}
            isLocked={!safetyAccess.allowed}
            requiredPlan="lite"
            onClick={() => !safetyAccess.allowed ? triggerGate(t.mySafetyZone, "lite") : setView("safety")}
          />
        </div>
      </section>
      </>
      )}
      {view === "progress" && <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-surface border border-line shadow-xs my-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-deep bg-sky-50 px-2.5 py-1 rounded-full border border-sky-100">
            {dict.appExtras.clinicalDocsCard.eyebrow}
          </span>
          <h3 className="text-lg font-bold text-deep-navy mt-1">{dict.appExtras.clinicalDocsCard.title}</h3>
          <p className="text-xs text-ink-soft">{dict.appExtras.clinicalDocsCard.desc}</p>
        </div>
        <WeeklyReportButton
          reportParams={{
            patientName: state.patient?.display_name || state.profile?.display_name || dict.drawer.rolePatient,
            patientEmail: state.patient?.display_name,
            caregiverName: dict.drawer.roleCaregiver,
            doctorName: state.doctorLink?.display_name,
            sessions: state.sessions,
            dailyActivities: state.dailyActivities,
            cognitiveAnalysis: state.cognitiveAnalysis,
            baseline: state.baseline,
            burnout: state.burnoutAssessments?.[0],
          }}
          label={dict.appExtras.downloadClinicalPdfLabel}
          variant="primary"
        />
      </div>
      <ClinicalRiskDashboard
        report={state.clinicalRisk}
        weeklyReport={state.clinicalRiskWeekly}
        language={language}
        t={t}
      />
      <DomainRadarChart
        analysis={state.cognitiveAnalysis}
        baseline={state.baseline}
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveHeatmapCalendar
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        onPlay={(activity) => setGame(activity)}
        language={language}
        t={t}
      />
      <ModelDecisionTimeline decisions={state.aiDecisions || []} language={language} t={t} />
      </>}
      {view === "emergency-card" && (
        <EmergencyCardView
          card={(state as any).emergencyCard || null}
          canEdit={false}
          onBack={() => setView("overview")}
        />
      )}
      {view === "reminders" && <>
      <section className="section-head">
        <div>
          <p className="eyebrow">{t.today}</p>
          <h2>{t.reminders}</h2>
        </div>
        <button className="secondary" onClick={() => setReminderOpen(true)}>
          <Plus />
          {t.add}
        </button>
      </section>
      <div className="patient-grid">
        <div className="reminder-panel">
          <div className="reminder-switch" role="tablist" aria-label={t.reminders}>
              <button role="tab" aria-selected={reminderView === "upcoming"} className={reminderView === "upcoming" ? "active" : ""} onClick={() => setReminderView("upcoming")}>
                {t.upcoming} <span>{upcomingReminders.length}</span>
              </button>
              <button role="tab" aria-selected={reminderView === "completed"} className={reminderView === "completed" ? "active" : ""} onClick={() => setReminderView("completed")}>
                {t.completedTab} <span>{completedReminders.length}</span>
              </button>
          </div>
          <div className="reminder-content" role="tabpanel">
            {reminderView === "upcoming" ? (
              reminderList(upcomingReminders, t.noUpcoming, true)
            ) : (
              <>
                <div className="completed-summary"><Check /><div><b>{completedReminders.length} {t.tasksCompleted}</b><span>{t.recentFirst}</span></div></div>
                <div className="completed-reminder-list">
                  {reminderList(showAllCompleted ? completedReminders : completedReminders.slice(0, 4), t.noCompleted)}
                </div>
                {completedReminders.length > 4 && <button className="completed-toggle" onClick={() => setShowAllCompleted((value) => !value)}>{showAllCompleted ? t.showFewer : `${t.viewAll} ${completedReminders.length}`}</button>}
              </>
            )}
          </div>
          <div className="goal">
            <span>{completed} / {state.reminders.length} {t.done}</span>
            <Progress
              value={state.reminders.length ? (completed / state.reminders.length) * 100 : 0}
              aria-label={t.adherence}
            />
          </div>
        </div>
        <aside className="code-card">
          <ShieldCheck />
          <p>{t.share}</p>
          <strong>{state.profile.patient_code}</strong>
          <small>{t.shareCaregiverOnly}</small>
        </aside>
      </div>
      </>}
      {view === "games" && <>
      <section className="section-head garden">
        <div>
          <p className="eyebrow">
            <Sparkles /> {t.activities}
          </p>
          <h2>{t.adaptiveGames}</h2>
        </div>
        <span className="adaptive-note">
          <BarChart3 /> {t.adaptiveLevels}
        </span>
      </section>
      <div className="activity-grid">
        {activities.map((a) => {
          const progress = state.gameLevels?.[a.name];
          const gameLevel = progress?.level || 1;
          const recommended = state.ai?.recommendation.activity === a.name;
          const translated = activityText(a.name, language);
          const access = isGameAllowed(a.name, activeTier);
          return (
            <article
              className={`activity-card ${a.tone} ${recommended ? "recommended-game" : ""} ${!access.allowed ? "card-locked" : ""}`}
              key={a.name}
              onClick={!access.allowed ? () => triggerGate(translated.name || a.name, access.requiredTier) : undefined}
            >
              {!access.allowed && (
                <div className={`locked-corner-pill ${access.requiredTier}`}>
                  <Lock style={{ width: 10, height: 10 }} />
                  <span>{planDisplayName(access.requiredTier)} ({formatINR(access.price)})</span>
                </div>
              )}
              <span className="activity-icon">{a.icon}</span>
              <div>
                {!access.allowed ? (
                  <span className={`plan-lock-badge ${access.requiredTier}`}>
                    <Lock style={{ width: 11, height: 11 }} /> {dict.appExtras.requiresPlanPrefix} {planDisplayName(access.requiredTier)} ({formatINR(access.price)})
                  </span>
                ) : (
                  recommended && <span className="ai-pick"><Sparkles /> {t.aiPick}</span>
                )}
                <h3>{translated.name}</h3>
                <p>{translated.desc}</p>
                <span className="level">
                  {t.level} {gameLevel}/50 · {t.best} {progress?.bestScore || 0}/100
                </span>
              </div>
              <button
                aria-label={`${t.play} ${translated.name}`}
                className={!access.allowed ? "locked-btn" : ""}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!access.allowed) {
                    triggerGate(translated.name || a.name, access.requiredTier);
                  } else {
                    setGame(a.name);
                  }
                }}
              >
                {!access.allowed ? (
                  <>
                    <Lock style={{ width: 13, height: 13 }} />
                    <span>{dict.appExtras.unlockBtn}</span>
                  </>
                ) : (
                  <>
                    {t.play}
                    <ChevronRight />
                  </>
                )}
              </button>
              <Progress
                value={progress?.bestScore || 0}
                aria-label={`${translated.name} ${t.best}`}
              />
            </article>
          );
        })}
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="patient" t={t} save={save} reload={reload} language={language} />}
      {view === "safety" && <SafetyZonePanel state={state} role="patient" t={t} save={save} reload={reload} language={language} />}
    </>
  );
}
function Caregiver({
  state,
  t,
  avg,
  adherence,
  setLinkOpen,
  setReminderOpen,
  notifications,
  view,
  setView,
  save,
  reload,
  token = "",
  language = "en",
  activeTier = "none",
  triggerGate,
}: {
  state: State;
  t: Record<string, string>;
  avg: number;
  adherence: number;
  setLinkOpen: (v: boolean) => void;
  setReminderOpen: (v: boolean) => void;
  notifications: { id: number; kind: string; message: string; created_at: string; read_at: string | null }[];
  view: DashboardView;
  setView: (view: DashboardView) => void;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  token?: string;
  language?: string;
  activeTier?: ActiveTier;
  triggerGate: (title: string, requiredTier: PlanTier) => void;
}) {
  const cgProgressAccess = canAccessFeature("clinical_cdr", activeTier);
  const cgRemindersAccess = canAccessFeature("reminders_basic", activeTier);
  const cgDailyAccess = canAccessFeature("reminders_basic", activeTier);
  const cgCareTeamAccess = canAccessFeature("doctor_portal", activeTier);
  const cgSafetyAccess = canAccessFeature("geofence_sms", activeTier);
  const cgBurnoutAccess = canAccessFeature("burnout_checkin", activeTier);
  const cgPdfAccess = canAccessFeature("clinical_pdf", activeTier);
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  if (!state.patient)
    return (
      <div className="connect-empty">
        <div className="link-visual">
          <Link2 />
        </div>
        <h2>{t.connect}</h2>
        <p>
          {dict.appExtras.askPatientCodeHint}
        </p>
        <button className="primary" onClick={() => setLinkOpen(true)}>
          <Link2 />
          {t.connect}
        </button>
      </div>
    );
  const week = state.sessions.filter(
    (s) => Date.now() - new Date(s.completed_at).getTime() < 604800000,
  );
  return (
    <>
      {view === "emergency-card" && (
        <EmergencyCardView
          card={(state as any).emergencyCard || null}
          canEdit={true}
          onSave={async (cardData) => {
            await save({ action: "emergency-card:save", card: cardData });
            await reload();
          }}
          onBack={() => setView("overview")}
        />
      )}
      {(view === "overview" || view === "games") && <>
      {notifications.length > 0 && <section className="alert-feed"><h2>{t.careNotifications}</h2>{notifications.map((n) => <div className="alert-item" key={n.id}><b>{n.kind === "emergency" ? `🚨 ${t.emergencyAlert}` : n.kind}</b><span>{n.message}</span><small>{new Date(n.created_at).toLocaleString(locale)}</small></div>)}</section>}
      <div className="stat-grid">
        <article>
          <span>
            <Activity /> {t.sessions}
          </span>
          <strong>{week.length}</strong>
          <small>{state.patient.display_name}</small>
        </article>
        <article>
          <span>
            <Brain /> {t.comfort}
          </span>
          <strong>
            {avg || "—"}
            {avg ? "%" : ""}
          </strong>
          <Progress value={avg} aria-label={t.comfort} />
        </article>
        <article>
          <span>
            <Check /> {t.adherence}
          </span>
          <strong>{adherence}%</strong>
          <Progress value={adherence} aria-label={t.adherence} />
        </article>
      </div>
      <section className="home-launches caregiver-launches mb-8" aria-labelledby="caregiver-launches-title">
        <div className="home-launches-head mb-6 flex flex-col sm:flex-row sm:items-start sm:items-center justify-between gap-4">
          <div>
            <h2 id="caregiver-launches-title" className="text-2xl sm:text-3xl font-bold text-ink">
              {t.caregiverChooseArea || t.chooseArea}
            </h2>
            <p className="text-base text-ink-soft mt-1">
              {t.caregiverFocusView}
            </p>
          </div>
          <WeeklyReportButton
            reportParams={{
              patientName: state.patient?.display_name || dict.drawer.rolePatient,
              patientEmail: state.patient?.display_name,
              caregiverName: state.profile.display_name,
              doctorName: state.doctorLink?.display_name,
              sessions: state.sessions,
              dailyActivities: state.dailyActivities,
              cognitiveAnalysis: state.cognitiveAnalysis,
              baseline: state.baseline,
              burnout: state.burnoutAssessments?.[0],
            }}
            label={dict.appExtras.downloadClinicalPdfLabel}
            variant="outline"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <FeatureTile
            title={t.reviewProgress}
            detail={`${avg || "—"}/100 ${t.recentAverage}`}
            icon={<BarChart3 className="w-5 h-5" />}
            isLocked={!cgProgressAccess.allowed}
            requiredPlan="pro"
            onClick={() => !cgProgressAccess.allowed ? triggerGate(t.reviewProgress, "pro") : setView("progress")}
          />
          <FeatureTile
            title={t.reviewReminders}
            detail={`${state.reminders.filter((item) => !item.completed).length} ${t.upcomingTasks}`}
            icon={<ClipboardCheck className="w-5 h-5" />}
            isLocked={!cgRemindersAccess.allowed}
            requiredPlan="normal"
            onClick={() => !cgRemindersAccess.allowed ? triggerGate(t.reviewReminders, "normal") : setView("reminders")}
          />
          <FeatureTile
            title={dict.dashboard.dailyActivity.eyebrow}
            detail={state.dailyActivities?.length ? `${state.dailyActivities.length} ${dict.dashboard.cogAnalysis.dailyLogs}` : dict.dashboard.dailyActivity.subtitle}
            icon={<CalendarDays className="w-5 h-5" />}
            isLocked={!cgDailyAccess.allowed}
            requiredPlan="normal"
            onClick={() => !cgDailyAccess.allowed ? triggerGate(dict.dashboard.dailyActivity.eyebrow, "normal") : setView("daily-activity")}
          />
          <FeatureTile
            title={t.selectDoctor}
            detail={state.doctorLink?.display_name || t.noDoctor}
            icon={<Stethoscope className="w-5 h-5" />}
            isLocked={!cgCareTeamAccess.allowed}
            requiredPlan="pro"
            onClick={() => !cgCareTeamAccess.allowed ? triggerGate(t.selectDoctor, "pro") : setView("care-team")}
          />
          <FeatureTile
            title={t.setSafetyZone}
            detail={state.safetyZone?.enabled ? t.boundaryActive : t.notConfigured}
            icon={<MapPin className="w-5 h-5" />}
            isLocked={!cgSafetyAccess.allowed}
            requiredPlan="lite"
            onClick={() => !cgSafetyAccess.allowed ? triggerGate(t.setSafetyZone, "lite") : setView("safety")}
          />
          <FeatureTile
            title={dict.dashboard.burnout.title}
            detail={
              state.burnoutAssessments?.length
                ? (dict.dashboard.burnout.levels[state.burnoutAssessments[0].risk_level as "low" | "mild" | "moderate" | "severe"]?.title || state.burnoutAssessments[0].risk_level)
                : dict.dashboard.burnout.takeCheckIn
            }
            icon={<HeartHandshake className="w-5 h-5" />}
            isLocked={!cgBurnoutAccess.allowed}
            requiredPlan="pro"
            onClick={() => !cgBurnoutAccess.allowed ? triggerGate(dict.dashboard.burnout.title, "pro") : setView("burnout")}
          />
          <FeatureTile
            title={dict.dashboard.emergencyCard.title}
            detail={dict.dashboard.emergencyCard.tileSubtitle}
            icon={<HeartHandshake className="w-5 h-5" />}
            onClick={() => setView("emergency-card")}
          />
        </div>
      <div className="mt-8">
          <CaregiverEveningSummary
            reminders={state.reminders || []}
            reminderEvents={(state as any).reminderEvents || []}
            sessions={state.sessions || []}
            safetyAlerts={state.safetyAlerts || []}
            timeZone={(state.profile as any)?.notification_preferences?.timezone}
          />
        </div>
        <div className="mt-8">
          <CaregiverReminderToday
            reminders={state.reminders || []}
            events={(state as any).reminderEvents || []}
            timeZone={(state.profile as any)?.notification_preferences?.timezone}
          />
        </div>
        <div className="mt-8">
          <CaregiverWellbeingSection />
        </div>
        <div className="mt-8">
          <NotificationPreferences
            preferences={(state.profile as any).notification_preferences}
            onSave={async (prefs) => {
              await save({ action: "notification-preferences:save", preferences: prefs });
              await reload();
            }}
            onSendTest={async (prefs) => {
              const r = await fetch("/api/notify", {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  whatsappEnabled: Boolean(prefs.whatsappEnabled),
                  whatsappPhone: prefs.whatsappPhone || "",
                  whatsappApiKey: prefs.whatsappApiKey || "",
                  telegramEnabled: Boolean(prefs.telegramEnabled),
                  telegramBotToken: prefs.telegramBotToken || "",
                  telegramChatId: prefs.telegramChatId || "",
                  patientName: state.patient?.display_name?.split(" ")[0] || dict.drawer.rolePatient,
                  test: true,
                }),
              });
              const data = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
              return r.ok && data.ok ? { ok: true } : { ok: false, error: translateApiError(normLang, data.error || dict.errors.somethingWentWrong) };
            }}
            patientName={state.patient?.display_name?.split(" ")[0]}
            language={language}
            t={t}
          />
        </div>
      </section>
      </>}
      {view === "progress" && <>
      <div className="flex justify-between items-center my-3">
        {!cgPdfAccess.allowed ? (
          <button
            type="button"
            onClick={() => triggerGate(dict.appExtras.downloadWeeklyPdfLabel, "pro")}
            className="primary"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
          >
            <Lock style={{ width: 14, height: 14 }} />
            <span>{dict.appExtras.downloadWeeklyPdfLocked}</span>
          </button>
        ) : (
          <WeeklyReportButton
            reportParams={{
              patientName: state.patient?.display_name || dict.drawer.rolePatient,
              patientEmail: state.patient?.display_name,
              caregiverName: state.profile.display_name,
              doctorName: state.doctorLink?.display_name,
              sessions: state.sessions,
              dailyActivities: state.dailyActivities,
              cognitiveAnalysis: state.cognitiveAnalysis,
              baseline: state.baseline,
              burnout: state.burnoutAssessments?.[0],
            }}
            label={dict.appExtras.downloadWeeklyPdfLabel}
            variant="primary"
          />
        )}
      </div>
      <CognitiveAnalysisDashboard
        analysis={state.cognitiveAnalysis}
        analysisHistory={state.analysisHistory}
        patientName={state.patient?.display_name?.split(" ")[0]}
        gameSessions={state.sessions}
        activityLogs={state.dailyActivities}
        language={language}
        t={t}
      />
      <DomainRadarChart
        analysis={state.cognitiveAnalysis}
        baseline={state.baseline}
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveHeatmapCalendar
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <SpeechInsightsCard
        analyses={state.speechAnalyses}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <ClinicalRiskDashboard
        report={state.clinicalRisk}
        weeklyReport={state.clinicalRiskWeekly}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        patientName={state.patient ? state.patient.display_name.split(" ")[0] : undefined}
        language={language}
        t={t}
      />
      <ModelDecisionTimeline
        decisions={state.aiDecisions || []}
        patientName={state.patient.display_name.split(" ")[0]}
        language={language}
        t={t}
      />
      </>}
      {view === "emergency-card" && (
        <EmergencyCardView
          card={(state as any).emergencyCard || null}
          canEdit={false}
          onBack={() => setView("overview")}
        />
      )}
      {view === "reminders" && <>
      <section className="section-head">
        <div>
          <p className="eyebrow">{t.carePlan || "Care plan"}</p>
          <h2>{t.reminders}</h2>
        </div>
        <button className="secondary" onClick={() => setReminderOpen(true)}>
          <Plus />
          {t.add}
        </button>
      </section>
      <div className="care-grid">
        <div className="timeline">
          {state.reminders.length ? (
            state.reminders.map((r) => (
              <div className="timeline-row" key={r.id}>
                <span className={r.completed ? "dot done" : "dot"} />
                <div>
                  <b>{r.title}</b>
                  <small>{new Date(r.due_at).toLocaleString(locale)}</small>
                </div>
                <span>{r.completed ? t.done : t.pending}</span>
              </div>
            ))
          ) : (
            <p>{t.empty}</p>
          )}
        </div>
        <div className="timeline">
          <h3>{t.timeline}</h3>
          {state.sessions.length ? (
            state.sessions.slice(0, 5).map((s) => (
              <div className="timeline-row" key={s.id}>
                <span className="score">{s.score}</span>
                <div>
                  <b>{activityText(s.activity, language).name}</b>
                  <small>{new Date(s.completed_at).toLocaleDateString(locale)}</small>
                </div>
                <span>{t.level} {s.level}</span>
              </div>
            ))
          ) : (
            <p>{t.noCompletedActivities}</p>
          )}
        </div>
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="caregiver" t={t} save={save} reload={reload} language={language} />}
      {view === "safety" && <SafetyZonePanel state={state} role="caregiver" t={t} save={save} reload={reload} language={language} />}
      {view === "daily-activity" && (
        <DailyActivitySection
          logs={state.dailyActivities || []}
          saveActivity={async (record: Partial<import("@/lib/services/activityService").DailyActivityLog>) => {
            await save({ action: "daily-activity:save", ...record });
            await reload();
          }}
          patientName={state.patient?.display_name?.split(" ")[0]}
          language={language}
          t={t}
        />
      )}
      {view === "burnout" && (
        <CaregiverBurnoutAssessment
          assessments={state.burnoutAssessments}
          onSave={async (totalScore, riskLevel, responses) => {
            await save({
              action: "burnout:save",
              totalScore,
              riskLevel,
              responses,
            });
            await reload();
          }}
          patientName={state.patient?.display_name?.split(" ")[0]}
          language={language}
          t={t}
        />
      )}
    </>
  );
}

function DoctorDashboard({ state, t, save, reload, language = "en" }: { state: State; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void>; language?: string }) {
  const dict = dictionaries[normalizeLanguage(language)];
  const profile = state.doctorProfile;
  return <>
    <section className="doctor-hero">
      <div className="doctor-mark"><Stethoscope /></div>
      <div><p className="eyebrow">{t.clinicalWorkspace || dict.auth.doctorPortal}</p><h2>{profile?.specialty || t.completeDoctorProfile || dict.appExtras.doctorProfileTitle}</h2><p>{profile?.clinic_name || t.doctorProfileHelp || dict.appExtras.doctorProfileSub}</p></div>
      {profile?.doctor_code && <div className="doctor-code"><small>{t.doctorCodeLabel || dict.appExtras.doctorFormFields.privateCode}</small><strong>{profile.doctor_code}</strong><span>{t.doctorCodeShareHelp || dict.appExtras.askPatientCodeHint}</span></div>}
    </section>
    <section className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? (t.identityVerified || dict.appExtras.doctorProfileTitle) : (t.verificationPending || dict.common.status)}</b><p>{dict.appExtras.doctorVerifyNotice}</p></div></section>
    <CareTeamPanel state={state} role="doctor" t={t} save={save} reload={reload} language={language} />
  </>;
}

function appointmentCallUrl(item: Appointment) {
  const voiceConfig = item.mode === "voice" ? "#config.startWithVideoMuted=true" : "";
  return `https://meet.jit.si/${encodeURIComponent(item.meeting_room)}${voiceConfig}`;
}

function CareTeamPanel({ state, role, t, save, reload, language = "en" }: { state: State; role: "patient" | "caregiver" | "doctor"; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void>; language?: string }) {
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  const [doctorCode, setDoctorCode] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [patientEmail, setPatientEmail] = useState(state.doctorPatients?.[0]?.patient_email || "");
  const [patientData, setPatientData] = useState<{ clinicalRisk?: ClinicalRiskReport; clinicalRiskWeekly?: ClinicalRiskReport } | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [mode, setMode] = useState("video");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (role !== "doctor" || !patientEmail) {
      setPatientData(null);
      return;
    }
    let cancel = false;
    fetch(`/api/state?patientEmail=${encodeURIComponent(patientEmail)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancel && d) {
          setPatientData({
            clinicalRisk: d.clinicalRisk,
            clinicalRiskWeekly: d.clinicalRiskWeekly,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, [role, patientEmail]);
  const matchingDoctors = (state.doctorDirectory || []).filter((item) => `${item.display_name} ${item.specialty} ${item.city} ${item.state}`.toLowerCase().includes(doctorSearch.toLowerCase()));
  const canSchedule = role === "doctor" ? Boolean(patientEmail) : role === "caregiver" && Boolean(state.doctorLink);
  const submitAppointment = async () => {
    if (!startsAt || !canSchedule) return;
    setBusy(true); setNotice("");
    try {
      await save({ action: "appointment:add", patientEmail, doctorEmail: state.doctorLink?.doctor_email, startsAt: new Date(startsAt).toISOString(), durationMinutes: 30, mode, reason });
      setStartsAt(""); setReason(""); setNotice(t.appointmentScheduled); await reload();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not schedule appointment"); }
    finally { setBusy(false); }
  };
  return <div className="care-team-layout">
    {role === "caregiver" && <section className="care-card doctor-connect-card">
      <div className="care-card-title"><UserRoundSearch /><div><p className="eyebrow">{t.doctorSelection}</p><h2>{state.doctorLink ? t.connectedDoctor : t.connectADoctor}</h2></div></div>
      {state.doctorLink ? <DoctorSummary doctor={state.doctorLink} name={state.doctorLink.display_name} t={t} /> : <>
        <p>{t.doctorSearchHelp}</p>
        <input className="doctor-search" value={doctorSearch} onChange={(event) => setDoctorSearch(event.target.value)} placeholder={t.searchDoctors} aria-label={t.searchDoctors} />
        <div className="doctor-directory">{matchingDoctors.slice(0, 8).map((item) => <article key={item.doctor_email}><DoctorSummary doctor={item} name={item.display_name} t={t} /><button className="secondary" disabled={busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { await save({ action: "doctor:connect", code: item.doctor_code }); setNotice(`${t.connectedDoctor}: Dr. ${item.display_name}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong); } finally { setBusy(false); } }}>{busy ? dict.common.loading : t.selectDoctor}</button></article>)}</div>
        <p className="or-divider"><span>{t.orPrivateCode}</span></p>
        <div className="inline-form"><input value={doctorCode} disabled={busy} onChange={(event) => setDoctorCode(event.target.value.toUpperCase())} placeholder="DR-XXXXXX" aria-label={t.orPrivateCode} /><button className="primary" disabled={!doctorCode || busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { const result = await save({ action: "doctor:connect", code: doctorCode }); setNotice(`${t.connectedDoctor}: ${String(result.doctorName || "")}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong); } finally { setBusy(false); } }}>{busy ? dict.common.loading : t.connect}</button></div>
      </>}
    </section>}
    {role === "patient" && <section className="care-card">
      <div className="care-card-title"><Stethoscope /><div><p className="eyebrow">{t.myCareTeam}</p><h2>{state.doctorLink?.display_name || t.noDoctor}</h2></div></div>
      {state.doctorLink ? <DoctorSummary doctor={state.doctorLink} name={state.doctorLink.display_name} t={t} /> : <p>{t.caregiverConnectHelp}</p>}
    </section>}
    {role === "doctor" && <section className="care-card">
      <div className="care-card-title"><Users /><div><p className="eyebrow">{dict.appExtras.patientGroupLabel}</p><h2>{state.doctorPatients?.length || 0} {dict.appExtras.connectedPatientsLabel}</h2></div></div>
      <div className="patient-roster">{state.doctorPatients?.length ? state.doctorPatients.map((patient) => <button key={patient.patient_email} className={patientEmail === patient.patient_email ? "active" : ""} onClick={() => setPatientEmail(patient.patient_email)}><CircleUserRound /><span><b>{patient.display_name}</b><small>{patient.patient_code}</small></span><ChevronRight /></button>) : <p>{dict.appExtras.noConnectedPatients}</p>}</div>
    </section>}
    {(role === "doctor" || role === "caregiver") && <section className="care-card appointment-form-card">
      <div className="care-card-title"><CalendarDays /><div><p className="eyebrow">{t.scheduling}</p><h2>{t.newAppointment}</h2></div></div>
      {!canSchedule ? <p>{t.connectBeforeScheduling}</p> : <div className="appointment-form">
        <label><span>{t.dateTime}</span><input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></label>
        <label><span>{t.consultationType}</span><select value={mode} onChange={(event) => setMode(event.target.value)}><option value="video">{t.videoCall}</option><option value="voice">{t.voiceCall}</option><option value="in-person">{t.inPerson}</option></select></label>
        <label className="wide"><span>{t.reasonBrief}</span><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.reasonPlaceholder} /></label>
        <button className="primary wide" disabled={busy || !startsAt} aria-busy={busy} onClick={submitAppointment}>{busy ? t.schedulingNow : t.scheduleAppointment}</button>
      </div>}
    </section>}
    <section className="care-card appointments-card">
      <div className="care-card-title"><Video /><div><p className="eyebrow">{t.consultations}</p><h2>{t.appointments}</h2></div></div>
      <div className="appointment-list">{state.appointments?.length ? state.appointments.map((item) => <article key={item.id} className="appointment-row">
        <div className={`appointment-mode ${item.mode}`} >{item.mode === "voice" ? <Phone /> : item.mode === "video" ? <Video /> : <MapPin />}</div>
        <div><b>{item.patient_name || item.doctor_name || state.doctorLink?.display_name || t.careAppointment}</b><time>{new Date(item.starts_at).toLocaleString(locale)}</time><small>{item.reason || `${item.duration_minutes} ${t.appointmentMinute} · ${item.mode === "voice" ? t.voiceCall : item.mode === "video" ? t.videoCall : t.inPerson}`}</small></div>
        <span className={`status-chip ${item.status}`}>{item.status === "scheduled" ? t.statusScheduled : item.status === "completed" ? t.statusCompleted : item.status === "cancelled" ? t.statusCancelled : item.status}</span>
        {item.status === "scheduled" && item.mode !== "in-person" && <a className="call-button" href={appointmentCallUrl(item)} target="_blank" rel="noreferrer">{t.join} {item.mode === "voice" ? t.voiceCall : t.videoCall}<ChevronRight /></a>}
      </article>) : <div className="empty compact"><CalendarDays /><p>{t.noAppointments}</p></div>}</div>
      <p className="call-privacy"><ShieldCheck /> {dict.appExtras.jitsiNotice}</p>
    </section>
    {role === "doctor" && patientEmail && (
      <section className="care-card doctor-clinical-review-card wide-card">
        <div className="care-card-title">
          <Brain />
          <div>
            <p className="eyebrow">{t.clinicalRiskReview || "Clinical Risk Review"}</p>
            <h2>{state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name || "Patient"}{t.patientTrajectorySuffix || "’s Trajectory"}</h2>
          </div>
        </div>
        <ClinicalRiskDashboard
          report={patientData?.clinicalRisk || state.clinicalRisk}
          weeklyReport={patientData?.clinicalRiskWeekly || state.clinicalRiskWeekly}
          patientName={state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name}
          language={language}
          t={t}
        />
      </section>
    )}
    {notice && <p className="care-notice" role="status">{notice}</p>}
  </div>;
}

function DoctorSummary({ doctor, name, t }: { doctor: DoctorProfile; name: string; t: Record<string, string> }) {
  return <div className="doctor-summary"><div className="doctor-avatar"><Stethoscope /></div><div><h3>Dr. {name}</h3><p>{doctor.specialty}</p><span>{[doctor.clinic_name, doctor.city, doctor.state].filter(Boolean).join(" · ")}</span><small className={doctor.verification_status === "verified" ? "verified" : "pending"}><ShieldCheck /> {doctor.verification_status === "verified" ? t.verifiedRegistration : t.verificationPending}</small></div></div>;
}

function SafetyZonePanel({ state, role, t, save, reload, language = "en" }: { state: State; role: "patient" | "caregiver"; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void>; language?: string }) {
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  const zoneButtonCopy = ({
    [t.saveSafetyZone]: { saved: t.safetyZoneSaved || dict.common.ok, changes: t.saveChanges || dict.common.save },
  } as Record<string, { saved: string; changes: string }>)[t.saveSafetyZone] || { saved: dict.common.ok, changes: dict.common.save };
  const defaultLat = Number(state.safetyZone?.center_lat ?? state.lastLocation?.latitude ?? 22.9734);
  const defaultLng = Number(state.safetyZone?.center_lng ?? state.lastLocation?.longitude ?? 78.6569);
  const [latitude, setLatitude] = useState(defaultLat), [longitude, setLongitude] = useState(defaultLng);
  const [radius, setRadius] = useState(Number(state.safetyZone?.radius_meters || 300));
  const [label, setLabel] = useState(state.safetyZone?.label === "Home safety zone" ? t.homeSafetyZone : state.safetyZone?.label || t.homeSafetyZone);
  const [tracking, setTracking] = useState(false), [status, setStatus] = useState("");
  const [permissionState, setPermissionState] = useState<PermissionState | "unknown">("unknown");
  const [addressQuery, setAddressQuery] = useState(""), [addressResults, setAddressResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [searchingAddress, setSearchingAddress] = useState(false), [confirmDistantCentre, setConfirmDistantCentre] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [zoneSaved, setZoneSaved] = useState(Boolean(state.safetyZone));
  const [inside, setInside] = useState<boolean | null>(state.lastLocation ? Boolean(state.lastLocation.inside_zone) : null);
  const mapHost = useRef<HTMLDivElement | null>(null);
  const watchId = useRef<number | null>(null);
  const saveRef = useRef(save);
  const pendingActionRef = useRef<string | null>(null);
  const beginAction = (key: string) => {
    if (pendingActionRef.current) return false;
    pendingActionRef.current = key;
    setPendingAction(key);
    return true;
  };
  const finishAction = () => {
    pendingActionRef.current = null;
    setPendingAction(null);
  };
  useEffect(() => {
    const defaultLabels = Object.values(careStatusCopy).map((values) => values.homeSafetyZone);
    if (!state.safetyZone?.label || state.safetyZone.label === "Home safety zone" || defaultLabels.includes(label)) setLabel(t.homeSafetyZone);
  }, [t.homeSafetyZone, state.safetyZone?.label]);
  useEffect(() => { saveRef.current = save; }, [save]);
  const patientDistance = useMemo(() => {
    if (!state.lastLocation) return null;
    const radians = (value: number) => (value * Math.PI) / 180;
    const dLat = radians(state.lastLocation.latitude - latitude), dLng = radians(state.lastLocation.longitude - longitude);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(latitude)) * Math.cos(radians(state.lastLocation.latitude)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, [latitude, longitude, state.lastLocation]);
  const distantCentre = role === "caregiver" && patientDistance != null && patientDistance > Math.max(500, radius * 2);
  const startTracking = useCallback((automatic = false) => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (watchId.current != null) return;
    setTracking(true);
    setStatus(automatic ? "Automatic location sharing is active." : "Checking location permission…");
    watchId.current = navigator.geolocation.watchPosition(async (position) => {
      setPermissionState("granted");
      try {
        const result = await saveRef.current({ action: "location:update", latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy });
        setInside(Boolean(result.inside));
        const geofenceStatus = String(result.geofenceStatus || "");
        if (geofenceStatus === "checking") setStatus(`Checking another GPS reading before any alert (${Number(result.samplesRemaining) || 0} remaining).`);
        else if (geofenceStatus === "low_accuracy") setStatus(`GPS accuracy is low (±${Number(result.accuracyMeters) || 0} m). No caregiver alert was sent.`);
        else setStatus(result.inside ? `Inside the safety zone · accuracy ±${Number(result.accuracyMeters) || 0} m` : "Confirmed outside the safety zone — caregiver alerted");
      } catch (error) { setStatus(error instanceof Error ? error.message : "Location could not be shared"); }
    }, (error) => {
      watchId.current = null;
      setTracking(false);
      if (error.code === error.PERMISSION_DENIED) { setPermissionState("denied"); setStatus("Location is blocked. Allow it in the browser's site settings, then try again."); }
      else setStatus(error.message);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
  }, []);
  useEffect(() => {
    if (role !== "caregiver") return;
    let timer: number | null = null;

    const startPolling = () => {
      if (timer) window.clearInterval(timer);
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        timer = window.setInterval(() => { void reload(); }, 15000);
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        void reload(); // Refresh latest state immediately when tab becomes visible
        startPolling();
      } else if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    startPolling();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      if (timer) window.clearInterval(timer);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [role, reload]);
  useEffect(() => {
    if (!mapHost.current) return;
    let disposed = false;
    let map: import("leaflet").Map | null = null;
    void import("leaflet").then((L) => {
      if (disposed || !mapHost.current) return;
      map = L.map(mapHost.current, { zoomControl: true, attributionControl: true }).setView([latitude, longitude], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      const boundary = L.circle([latitude, longitude], { radius, color: "#0099FF", fillColor: "#DFF2FF", fillOpacity: 0.16, weight: 3 }).addTo(map);
      const pin = L.marker([latitude, longitude], { draggable: role === "caregiver", icon: L.divIcon({ className: "zone-centre-marker", html: "<span></span>", iconSize: [34, 42], iconAnchor: [17, 40] }) }).bindTooltip(role === "caregiver" ? "Drag to move the boundary centre" : "Safety-zone centre").addTo(map);
      if (role === "caregiver") pin.on("dragend", () => { const point = pin.getLatLng(); setLatitude(point.lat); setLongitude(point.lng); setZoneSaved(false); setConfirmDistantCentre(false); });
      if (state.lastLocation) L.circleMarker([state.lastLocation.latitude, state.lastLocation.longitude], { radius: 8, color: "#fff", weight: 3, fillColor: inside === false ? "#B3261E" : "#0099FF", fillOpacity: 1 }).bindTooltip("Patient's latest location").addTo(map);
      if (role === "caregiver") map.on("click", (event: import("leaflet").LeafletMouseEvent) => { setLatitude(event.latlng.lat); setLongitude(event.latlng.lng); setZoneSaved(false); setConfirmDistantCentre(false); });
      setTimeout(() => { map?.invalidateSize(); map?.fitBounds(boundary.getBounds(), { padding: [24, 24], maxZoom: 17 }); }, 80);
    });
    return () => { disposed = true; map?.remove(); };
  }, [latitude, longitude, radius, role, state.lastLocation?.recorded_at, inside]);
  useEffect(() => () => { if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current); }, []);
  useEffect(() => {
    if (role !== "patient" || !state.safetyZone?.enabled || !state.safetyZone.patient_consent_at) return;
    let active = true;
    const resume = async () => {
      try {
        if (navigator.permissions?.query) {
          const permission = await navigator.permissions.query({ name: "geolocation" });
          if (!active) return;
          setPermissionState(permission.state);
          if (permission.state === "granted") startTracking(true);
          else if (permission.state === "prompt") setStatus("Consent is saved. Tap Enable location once so the browser can remember permission.");
          else setStatus("Location is blocked in this browser's site settings.");
        } else startTracking(true);
      } catch { startTracking(true); }
    };
    void resume();
    return () => { active = false; };
  }, [role, startTracking, state.safetyZone?.enabled, state.safetyZone?.patient_consent_at]);
  const locate = () => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (!beginAction("locate")) return;
    setStatus("Finding this device…");
    navigator.geolocation.getCurrentPosition((position) => { setLatitude(position.coords.latitude); setLongitude(position.coords.longitude); setZoneSaved(false); setStatus("Map centred on the current device location."); finishAction(); }, (error) => { setStatus(error.message); finishAction(); }, { enableHighAccuracy: true, timeout: 20000 });
  };
  const stopTracking = () => { if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current); watchId.current = null; setTracking(false); setStatus("Live tracking paused on this device. Consent remains saved."); void reload(); };
  const searchAddress = async () => {
    if (addressQuery.trim().length < 3) { setStatus("Enter at least 3 characters to search for a place."); return; }
    setSearchingAddress(true); setAddressResults([]); setStatus("");
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&q=${encodeURIComponent(addressQuery.trim())}`, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Place search is temporarily unavailable");
      setAddressResults((await response.json()) as Array<{ display_name: string; lat: string; lon: string }>);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not search that place"); }
    finally { setSearchingAddress(false); }
  };
  const grantConsent = () => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (!beginAction("grant-consent")) return;
    setStatus("Your browser will ask for location permission once…");
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        await save({ action: "safety-zone:consent", consent: true });
        await save({ action: "location:update", latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy });
        setPermissionState("granted");
        await reload();
        startTracking(false);
      } catch (error) { setStatus(error instanceof Error ? error.message : "Could not enable location sharing"); }
      finally { finishAction(); }
    }, (error) => { if (error.code === error.PERMISSION_DENIED) setPermissionState("denied"); setStatus(error.code === error.PERMISSION_DENIED ? "Location was blocked. Open the browser's site settings and choose Allow." : error.message); finishAction(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
  };
  return <div className="safety-layout">
    <section className="safety-map-card"><div className="safety-map-head"><div><p className="eyebrow">{t.safetyBoundary}</p><h2>{state.safetyZone?.label === "Home safety zone" ? t.homeSafetyZone : state.safetyZone?.label || t.familiarSafeArea}</h2></div><span className={`live-pill ${tracking ? "on" : ""}`}><span />{tracking ? t.live : t.notTracking}</span></div><div ref={mapHost} className="safety-map" aria-label={t.safetyMap} /></section>
    <section className="safety-control-card">
      {role === "caregiver" ? <>
        <h2>{t.setSafeBoundary}</h2><p className="setup-intro">{t.setupIntro}</p>
        <div className="boundary-step"><span className="step-number">1</span><div><b>{t.findCentre}</b><small>{t.findCentreHelp}</small></div></div>
        <div className="place-search"><div><input value={addressQuery} onChange={(event) => setAddressQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void searchAddress(); }} placeholder={t.searchHome} aria-label={t.searchHome} /><button className="secondary" onClick={() => void searchAddress()} disabled={searchingAddress}>{searchingAddress ? t.searching : t.search}</button></div>{addressResults.length > 0 && <div className="place-results">{addressResults.map((place) => <button key={`${place.lat}-${place.lon}`} onClick={() => { setLatitude(Number(place.lat)); setLongitude(Number(place.lon)); setZoneSaved(false); setAddressQuery(place.display_name); setAddressResults([]); setConfirmDistantCentre(false); }}><MapPin /><span>{place.display_name}</span></button>)}</div>}</div>
        <div className="centre-actions">{state.lastLocation && <button className="secondary" disabled={Boolean(pendingAction)} onClick={() => { setLatitude(state.lastLocation!.latitude); setLongitude(state.lastLocation!.longitude); setZoneSaved(false); setConfirmDistantCentre(false); setStatus(t.usePatientLocation); }}><MapPin /> {t.usePatientLocation}</button>}<button className="secondary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "locate"} onClick={locate}><Navigation /> {pendingAction === "locate" ? dict.common.searching : t.useMyLocation}</button></div>
        <div className="map-help">{t.mapHelp}</div>
        <div className="boundary-step"><span className="step-number">2</span><div><b>{t.chooseAreaSize}</b><small>{t.circleUpdates}</small></div></div>
        <label><span>{t.zoneName}</span><input value={label} onChange={(event) => { setLabel(event.target.value); setZoneSaved(false); }} /></label>
        <div className="radius-presets">{[100, 250, 500, 1000].map((metres) => <button key={metres} className={radius === metres ? "active" : ""} onClick={() => { setRadius(metres); setZoneSaved(false); }}>{metres >= 1000 ? `${metres / 1000} km` : `${metres} m`}</button>)}</div>
        <label><span>{t.customRadius}: {radius} {t.metres}</span><input type="range" min="100" max="3000" step="50" value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setZoneSaved(false); }} /></label>
        <div className="boundary-step"><span className="step-number">3</span><div><b>{t.checkSave}</b><small>{t.consentRemains}</small></div></div>
        {distantCentre && <label className="centre-warning"><input type="checkbox" checked={confirmDistantCentre} onChange={(event) => setConfirmDistantCentre(event.target.checked)} /><span><b>{dict.appExtras.checkCentreTitle}</b>{dict.appExtras.centreDistancePrefix} {Math.round(patientDistance || 0)} {dict.appExtras.centreDistanceSuffix}</span></label>}
        <button className={`primary zone-save-button ${zoneSaved ? "saved" : ""}`} disabled={zoneSaved || Boolean(pendingAction) || (distantCentre && !confirmDistantCentre)} aria-busy={pendingAction === "save-zone"} onClick={async () => { if (!beginAction("save-zone")) return; setStatus(""); try { await save({ action: "safety-zone:update", latitude, longitude, radiusMeters: radius, label, enabled: true }); setZoneSaved(true); setConfirmDistantCentre(false); await reload(); } catch (error) { setZoneSaved(false); setStatus(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong); } finally { finishAction(); } }}>{pendingAction === "save-zone" ? dict.common.saving : zoneSaved ? `✓ ${zoneButtonCopy.saved}` : state.safetyZone ? zoneButtonCopy.changes : t.saveSafetyZone}</button>
      </> : <>
        <h2>{t.locationSharing}</h2><p>{t.caregiverSetBoundary}</p>
        {!state.safetyZone ? <p className="privacy-warning">{t.noZone}</p> : !state.safetyZone.patient_consent_at ? <><div className="one-time-consent"><ShieldCheck /><div><b>{t.allowOnce}</b><p>{t.futureTracking}</p></div></div><button className="primary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "grant-consent"} onClick={grantConsent}>{pendingAction === "grant-consent" ? dict.common.loading : t.allowLocation}</button></> : <>
          <div className={`zone-status ${inside === false ? "outside" : inside === true ? "inside" : ""}`}><MapPin /><div><b>{inside === false ? t.outsideBoundary : inside === true ? t.insideBoundary : t.waitingLocation}</b><span>{status || t.startTracking}</span></div></div>
          {permissionState === "denied" && <div className="permission-help"><b>{t.locationBlocked}</b><span>{t.locationHelp}</span></div>}
          <button className={tracking ? "danger-button" : "primary"} onClick={tracking ? stopTracking : () => startTracking(false)}>{tracking ? t.pauseDevice : permissionState === "prompt" || permissionState === "unknown" ? t.enableTracking : t.resumeTracking}</button>
          <button className="text-link" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "withdraw-consent"} onClick={async () => { if (!beginAction("withdraw-consent")) return; stopTracking(); try { await save({ action: "safety-zone:consent", consent: false }); await reload(); } catch (error) { setStatus(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong); } finally { finishAction(); } }}>{pendingAction === "withdraw-consent" ? dict.common.saving : t.withdrawConsent}</button>
        </>}
      </>}
      {role === "caregiver" && state.safetyAlerts?.length ? <div className="safety-alert-list"><h3>{t.boundaryAlerts}</h3>{state.safetyAlerts.map((alert) => <article key={alert.id} className={alert.acknowledged_at ? "acknowledged" : ""}><Bell /><div><b>{alert.acknowledged_at ? t.reviewed : t.needsAttention}</b><p>{alert.message}</p><small>{new Date(alert.created_at).toLocaleString(locale)}</small><a href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`} target="_blank" rel="noreferrer">{t.openMaps}</a></div>{!alert.acknowledged_at && <button disabled={Boolean(pendingAction)} aria-busy={pendingAction === `alert-${alert.id}`} onClick={async () => { if (!beginAction(`alert-${alert.id}`)) return; try { await save({ action: "safety-alert:ack", id: alert.id }); await reload(); } catch (error) { setStatus(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong); } finally { finishAction(); } }}>{pendingAction === `alert-${alert.id}` ? dict.common.saving : t.markReviewed}</button>}</article>)}</div> : null}
      {status && <p className="care-notice" role="status">{status}</p>}
      <div className="privacy-warning"><ShieldCheck /><p><b>{t.trackingHow}</b><br />{t.trackingExplanation}</p></div>
    </section>
  </div>;
}

function DoctorProfileSheet({ open, setOpen, profile, displayName, save, language = "en" }: { open: boolean; setOpen: (value: boolean) => void; profile: DoctorProfile | null; displayName: string; save: (details: Record<string, unknown>) => Promise<void>; language?: string }) {
  const dict = dictionaries[normalizeLanguage(language)];
  const t = copy[language] || copy.en;
  const fields = dict.appExtras.doctorFormFields;
  const [draft, setDraft] = useState({ registrationNumber: "", hprId: "", specialty: "General medicine", clinicName: "", city: "", state: "", phone: "", bio: "" });
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { if (open && profile) setDraft({ registrationNumber: profile.registration_number, hprId: profile.hpr_id, specialty: profile.specialty, clinicName: profile.clinic_name, city: profile.city, state: profile.state, phone: profile.phone, bio: profile.bio }); }, [open, profile]);
  const update = (key: keyof typeof draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  return <Sheet open={open} onOpenChange={setOpen}><SheetContent side="right" className="profile-sheet doctor-profile-sheet"><SheetHeader><span className="profile-kicker"><Stethoscope /> {dict.appExtras.doctorProfileTitle}</span><SheetTitle>Dr. {displayName}</SheetTitle><SheetDescription>{dict.appExtras.doctorProfileSub}</SheetDescription></SheetHeader><div className="profile-sheet-scroll"><form className="doctor-profile-form" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(""); try { await save(draft); setOpen(false); } catch (err) { setError(err instanceof Error ? translateApiError(normalizeLanguage(language), err.message) : dict.errors.somethingWentWrong); } finally { setBusy(false); } }}>
    <div className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? (t.verifiedRegistration || dict.auth.doctorPortal) : (t.verificationPending || dict.common.status)}</b><p>{dict.appExtras.hprNotice}</p></div></div>
    <div className="profile-field-grid"><InfoField label={fields.regNumber}><input required value={draft.registrationNumber} onChange={(e) => update("registrationNumber", e.target.value)} /></InfoField><InfoField label={fields.hprId}><input value={draft.hprId} onChange={(e) => update("hprId", e.target.value)} /></InfoField><InfoField label={fields.specialty}><input value={draft.specialty} onChange={(e) => update("specialty", e.target.value)} /></InfoField><InfoField label={fields.clinic}><input value={draft.clinicName} onChange={(e) => update("clinicName", e.target.value)} /></InfoField><InfoField label={fields.city}><input value={draft.city} onChange={(e) => update("city", e.target.value)} /></InfoField><InfoField label={fields.state}><input value={draft.state} onChange={(e) => update("state", e.target.value)} /></InfoField><InfoField label={fields.phone}><input value={draft.phone} onChange={(e) => update("phone", e.target.value)} /></InfoField><InfoTextarea label={fields.bio} value={draft.bio} onChange={(value) => update("bio", value)} /></div>
    {profile?.doctor_code && <div className="doctor-code"><small>{fields.privateCode}</small><strong>{profile.doctor_code}</strong></div>}{error && <p className="auth-error">{error}</p>}<button className="primary" disabled={busy} aria-busy={busy}>{busy ? dict.common.saving : dict.common.save}</button>
  </form></div></SheetContent></Sheet>;
}
function ClinicalRiskDashboard({
  report,
  weeklyReport,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  report?: ClinicalRiskReport;
  weeklyReport?: ClinicalRiskReport;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  const [interval, setInterval] = useState<"monthly" | "weekly">("monthly");
  const [activePeriodIndex, setActivePeriodIndex] = useState<number | null>(null);

  const activeReport = interval === "weekly" ? (weeklyReport || report) : report;
  const timeline = activeReport?.timeline || [];
  const selectedPeriod =
    activePeriodIndex !== null && timeline[activePeriodIndex]
      ? timeline[activePeriodIndex]
      : timeline.at(-1);

  const formatPeriodDate = (p: ClinicalRiskPeriod) => {
    if (!p.startDate) return p.dateLabel;
    try {
      const d = new Date(`${p.startDate}T12:00:00`);
      if (isNaN(d.getTime())) return p.dateLabel;
      return new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
        month: "short",
        year: "numeric",
      }).format(d);
    } catch {
      return p.dateLabel;
    }
  };

  if (!activeReport || timeline.length === 0) {
    return (
      <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
        <div className="clinical-risk-head">
          <div>
            <p className="eyebrow"><ShieldCheck /> {t.clinicallyInformedStaging || "Clinically Informed AI Staging"}</p>
            <h2 id="clinical-risk-title">
              {patientName ? `${patientName}${t.patientProgressionSuffix || "’s Cognitive-Risk Progression"}` : (t.cognitiveRiskProgression || "Cognitive-Risk Progression Tracking")}
            </h2>
            <p>{t.clinicalRiskEmptyIntro || "Longitudinal cognitive risk tracking based on clinical dementia staging benchmarks (OASIS-2 cohort & CDR scale analogs)."}</p>
          </div>
        </div>
        <div className="clinical-empty-card">
          <Brain />
          <div>
            <h3>{t.baselineProgressTitle || "Baseline assessment in progress"}</h3>
            <p>{t.baselineProgressDesc || "Play cognitive games to begin weekly and monthly longitudinal risk tracking. The AI model will compare performance periods to identify improving, stable, or declining trajectories."}</p>
          </div>
        </div>
        <div className="clinical-disclaimer-box" role="note">
          <ShieldCheck />
          <p>
            <strong>{t.clinicalSafetyNotice || "Clinical Safety Notice:"}</strong> {translateClinicalRisk(activeReport?.clinicalDisclaimer || CLINICAL_DISCLAIMER, language)}
          </p>
        </div>
      </section>
    );
  }

  const currentLevel = activeReport.currentLevel;
  const currentTrend = activeReport.currentTrend;
  const isImproving = currentTrend === "Improving / Risk Decreasing";
  const isDeclining = currentTrend === "Declining / Risk Increasing";

  const TrendIcon = isImproving ? TrendingDown : isDeclining ? TrendingUp : Minus;

  const levelColorClass =
    currentLevel === "Low Risk"
      ? "risk-low"
      : currentLevel === "Moderate Risk"
      ? "risk-moderate"
      : "risk-high";

  const trendColorClass =
    isImproving
      ? "trend-improving"
      : isDeclining
      ? "trend-declining"
      : "trend-stable";

  const chartData = timeline.map((p, idx) => ({
    period: translateClinicalRisk(p.period, language),
    dateLabel: formatPeriodDate(p),
    riskScore: p.riskScore,
    averageScore: p.averageScore,
    memoryScore: p.memoryScore,
    attentionScore: p.attentionScore,
    riskLevel: translateClinicalRisk(p.riskLevel, language),
    trend: p.trend,
    trendDescription: translateClinicalRisk(p.trendDescription, language),
    clinicalStage: translateClinicalRisk(p.clinicalStage, language),
    sessionCount: p.sessionCount,
    idx,
  }));

  return (
    <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
      <div className="clinical-risk-head">
        <div>
          <p className="eyebrow"><ShieldCheck /> {t.clinicallyInformedStaging || "Clinically Informed AI Staging"}</p>
          <h2 id="clinical-risk-title">
            {patientName
              ? `${patientName}${t.patientProgressionSuffix || "’s Cognitive-Risk Progression"}`
              : (t.cognitiveRiskProgression || "Cognitive-Risk Progression Tracking")}
          </h2>
          <p>
            {t.clinicalRiskIntro || "AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs."}
          </p>
        </div>
        <div className="interval-toggle-group" role="group" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.trackingIntervalAria}>
          <button
            type="button"
            className={interval === "monthly" ? "active" : ""}
            onClick={() => {
              setInterval("monthly");
              setActivePeriodIndex(null);
            }}
            aria-pressed={interval === "monthly"}
          >
            {t.monthlyTimeline || "Monthly timeline"}
          </button>
          <button
            type="button"
            className={interval === "weekly" ? "active" : ""}
            onClick={() => {
              setInterval("weekly");
              setActivePeriodIndex(null);
            }}
            aria-pressed={interval === "weekly"}
          >
            {t.weeklyTimeline || "Weekly timeline"}
          </button>
        </div>
      </div>

      {/* Hero Status Banner */}
      <div className={`clinical-risk-hero ${levelColorClass}`}>
        <div className="hero-primary">
          <div className="hero-badges">
            <span className={`risk-tier-badge ${levelColorClass}`}>
              <ShieldCheck /> {translateClinicalRisk(currentLevel, language)}
            </span>
            <span className={`trend-status-badge ${trendColorClass}`}>
              <TrendIcon /> {translateClinicalRisk(currentTrend, language)}
            </span>
          </div>
          <h3 className="hero-trajectory">
            {translateClinicalRisk(selectedPeriod?.trendDescription || activeReport.currentDescription, language)}
          </h3>
          <p className="hero-stage-subtitle">
            {translateClinicalRisk(selectedPeriod?.clinicalStage || (currentLevel === "Low Risk"
              ? "Normal / Minimal Task Impairment (CDR 0 Analog)"
              : currentLevel === "Moderate Risk"
              ? "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)"
              : "Elevated Functional Deficit (CDR 1+ Analog)"), language)}
          </p>
          <p className="hero-rationale">
            {translateClinicalRisk(selectedPeriod?.clinicalRationale || "Consistent task response patterns observed across memory and attention exercises.", language)}
          </p>
        </div>

        <div className="hero-metrics-grid">
          <div className="metric-cell">
            <span className="metric-label">{t.aiRiskScore || "AI Risk Score"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{selectedPeriod ? selectedPeriod.riskScore : activeReport.currentRiskScore}</span>
              <span className="metric-scale">/100</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className={`risk-meter-fill ${levelColorClass}`}
                style={{ width: `${Math.min(100, Math.max(8, selectedPeriod ? selectedPeriod.riskScore : activeReport.currentRiskScore))}%` }}
              />
            </div>
            <span className="metric-hint">{t.lowerRiskScoreHint || "Lower score = lower cognitive risk"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.memoryRetention || "Memory Retention"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.memoryIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill blue"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.memoryIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.recallRecognitionHint || "Recall & recognition tasks"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.attentionExecutive || "Attention & Executive"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.attentionIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill amber"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.attentionIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.speedVisualHint || "Speed & visual sequencing"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.performanceStability || "Performance Stability"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.stabilityIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill purple"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.stabilityIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.lowFatigueHint || "Low fatigue variance"}</span>
          </div>
        </div>
      </div>

      {/* Trajectory Milestones Timeline */}
      <div className="clinical-timeline-section">
        <div className="section-title-line">
          <div>
            <h3>{t.periodMilestonesTitle || "Period-by-Period Risk Milestones"}</h3>
            <p>{t.periodMilestonesDesc || "Chronological cognitive-risk classifications. Click any milestone to inspect clinical details."}</p>
          </div>
          {activeReport.overallRiskDelta !== 0 && (
            <span className={`delta-summary-chip ${activeReport.overallRiskDelta < 0 ? "positive" : "negative"}`}>
              {activeReport.overallRiskDelta < 0
                ? `${Math.abs(activeReport.overallRiskDelta)} ${t.riskReductionSinceBaseline || "pt risk reduction since baseline"}`
                : `+${activeReport.overallRiskDelta} ${t.riskIncreaseSinceBaseline || "pt risk increase since baseline"}`}
            </span>
          )}
        </div>

        <div className="timeline-cards-strip" role="list" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.milestonesAria}>
          {timeline.map((period, idx) => {
            const isSelected = selectedPeriod?.period === period.period;
            const periodLevelClass =
              period.riskLevel === "Low Risk"
                ? "risk-low"
                : period.riskLevel === "Moderate Risk"
                ? "risk-moderate"
                : "risk-high";
            const periodTrendClass =
              period.trend === "Improving / Risk Decreasing"
                ? "trend-improving"
                : period.trend === "Declining / Risk Increasing"
                ? "trend-declining"
                : "trend-stable";
            const PeriodTrendIcon =
              period.trend === "Improving / Risk Decreasing"
                ? TrendingDown
                : period.trend === "Declining / Risk Increasing"
                ? TrendingUp
                : Minus;

            return (
              <article
                key={period.period}
                role="listitem"
                className={`timeline-card ${periodLevelClass} ${isSelected ? "selected" : ""}`}
                onClick={() => setActivePeriodIndex(idx)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setActivePeriodIndex(idx);
                  }
                }}
              >
                <div className="card-top-header">
                  <span className="period-step-number">0{idx + 1}</span>
                  <span className="period-date-badge">{formatPeriodDate(period)}</span>
                </div>

                <div className="card-period-title">
                  <h4>{translateClinicalRisk(period.period, language)}</h4>
                  <span className={`mini-tier-badge ${periodLevelClass}`}>{translateClinicalRisk(period.riskLevel, language)}</span>
                </div>

                <div className={`card-trajectory-statement ${periodTrendClass}`}>
                  <PeriodTrendIcon />
                  <strong>{translateClinicalRisk(period.trendDescription, language)}</strong>
                </div>

                <div className="card-stats-row">
                  <div>
                    <small>{t.taskScore || "Task score"}</small>
                    <b>{period.averageScore}%</b>
                  </div>
                  <div>
                    <small>{t.riskScore || "Risk score"}</small>
                    <b>{period.riskScore}</b>
                  </div>
                  <div>
                    <small>{t.sessions || "Sessions"}</small>
                    <b>{period.sessionCount}</b>
                  </div>
                </div>

                <p className="card-rationale">{translateClinicalRisk(period.clinicalRationale, language)}</p>
              </article>
            );
          })}
        </div>

        {timeline.length === 1 && (
          <div className="timeline-continuation-note">
            <Sparkles />
            <div>
              <b>{t.initialBaselineRecorded || "Initial baseline recorded"} ({translateClinicalRisk(timeline[0].period, language)})</b>
              <p>{t.initialBaselineNote || "As you continue engaging in daily and weekly exercises, Neurovia will track multi-period comparisons (e.g. Month 1 → High Risk, Month 2 → High Risk (slight improvement), Month 3 → Moderate Risk (improved), Month 4 → Low Risk (significant improvement))."}</p>
            </div>
          </div>
        )}
      </div>

      {/* Trajectory Graph */}
      <div className="clinical-chart-panel">
        <div className="chart-panel-header">
          <div>
            <h3>{t.longitudinalTimelineTitle || "Longitudinal Risk & Accuracy Timeline"}</h3>
            <p>{t.longitudinalTimelineDesc || "Risk Score (inverted gauge, lower is safer) compared to task performance over time."}</p>
          </div>
          <div className="chart-legend-custom">
            <span className="legend-item risk"><span className="legend-color risk" /> {t.riskScoreLegend || "Risk Score (0-100)"}</span>
            <span className="legend-item score"><span className="legend-color score" /> {t.taskAccuracyLegend || "Task Accuracy (0-100)"}</span>
            <span className="legend-item low-zone"><span className="legend-color low" /> {t.lowRiskZoneLegend || "Low Risk (≤28)"}</span>
          </div>
        </div>

        <div className="trend-chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 16, right: 24, left: -14, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dbe8e5" />
              <XAxis dataKey="period" tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="clinical-tooltip-box">
                      <p className="tooltip-period"><strong>{d.period}</strong> · {d.dateLabel}</p>
                      <p className="tooltip-trajectory"><strong>{d.trendDescription}</strong></p>
                      <div className="tooltip-metrics">
                        <span>{t.riskScore || "Risk Score"}: <b>{d.riskScore}/100</b></span>
                        <span>{t.taskAccuracy || "Task Accuracy"}: <b>{d.averageScore}%</b></span>
                        {d.memoryScore !== null && <span>{t.memory || "Memory"}: <b>{d.memoryScore}%</b></span>}
                        {d.attentionScore !== null && <span>{t.attention || "Attention"}: <b>{d.attentionScore}%</b></span>}
                      </div>
                      <p className="tooltip-stage"><small>{d.clinicalStage}</small></p>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={28}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{ value: t.lowRiskThreshold || "Low Risk Threshold", position: "insideTopRight", fill: "#059669", fontSize: 11 }}
              />
              <ReferenceLine
                y={58}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: t.moderateMciThreshold || "Moderate / MCI Threshold", position: "insideTopRight", fill: "#d97706", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="riskScore"
                stroke="#0099FF"
                strokeWidth={3}
                dot={{ r: 5, fill: "#0099FF" }}
                activeDot={{ r: 7 }}
                name={t.riskScore || "Risk Score"}
              />
              <Line
                type="monotone"
                dataKey="averageScore"
                stroke="#10b981"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={{ r: 4, fill: "#10b981" }}
                activeDot={{ r: 6 }}
                name={t.taskAccuracy || "Task Accuracy"}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Clinical Evidence & Staging Rationale */}
      <div className="clinical-evidence-card">
        <div className="evidence-header">
          <Brain />
          <div>
            <h4>{t.clinicalFrameworkTitle || "Clinical Staging Framework (OASIS-2 & CDR Scale Analogs)"}</h4>
            <p>{t.clinicalFrameworkDesc || "How Neurovia translates longitudinal task interactions into clinical risk estimates:"}</p>
          </div>
        </div>
        <div className="evidence-points-grid">
          <div className="evidence-point">
            <b>{t.cdr0Title || "CDR 0 Analog (Score 80–100)"}</b>
            <p>{t.cdr0Desc || "Normal task engagement with high recall and executive stability. Minimal risk pattern."}</p>
          </div>
          <div className="evidence-point">
            <b>{t.cdr05Title || "CDR 0.5 MCI Pattern (Score 58–79)"}</b>
            <p>{t.cdr05Desc || "Mild Cognitive Impairment analog showing subtle memory delays or response latency."}</p>
          </div>
          <div className="evidence-point">
            <b>{t.cdr1Title || "CDR 1+ Deficit Analog (Score < 58)"}</b>
            <p>{t.cdr1Desc || "Elevated functional challenge across dual domains, requiring closer caregiver support."}</p>
          </div>
        </div>
      </div>

      {/* Mandatory Non-Diagnostic Clinical Safety Disclaimer */}
      <div className="clinical-disclaimer-box" role="note">
        <ShieldCheck />
        <p>
          <strong>{t.clinicalSafetyNotice || "Clinical Framing & Safety Notice:"}</strong>{" "}
          {translateClinicalRisk(activeReport.clinicalDisclaimer || CLINICAL_DISCLAIMER, language)}
        </p>
      </div>
    </section>
  );
}

function CognitiveDashboard({
  history,
  recommendation,
  onPlay,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  history: CognitivePoint[];
  recommendation?: GameRecommendation;
  onPlay?: (activity: string) => void;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const chartData = history.map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
      day: "numeric",
      month: "short",
    }).format(new Date(`${point.date}T12:00:00`)),
  }));
  const latestDay = chartData.at(-1)?.date;
  const visibleData = range === "all" || !latestDay
    ? chartData
    : chartData.filter((point) => {
        const cutoff = new Date(`${latestDay}T12:00:00`);
        cutoff.setDate(cutoff.getDate() - (Number(range) - 1));
        return new Date(`${point.date}T12:00:00`) >= cutoff;
      });
  const first = visibleData[0]?.movingAverage || 0;
  const last = visibleData.at(-1)?.movingAverage || 0;
  const change = last - first;
  const metricChange = (key: "memoryScore" | "attentionScore" | "score") => {
    const values = visibleData.map((point) => point[key]).filter((value): value is number => value !== null);
    return values.length ? { first: values[0], last: values.at(-1)! } : null;
  };
  const memory = metricChange("memoryScore");
  const attention = metricChange("attentionScore");
  const overall = metricChange("score");
  const totalSessions = visibleData.reduce((sum, point) => sum + point.sessions, 0);
  const formatChange = (metric: { first: number; last: number } | null) =>
    metric ? `${metric.first} → ${metric.last} (${metric.last - metric.first >= 0 ? "+" : ""}${metric.last - metric.first})` : (t.moreGamesNeeded || "More games needed");
  return (
    <section className="ai-dashboard" aria-labelledby="ai-dashboard-title">
      <div className="ai-dashboard-head">
        <div>
          <p className="eyebrow"><BarChart3 /> {t.cognitiveAiTitle || "Cognitive AI"}</p>
          <h2 id="ai-dashboard-title">{patientName ? `${patientName}${t.patientLongitudinalProgressSuffix || "’s longitudinal progress"}` : (t.yourLongitudinalProgress || "Your longitudinal progress")}</h2>
          <p>{t.cognitiveAiSubtitle || "Game performance over time. Supportive tracking only—not a diagnosis."}</p>
        </div>
        <div className="chart-head-actions">
          <span className={`trend-chip ${change < 0 ? "down" : ""}`}>
            {visibleData.length < 2 ? (t.buildingBaselineShort || "Building baseline") : `${change >= 0 ? "+" : ""}${change} ${t.pointTrend || "point trend"}`}
          </span>
          <div className="range-switch" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.chartRangeAria}>
            {(["7", "30", "all"] as const).map((value) => (
              <button key={value} type="button" className={range === value ? "active" : ""} onClick={() => setRange(value)} aria-pressed={range === value}>
                {value === "all" ? (t.allTime || "All") : `${value} ${t.days || "days"}`}
              </button>
            ))}
          </div>
        </div>
      </div>
      {visibleData.length > 0 && (
        <div className="chart-milestones" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.progressPeriodAria}>
          <span><b>{t.baselineLabel || "Baseline"}</b><small>{visibleData[0].label}</small></span>
          <span><b>{t.latestCheckIn || "Latest check-in"}</b><small>{visibleData.at(-1)!.label}</small></span>
        </div>
      )}
      <div className="trend-chart" role="img" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.chartAria}>
          {visibleData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#dbe8e5" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value, name) => [value, name === "memoryScore" ? (t.memoryGames || "Memory games") : name === "attentionScore" ? (t.attentionGames || "Attention games") : name === "score" ? (t.overallScore || "Overall score") : (t.sevenDayTrend || "7-day trend")]} />
                <Line connectNulls type="monotone" dataKey="memoryScore" stroke="#2f76d2" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line connectNulls type="monotone" dataKey="attentionScore" stroke="#d9822b" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="score" stroke="#0099FF" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="movingAverage" stroke="#0F2A44" strokeWidth={3} strokeDasharray="8 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty"><Brain /><b>{t.chartStartsFirst || "Your chart starts after the first completed game."}</b></div>
          )}
      </div>
      <div className="chart-legend" aria-label={dictionaries[normalizeLanguage(language)].appExtras.clinicalRiskLabels.legendAria}>
        <span className="memory">{t.memoryGames || "Memory games"}</span><span className="attention">{t.attentionGames || "Attention games"}</span><span className="overall">{t.overallScore || "Overall score"}</span><span className="average">{t.sevenDayTrend || "7-day trend"}</span>
      </div>
      <div className="progress-summary">
        <article><Brain /><div><b>{t.memoryLabel || "Memory"}</b><span>{formatChange(memory)}</span></div></article>
        <article><Activity /><div><b>{t.attentionLabel || "Attention"}</b><span>{formatChange(attention)}</span></div></article>
        <article><TrendingUp /><div><b>{t.overallLabel || "Overall"}</b><span>{formatChange(overall)}</span></div></article>
        <article><BarChart3 /><div><b>{t.sessions || "Sessions"}</b><span>{totalSessions} {t.sessionsCompleted || "completed"}</span></div></article>
      </div>
      {recommendation && (
        <div className="ai-dashboard-grid recommendation-row">
          <aside className="recommendation-card">
            <span><Sparkles /> {t.recommendedNext || "Recommended next"}</span>
            <h3>{recommendation.activity ? activityText(recommendation.activity, language).name : ""}</h3>
            <p>{translateClinicalRisk(recommendation.reason, language)}</p>
            <small>{recommendation.algorithm} · {recommendation.confidence}% {t.confidence || "confidence"}</small>
            {onPlay && <button className="primary" onClick={() => onPlay(recommendation.activity)}>{t.playRecommendedGame || "Play recommended game"} <ChevronRight /></button>}
          </aside>
          <div className="chart-explainer"><b>{t.howToReadThis || "How to read this"}</b><p>{t.chartExplainerText || "Higher lines mean stronger scores in completed games. Compare the colored lines to see which type of practice is changing."}</p></div>
        </div>
      )}
    </section>
  );
}

function ModelDecisionTimeline({
  decisions,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  decisions: ModelDecision[];
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  return (
    <section className="decision-panel" aria-labelledby="decision-panel-title">
      <div className="decision-heading">
        <div>
          <p className="eyebrow"><Brain /> {t.aiDecisionHistory || "AI decision history"}</p>
          <h2 id="decision-panel-title">
            {patientName ? `${patientName}${t.patientProgressChangesSuffix || "’s progress changes"}` : (t.whatChangedTitle || "What changed after each game")}
          </h2>
          <p>{t.whatChangedSubtitle || "See the score, level adjustment and reason used by the adaptive model."}</p>
        </div>
        <span className="model-badge">{dictionaries[normalizeLanguage(language)].appExtras.randomForestLabel}</span>
      </div>
      {decisions.length ? (
        <div className="decision-list">
          {decisions.slice(0, 8).map((decision) => {
            const Icon = decision.delta < 0 ? TrendingDown : decision.delta === 0 ? Minus : TrendingUp;
            return (
              <article className={`decision-row ${decision.label}`} key={`${decision.id}-${decision.completedAt}`}>
                <span className="decision-icon"><Icon /></span>
                <div className="decision-main">
                  <div className="decision-title-line">
                    <div>
                      <h3>{activityText(decision.activity, language).name}</h3>
                      <time>{decision.completedAt && !isNaN(new Date(decision.completedAt).getTime()) ? new Date(decision.completedAt).toLocaleString(languageLocales[language] || "en-IN") : (t.recently || "Recently")}</time>
                    </div>
                    <span className={`decision-status ${decision.label}`}>{translateClinicalRisk(decision.title, language)}</span>
                  </div>
                  <div className="decision-metrics">
                    <span><small>{t.gameScore || "Game score"}</small><b>{decision.score}/100</b></span>
                    <span><small>{t.levelChange || "Level change"}</small><b>{decision.playedLevel} → {decision.nextLevel}</b></span>
                    <span><small>{t.modelConfidence || "Model confidence"}</small><b>{decision.confidence}%</b></span>
                  </div>
                  <p><strong>{t.whyReason || "Why:"}</strong> {translateClinicalRisk(decision.reason, language)}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="decision-empty">
          <Brain />
          <div><b>{t.noDecisionsYet || "No AI decisions yet"}</b><p>{t.completeGamePrompt || "Complete a game to see why Neurovia keeps, raises or lowers its level."}</p></div>
        </div>
      )}
    </section>
  );
}
async function processImageFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  // Preserve gif under 4 MB
  if (file.type === "image/gif" && file.size <= 4 * 1024 * 1024) {
    return file;
  }

  const nameLower = file.name.toLowerCase();
  const isHeicOrHeif =
    nameLower.endsWith(".heic") ||
    nameLower.endsWith(".heif") ||
    (file.type || "").includes("heic") ||
    (file.type || "").includes("heif");

  let imageBitmap: ImageBitmap | HTMLImageElement | null = null;

  if (typeof createImageBitmap === "function") {
    try {
      imageBitmap = await createImageBitmap(file);
    } catch {
      // Fall back to HTMLImageElement
    }
  }

  if (!imageBitmap) {
    try {
      imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("decode-failed"));
        };
        img.src = url;
      });
    } catch {
      if (isHeicOrHeif) {
        throw new Error(
          "Apple HEIC photos (.heic) cannot be converted directly by this browser. Please upload as JPEG, PNG, or WebP. (Tip: On iPhone, open the photo, tap Share > Save to Files as JPEG, or set Camera to 'Most Compatible')."
        );
      }
      throw new Error("Could not decode this image. Please select a valid JPEG, PNG, or WebP photo.");
    }
  }

  const maxDim = 2048;
  let width = imageBitmap.width;
  let height = imageBitmap.height;

  if (width > maxDim || height > maxDim) {
    if (width > height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (file.size <= 4 * 1024 * 1024) return file;
    throw new Error("Image exceeds 4 MB. Please choose a smaller photo.");
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  const outputType =
    file.type === "image/png" && file.size < 2 * 1024 * 1024 ? "image/png" : "image/jpeg";
  const quality = 0.88;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, outputType, quality);
  });

  if (!blob) {
    if (file.size <= 4 * 1024 * 1024) return file;
    throw new Error("Could not optimize photo. Please choose a photo under 4 MB.");
  }

  const newExt = outputType === "image/png" ? ".png" : ".jpg";
  const baseName = file.name.replace(/\.[^/.]+$/, "") || "photo";
  return new File([blob], `${baseName}${newExt}`, { type: outputType });
}

type PatientDetailsForm = PatientDetails & { preferred_language: string };

function PatientProfileSheet({
  open,
  setOpen,
  patientName,
  role,
  preferredLanguage,
  language = "en",
  consentAccepted,
  details,
  token,
  connected,
  save,
  reload,
  activeTier = "none",
  activeInterval = null,
  subscriptionExpiresAt = null,
  onOpenPlanModal,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  patientName: string;
  role: "patient" | "caregiver";
  preferredLanguage: string;
  language?: string;
  consentAccepted: boolean;
  details: PatientDetails;
  token: string;
  connected: boolean;
  save: (details: PatientDetailsForm) => Promise<void>;
  reload: () => Promise<void>;
  activeTier?: ActiveTier;
  activeInterval?: BillingInterval | null;
  subscriptionExpiresAt?: string | null;
  onOpenPlanModal?: () => void;
}) {
  const normLang = normalizeLanguage(language || preferredLanguage);
  const dict = dictionaries[normLang];
  const extras = dict.appExtras;
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  const [draft, setDraft] = useState<PatientDetailsForm>({
    ...details,
    preferred_language: preferredLanguage,
    callmebot_api_key: details.callmebot_api_key || (details.caregiver_notes?.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? ""),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCustomizerOpen, setPhotoCustomizerOpen] = useState(false);
  const [customizerSource, setCustomizerSource] = useState<File | string | null>(null);
  const [customizerSettings, setCustomizerSettings] = useState<Partial<CropSettings> | undefined>(undefined);
  const age = ageFromDate(draft.date_of_birth);

  const startCustomizer = (source: File | string, settings?: any) => {
    setCustomizerSource(source);
    setCustomizerSettings(settings || details.profile_photo_crop_settings || undefined);
    setPhotoCustomizerOpen(true);
  };

  const handleCustomizerApply = async (blob: Blob, croppedFile: File, settings: CropSettings) => {
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const optimized = await processImageFile(croppedFile);
      const form = new FormData();
      form.append("kind", "profile");
      form.append("file", optimized);
      form.append("cropSettings", JSON.stringify(settings));
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || dict.errors.somethingWentWrong);
      setMessage(dict.common.ok);
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong);
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };

  useEffect(() => {
    if (open) {
      setDraft({
        ...details,
        preferred_language: preferredLanguage,
        callmebot_api_key: details.callmebot_api_key || (details.caregiver_notes?.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? ""),
      });
      setMessage("");
    }
  }, [details, open, preferredLanguage]);

  useEffect(() => {
    let disposed = false;
    let objectUrl = "";
    if (!open || !details.profile_photo_key) {
      setPhotoUrl("");
      return;
    }
    fetch("/api/media?profile=1", { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob) return;
        objectUrl = URL.createObjectURL(blob);
        if (disposed) URL.revokeObjectURL(objectUrl);
        else setPhotoUrl(objectUrl);
      })
      .catch(() => setPhotoUrl(""));
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [details.profile_photo_key, open, token]);

  const update = (key: keyof PatientDetailsForm, value: string | number | null) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const photoPending = useRef(false);
  const removePhoto = async () => {
    if (!window.confirm(`${dict.common.remove}?`)) return;
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/media?profile=1", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || dict.errors.somethingWentWrong);
      setPhotoUrl("");
      setMessage(dict.common.ok);
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong);
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="profile-sheet">
        <SheetHeader className="profile-sheet-header">
          <span className="profile-kicker"><ShieldCheck /> {extras.privatePatientProfile}</span>
          <SheetTitle>{extras.patientInfoHeading}</SheetTitle>
          <SheetDescription>
            {extras.personalDetailsSub}
          </SheetDescription>
        </SheetHeader>
        {!connected ? (
          <div className="profile-not-connected">
            <Link2 />
            <h3>{extras.connectPatientFirstTitle}</h3>
            <p>{extras.connectPatientFirstDesc}</p>
          </div>
        ) : (
          <form
            className="profile-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                await save(draft);
                setMessage(dict.common.ok);
              } catch (error) {
                setMessage(error instanceof Error ? translateApiError(normLang, error.message) : dict.errors.somethingWentWrong);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="profile-sheet-scroll">
              <div className="profile-identity">
                <div className="profile-photo">
                  {photoUrl ? <img src={photoUrl} alt={`${patientName}`} /> : <CircleUserRound />}
                </div>
                <div>
                  <b>{patientName}</b>
                  <span>{role === "caregiver" ? dict.drawer.roleCaregiver : dict.drawer.rolePatient}</span>
                  <div className="photo-actions">
                    <label className="photo-button cursor-pointer">
                      <Camera /> {photoUrl ? extras.toolkit.changeBtn : dict.common.add}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                        disabled={busy}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) startCustomizer(file);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    {photoUrl && (
                      <button
                        type="button"
                        className="photo-button-secondary cursor-pointer"
                        disabled={busy}
                        onClick={() => startCustomizer(photoUrl, details.profile_photo_crop_settings)}
                      >
                        <Crop /> {extras.cropAdjust}
                      </button>
                    )}
                    {photoUrl && (
                      <button
                        type="button"
                        className="photo-remove cursor-pointer"
                        disabled={busy}
                        onClick={removePhoto}
                      >
                        {dict.common.remove}
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <Tabs defaultValue="profile" className="profile-tabs">
                <TabsList aria-label={extras.patientInfoHeading}>
                  <TabsTrigger value="profile">{extras.tabs.profile}</TabsTrigger>
                  <TabsTrigger value="health">{extras.tabs.health}</TabsTrigger>
                  <TabsTrigger value="care">{extras.tabs.care}</TabsTrigger>
                  <TabsTrigger value="preferences">{extras.tabs.privacy}</TabsTrigger>
                </TabsList>
                <TabsContent value="profile" className="profile-tab-content">
                  <div className="profile-section-intro"><CircleUserRound /><div><h3>{extras.personalDetailsTitle}</h3><p>{extras.personalDetailsSub}</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label={extras.patientNameLabel}>
                      <input value={patientName} readOnly aria-readonly="true" />
                    </InfoField>
                    <div className="info-field">
                      <span>{extras.dobLabel}</span>
                      <DateOfBirthPicker
                        value={draft.date_of_birth}
                        disabled={Boolean(details.date_of_birth)}
                        language={normLang}
                        onChange={(value) => update("date_of_birth", value)}
                      />
                      {age !== null && <small>{age}</small>}
                    </div>
                    <InfoField label={extras.genderLabel}><select value={draft.gender} disabled={Boolean(details.gender)} onChange={(e) => update("gender", e.target.value)}><option value="">{extras.genderOptions.select}</option><option value="Male">{extras.genderOptions.male}</option><option value="Female">{extras.genderOptions.female}</option><option value="Non-binary">{extras.genderOptions.nonBinary}</option><option value="Prefer not to say">{extras.genderOptions.preferNotToSay}</option></select></InfoField>
                    <InfoField label={extras.bloodGroupLabel}><select value={draft.blood_group} disabled={Boolean(details.blood_group)} onChange={(e) => update("blood_group", e.target.value)}><option value="">{extras.genderOptions.select}</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-","Unknown"].map((group) => <option key={group} value={group}>{group}</option>)}</select></InfoField>
                    <InfoField label={extras.heightLabel}><input type="number" inputMode="numeric" min="50" max="250" value={draft.height_cm ?? ""} disabled={details.height_cm !== null} onChange={(e) => update("height_cm", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label={extras.weightLabel}><input type="number" inputMode="numeric" min="10" max="350" value={draft.weight_kg ?? ""} onChange={(e) => update("weight_kg", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label={extras.preferredLanguageLabel}><select value={draft.preferred_language} onChange={(e) => update("preferred_language", e.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></InfoField>
                  </div>
                  <InfoTextarea label={extras.homeAddressLabel} value={draft.home_address} onChange={(value) => update("home_address", value)} />
                </TabsContent>
                <TabsContent value="health" className="profile-tab-content">
                  <div className="profile-section-intro"><Activity /><div><h3>{extras.healthTitle}</h3><p>{extras.healthSub}</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label={extras.doctorsNameLabel}><input value={draft.doctor_name} onChange={(e) => update("doctor_name", e.target.value)} placeholder={extras.doctorsNameLabel} /></InfoField>
                    <InfoField label={extras.doctorPhoneLabel}><input type="tel" inputMode="tel" value={draft.doctor_phone} onChange={(e) => update("doctor_phone", e.target.value)} placeholder={extras.doctorPhoneLabel} /></InfoField>
                    <InfoField label={extras.hospitalClinicLabel}><input value={draft.clinic_name} onChange={(e) => update("clinic_name", e.target.value)} /></InfoField>
                    <InfoField label={extras.lastApptLabel}><input type="datetime-local" value={draft.last_appointment} onChange={(e) => update("last_appointment", e.target.value)} /></InfoField>
                    <InfoField label={extras.upcomingApptLabel}><input type="datetime-local" value={draft.next_appointment} onChange={(e) => update("next_appointment", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label={extras.medicationsLabel} value={draft.medications} onChange={(value) => update("medications", value)} placeholder={extras.medicationsPlaceholder} />
                  <InfoTextarea label={extras.allergiesLabel} value={draft.allergies} onChange={(value) => update("allergies", value)} placeholder={extras.allergiesPlaceholder} />
                  <InfoTextarea label={extras.conditionsLabel} value={draft.medical_conditions} onChange={(value) => update("medical_conditions", value)} />
                  <InfoTextarea label={extras.accessibilityLabel} value={draft.accessibility_needs} onChange={(value) => update("accessibility_needs", value)} />
                </TabsContent>
                <TabsContent value="care" className="profile-tab-content">
                  <div className="profile-section-intro"><HeartHandshake /><div><h3>{extras.careEmergencyTitle}</h3><p>{extras.careEmergencySub}</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label={extras.primaryCaretakerLabel}><input value={draft.caregiver_name} onChange={(e) => update("caregiver_name", e.target.value)} /></InfoField>
                    <InfoField label={extras.caretakerWhatsAppLabel}><input type="tel" inputMode="tel" value={draft.caregiver_phone} onChange={(e) => update("caregiver_phone", e.target.value)} placeholder="919876543210" /></InfoField>
                    <InfoField label={extras.callMeBotKeyLabel}><input value={draft.callmebot_api_key || ""} onChange={(e) => update("callmebot_api_key", e.target.value)} placeholder="123456" /></InfoField>
                    <InfoField label={extras.secondaryEmergencyLabel}><input type="tel" inputMode="tel" value={draft.emergency_contact_phone} onChange={(e) => update("emergency_contact_phone", e.target.value)} /></InfoField>
                  </div>
                  <div className="callmebot-setup-callout">
                    <Sparkles />
                    <div>
                      <b>{extras.whatsappAlertsHeading}</b>
                      <p>
                        {extras.whatsappAlertsDesc}
                        <br />
                        <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noreferrer">CallMeBot.com ↗</a>
                      </p>
                    </div>
                  </div>
                  <InfoTextarea label={extras.emergencyInstructionsLabel} value={draft.emergency_instructions} onChange={(value) => update("emergency_instructions", value)} placeholder={extras.emergencyInstructionsPlaceholder} />
                  {(draft.caregiver_phone || draft.emergency_contact_phone) && (
                    <div className="quick-call-row">
                      {draft.caregiver_phone && <a href={`tel:${draft.caregiver_phone}`}><Phone /> {extras.callCaretakerBtn}</a>}
                      {draft.emergency_contact_phone && <a href={`tel:${draft.emergency_contact_phone}`}><Phone /> {extras.callEmergencyContactBtn}</a>}
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="preferences" className="profile-tab-content">
                  <div className="profile-section-intro"><Sparkles /><div><h3>{extras.personalPreferencesTitle}</h3><p>{extras.personalPreferencesSub}</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label={extras.favActivitiesLabel}><input value={draft.favorite_activities} onChange={(e) => update("favorite_activities", e.target.value)} /></InfoField>
                    <InfoField label={extras.favFoodLabel}><input value={draft.favorite_food} onChange={(e) => update("favorite_food", e.target.value)} /></InfoField>
                    <InfoField label={extras.favMusicLabel}><input value={draft.favorite_music} onChange={(e) => update("favorite_music", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label={extras.dailyRoutineLabel} value={draft.daily_routine} onChange={(value) => update("daily_routine", value)} />
                  <InfoTextarea label={extras.comfortNotesLabel} value={draft.comfort_notes} onChange={(value) => update("comfort_notes", value)} />
                  <InfoTextarea label={extras.distressTriggersLabel} value={draft.distress_triggers} onChange={(value) => update("distress_triggers", value)} />
                  <InfoTextarea label={extras.howToHelpLabel} value={draft.help_instructions} onChange={(value) => update("help_instructions", value)} />
                  <InfoTextarea label={extras.caregiverNotesLabel} value={draft.caregiver_notes} onChange={(value) => update("caregiver_notes", value)} />
                  <div className="profile-privacy-card">
                    <ShieldCheck />
                    <div>
                      <h3>{extras.privacyAccountTitle}</h3>
                      <p>{extras.privacyAccountSub}</p>
                      <span className={consentAccepted ? "consent-ok" : "consent-needed"}>{consentAccepted ? dict.common.ok : dict.careLinks.title}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const exportableDetails = Object.fromEntries(
                          Object.entries(draft).filter(([key]) => !["profile_photo_key", "updated_by"].includes(key)),
                        );
                        const exportData = { patient_name: patientName, exported_at: new Date().toISOString(), ...exportableDetails };
                        const url = URL.createObjectURL(new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" }));
                        const anchor = document.createElement("a");
                        anchor.href = url;
                        anchor.download = "neurovia-patient-information.json";
                        anchor.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                    >{extras.downloadMyDataBtn}</button>
                  </div>
                  <div className="profile-plan-card">
                    <div className="plan-header-row">
                      <div className="plan-info-group">
                        {activeTier === "none" ? <Lock style={{ color: "#b91c1c" }} /> : <Sparkles style={{ color: "#857159" }} />}
                        <div>
                          <h3>{extras.carePlanSubTitle}</h3>
                          <p>
                            {extras.activeTierLabel}{" "}
                            {activeTier === "none" ? (
                              <strong style={{ color: "#b91c1c" }}>{extras.noTierSummary}</strong>
                            ) : (
                              <strong>
                                {activeTier === "normal" ? dict.pricing.normalName : activeTier === "lite" ? dict.pricing.liteName : dict.pricing.proName} (
                                {activeInterval === "yearly"
                                  ? `${formatINR(PRICING_PLANS[activeTier]?.yearlyPrice)} · ${dict.pricing.yearly}`
                                  : `${formatINR(PRICING_PLANS[activeTier]?.monthlyPrice)} ${dict.pricing.perMonth}`}
                                )
                                {subscriptionExpiresAt
                                  ? ` · ${new Date(subscriptionExpiresAt).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`
                                  : ""}
                              </strong>
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenPlanModal?.()}
                        className="plan-cta"
                      >
                        {extras.manageUpgradeBtn}
                      </button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
              {details.updated_at && <p className="profile-updated">{extras.lastUpdatedLabel} {new Date(details.updated_at).toLocaleString(locale)}</p>}
            </div>
            <div className="profile-savebar">
              <span aria-live="polite">{message}</span>
              <button className="primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? dict.common.saving : dict.common.save}</button>
            </div>
          </form>
        )}
        <PhotoCustomizerModal
          open={photoCustomizerOpen}
          onOpenChange={setPhotoCustomizerOpen}
          imageSource={customizerSource}
          title={extras.customizePhotoTitle}
          initialCropSettings={customizerSettings}
          onApply={handleCustomizerApply}
        />
      </SheetContent>
    </Sheet>
  );
}

function SosEmergencyModal({
  open,
  setOpen,
  patientName,
  onSosDispatched,
  post,
  fallbackPhone,
  fallbackName,
  language = "en",
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  patientName: string;
  onSosDispatched?: () => void;
  post: (data: Record<string, unknown>) => Promise<any>;
  fallbackPhone?: string;
  fallbackName?: string;
  language?: string;
}) {
  const dict = dictionaries[normalizeLanguage(language)];
  const sos = dict.appExtras.sosModal;
  const [countdown, setCountdown] = useState<number>(3);
  const [status, setStatus] = useState<"countdown" | "sending" | "sent" | "error">("countdown");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [result, setResult] = useState<{
    silentDispatched?: boolean;
    sentSilently?: boolean;
    status?: string;
    error?: string;
    recipientName?: string;
    recipientPhone?: string;
    targetPhone?: string;
    whatsappUrl?: string;
    whatsappDirectUrl?: string;
    phoneUrl?: string;
    phoneDialerUrl?: string;
    mapsUrl?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    setStatus("countdown");
    setCountdown(3);
    setResult(null);
    setErrorMsg("");

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          // Geolocation unavailable or denied
        },
        { timeout: 3500, enableHighAccuracy: true }
      );
    }
  }, [open]);

  useEffect(() => {
    if (!open || status !== "countdown") return;
    if (countdown <= 0) {
      void triggerDispatch();
      return;
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [open, status, countdown]);

  const triggerDispatch = async () => {
    setStatus("sending");
    try {
      const resp = (await post({
        action: "sos:trigger",
        coords: coords || undefined,
        message: `${patientName} triggered an Emergency SOS alert in Neurovia.`,
      })) as {
        silentDispatched?: boolean;
        sentSilently?: boolean;
        status?: string;
        error?: string;
        recipientName?: string;
        recipientPhone?: string;
        targetPhone?: string;
        whatsappUrl?: string;
        whatsappDirectUrl?: string;
        phoneUrl?: string;
        phoneDialerUrl?: string;
        mapsUrl?: string;
      };

      setResult(resp);
      setStatus("sent");
      if (onSosDispatched) onSosDispatched();
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? translateApiError(normalizeLanguage(language), err.message) : dict.errors.somethingWentWrong);
    }
  };

  const handleCancel = () => {
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val && status === "sending") return;
        setOpen(val);
      }}
    >
      <DialogContent className="sos-modal-content" aria-describedby="sos-modal-desc">
        <DialogHeader>
          <div className="sos-header-badge">
            <span className="sos-badge-icon">🚨</span>
            <div>
              <DialogTitle className="sos-title">{sos.title}</DialogTitle>
              <DialogDescription id="sos-modal-desc" className="sos-description">
                {sos.notifyingDesc}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {status === "countdown" && (
          <div className="sos-countdown-view">
            <div className="sos-countdown-circle">
              <span className="sos-countdown-number">{countdown}</span>
              <span className="sos-countdown-label">{dict.common.seconds}</span>
            </div>
            <p className="sos-status-text">
              {sos.sendingInPrefix} <b>{countdown} {dict.common.seconds}</b>
            </p>
            {coords && (
              <p className="sos-coords-pill">
                <MapPin className="sos-mini-icon" /> {sos.liveGpsLabel} {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            )}
            <div className="sos-button-group">
              <button
                type="button"
                className="sos-send-now-btn"
                onClick={() => void triggerDispatch()}
              >
                🚨 {sos.sendNowBtn}
              </button>
              <button
                type="button"
                className="sos-cancel-btn"
                onClick={handleCancel}
              >
                {sos.cancelBtn}
              </button>
            </div>
          </div>
        )}

        {status === "sending" && (
          <div className="sos-sending-view">
            <div className="sos-pulse-ring" />
            <p className="sos-status-text">
              {sos.contactingDesc}
            </p>
            <p className="sos-sub-text">{sos.keepWindowOpen}</p>
          </div>
        )}

        {status === "sent" && result && (() => {
          const isSilent = Boolean(result.silentDispatched || result.sentSilently);
          const waUrl = result.whatsappUrl || result.whatsappDirectUrl;
          const phoneUrl = result.phoneUrl || result.phoneDialerUrl;
          const phoneNum = result.recipientPhone || result.targetPhone;
          const caretakerName = result.recipientName || fallbackName || dict.appExtras.primaryCaretakerLabel;

          return (
            <div className="sos-sent-view">
              {isSilent ? (
                <div className="sos-success-card">
                  <div className="sos-success-icon">✅</div>
                  <h3>{sos.sentSilentlyTitle}</h3>
                  <p>
                    {sos.sentSilentlyDescPrefix}{" "}
                    <b>{caretakerName}</b>{" "}
                    {phoneNum ? `(${phoneNum})` : ""}.
                  </p>
                </div>
              ) : (
                <div className="sos-warning-card">
                  <div className="sos-warning-icon">⚠️</div>
                  <h3>{sos.statusTitle}</h3>
                  <p>
                    {result.error
                      ? translateApiError(normalizeLanguage(language), result.error)
                      : `${sos.sentSilentlyDescPrefix} ${caretakerName}`}
                  </p>
                  <p className="sos-sub-text">
                    {sos.tapContactCaretaker}
                  </p>
                </div>
              )}

              {result.mapsUrl && (
                <a
                  href={result.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sos-map-pill"
                >
                  <MapPin className="sos-mini-icon" /> {sos.viewLocationMaps} ↗
                </a>
              )}

              <div className="sos-action-buttons">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`sos-action-btn ${isSilent ? "wa-btn" : "wa-primary-btn"}`}
                  >
                    <MessageCircle className="sos-mini-icon" />{" "}
                    {sos.whatsappOneClickBtn}
                  </a>
                )}
                {phoneUrl && (
                  <a
                    href={phoneUrl}
                    className="sos-action-btn phone-btn"
                  >
                    <Phone className="sos-mini-icon" /> {sos.callCaretakerPrefix} ({phoneNum || ""})
                  </a>
                )}
              </div>

              {!isSilent && (
                <div className="sos-tip-box">
                  💡 <b>{sos.emergencyContactPrefix}</b> {sos.whatsappHelperText}
                </div>
              )}

              <button
                type="button"
                className="sos-close-btn"
                onClick={() => setOpen(false)}
              >
                {dict.common.close}
              </button>
            </div>
          );
        })()}

        {status === "error" && (() => {
          const isNetworkError =
            errorMsg.toLowerCase().includes("load failed") ||
            errorMsg.toLowerCase().includes("failed to fetch") ||
            errorMsg.toLowerCase().includes("network");
          const phone = (fallbackPhone || "").replace(/[^0-9]/g, "");
          const waUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`EMERGENCY: ${patientName}`)}` : "";
          const telUrl = phone ? `tel:+${phone}` : "";

          return (
            <div className="sos-error-view">
              <div className="sos-warning-card">
                <div className="sos-warning-icon">⚠️</div>
                <h3>{sos.noteHeading}</h3>
                <p>
                  {isNetworkError
                    ? dict.errors.genericMessage
                    : errorMsg}
                </p>
                {isNetworkError && (
                  <small style={{ display: "block", marginTop: "6px", color: "var(--color-fg-muted, #64748b)" }}>
                    {sos.diagnosticPrefix} {errorMsg}
                  </small>
                )}
              </div>

              {phone && (
                <div className="sos-action-buttons" style={{ marginTop: "12px", marginBottom: "12px" }}>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sos-action-btn wa-primary-btn"
                    >
                      <MessageCircle className="sos-mini-icon" /> 🟢 {sos.whatsappOneClickBtn}
                    </a>
                  )}
                  {telUrl && (
                    <a href={telUrl} className="sos-action-btn phone-btn">
                      <Phone className="sos-mini-icon" /> {sos.callCaretakerPrefix} ({fallbackName ? `${fallbackName}: ` : ""}{phone})
                    </a>
                  )}
                </div>
              )}

              <div className="sos-action-buttons">
                <button
                  type="button"
                  className="sos-send-now-btn"
                  onClick={() => void triggerDispatch()}
                >
                  {dict.errors.tryAgain}
                </button>
                <button
                  type="button"
                  className="sos-close-btn"
                  onClick={() => setOpen(false)}
                >
                  {dict.common.close}
                </button>
              </div>
            </div>
          );
        })()}
      </DialogContent>
    </Dialog>
  );
}

function InfoField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="info-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function DateOfBirthPicker({ value, disabled, onChange, language = "en" }: { value: string; disabled: boolean; onChange: (value: string) => void; language?: string }) {
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
  const parsed = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const [year, setYear] = useState(parsed?.[1] ?? "");
  const [month, setMonth] = useState(parsed ? String(Number(parsed[2])) : "");
  const [day, setDay] = useState(parsed ? String(Number(parsed[3])) : "");
  const today = useMemo(() => new Date(), []);
  const years = useMemo(
    () => Array.from({ length: today.getFullYear() - 1899 }, (_, index) => today.getFullYear() - index),
    [today],
  );
  const months = useMemo(
    () => Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(2000, index, 1))),
    [locale],
  );

  useEffect(() => {
    const next = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    setYear(next?.[1] ?? "");
    setMonth(next ? String(Number(next[2])) : "");
    setDay(next ? String(Number(next[3])) : "");
  }, [value]);

  const lastSelectableDay = (nextYear: string, nextMonth: string) => {
    if (!nextYear || !nextMonth) return 31;
    const monthLength = new Date(Number(nextYear), Number(nextMonth), 0).getDate();
    const isCurrentMonth = Number(nextYear) === today.getFullYear() && Number(nextMonth) === today.getMonth() + 1;
    return isCurrentMonth ? Math.min(monthLength, today.getDate()) : monthLength;
  };

  const commit = (nextYear: string, nextMonth: string, nextDay: string) => {
    if (!nextYear || !nextMonth || !nextDay) return;
    const safeDay = Math.min(Number(nextDay), lastSelectableDay(nextYear, nextMonth));
    if (safeDay !== Number(nextDay)) setDay(String(safeDay));
    onChange(`${nextYear}-${nextMonth.padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`);
  };

  const changeYear = (nextYear: string) => {
    let nextMonth = month;
    let nextDay = day;
    if (Number(nextYear) === today.getFullYear() && Number(nextMonth) > today.getMonth() + 1) {
      nextMonth = "";
      nextDay = "";
      setMonth("");
      setDay("");
    } else if (nextDay) {
      nextDay = String(Math.min(Number(nextDay), lastSelectableDay(nextYear, nextMonth)));
      setDay(nextDay);
    }
    setYear(nextYear);
    commit(nextYear, nextMonth, nextDay);
  };

  const changeMonth = (nextMonth: string) => {
    let nextDay = day;
    if (nextDay) {
      nextDay = String(Math.min(Number(nextDay), lastSelectableDay(year, nextMonth)));
      setDay(nextDay);
    }
    setMonth(nextMonth);
    commit(year, nextMonth, nextDay);
  };

  const dayCount = lastSelectableDay(year, month);
  const formattedDate = year && month && day
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(Number(year), Number(month) - 1, Number(day)))
    : "";

  return (
    <div className="dob-control">
      <div className="dob-picker" role="group" aria-label={dict.appExtras.dobLabel}>
        <div className="dob-part">
          <span aria-hidden="true">{dict.appExtras.dayLabel}</span>
          <select aria-label={dict.appExtras.dayLabel} value={day} disabled={disabled || !month || !year} onChange={(event) => { setDay(event.target.value); commit(year, month, event.target.value); }}>
            <option value="">{dict.appExtras.dayLabel}</option>
            {Array.from({ length: dayCount }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">{dict.appExtras.monthLabel}</span>
          <select aria-label={dict.appExtras.monthLabel} value={month} disabled={disabled || !year} onChange={(event) => changeMonth(event.target.value)}>
            <option value="">{dict.appExtras.monthLabel}</option>
            {months.map((name, index) => (
              <option key={name} value={index + 1} disabled={Number(year) === today.getFullYear() && index > today.getMonth()}>{name}</option>
            ))}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">{dict.appExtras.yearLabel}</span>
          <select aria-label={dict.appExtras.yearLabel} value={year} disabled={disabled} onChange={(event) => changeYear(event.target.value)}>
            <option value="">{dict.appExtras.yearLabel}</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {formattedDate && <output className="dob-preview" aria-live="polite">{dict.appExtras.selectedPrefix} {formattedDate}</output>}
    </div>
  );
}

function InfoTextarea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="info-field info-textarea"><span>{label}</span><textarea rows={3} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ageFromDate(value: string) {
  if (!value) return null;
  const birth = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function Setup({
  open,
  t,
  role,
  setRole,
  language,
  setLanguage,
  consent,
  setConsent,
  save,
}: {
  open: boolean;
  t: Record<string, string>;
  role: "patient" | "caregiver" | "doctor";
  setRole: (v: "patient" | "caregiver" | "doctor") => void;
  language: string;
  setLanguage: (v: string) => void;
  consent: boolean;
  setConsent: (v: boolean) => void;
  save: () => Promise<void>;
}) {
  const dict = dictionaries[normalizeLanguage(language)];
  const [saving, setSaving] = useState(false);
  const continueSetup = async () => {
    if (saving || !consent) return;
    setSaving(true);
    try { await save(); } finally { setSaving(false); }
  };
  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} className="setup-dialog">
        <DialogHeader>
          <span className="dialog-icon">
            <HeartHandshake />
          </span>
          <DialogTitle>{t.role}</DialogTitle>
          <DialogDescription>
            {dict.appExtras.setup.chooseRoleIntro}
          </DialogDescription>
        </DialogHeader>
        <div className="role-grid">
          <button
            className={role === "patient" ? "selected" : ""}
            onClick={() => setRole("patient")}
          >
            <CircleUserRound />
            <b>{t.patient}</b>
            <small>{dict.appExtras.setup.patientDesc}</small>
          </button>
          <button
            className={role === "caregiver" ? "selected" : ""}
            onClick={() => setRole("caregiver")}
          >
            <HeartHandshake />
            <b>{t.caregiver}</b>
            <small>{dict.appExtras.setup.caregiverDesc}</small>
          </button>
          <button
            className={role === "doctor" ? "selected" : ""}
            onClick={() => setRole("doctor")}
          >
            <Stethoscope />
            <b>{dict.appExtras.setup.doctorTitle}</b>
            <small>{dict.appExtras.setup.doctorDesc}</small>
          </button>
        </div>
        <label className="field">
          <span>{dict.appExtras.setup.preferredLangLabel}</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>{t.consent}</span>
        </label>
        <button className="primary" disabled={!consent || saving} aria-busy={saving} onClick={() => void continueSetup()}>
          {saving ? dict.common.saving : t.continue}
          <ChevronRight />
        </button>
      </DialogContent>
    </Dialog>
  );
}
function ReminderDialog({
  open,
  setOpen,
  save,
  language,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (f: Record<string, string>) => Promise<void>;
  language: string;
}) {
  const dict = dictionaries[normalizeLanguage(language)];
  const [title, setTitle] = useState(""),
    [dueAt, setDueAt] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dict.appExtras.reminderDialog.title}</DialogTitle>
          <DialogDescription>
            {dict.appExtras.reminderDialog.subtitle}
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>{dict.appExtras.reminderDialog.label}</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={dict.appExtras.reminderDialog.placeholder}
            maxLength={100}
          />
        </label>
        <label className="field">
          <span>{dict.appExtras.reminderDialog.dateTimeLabel}</span>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{dict.appExtras.reminderDialog.noteLabel}</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={dict.appExtras.reminderDialog.notePlaceholder}
            maxLength={240}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button
          className="primary"
          disabled={!title || !dueAt || saving}
          aria-busy={saving}
          onClick={async () => {
            if (saving) return;
            setSaving(true);
            setError("");
            try {
              await save({
                title,
                dueAt: new Date(dueAt).toISOString(),
                note,
                type: "general",
              });
              setTitle("");
              setDueAt("");
              setNote("");
            } catch (e) {
              setError(e instanceof Error ? translateApiError(normalizeLanguage(language), e.message) : dict.errors.somethingWentWrong);
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? dict.common.saving : dict.common.save}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function LinkDialog({
  open,
  setOpen,
  save,
  language,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (c: string) => Promise<void>;
  language: string;
}) {
  const dict = dictionaries[normalizeLanguage(language)];
  const [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dict.appExtras.linkDialog.title}</DialogTitle>
          <DialogDescription>
            {dict.appExtras.linkDialog.subtitle}
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>{dict.appExtras.linkDialog.codeLabel}</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="48291035"
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button
          className="primary"
          disabled={code.length < 5 || saving}
          aria-busy={saving}
          onClick={async () => {
            if (saving) return;
            setSaving(true);
            setError("");
            try {
              await save(code);
            } catch (e) {
              setError(e instanceof Error ? translateApiError(normalizeLanguage(language), e.message) : dict.errors.somethingWentWrong);
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? dict.common.saving : dict.common.submit}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function FamilyMemberPhotoAvatar({
  familyId,
  hasPhoto,
  token,
  name,
}: {
  familyId: number;
  hasPhoto: boolean;
  token: string;
  name: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!hasPhoto) {
      setSrc(null);
      return;
    }
    let active = true;
    let objectUrl = "";

    fetch(`/api/media?familyId=${familyId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (!blob || !active) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [familyId, hasPhoto, token]);

  if (src) {
    return <img src={src} alt={name} className="family-member-photo-img" />;
  }
  return <CircleUserRound style={{ width: 28, height: 28, color: "var(--ink-soft)" }} />;
}

function CareToolkit({
  open,
  setOpen,
  token,
  cognitive,
  language,
  requestedTab,
  setRequestedTab,
  activeTier = "none",
  triggerGate,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  token: string;
  cognitive: Cognitive;
  language: string;
  requestedTab: CareToolkitTab;
  setRequestedTab: (tab: CareToolkitTab) => void;
  activeTier?: ActiveTier;
  triggerGate?: (title: string, requiredTier: PlanTier) => void;
}) {
  const t = copy[language] || copy.en;
  const normLang = normalizeLanguage(language);
  const dict = dictionaries[normLang];
  const tab = requestedTab;
  const [memories, setMemories] = useState<MemoryItem[]>([]),
    [family, setFamily] = useState<FamilyMember[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [happenedOn, setHappenedOn] = useState(""),
    [familyMember, setFamilyMember] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState("");
  const [personName, setPersonName] = useState(""),
    [relationship, setRelationship] = useState(""),
    [notes, setNotes] = useState("");

  // Family photo customization states
  const [familyCustomizerOpen, setFamilyCustomizerOpen] = useState(false);
  const [activeFamilyMemberForCrop, setActiveFamilyMemberForCrop] = useState<FamilyMember | null>(null);
  const [familyCropSource, setFamilyCropSource] = useState<File | string | null>(null);
  const [familyInitialCropSettings, setFamilyInitialCropSettings] = useState<Partial<CropSettings> | undefined>(undefined);
  
  // Staging photo for newly created family member
  const [stagedNewMemberPhoto, setStagedNewMemberPhoto] = useState<{
    file: File;
    blob: Blob;
    settings: CropSettings;
    previewUrl: string;
  } | null>(null);

  const startNewMemberPhoto = (f: File) => {
    setActiveFamilyMemberForCrop(null);
    setFamilyCropSource(f);
    setFamilyInitialCropSettings(undefined);
    setFamilyCustomizerOpen(true);
  };

  const startExistingMemberPhoto = (member: FamilyMember, source: File | string, settings?: any) => {
    setActiveFamilyMemberForCrop(member);
    setFamilyCropSource(source);
    setFamilyInitialCropSettings(settings || member.photo_settings || undefined);
    setFamilyCustomizerOpen(true);
  };

  const handleFamilyCropApply = async (blob: Blob, croppedFile: File, settings: CropSettings) => {
    if (activeFamilyMemberForCrop) {
      setBusy(true);
      setMessage("");
      try {
        const optimized = await processImageFile(croppedFile);
        const form = new FormData();
        form.append("kind", "family_photo");
        form.append("familyId", String(activeFamilyMemberForCrop.id));
        form.append("file", optimized);
        form.append("cropSettings", JSON.stringify(settings));
        const response = await fetch("/api/media", {
          method: "POST",
          headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
          body: form,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not upload family photo");
        setMessage("Family member photo updated.");
        await load();
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Could not upload family photo");
      } finally {
        setBusy(false);
      }
    } else {
      const previewUrl = URL.createObjectURL(blob);
      setStagedNewMemberPhoto({
        file: croppedFile,
        blob,
        settings,
        previewUrl,
      });
      setMessage("Photo cropped and ready to save with family member.");
    }
  };

  const removeFamilyMemberPhoto = async (memberId: number) => {
    if (!window.confirm("Remove this family member's photo?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ action: "family:photo_remove", id: memberId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not remove photo");
      setMessage("Family photo removed.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove photo");
    } finally {
      setBusy(false);
    }
  };

  const deleteFamilyMember = async (memberId: number, memberName: string) => {
    if (!window.confirm(`Delete ${memberName} from the family tree?`)) return;
    setBusy(true);
    try {
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ action: "family:delete", id: memberId }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not delete family member");
      setMessage("Family member removed.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete family member");
    } finally {
      setBusy(false);
    }
  };
  const recorder = useRef<MediaRecorder | null>(null),
    chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [listening, setListening] = useState(false);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"private" | "online">("private");
  const recognition = useRef<SpeechRecognizer | null>(null);
  const busyRef = useRef(false);
  const headers = { Authorization: `Bearer ${token}` };
  const load = async (freshToken?: string) => {
    let activeToken = freshToken || token;
    try {
      if (!freshToken) {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) activeToken = data.session.access_token;
      }
    } catch {}
    const r = await fetch("/api/media", {
      headers: { Authorization: `Bearer ${activeToken}` },
      cache: "no-store",
    });
    if (r.ok) {
      const d = await r.json().catch(() => ({}));
      setMemories(d.memories || []);
      setFamily(d.family || []);
    }
  };
  useEffect(() => {
    if (open) void load();
    return () => { void recognition.current?.destroy(); };
  }, [open]);
  const upload = async (selected = file, kind: "photo" | "voice" = "photo") => {
    if (!selected || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setPhotoError("");
    setPhotoSuccess(false);
    setMessage("");
    try {
      let fileToUpload = selected;
      if (kind === "photo") {
        setOptimizing(true);
        try {
          fileToUpload = await processImageFile(selected);
        } finally {
          setOptimizing(false);
        }
      }
      let activeToken = token;
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) activeToken = data.session.access_token;
      } catch {}

      const form = new FormData();
      form.set("file", fileToUpload);
      form.set("kind", kind);
      form.set("title", (title || selected.name.replace(/\.[^/.]+$/, "")).slice(0, 100));
      form.set("description", description);
      form.set("happenedOn", happenedOn);
      form.set("familyMember", familyMember);

      let r = await fetch("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${activeToken}`, "Idempotency-Key": crypto.randomUUID() },
        body: form,
      });

      if (r.status === 401) {
        try {
          const { data, error: refreshError } = await supabase.auth.refreshSession();
          if (!refreshError && data?.session?.access_token) {
            activeToken = data.session.access_token;
            r = await fetch("/api/media", {
              method: "POST",
              headers: { Authorization: `Bearer ${activeToken}`, "Idempotency-Key": crypto.randomUUID() },
              body: form,
            });
          }
        } catch {}
      }

      const d = await r.json().catch(() => ({ error: r.statusText || t.couldNotSave }));
      if (!r.ok) throw new Error(d.error || t.couldNotSave);

      setMessage(t.savedPrivately);
      setPhotoSuccess(true);
      await load(activeToken);
    } catch (error) {
      const msg = error instanceof Error ? error.message : t.couldNotSave;
      setPhotoError(msg);
      setMessage(msg);
    } finally {
      setOptimizing(false);
      busyRef.current = false;
      setBusy(false);
    }
  };
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, {
          type: mr.mimeType || "audio/webm",
        });
        await upload(
          new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }),
          "voice",
        );
      };
      recorder.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setMessage(t.micNeeded);
    }
  };
  const stopRecording = () => {
    recorder.current?.stop();
    setRecording(false);
  };
  const localAnswer = (rawQuestion: string) => {
    const q = rawQuestion.toLowerCase();
    const urgent = [
      "suicide", "kill myself", "hurt myself", "self harm", "end my life",
      "आत्महत्या", "खुद को मार", "मर जाना", "जीना नहीं",
    ].some((phrase) => q.includes(phrase));
    if (urgent) {
      return `${dict.voice.responses.confirmEmergency} ${t.emergency}`;
    }
    const people = family
        .map(
          (f) =>
            `${f.name} (${f.relationship})${f.notes ? ` — ${f.notes}` : ""}`,
        )
        .join(". "),
      matching = memories
        .filter((m) =>
          `${m.title} ${m.description} ${m.family_member}`
            .toLowerCase()
            .split(" ")
            .some((w) => w.length > 3 && q.includes(w)),
        )
        .slice(0, 3);
    return matching.length
        ? `${t.lifeStory}: ${matching.map((m) => m.title).join(", ")}. ${matching
            .map((m) => m.description)
            .filter(Boolean)
            .join(" ")}`
        : people
          ? `${t.family}: ${people}. ${t.assistantHelp}`
          : `${t.noMemories} ${t.assistantHelp}`;
  };
  const speakAnswer = (text: string) => {
    const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
    void getSpeechSynthesizer().speak(text, { locale, rate: 0.92 });
  };
  const ask = async (spokenQuestion = question) => {
    const clean = spokenQuestion.trim();
    if (!clean) return;
    setAssistantBusy(true);
    let nextAnswer = "";
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ question: clean, language }),
      });
      const data = await response.json();
      if (response.ok && data.answer) {
        nextAnswer = data.answer;
        setAssistantMode(data.mode === "online" ? "online" : "private");
      } else {
        nextAnswer = localAnswer(clean);
        setAssistantMode("private");
      }
    } catch {
      nextAnswer = localAnswer(clean);
      setAssistantMode("private");
    } finally {
      setAnswer(nextAnswer);
      setAssistantBusy(false);
      speakAnswer(nextAnswer);
    }
  };
  const toggleListening = async () => {
    if (listening) {
      await recognition.current?.stop();
      setListening(false);
      return;
    }
    const locale = LOCALE_BY_LANGUAGE[normLang] || "en-IN";
    try {
      await recognition.current?.destroy();
      const instance = await createSpeechRecognizer("browser", locale);
      instance.onTranscript(({ text: transcript, final }) => {
        if (!final) return;
      setQuestion(transcript);
      setListening(false);
      if (transcript) void ask(transcript);
      });
      instance.onError((error) => { setListening(false); setMessage(translateApiError(normalizeLanguage(language), error.message)); });
      instance.onStatus((nextStatus) => { if (nextStatus.startsWith("Stopped")) setListening(false); });
      recognition.current = instance;
      setMessage("");
      setListening(true);
      await instance.start();
    } catch {
      setListening(false);
      setMessage(t.voiceCouldNotStart);
    }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="toolkit-dialog">
        <DialogHeader>
          <DialogTitle>{t.lifeStory}</DialogTitle>
          <DialogDescription>{t.lifeStoryIntro}</DialogDescription>
        </DialogHeader>
        <div className="tool-tabs" role="tablist">
          {(
            [
              ["memories", Images, t.photos],
              ["voice", Mic, t.voice],
              ["family", Users, t.family],
              ["assistant", MessageCircle, t.myAI],
              ["privacy", LockKeyhole, t.privacyTab],
            ] as const
          ).map(([id, Icon, label]) => {
            const isVoiceLocked = id === "voice" && (activeTier === "none" || activeTier === "normal");
            const isAiLocked = id === "assistant" && (activeTier === "none" || activeTier === "normal");
            const isMemoryLocked = (id === "memories" || id === "family") && activeTier === "none";
            const isLocked = isVoiceLocked || isAiLocked || isMemoryLocked;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                aria-label={label}
                className={`${tab === id ? "active" : ""} ${isLocked ? "tab-locked" : ""}`}
                onClick={() => {
                  if (isVoiceLocked) {
                    triggerGate?.(t.voice, "lite");
                    return;
                  }
                  if (isAiLocked) {
                    triggerGate?.(t.myAI, "lite");
                    return;
                  }
                  if (isMemoryLocked) {
                    triggerGate?.(t.lifeStory, "normal");
                    return;
                  }
                  setRequestedTab(id);
                }}
              >
                {isLocked ? <Lock style={{ width: 14, height: 14 }} /> : <Icon />}
                <span>{label}{isLocked ? " (🔒)" : ""}</span>
              </button>
            );
          })}
        </div>
        {tab === "memories" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Upload />
              <h3>{t.addMoment}</h3>
              <p>{t.momentHelp}</p>
              <label className="field">
                <span>{t.photo}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                  onChange={async (e) => {
                    const selected = e.target.files?.[0] || null;
                    setPhotoError("");
                    setPhotoSuccess(false);
                    if (!selected) {
                      setFile(null);
                      return;
                    }
                    const nameLower = selected.name.toLowerCase();
                    const isHeic = nameLower.endsWith(".heic") || nameLower.endsWith(".heif") || (selected.type || "").includes("heic") || (selected.type || "").includes("heif");
                    if (isHeic) {
                      try {
                        setOptimizing(true);
                        const processed = await processImageFile(selected);
                        setFile(processed);
                        if (!title) setTitle(selected.name.replace(/\.[^/.]+$/, ""));
                      } catch (err) {
                        setFile(null);
                        setPhotoError(err instanceof Error ? translateApiError(normalizeLanguage(language), err.message) : dict.errors.somethingWentWrong);
                      } finally {
                        setOptimizing(false);
                      }
                    } else {
                      setFile(selected);
                      if (!title) setTitle(selected.name.replace(/\.[^/.]+$/, ""));
                    }
                  }}
                />
              </label>
              <p className="photo-format-hint">
                {dict.appExtras.toolkit.supportedFormatsLabel} <strong>{dict.appExtras.toolkit.supportedFormatsList}</strong> {dict.appExtras.toolkit.supportedFormatsNote}
              </p>
              <label className="field">
                <span>{t.memoryTitle}</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.memoryTitlePlaceholder}
                />
              </label>
              <div className="two-fields">
                <label className="field">
                  <span>{t.dateYear}</span>
                  <input
                    type="date"
                    value={happenedOn}
                    onChange={(e) => setHappenedOn(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>{t.whoHere}</span>
                  <input
                    value={familyMember}
                    onChange={(e) => setFamilyMember(e.target.value)}
                    placeholder={t.whoHerePlaceholder}
                  />
                </label>
              </div>
              <label className="field">
                <span>{t.whatHappened}</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.storyPlaceholder}
                />
              </label>
              {photoError && (
                <div className="form-alert error" role="alert">
                  <span>⚠️</span>
                  <span>{photoError}</span>
                </div>
              )}
              {photoSuccess && (
                <div className="form-alert success" role="status">
                  <span>✓</span>
                  <span>{t.savedPrivately}</span>
                </div>
              )}
              <button
                className="primary big-action"
                disabled={!file || busy || optimizing}
                aria-busy={busy || optimizing}
                onClick={() => upload()}
              >
                {optimizing ? dict.common.loading : busy ? t.saving : t.savePhoto}
              </button>
            </div>
            <MemoryList
              items={memories.filter((m) => m.kind === "photo")}
              token={token}
              t={t}
              language={language}
            />
          </div>
        )}
        {tab === "voice" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Mic />
              <h3>{t.recordVoice}</h3>
              <p>{t.recordVoiceHelp}</p>
              <label className="field">
                <span>{t.recordingTitle}</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.recordingPlaceholder}
                />
              </label>
              <label className="field">
                <span>{t.helpfulContext}</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.contextPlaceholder}
                />
              </label>
              <button
                className={`primary big-action ${recording ? "recording" : ""}`}
                disabled={busy}
                aria-busy={busy}
                onClick={recording ? stopRecording : startRecording}
              >
                {busy ? t.saving : recording ? t.stopSave : t.startRecording}
              </button>
              <label className="secondary upload-file">
                <Upload /> {t.chooseAudio}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f, "voice");
                  }}
                />
              </label>
            </div>
            <MemoryList
              items={memories.filter((m) => m.kind === "voice")}
              token={token}
              t={t}
              language={language}
            />
          </div>
        )}
        {tab === "family" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Users />
              <h3>{t.addFamilyTree}</h3>
              <label className="field">
                <span>{t.name}</span>
                <input
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder={dict.appExtras.toolkit.namePlaceholder}
                />
              </label>
              <label className="field">
                <span>{t.relationship}</span>
                <input
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder={dict.appExtras.toolkit.relationPlaceholder}
                />
              </label>
              <label className="field">
                <span>{t.helpfulDetails}</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.detailsPlaceholder}
                />
              </label>

              {/* Photo Upload & Preview for New Member */}
              <div className="field">
                <span className="text-xs font-semibold text-[var(--ink)]">{dict.appExtras.toolkit.photographOptional}</span>
                <div className="flex items-center gap-3 mt-1.5">
                  {stagedNewMemberPhoto ? (
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-[var(--surface-soft)] border border-[var(--line)] w-full">
                      <img
                        src={stagedNewMemberPhoto.previewUrl}
                        alt={dict.appExtras.toolkit.previewAlt}
                        className="w-12 h-12 rounded-lg object-cover border border-[var(--line)]"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-bold text-[var(--ink)] block truncate">
                          {stagedNewMemberPhoto.file.name}
                        </span>
                        <span className="text-[10px] text-emerald-600 font-semibold block">
                          {dict.appExtras.toolkit.croppedReady}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="family-photo-btn cursor-pointer">
                          <Camera className="w-3.5 h-3.5" />
                          <span>{dict.appExtras.toolkit.changeBtn}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                            disabled={busy}
                            className="sr-only"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) startNewMemberPhoto(f);
                              e.currentTarget.value = "";
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          className="family-photo-btn danger cursor-pointer"
                          onClick={() => {
                            URL.revokeObjectURL(stagedNewMemberPhoto.previewUrl);
                            setStagedNewMemberPhoto(null);
                          }}
                        >
                          {dict.common.remove}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="family-photo-btn cursor-pointer py-2 px-3">
                      <Camera className="w-4 h-4" />
                      <span>{dict.appExtras.toolkit.chooseCropBtn}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                        disabled={busy}
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) startNewMemberPhoto(f);
                          e.currentTarget.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              <button
                className="primary big-action"
                disabled={!personName || !relationship || busy}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current) return;
                  busyRef.current = true;
                  setBusy(true);
                  setMessage("");
                  try {
                    const response = await fetch("/api/media", {
                      method: "POST",
                      headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
                      body: JSON.stringify({ action: "family:add", name: personName, relationship, notes }),
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.error || t.couldNotSave);

                    if (stagedNewMemberPhoto && result.id) {
                      const optimized = await processImageFile(stagedNewMemberPhoto.file);
                      const form = new FormData();
                      form.append("kind", "family_photo");
                      form.append("familyId", String(result.id));
                      form.append("file", optimized);
                      form.append("cropSettings", JSON.stringify(stagedNewMemberPhoto.settings));
                      await fetch("/api/media", {
                        method: "POST",
                        headers: { ...headers, "Idempotency-Key": crypto.randomUUID() },
                        body: form,
                      });
                      URL.revokeObjectURL(stagedNewMemberPhoto.previewUrl);
                      setStagedNewMemberPhoto(null);
                    }

                    setPersonName("");
                    setRelationship("");
                    setNotes("");
                    setMessage(t.savedPrivately);
                    await load();
                  } catch (error) {
                    setMessage(error instanceof Error ? translateApiError(normalizeLanguage(language), error.message) : t.couldNotSave);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? t.saving : t.addFamily}
              </button>
            </div>
            <div className="family-tree">
              {family.length ? (
                family.map((f) => (
                  <article key={f.id} className="family-member-card">
                    <div className="family-member-photo-container">
                      <FamilyMemberPhotoAvatar
                        familyId={f.id}
                        hasPhoto={Boolean(f.photo_key)}
                        token={token}
                        name={f.name}
                      />
                    </div>
                    <div className="family-member-info">
                      <b>{f.name}</b>
                      <small>{f.relationship}</small>
                      {f.notes && <p>{f.notes}</p>}
                      <div className="family-member-controls">
                        <label className="family-photo-btn cursor-pointer">
                          <Camera className="w-3.5 h-3.5" />
                          <span>{f.photo_key ? dict.appExtras.toolkit.changeBtn : dict.common.add}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                            disabled={busy}
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) startExistingMemberPhoto(f, file);
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>
                        {f.photo_key && (
                          <button
                            type="button"
                            className="family-photo-btn cursor-pointer"
                            disabled={busy}
                            onClick={() => startExistingMemberPhoto(f, `/api/media?familyId=${f.id}`, f.photo_settings)}
                          >
                            <Crop className="w-3.5 h-3.5" />
                            <span>{dict.appExtras.toolkit.adjustCropBtn}</span>
                          </button>
                        )}
                        {f.photo_key && (
                          <button
                            type="button"
                            className="family-photo-btn danger cursor-pointer"
                            disabled={busy}
                            onClick={() => removeFamilyMemberPhoto(f.id)}
                          >
                            <span>{dict.appExtras.toolkit.removePhotoBtn}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="family-photo-btn danger cursor-pointer"
                          disabled={busy}
                          onClick={() => deleteFamilyMember(f.id, f.name)}
                        >
                          <span>{dict.common.delete}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty">
                  <Users />
                  <p>{t.familyEmpty}</p>
                </div>
              )}
            </div>
          </div>
        )}
        {tab === "assistant" && (
          <div className="assistant-panel">
            <div className="ai-status">
              <span>
                {assistantMode === "online" ? <Wifi /> : <ShieldCheck />}
                {assistantMode === "online" ? t.onlineAI : t.privateAssistant}
              </span>
              <small>
                {assistantMode === "online"
                  ? t.onlineHelp
                  : t.privateHelp}
              </small>
            </div>
            <button
              type="button"
              className={`voice-orb ${listening ? "is-listening" : ""}`}
              onClick={() => void toggleListening()}
              aria-label={listening ? t.stopListening : t.talkTo}
            >
              <Mic />
            </button>
            <h3>{listening ? t.listeningNow : t.talkTo}</h3>
            <p>{t.assistantHelp}</p>
            <label className="field">
              <span>{t.yourQuestion}</span>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.questionPlaceholder}
              />
            </label>
            <button
              className="primary big-action"
              disabled={!question.trim() || assistantBusy}
              onClick={() => void ask()}
            >
              {assistantBusy ? t.thinking : t.askNeurovia}
            </button>
            {answer && (
              <div className="ai-answer" aria-live="polite">
                <Sparkles />
                <div>
                  <p>{answer}</p>
                  <button type="button" className="speak-answer" onClick={() => speakAnswer(answer)}>
                    <Volume2 /> {t.listenAgain}
                  </button>
                </div>
              </div>
            )}
            <div className="cognitive-mini">
              <BarChart3 />
              <div>
                <b>{t.cognitiveScore}: {cognitive.score || t.buildingBaselineShort}</b>
                <small>
                  {t.adaptiveTracking.replace("{level}", String(cognitive.level))}
                </small>
              </div>
            </div>
          </div>
        )}
        {tab === "privacy" && (
          <div className="privacy-panel">
            <ShieldCheck />
            <h3>{t.privacyControls}</h3>
            <ul>
              <li>{t.privacyOne}</li>
              <li>{t.privacyTwo}</li>
              <li>{t.privacyThree}</li>
              <li>{t.privacyFour}</li>
            </ul>
            <label className="face-consent">
              <input type="checkbox" />
              <span>
                <b>{t.allowFace}</b>
                <small>{t.allowFaceHelp}</small>
              </span>
            </label>
            <label className="secondary upload-file">
              <Camera /> {t.addFace}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                capture="user"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setTitle("Consented face profile");
                    setDescription("Face recognition enrollment image");
                    upload(f, "photo");
                  }
                }}
              />
            </label>
            <p className="privacy-note">
              <UserRoundSearch /> {t.faceNote}
            </p>
          </div>
        )}
        {message && <p className="save-message">{message}</p>}
        <PhotoCustomizerModal
          open={familyCustomizerOpen}
          onOpenChange={setFamilyCustomizerOpen}
          imageSource={familyCropSource}
          title={activeFamilyMemberForCrop ? `${dict.appExtras.customizePhotoTitle}: ${activeFamilyMemberForCrop.name}` : dict.appExtras.customizePhotoTitle}
          initialCropSettings={familyInitialCropSettings}
          onApply={handleFamilyCropApply}
        />
      </DialogContent>
    </Dialog>
  );
}
function MemoryList({ items, token, t, language = "en" }: { items: MemoryItem[]; token: string; t: Record<string, string>; language?: string }) {
  const dict = dictionaries[normalizeLanguage(language)];
  const [pendingId, setPendingId] = useState<number | null>(null);
  const pendingRef = useRef<number | null>(null);
  const [mediaError,setMediaError]=useState("");
  const replaceItem=async(id:number,file:File,kind:string)=>{
    if(pendingRef.current!==null)return;
    pendingRef.current=id;setPendingId(id);setMediaError("");
    try {
      const fileToUpload = kind === "photo" ? await processImageFile(file) : file;
      const form=new FormData();form.set("id",String(id));form.set("kind",kind);form.set("file",fileToUpload);
      const response=await fetch("/api/media",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Idempotency-Key":crypto.randomUUID()},body:form});
      const result=await response.json();if(!response.ok)throw new Error(result.error||t.couldNotSave);
      window.location.reload();
    } catch(error){setMediaError(error instanceof Error?translateApiError(normalizeLanguage(language), error.message):t.couldNotSave);}
    finally{pendingRef.current=null;setPendingId(null);}
  };
  const openItem = async (id: number) => {
    if (pendingRef.current !== null) return;
    pendingRef.current = id;
    setPendingId(id);
    try {
      const r = await fetch(`/api/media?id=${id}`, {
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
      });
      if (r.ok) {
        const url = URL.createObjectURL(await r.blob());
        window.open(url, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch(error) { setMediaError(error instanceof Error?translateApiError(normalizeLanguage(language), error.message):dict.errors.somethingWentWrong); } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  };
  const deleteItem = async (id: number) => {
    if (!window.confirm(t.deleteConfirm)) return;
    if (pendingRef.current !== null) return;
    pendingRef.current = id;
    setPendingId(id);
    try {
      const response = await fetch(`/api/media?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() } });
      if (!response.ok) throw new Error(t.couldNotSave);
      window.location.reload();
    } catch(error) { setMediaError(error instanceof Error?translateApiError(normalizeLanguage(language), error.message):dict.errors.somethingWentWrong); } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  };
  return (
    <div className="memory-list">
      {mediaError&&<p role="alert">{mediaError}</p>}
      {items.length ? (
        items.map((m) => (
          <div className="memory-row" key={m.id}><button disabled={pendingId !== null} aria-busy={pendingId === m.id} onClick={() => void openItem(m.id)}>
            <span>{m.kind === "photo" ? <Images /> : <Mic />}</span>
            <div>
              <b>{m.title}</b>
              <small>
                {m.happened_on || new Date(m.created_at).toLocaleDateString(LOCALE_BY_LANGUAGE[normalizeLanguage(language)])}
                {m.family_member ? ` · ${m.family_member}` : ""}
              </small>
              <p>{m.description || t.tapOpen}</p>
            </div>
          </button><label className="replace-memory">{dict.appExtras.toolkit.replaceFileBtn}<input type="file" disabled={pendingId!==null} accept={m.kind==="photo"?"image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif":"audio/*,.mp3,.wav,.ogg,.webm,.m4a"} aria-label={`${dict.appExtras.toolkit.replaceFileBtn} ${m.title}`} onChange={e=>{const file=e.target.files?.[0];if(file)void replaceItem(m.id,file,m.kind);e.target.value="";}} /></label><button className="delete-memory" disabled={pendingId !== null} aria-busy={pendingId === m.id} onClick={() => void deleteItem(m.id)} aria-label={`${t.deleteMemory} ${m.title}`}>{pendingId === m.id ? dict.common.loading : t.deleteMemory}</button></div>
        ))
      ) : (
        <div className="empty">
          <Images />
          <p>{t.noMemories}</p>
        </div>
      )}
    </div>
  );
}
type GameRound = { target: string; options: string[]; instruction: string };
function shuffled<T>(items: T[], seed = Math.random() * 1_000_000) {
  const result = [...items];
  let value = Math.max(1, Math.floor(seed));
  for (let index = result.length - 1; index > 0; index--) {
    value = (value * 9301 + 49297) % 233280;
    const swapIndex = Math.floor((value / 233280) * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}
function placeCorrectOption(options: string[], target: string, seed: number, round: number) {
  const result = shuffled(options, seed);
  const targetIndex = result.indexOf(target);
  if (targetIndex < 0 || result.length < 2) return result;
  // Use one shuffled position order for the session, so the correct answer
  // moves through different slots instead of repeatedly landing in slot 3.
  const positions = shuffled(
    Array.from({ length: result.length }, (_, index) => index),
    seed + 7919,
  );
  const desired = positions[round % positions.length];
  [result[targetIndex], result[desired]] = [result[desired], result[targetIndex]];
  return result;
}
const scrambleBanks = [
  "HOME TREE BOOK FISH MILK HAND DOOR BIRD LAMP SHOE ROAD CAKE BALL MOON RICE BOAT FARM SONG ROSE PARK CLOCK CHAIR HOUSE WATER SMILE".split(" "),
  "BREAD GREEN TABLE APPLE RIVER LIGHT HAPPY PLANT TRAIN PHONE MUSIC BEACH FRUIT NIGHT HEART CLOUD FAMILY FRIEND SCHOOL GARDEN TEMPLE MARKET MORNING WINDOW KITCHEN".split(" "),
  "FLOWER ORANGE BOTTLE PILLOW GROCERY DOCTOR SUMMER WINTER DINNER BRIDGE ANIMAL PEOPLE CAMERA LETTER PENCIL VILLAGE SISTER BROTHER PARENT MEMORY PICTURE JOURNEY HOLIDAY COUNTRY SUNRISE".split(" "),
  "RAINBOW UMBRELLA ELEPHANT HOSPITAL MOUNTAIN COMPUTER MEDICINE CHILDREN BIRTHDAY WEDDING FESTIVAL FOOTBALL NOTEBOOK SUNSHINE AIRPORT LIBRARY KANGAROO DOLPHIN BUTTERFLY CALENDAR REMINDER CAREGIVER DAUGHTER GRANDSON NEIGHBOR".split(" "),
  "TELEPHONE VEGETABLE CHOCOLATE BREAKFAST BEAUTIFUL IMPORTANT AFTERNOON CELEBRATE TOGETHER FAVOURITE ADVENTURE WONDERFUL HOUSEHOLD CHILDHOOD TRADITION COMMUNITY EXERCISE NEWSPAPER PHOTOGRAPH EDUCATION HAPPINESS KNOWLEDGE STRENGTH LANGUAGE PERSONAL".split(" "),
  "GRANDMOTHER GRANDFATHER REMEMBERING CELEBRATION RELATIONSHIP CONVERSATION INDEPENDENT CONFIDENCE EXPERIENCE UNDERSTAND COMFORTABLE PARTICULAR RECOGNITION COLLECTION PROTECTION SUPPORTIVE ACTIVITY COGNITIVE ATTENTION SEQUENCE CHALLENGE PROGRESS CAREFULLY FAMILIAR RESPONSE".split(" "),
  "RESPONSIBILITY COMMUNICATION CONCENTRATION COORDINATION IMAGINATION OBSERVATION ORGANIZATION APPRECIATION DETERMINATION ENCOURAGEMENT ACHIEVEMENT DEVELOPMENT IMPROVEMENT INFORMATION ENVIRONMENT OPPORTUNITY PERSONALITY PREPARATION RECOLLECTION ASSOCIATION IDENTIFICATION PARTICIPATION UNDERSTANDING EXPLANATION MOTIVATION".split(" "),
  "ANALYSIS VISUALIZATION CLASSIFICATION DISTINCTION RECOVERY COLLABORATION INCLUSIVITY ADAPTABILITY MINDFULNESS WAYFINDING PERCEPTION REASONING VERBALIZATION RETENTION VIGILANCE PROCESSING EXECUTIVE FLEXIBILITY PLANNING DISCERNMENT NAVIGATION WELLBEING COMPANIONSHIP AUTONOMY RESILIENCE".split(" "),
  "NEUROPLASTICITY AUTOBIOGRAPHICAL MULTIDISCIPLINARY INTERGENERATIONAL PERSONALIZATION CONFIDENTIALITY AUTHENTICATION SYNCHRONIZATION REMINISCENCE PHOTOGRAPHIC KINSHIP COGNITION CAREGIVING DIALOGUE FAMILIARITY HARMONIZATION ATTENTIVENESS DIRECTIONALITY INTERACTION MONITORING LINKAGE MEANINGMAKING REMEMBRANCE INVOLVEMENT USABILITY".split(" "),
  "NEUROPSYCHOLOGY INDIVIDUALIZATION CONTEXTUALIZATION RECONSTRUCTION SPECIALIZATION COMPREHENSION RESPONSIVENESS INTERCONNECTIVITY MULTISENSORY AUTOBIOGRAPHY CHARACTERIZATION FAMILIARIZATION NOSTALGIA COLLABORATIVE PRIVACYPROTECTION IDENTITYVERIFICATION TAILORING DATACOORDINATION RESTORATION FAMILYCONTINUITY BRAINADAPTATION EXPRESSION MENTALFOCUS DETECTION SELFRELIANCE".split(" "),
];
const localizedScrambleRoots: Record<string, string[]> = {
  hi: "घर पेड़ किताब दूध हाथ दरवाज़ा पक्षी दीपक जूता सड़क चावल नाव फूल पानी परिवार मित्र स्कूल बगीचा मंदिर सुबह रसोई यात्रा याद संगीत बाज़ार".split(" "),
  ta: "வீடு மரம் புத்தகம் பால் கை கதவு பறவை விளக்கு காலணி சாலை அரிசி படகு பூ தண்ணீர் குடும்பம் நண்பர் பள்ளி தோட்டம் கோவில் காலை சமையல் பயணம் நினைவு இசை சந்தை".split(" "),
  mr: "घर झाड पुस्तक दूध हात दार पक्षी दिवा बूट रस्ता भात होडी फूल पाणी कुटुंब मित्र शाळा बाग देऊळ सकाळ स्वयंपाक प्रवास आठवण संगीत बाजार".split(" "),
  as: "ঘৰ গছ কিতাপ গাখীৰ হাত দুৱাৰ চৰাই চাকি জোতা পথ ভাত নাও ফুল পানী পৰিয়াল বন্ধু বিদ্যালয় বাগিচা মন্দিৰ পুৱা ৰান্ধনীঘৰ যাত্ৰা স্মৃতি সংগীত বজাৰ".split(" "),
  bn: "ঘর গাছ বই দুধ হাত দরজা পাখি বাতি জুতো রাস্তা ভাত নৌকা ফুল জল পরিবার বন্ধু স্কুল বাগান মন্দির সকাল রান্নাঘর যাত্রা স্মৃতি সঙ্গীত বাজার".split(" "),
  kha: "ïing dieng kot dud kti jingkhang sim sharak juti lynti khaw lieng syntiew um kur lok skul kper templ mynstep iingbam jingleit jingkynmaw sur ïew".split(" "),
  mni: "য়ুম উচেক লাইরিক সঙ হাত থোঙ উচেক মৈ থাঙ্গ খোংলম্বী চাক হি লৈ উম ইমুং মরূপ স্কুল লৈবাক লাইফম অয়ুক শাংগোয় লম্বী নীংশিং ঈশৈ কৈথেল".split(" "),
  nag: "ghar gach kitab dudh hath dorja chiriya bati juta rasta bhat nauka phool pani family dost school bagan mondir morning kitchen journey memory gana bazar".split(" "),
};
function splitGraphemes(value: string, language: string) {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(language === "nag" || language === "kha" ? "en" : language, { granularity: "grapheme" });
    return Array.from(segmenter.segment(value), (item) => item.segment);
  }
  return Array.from(value);
}
const gamePools: Record<string, string[]> = {
  "Mahjong Memories": [
    "🀀",
    "🀁",
    "🀂",
    "🀃",
    "🀄",
    "🀅",
    "🀆",
    "🀇",
    "🀈",
    "🀉",
    "🀊",
    "🀋",
  ],
  "Memory Match": [
    "🧺",
    "☕",
    "🧣",
    "🔑",
    "🌂",
    "👓",
    "📕",
    "🕰️",
    "🪴",
    "🍎",
    "🚌",
    "🏠",
  ],
  "Focus Find": ["◆", "●", "▲", "■", "★", "⬟", "◇", "○", "△", "□", "✦", "⬢"],
  "Colour Garden": [
    "🌺",
    "🌻",
    "🌼",
    "🌷",
    "🌹",
    "🪻",
    "🌸",
    "🌱",
    "🍀",
    "🌿",
    "🌾",
    "🪷",
  ],
  "My Day": [
    "Wake up",
    "Brush teeth",
    "Breakfast",
    "Morning walk",
    "Medicine",
    "Lunch",
    "Rest",
    "Tea time",
    "Dinner",
    "Bedtime",
  ],
  "Sequence Steps": [
    "2 · 5 · 8",
    "4 · 1 · 7",
    "3 · 9 · 6",
    "8 · 2 · 4",
    "5 · 7 · 1",
    "6 · 3 · 9",
  ],
  "Word Trail": [
    "HOME",
    "FAMILY",
    "GARDEN",
    "SCHOOL",
    "RIVER",
    "MUSIC",
    "MARKET",
    "FRIEND",
    "TEMPLE",
    "JOURNEY",
  ],
  "Pattern Recall": ["🟢", "🔴", "🟡", "🔵", "🟣", "🟠"],
  "Grid Sequence": ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
  "Word Scramble": [
    "FAMILY",
    "GARDEN",
    "MARKET",
    "TEMPLE",
    "FRIEND",
    "MORNING",
    "FLOWER",
    "KITCHEN",
    "JOURNEY",
    "RAINBOW",
    "UMBRELLA",
    "ELEPHANT",
  ],
  "Picture Path": ["🏠", "🌳", "☕", "🚌", "📕", "🌺", "🧺", "🎵", "🍎", "🔑", "👓", "🕰️"],
};
const localizedGameTerms: Record<string, Record<string, string>> = {
  hi: {"Wake up":"जागना","Brush teeth":"दाँत साफ करना","Breakfast":"नाश्ता","Morning walk":"सुबह की सैर","Medicine":"दवा","Lunch":"दोपहर का भोजन","Rest":"आराम","Tea time":"चाय का समय","Dinner":"रात का भोजन","Bedtime":"सोने का समय",HOME:"घर",FAMILY:"परिवार",GARDEN:"बगीचा",SCHOOL:"विद्यालय",RIVER:"नदी",MUSIC:"संगीत",MARKET:"बाज़ार",FRIEND:"मित्र",TEMPLE:"मंदिर",JOURNEY:"यात्रा"},
  ta: {"Wake up":"எழுந்திரு","Brush teeth":"பல் துலக்கு","Breakfast":"காலை உணவு","Morning walk":"காலை நடை","Medicine":"மருந்து","Lunch":"மதிய உணவு","Rest":"ஓய்வு","Tea time":"தேநீர் நேரம்","Dinner":"இரவு உணவு","Bedtime":"உறங்கும் நேரம்",HOME:"வீடு",FAMILY:"குடும்பம்",GARDEN:"தோட்டம்",SCHOOL:"பள்ளி",RIVER:"ஆறு",MUSIC:"இசை",MARKET:"சந்தை",FRIEND:"நண்பர்",TEMPLE:"கோவில்",JOURNEY:"பயணம்"},
  mr: {"Wake up":"जागे होणे","Brush teeth":"दात घासणे","Breakfast":"नाश्ता","Morning walk":"सकाळची फेरी","Medicine":"औषध","Lunch":"दुपारचे जेवण","Rest":"विश्रांती","Tea time":"चहाची वेळ","Dinner":"रात्रीचे जेवण","Bedtime":"झोपण्याची वेळ",HOME:"घर",FAMILY:"कुटुंब",GARDEN:"बाग",SCHOOL:"शाळा",RIVER:"नदी",MUSIC:"संगीत",MARKET:"बाजार",FRIEND:"मित्र",TEMPLE:"मंदिर",JOURNEY:"प्रवास"},
  as: {"Wake up":"সাৰ পোৱা","Brush teeth":"দাঁত মাজা","Breakfast":"পুৱাৰ আহাৰ","Morning walk":"পুৱাৰ খোজ","Medicine":"ঔষধ","Lunch":"দুপৰীয়াৰ আহাৰ","Rest":"বিশ্ৰাম","Tea time":"চাহৰ সময়","Dinner":"ৰাতিৰ আহাৰ","Bedtime":"শোৱাৰ সময়",HOME:"ঘৰ",FAMILY:"পৰিয়াল",GARDEN:"বাগিচা",SCHOOL:"বিদ্যালয়",RIVER:"নদী",MUSIC:"সংগীত",MARKET:"বজাৰ",FRIEND:"বন্ধু",TEMPLE:"মন্দিৰ",JOURNEY:"যাত্ৰা"},
  bn: {"Wake up":"ঘুম থেকে ওঠা","Brush teeth":"দাঁত মাজা","Breakfast":"সকালের খাবার","Morning walk":"সকালের হাঁটা","Medicine":"ওষুধ","Lunch":"দুপুরের খাবার","Rest":"বিশ্রাম","Tea time":"চায়ের সময়","Dinner":"রাতের খাবার","Bedtime":"ঘুমের সময়",HOME:"ঘর",FAMILY:"পরিবার",GARDEN:"বাগান",SCHOOL:"বিদ্যালয়",RIVER:"নদী",MUSIC:"সঙ্গীত",MARKET:"বাজার",FRIEND:"বন্ধু",TEMPLE:"মন্দির",JOURNEY:"যাত্রা"},
  kha: {"Wake up":"Mynsaw","Brush teeth":"Pynkhuid bniat","Breakfast":"Ja step","Morning walk":"Kaid mynstep","Medicine":"Dawai","Lunch":"Ja sngi","Rest":"Pynngad","Tea time":"Por sha","Dinner":"Ja miet","Bedtime":"Por thiah",HOME:"ÏING",FAMILY:"KUR",GARDEN:"KPER",SCHOOL:"SKUL",RIVER:"WAH",MUSIC:"SUR",MARKET:"ÏEW",FRIEND:"LOK",TEMPLE:"TEMPL",JOURNEY:"JINGLEIT"},
  mni: {"Wake up":"হৌগৎপা","Brush teeth":"য়া শেংবা","Breakfast":"অয়ুক্কী চাক","Morning walk":"অয়ুক্কী কোয়বা","Medicine":"হিদাক","Lunch":"নুংথিলগী চাক","Rest":"পোৎশিনবা","Tea time":"চাগী মতম","Dinner":"নুমিদাংগী চাক","Bedtime":"তুম্বগী মতম",HOME:"য়ুম",FAMILY:"ইমুং",GARDEN:"লৈবাক",SCHOOL:"স্কুল",RIVER:"তুরেল",MUSIC:"ঈশৈ",MARKET:"কৈথেল",FRIEND:"মরূপ",TEMPLE:"লাইফম",JOURNEY:"খোংচৎ"},
  nag: {"Wake up":"Uthibi","Brush teeth":"Dath safa koribi","Breakfast":"Sokal laga khana","Morning walk":"Sokal te walk","Medicine":"Dawai","Lunch":"Dupur laga khana","Rest":"Aram","Tea time":"Cha time","Dinner":"Rati laga khana","Bedtime":"Ghum time",HOME:"GHAR",FAMILY:"FAMILY",GARDEN:"BAGAN",SCHOOL:"SCHOOL",RIVER:"NODI",MUSIC:"GANA",MARKET:"BAZAR",FRIEND:"DOST",TEMPLE:"MONDIR",JOURNEY:"JOURNEY"}
};
function displayGameValue(value: string, language: string) {
  const terms = localizedGameTerms[language];
  if (!terms) return value;
  return value.split("  ").map((item) => terms[item] || item).join("  ");
}
function buildRound(name: string, level: number, round: number, sessionSeed: number, language = "en"): GameRound {
  const pool = gamePools[name] || gamePools["Memory Match"],
    length = Math.min(10, level),
    seed = Math.floor(sessionSeed * 1_000_000) + level * 101,
    start = (seed + round) % pool.length;
  const items = Array.from(
      { length },
      (_, i) => pool[(start + i) % pool.length],
    ),
    target = items.join("  ");
  if (name === "Word Scramble") {
    if (language !== "en" && localizedScrambleRoots[language]) {
      const roots = localizedScrambleRoots[language];
      const wordAt = (index: number) => {
        const normalized = ((index % 250) + 250) % 250;
        const first = roots[normalized % roots.length];
        if (normalized < roots.length) return first;
        let second = roots[(Math.floor(normalized / roots.length) * 5 + normalized * 7) % roots.length];
        if (second === first) second = roots[(roots.indexOf(second) + 1) % roots.length];
        return `${first}${second}`;
      };
      const wordIndex = (level - 1) * 5 + round;
      const word = wordAt(wordIndex);
      let scrambled = shuffled(splitGraphemes(word, language), seed + round * 313).join("");
      if (scrambled === word) {
        const parts = splitGraphemes(word, language);
        scrambled = [...parts.slice(1), parts[0]].join("");
      }
      const alternatives = [wordAt(wordIndex + 13), wordAt(wordIndex + 37), wordAt(wordIndex + 71)];
      return { target: word, options: placeCorrectOption([word, ...alternatives], word, seed + round * 977, round), instruction: `Unscramble: ${scrambled}` };
    }
    const band = Math.min(9, Math.floor((level - 1) / 5));
    const slot = (level - 1) % 5;
    const bank = scrambleBanks[band];
    const wordIndex = slot * 5 + round;
    const word = bank[wordIndex];
    let scrambled = shuffled(word.split(""), seed + round * 313).join("");
    if (scrambled === word) scrambled = `${word.slice(1)}${word[0]}`;
    const alternatives = shuffled(bank.filter((item) => item !== word), seed + round * 557).slice(0, 3);
    const choices = placeCorrectOption([word, ...alternatives], word, seed + round * 977, round);
    return {
      target: word,
      options: choices,
      instruction: `Unscramble: ${scrambled}`,
    };
  }
  const distractors = level >= 36 ? 5 : level >= 16 ? 4 : 3;
  const options = [
    target,
    ...Array.from({ length: distractors }, (_, i) => i + 1).map((offset) =>
      items.map((_, i) => pool[(start + i + offset) % pool.length]).join("  "),
    ),
  ];
  const rotated = placeCorrectOption(options, target, seed + round * 977, round);
  return {
    target,
    options: rotated,
    instruction:
      length === 1
        ? "Remember this item"
        : "Remember the items in this exact order",
  };
}
function scoreBand(score: number) {
  return score >= 90
    ? "Excellent"
    : score >= 75
      ? "Strong"
      : score >= 60
        ? "Steady"
        : score >= 40
          ? "Developing"
          : "Needs gentle practice";
}
function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
function currentDailyStreak() {
  try {
    const saved = JSON.parse(localStorage.getItem("neurovia_daily_streak") || "null") as { date: string; count: number } | null;
    return saved?.date === dayKey(new Date()) ? saved.count : 0;
  } catch {
    return 0;
  }
}
function recordDailyStreak() {
  const today = new Date(), yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  try {
    const saved = JSON.parse(localStorage.getItem("neurovia_daily_streak") || "null") as { date: string; count: number } | null;
    const count = saved?.date === dayKey(today) ? saved.count : saved?.date === dayKey(yesterday) ? saved.count + 1 : 1;
    localStorage.setItem("neurovia_daily_streak", JSON.stringify({ date: dayKey(today), count }));
    return count;
  } catch {
    return 1;
  }
}
function PairMatchGame({
  name,
  level,
  close,
  save,
  language,
  t,
}: {
  name: string;
  level: number;
  close: () => void;
  save: (s: number, d: number) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const source = gamePools[name] || gamePools["Memory Match"];
  const pairCount = Math.min(12, level + 2);
  const [cards, setCards] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [started, setStarted] = useState(Date.now());
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [streak, setStreak] = useState(currentDailyStreak);
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    const deck = source.slice(0, pairCount).flatMap((item) => [item, item]);
    setCards(shuffled(deck));
    setOpen([]);
    setMatched([]);
    setMistakes(0);
    setStarted(Date.now());
    setFinishedScore(null);
    setLocked(false);
  }, [name, level]);
  const choose = (index: number) => {
    if (locked || open.includes(index) || matched.includes(index)) return;
    if (open.length === 0) {
      setOpen([index]);
      return;
    }
    const first = open[0];
    setOpen([first, index]);
    setLocked(true);
    if (cards[first] === cards[index]) {
      const nextMatched = [...matched, first, index];
      setTimeout(() => {
        setMatched(nextMatched);
        setOpen([]);
        setLocked(false);
        if (nextMatched.length === cards.length) {
          const elapsed = Math.max(1, Math.round((Date.now() - started) / 1000));
          setFinishedScore(Math.max(0, Math.min(100, 100 - mistakes * 7 - Math.max(0, elapsed - pairCount * 2))));
          setStreak(recordDailyStreak());
        }
      }, 220);
    } else {
      setMistakes((value) => value + 1);
      setTimeout(() => {
        setOpen([]);
        setLocked(false);
      }, Math.max(220, 420 - level * 4));
    }
  };
  return (
    <Dialog open onOpenChange={(value) => !value && close()}>
      <DialogContent className="game-dialog advanced-game">
        <DialogHeader>
          <DialogTitle>{activityText(name, language).name}</DialogTitle>
          <DialogDescription>{t.level} {level} / 50 · {t.matchPairs} {pairCount} {t.pairs}</DialogDescription>
        </DialogHeader>
        {finishedScore === null ? (
          <>
            <div className="round-status"><span>{matched.length / 2} {t.matched}</span><Progress value={cards.length ? (matched.length / cards.length) * 100 : 0} /><span>{mistakes} {t.misses}</span></div>
            <div className="pair-board">
              {cards.map((item, index) => {
                const visible = open.includes(index) || matched.includes(index);
                return <button key={`${item}-${index}`} className={`${visible ? "revealed" : ""} ${matched.includes(index) ? "matched" : ""}`} onClick={() => choose(index)} aria-label={visible ? item : t.hiddenCard}>{visible ? item : "?"}</button>;
              })}
            </div>
          </>
        ) : (
          <div className="result detailed-result"><span>🎉</span><h3>{activityText(name, language).name}</h3><div className="result-score"><strong>{finishedScore}</strong><small>{t.outOf100}</small></div><div className="result-breakdown"><div><b>{finishedScore}</b><small>{t.score}</small></div><div><b>{finishedScore >= 70 && level < 50 ? level + 1 : level}</b><small>{t.nextLevel}</small></div><div><b>{streak} 🔥</b><small>{t.dailyStreak}</small></div></div><p>{finishedScore >= 70 && level < 50 ? `${t.level} ${level + 1} ${t.unlockedPair}` : finishedScore >= 70 ? t.highestLevel : t.gentlePractice}</p><button className="primary big-action" onClick={() => save(finishedScore, Math.round((Date.now() - started) / 1000))}>{finishedScore >= 70 && level < 50 ? `${t.continueLevel} ${level + 1}` : t.saveFinish}</button></div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReactionGame({level,close,save,language,t}:{level:number;close:()=>void;save:(s:number,d:number)=>Promise<void>;language:string;t:Record<string,string>}) {
  const [phase,setPhase]=useState<"idle"|"waiting"|"go"|"result">("idle");
  const [times,setTimes]=useState<number[]>([]),[message,setMessage]=useState(t.tapStart),[started,setStarted]=useState(Date.now());
  const [streak,setStreak]=useState(currentDailyStreak);
  const signalAt=useRef(0),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[]);
  const begin=()=>{setPhase("waiting");setMessage(t.waitGreen);timer.current=setTimeout(()=>{signalAt.current=performance.now();setPhase("go");setMessage(t.tapNow)},700+Math.random()*1300)};
  const tap=()=>{
    if(phase==="idle"){if(!times.length)setStarted(Date.now());begin();return}
    if(phase==="waiting"){if(timer.current)clearTimeout(timer.current);setMessage(t.tooSoon);const next=[...times,700];setTimes(next);if(next.length===5)setStreak(recordDailyStreak());setPhase(next.length===5?"result":"idle");return}
    if(phase==="go"){const next=[...times,Math.round(performance.now()-signalAt.current)];setTimes(next);setMessage(next.length===5?t.fiveComplete:`${t.goodTap} ${next.length+1} / 5`);if(next.length===5)setStreak(recordDailyStreak());setPhase(next.length===5?"result":"idle")}
  };
  const average=times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):0;
  const score=Math.max(0,Math.min(100,Math.round((650-average)/4.5)));
  return <Dialog open onOpenChange={v=>!v&&close()}><DialogContent className="game-dialog advanced-game"><DialogHeader><DialogTitle>{activityText("Reaction Time", language).name}</DialogTitle><DialogDescription>{t.level} {level} / 50 · {t.attempt} {Math.min(times.length+1,5)} / 5</DialogDescription></DialogHeader>{phase!=="result"?<><Progress value={times.length/5*100}/><button className={`reaction-pad ${phase}`} onClick={tap}>{message}</button><small className="reaction-help">{t.respondGreen}</small></>:<div className="result detailed-result"><span>⚡</span><h3>{average} {t.averageReaction}</h3><div className="result-score"><strong>{score}</strong><small>{t.outOf100}</small></div><div className="result-breakdown"><div><b>{score}</b><small>{t.score}</small></div><div><b>{score>=70&&level<50?level+1:level}</b><small>{t.nextLevel}</small></div><div><b>{streak} 🔥</b><small>{t.dailyStreak}</small></div></div><p>{score>=70?`${t.level} ${Math.min(50,level+1)} ${t.unlockedPair}`:t.accuracyFirst}</p><button className="primary big-action" onClick={()=>save(score,Math.round((Date.now()-started)/1000))}>{score>=70&&level<50?`${t.continueLevel} ${level+1}`:t.saveFinish}</button></div>}</DialogContent></Dialog>
}

function FamilyRecognitionGame({family,level,close,save,language,t}:{family:FamilyMember[];level:number;close:()=>void;save:(s:number,d:number)=>Promise<void>;language:string;t:Record<string,string>}) {
  const examples: FamilyMember[] = [{id:-1,name:"Khushi",relationship:"Sister",notes:""},{id:-2,name:"Arun",relationship:"Brother",notes:""},{id:-3,name:"Maya",relationship:"Daughter",notes:""},{id:-4,name:"Ravi",relationship:"Father",notes:""},{id:-5,name:"Sita",relationship:"Mother",notes:""}];
  const people = [...family, ...examples.filter((example) => !family.some((person) => person.name.toLowerCase() === example.name.toLowerCase()))];
  const [round,setRound]=useState(0),[correct,setCorrect]=useState(0),[selected,setSelected]=useState(""),[done,setDone]=useState(false);
  const target=people[round%people.length];
  const relationshipBank = Array.from(new Set([...people.map((person) => person.relationship), "Sister", "Brother", "Daughter", "Father", "Mother", "Friend", "Wife", "Husband"]));
  const wrongChoices = shuffled(relationshipBank.filter((relationship) => relationship.toLowerCase() !== target.relationship.toLowerCase()), round + level * 313).slice(0,3);
  const options = placeCorrectOption([target.relationship, ...wrongChoices], target.relationship, level * 997, round);
  const submit=(relationship:string)=>{if(selected||done)return;setSelected(relationship);const next=correct+(relationship.toLowerCase()===target.relationship.toLowerCase()?1:0);setCorrect(next);setTimeout(()=>{if(round===4)setDone(true);else{setRound(v=>v+1);setSelected("")}},320)};
  const relationshipLabel=(value:string)=>({Sister:t.relationshipSister,Brother:t.relationshipBrother,Daughter:t.relationshipDaughter,Father:t.relationshipFather,Mother:t.relationshipMother,Friend:t.relationshipFriend,Wife:t.relationshipWife,Husband:t.relationshipHusband}[value]||value);
  return <Dialog open onOpenChange={v=>!v&&close()}><DialogContent className="game-dialog advanced-game"><DialogHeader><DialogTitle>{activityText("Family Recognition", language).name}</DialogTitle><DialogDescription>{t.level} {level} · {t.question} {round+1} / 5</DialogDescription></DialogHeader>{!done?<><div className="memory-stage"><small>{t.whoIs} {target.name}?</small><div className="memory-item">👤</div><p>{t.chooseRelationship}</p></div><div className="answer-grid game-options">{options.map(relationship=><button key={relationship} className={selected===relationship?"selected":""} onClick={()=>submit(relationship)}>{relationshipLabel(relationship)}</button>)}</div></>:<div className="result detailed-result"><span>👨‍👩‍👧‍👦</span><h3>{correct}/5 {t.recognised}</h3><div className="result-score"><strong>{Math.round(correct/5*100)}</strong><small>{t.outOf100}</small></div><button className="primary big-action" onClick={()=>save(Math.round(correct/5*100),0)}>{t.saveFinish}</button></div>}</DialogContent></Dialog>;
}

const pictureGameUi: Record<string, { look: string; changed: string; personal: string; fallback: string; loading: string }> = {
  en: { look: "Look carefully at these pictures", changed: "Tap the picture that changed", personal: "Your own saved photos are used in this game.", fallback: "Add two life-story photos to make this game personal.", loading: "Preparing your private photos…" },
  hi: { look: "इन तस्वीरों को ध्यान से देखें", changed: "जो तस्वीर बदली है उस पर टैप करें", personal: "इस खेल में आपकी सहेजी हुई तस्वीरें उपयोग हो रही हैं।", fallback: "खेल को निजी बनाने के लिए जीवन-कहानी में दो फोटो जोड़ें।", loading: "आपकी निजी तस्वीरें तैयार हो रही हैं…" },
  ta: { look: "இந்தப் படங்களை கவனமாகப் பாருங்கள்", changed: "மாறிய படத்தைத் தட்டவும்", personal: "இந்த விளையாட்டில் நீங்கள் சேமித்த படங்கள் பயன்படுத்தப்படுகின்றன.", fallback: "விளையாட்டை தனிப்பட்டதாக்க வாழ்க்கைக்கதையில் இரண்டு படங்களைச் சேர்க்கவும்.", loading: "உங்கள் தனிப்பட்ட படங்கள் தயாராகின்றன…" },
  mr: { look: "ही चित्रे काळजीपूर्वक पहा", changed: "बदललेल्या चित्रावर टॅप करा", personal: "या खेळात तुमचे जतन केलेले फोटो वापरले जात आहेत.", fallback: "खेळ वैयक्तिक करण्यासाठी जीवनकथेत दोन फोटो जोडा.", loading: "तुमचे खाजगी फोटो तयार होत आहेत…" },
  as: { look: "ছবিবোৰ মন দি চাওক", changed: "সলনি হোৱা ছবিখনত টেপ কৰক", personal: "এই খেলত আপোনাৰ সাঁচি থোৱা ফটো ব্যৱহাৰ হৈছে।", fallback: "খেলটো ব্যক্তিগত কৰিবলৈ দুটা জীৱন-কাহিনীৰ ফটো যোগ কৰক।", loading: "আপোনাৰ ব্যক্তিগত ফটো সাজু হৈছে…" },
  bn: { look: "ছবিগুলো মন দিয়ে দেখুন", changed: "যে ছবিটি বদলেছে সেটিতে ট্যাপ করুন", personal: "এই খেলটিতে আপনার সেভ করা ছবি ব্যবহার হচ্ছে।", fallback: "খেলটি ব্যক্তিগত করতে জীবনকথায় দুটি ছবি যোগ করুন।", loading: "আপনার ব্যক্তিগত ছবি প্রস্তুত হচ্ছে…" },
  kha: { look: "Peit bha ïa kine ki dur", changed: "Tap ïa ka dur ba kylla", personal: "Ki dur ba phi save la pyndonkam ha kane ka game.", fallback: "Pynrung ar tylli ki life-story photo ban pynlong shimet.", loading: "Dang pynkhreh ïa ki dur shimet…" },
  mni: { look: "ফোতোশিংসি চেকশিন্না য়েংবিয়ু", changed: "হোংলবা ফোতোদা তেপ তৌবিয়ু", personal: "গেম অসিদা নহাক্কী সেভ তৌরবা ফোতো শিজিন্নরি।", fallback: "গেম অসি পার্সোনেল ওইনবা লাইফ-স্তোরীদা ফোতো অনী হাপচিল্লু।", loading: "নহাক্কী প্রাইভেত ফোতো শেম্বা লৈ…" },
  nag: { look: "Picture khan bhal para sabibi", changed: "Change hua picture te tap koribi", personal: "Eitu game te apuni save kora photo use kori ase.", fallback: "Game personal koribole life story te dui photo add koribi.", loading: "Apuni laga private photo ready kori ase…" },
};

const familiarPictureCards = ["🏠", "🌳", "☕", "🚌", "📕", "🌺", "🧺", "🎵", "🍎", "🔑", "👓", "🕰️"];

const photoMemoriesUi: Record<string, { emptyTitle: string; emptyDesc: string; backCta: string }> = {
  en: {
    emptyTitle: "Personal Family Photos Needed",
    emptyDesc: "Photo Memories uses real family and life-story photos to strengthen personal recognition and autobiographical recall. Once your caregiver or family uploads at least 2 photos in Memories, this activity will become active.",
    backCta: "Return to Activities",
  },
  hi: {
    emptyTitle: "पारिवारिक तस्वीरों की आवश्यकता है",
    emptyDesc: "फोटो मेमोरी व्यक्तिगत यादों को मजबूत करने के लिए आपकी वास्तविक पारिवारिक तस्वीरों का उपयोग करता है। देखभालकर्ता द्वारा यादें (Memories) में 2 तस्वीरें जोड़ने के बाद यह गतिविधि सक्रिय हो जाएगी।",
    backCta: "गतिविधियों पर वापस जाएं",
  },
  ta: {
    emptyTitle: "தனிப்பட்ட குடும்பப் படங்கள் தேவை",
    emptyDesc: "பட நினைவுகள் உங்கள் உண்மையான குடும்பம் மற்றும் வாழ்க்கைக்கதைப் படங்களைப் பயன்படுத்தி நினைவாற்றலை வலுப்படுத்துகின்றன. நினைவுகள் பகுதியில் குறைந்தது 2 படங்கள் சேர்க்கப்பட்டதும் இந்தச் செயல்பாடு தொடங்கும்.",
    backCta: "செயல்பாடுகளுக்குத் திரும்பு",
  },
  mr: {
    emptyTitle: "कौटुंबिक फोटो आवश्यक आहेत",
    emptyDesc: "फोटो आठवणी हा खेळ ओळख आणि आत्मचरित्रात्मक स्मृती बळकट करण्यासाठी खरे कौटुंबिक फोटो वापरतो. आठवणी विभागात किमान २ फोटो जोडल्यानंतर हा उपक्रम सुरू होईल.",
    backCta: "उपक्रमांकडे परत जा",
  },
  as: {
    emptyTitle: "ব্যক্তিগত পৰিয়ালৰ ফটোৰ প্ৰয়োজন",
    emptyDesc: "ফটো স্মৃতিয়ে আপোনাৰ আচল পৰিয়াল আৰু জীৱন কাহিনীৰ ফটো ব্যৱহাৰ কৰি স্মৃতিশক্তি শক্তিশালী কৰে। স্মৃতিত কমেও ২ খন ফটো যোগ কৰাৰ পাছত এই কাৰ্যকলাপ সক্ৰিয় হ'ব।",
    backCta: "কাৰ্যকলাপলৈ ঘূৰি যাওক",
  },
  bn: {
    emptyTitle: "পারিবারিক ছবি প্রয়োজন",
    emptyDesc: "ছবির স্মৃতি আপনার আসল পরিবার ও জীবনকথার ছবি ব্যবহার করে ব্যক্তিগত স্মৃতিশক্তি জোরদার করে। স্মৃতি বিভাগে অন্তত ২টি ছবি যোগ করা হলে এই কার্যক্রম চালু হবে।",
    backCta: "কার্যকলাপে ফিরে যান",
  },
  kha: {
    emptyTitle: "Donkam ki dur ïing shimet",
    emptyDesc: "Ki Dur Jingkynmaw ki pyndonkam ïa ki dur ba shisha jong ka ïing ban pynshlur ïa ka jingkynmaw. Ynda la upload ar tylli ki dur ha Ki Jingkynmaw, kane ka jingïalehkai kan sdang.",
    backCta: "Phai sha ki jingïalehkai",
  },
  mni: {
    emptyTitle: "ইমুংগী ফোতো দরকার ওই",
    emptyDesc: "ফোতো নীংশিংবনা অদোমগী অশেংবা ইমুংগী ফোতো শিজিন্নদুনা নীংশিংবা কনখৎহল্লি। নীংশিংবা শরুক্তা ফোতো অনী হাপ্লবা মতুংদা মসিগী এক্তিভিতি হৌগনি।",
    backCta: "এক্তিভিতিদা হল্লকউ",
  },
  nag: {
    emptyTitle: "Personal family photo lage",
    emptyDesc: "Photo Memory te apuni laga asol family photo use kori yaad bhal kore. Caregiver nohoile family 2 ta photo upload korile eitu game start hobo.",
    backCta: "Activity te wapas jabi",
  },
};

function PhotoMemoryGame({ memories, accessToken, level, close, save, language, t }: { memories: MemoryItem[]; accessToken: string; level: number; close: () => void; save: (s: number, d: number) => Promise<void>; language: string; t: Record<string, string> }) {
  const ui = pictureGameUi[language] || pictureGameUi.en;
  const photos = useMemo(() => memories.filter((item) => item.kind === "photo").slice(0, 8), [memories]);
  const [photoUrls, setPhotoUrls] = useState<Record<number, string>>({});
  const [cards, setCards] = useState<string[]>([]), [open, setOpen] = useState<number[]>([]), [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0), [locked, setLocked] = useState(false), [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [started, setStarted] = useState(Date.now()), [streak, setStreak] = useState(currentDailyStreak);

  const pictureSource = useMemo(() => {
    return photos.map((item) => `photo:${item.id}`);
  }, [photos]);
  const pairCount = Math.min(pictureSource.length, Math.min(6, Math.max(2, Math.min(level + 1, photos.length))));

  useEffect(() => {
    if (photos.length < 2) return;
    let active = true;
    const urls: string[] = [];
    Promise.all(photos.map(async (item) => {
      const response = await fetch(`/api/media?id=${item.id}`, { headers: { Authorization: `Bearer ${accessToken}` } });
      if (!response.ok) return null;
      const url = URL.createObjectURL(await response.blob());
      urls.push(url);
      return [item.id, url] as const;
    })).then((entries) => {
      if (active) setPhotoUrls(Object.fromEntries(entries.filter(Boolean) as Array<readonly [number, string]>));
    }).catch(() => undefined);
    return () => { active = false; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [photos, accessToken]);

  useEffect(() => {
    if (photos.length < 2) return;
    const chosen = shuffled(pictureSource, Date.now()).slice(0, pairCount);
    setCards(shuffled(chosen.flatMap((item) => [item, item]), Date.now() + 97));
    setOpen([]); setMatched([]); setMistakes(0); setLocked(false); setFinishedScore(null); setStarted(Date.now());
  }, [level, pairCount, pictureSource, photos.length]);

  // If no personal photos uploaded, show warm and dignified empty state without fake AI or emoji fallback
  if (photos.length < 2) {
    const emptyUi = photoMemoriesUi[language] || photoMemoriesUi.en;
    return (
      <Dialog open onOpenChange={(value) => !value && close()}>
        <DialogContent className="game-dialog advanced-game max-w-md text-center py-8">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-xl font-bold">
              <span>🖼️</span> {activityText("Photo Memories", language).name}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto text-4xl shadow-sm">
              📷
            </div>
            <h3 className="text-lg font-bold text-slate-800">{emptyUi.emptyTitle}</h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              {emptyUi.emptyDesc}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => close()}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md transition active:scale-95"
              >
                {emptyUi.backCta}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const choose = (index: number) => {
    if (locked || open.includes(index) || matched.includes(index)) return;
    if (!open.length) { setOpen([index]); return; }
    const first = open[0]; setOpen([first, index]); setLocked(true);
    if (cards[first] === cards[index]) {
      const next = [...matched, first, index];
      setTimeout(() => {
        setMatched(next); setOpen([]); setLocked(false);
        if (next.length === cards.length) {
          setFinishedScore(Math.max(0, Math.min(100, 100 - mistakes * 7)));
          setStreak(recordDailyStreak());
        }
      }, 250);
    } else {
      setMistakes((value) => value + 1);
      setTimeout(() => { setOpen([]); setLocked(false); }, 520);
    }
  };
  const renderPicture = (token: string) => {
    const id = Number(token.split(":")[1]), memory = photos.find((item) => item.id === id), url = photoUrls[id];
    return url ? (
      <div className="flex flex-col items-center justify-center w-full h-full p-1 bg-white rounded-xl shadow-xs">
        <img src={url} alt={memory?.title || "Personal memory"} className="w-full h-20 object-cover rounded-lg" />
        {memory?.title && (
          <span className="text-[11px] font-bold text-slate-700 truncate w-full text-center mt-1 px-1">
            {memory.title}
          </span>
        )}
      </div>
    ) : (
      <span className="photo-loading" aria-label={ui.loading}>…</span>
    );
  };
  return <Dialog open onOpenChange={(value) => !value && close()}><DialogContent className="game-dialog advanced-game"><DialogHeader><DialogTitle>{activityText("Photo Memories", language).name}</DialogTitle><DialogDescription>{t.level} {level}/50 · {pairCount} {t.pairs}</DialogDescription></DialogHeader>{finishedScore === null ? <><p className="personal-game-note">{ui.personal}</p><div className="round-status"><span>{matched.length / 2} {t.matched}</span><Progress value={cards.length ? matched.length / cards.length * 100 : 0}/><span>{mistakes} {t.misses}</span></div><div className="pair-board picture-pair-board">{cards.map((item, index) => { const visible = open.includes(index) || matched.includes(index); return <button key={`${item}-${index}`} className={`${visible ? "revealed" : ""} ${matched.includes(index) ? "matched" : ""}`} onClick={() => choose(index)} aria-label={visible ? (photos.find((photo) => `photo:${photo.id}` === item)?.title || item) : t.hiddenCard}>{visible ? renderPicture(item) : "?"}</button>; })}</div></> : <div className="result detailed-result"><span>🖼️</span><h3>{activityText("Photo Memories", language).name}</h3><div className="result-score"><strong>{finishedScore}</strong><small>{t.outOf100}</small></div><div className="result-breakdown"><div><b>{finishedScore}</b><small>{t.score}</small></div><div><b>{mistakes}</b><small>{t.misses}</small></div><div><b>{streak} 🔥</b><small>{t.dailyStreak}</small></div></div><button className="primary big-action" onClick={() => save(finishedScore, Math.round((Date.now() - started) / 1000))}>{finishedScore >= 70 && level < 50 ? `${t.continueLevel} ${level + 1}` : t.saveFinish}</button></div>}</DialogContent></Dialog>;
}

function WhatChangedGame({ level, close, save, language, t }: { level: number; close: () => void; save: (s: number, d: number) => Promise<void>; language: string; t: Record<string, string> }) {
  const ui = pictureGameUi[language] || pictureGameUi.en;
  const [round, setRound] = useState(0), [phase, setPhase] = useState<"look" | "choose" | "result">("look"), [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState<number | null>(null), [started] = useState(Date.now()), [streak, setStreak] = useState(currentDailyStreak);
  const seed = useRef(Math.floor(Math.random() * 100000));
  const count = Math.min(8, 4 + Math.floor(level / 8));
  const challenge = useMemo(() => {
    const base = shuffled(familiarPictureCards, seed.current + round * 101).slice(0, count);
    const changedIndex = (seed.current + round * 7) % count;
    const replacement = familiarPictureCards.find((item) => !base.includes(item)) || "🌈";
    const changed = [...base]; changed[changedIndex] = replacement;
    return { base, changed, changedIndex };
  }, [round, count]);
  useEffect(() => {
    if (phase !== "look") return;
    const timer = setTimeout(() => setPhase("choose"), Math.max(1400, 2700 - level * 35));
    return () => clearTimeout(timer);
  }, [phase, round, level]);
  const choose = (index: number) => {
    if (phase !== "choose" || selected !== null) return;
    setSelected(index);
    const nextCorrect = correct + (index === challenge.changedIndex ? 1 : 0);
    setCorrect(nextCorrect);
    setTimeout(() => {
      if (round === 4) { setStreak(recordDailyStreak()); setPhase("result"); }
      else { setRound((value) => value + 1); setSelected(null); setPhase("look"); }
    }, 520);
  };
  const score = Math.round(correct / 5 * 100);
  return <Dialog open onOpenChange={(value) => !value && close()}><DialogContent className="game-dialog advanced-game"><DialogHeader><DialogTitle>{activityText("What Changed?", language).name}</DialogTitle><DialogDescription>{t.level} {level}/50 · {t.round} {Math.min(round + 1, 5)}/5</DialogDescription></DialogHeader>{phase !== "result" ? <><div className="round-status"><span>{correct} {t.correct}</span><Progress value={(round + (phase === "choose" ? .5 : 0)) / 5 * 100}/><span>{t.round} {round + 1}/5</span></div><div className="picture-prompt" aria-live="polite">{phase === "look" ? ui.look : ui.changed}</div><div className={`picture-change-grid ${phase}`}>{(phase === "look" ? challenge.base : challenge.changed).map((item, index) => <button key={`${item}-${index}`} disabled={phase === "look"} onClick={() => choose(index)} className={selected === index ? (index === challenge.changedIndex ? "correct" : "incorrect") : ""} aria-label={`${ui.changed}: ${index + 1}`}><span aria-hidden="true">{item}</span></button>)}</div></> : <div className="result detailed-result"><span>👀</span><h3>{activityText("What Changed?", language).name}</h3><div className="result-score"><strong>{score}</strong><small>{t.outOf100}</small></div><div className="result-breakdown"><div><b>{correct}/5</b><small>{t.correctAnswers}</small></div><div><b>{score >= 70 && level < 50 ? level + 1 : level}</b><small>{t.nextLevel}</small></div><div><b>{streak} 🔥</b><small>{t.dailyStreak}</small></div></div><button className="primary big-action" onClick={() => save(score, Math.round((Date.now() - started) / 1000))}>{score >= 70 && level < 50 ? `${t.continueLevel} ${level + 1}` : t.saveFinish}</button></div>}</DialogContent></Dialog>;
}

function GameDialog({
  name,
  level,
  close,
  save,
  family,
  memories,
  accessToken,
  language,
  t,
}: {
  name: string | null;
  level: number;
  close: () => void;
  save: (s: number, d: number, rawMetrics?: any) => Promise<void>;
  family: FamilyMember[];
  memories: MemoryItem[];
  accessToken: string;
  language: string;
  t: Record<string, string>;
}) {
  const [phase, setPhase] = useState<"show" | "ask" | "result">("show"),
    [round, setRound] = useState(0),
    [answer, setAnswer] = useState(""),
    [correct, setCorrect] = useState(0),
    [responseTotal, setResponseTotal] = useState(0),
    [score, setScore] = useState(0),
    [started, setStarted] = useState(0),
    [questionStarted, setQuestionStarted] = useState(0),
    [sessionSeed, setSessionSeed] = useState(Math.random()),
    [streak, setStreak] = useState(currentDailyStreak);
  const challenge = useMemo(
    () => (name ? buildRound(name, level, round, sessionSeed, language) : null),
    [name, level, round, sessionSeed, language],
  );
  useEffect(() => {
    if (name) {
      setPhase("show");
      setRound(0);
      setAnswer("");
      setCorrect(0);
      setResponseTotal(0);
      setScore(0);
      setStarted(Date.now());
      setSessionSeed(Math.random());
    }
  }, [name, level]);
  useEffect(() => {
    if (!name || phase !== "show") return;
    const timer = setTimeout(
      () => {
        setPhase("ask");
        setQuestionStarted(Date.now());
      },
      Math.max(1100, 2600 - level * 30),
    );
    return () => clearTimeout(timer);
  }, [name, level, round, phase]);
  if (!name) return null;
  if (name === "Color Recall") return <ColorRecallGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Copy The Drawing") return <DrawingGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Name The Picture") return <NameThePictureGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Category Challenge") return <CategoryChallengeGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Story Recall") return <StoryRecallGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Describe The Scene") return <DescribeTheSceneGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Find The Way") return <FindTheWayGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Music Memory") return <MusicMemoryGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Face & Name") return <FaceNameGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Spot The Difference") return <SpotDifferenceGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Routine Sequencing") return <RoutineSequencingGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Emotion Reading") return <EmotionRecognitionGame level={level} close={close} save={save} language={language} t={t}/>;
  if (!challenge) return null;
  if (name === "Mahjong Memories") return <PairMatchGame name={name} level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Reaction Time") return <ReactionGame level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Family Recognition") return <FamilyRecognitionGame family={family} level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "Photo Memories") return <PhotoMemoryGame memories={memories} accessToken={accessToken} level={level} close={close} save={save} language={language} t={t}/>;
  if (name === "What Changed?") return <WhatChangedGame level={level} close={close} save={save} language={language} t={t}/>;
  const submit = () => {
    if (!answer) return;
    const nextCorrect = correct + (answer === challenge.target ? 1 : 0),
      nextResponse = responseTotal + (Date.now() - questionStarted);
    setCorrect(nextCorrect);
    setResponseTotal(nextResponse);
    if (round === 4) {
      const accuracy = nextCorrect / 5,
        speedTarget = Math.max(2500, 6500 - level * 300),
        speed = Math.max(0, Math.min(1, 1 - nextResponse / 5 / speedTarget));
      setScore(Math.round(accuracy * 85 + speed * 15));
      setStreak(recordDailyStreak());
      setPhase("result");
    } else {
      setRound((r) => r + 1);
      setAnswer("");
      setPhase("show");
    }
  };
  return (
    <Dialog open={!!name} onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game">
        <DialogHeader>
          <DialogTitle>{activityText(name, language).name}</DialogTitle>
          <DialogDescription>
            {phase === "result"
              ? t.sessionComplete
              : `${t.level} ${level} / 50 · ${t.round} ${round + 1} / 5`}
          </DialogDescription>
        </DialogHeader>
        {phase !== "result" && (
          <>
            <div className="round-status">
              <span>{correct} {t.correct}</span>
              <Progress
                value={((round + (phase === "ask" ? 0.5 : 0)) / 5) * 100}
                aria-label={t.cognitiveProgress}
              />
              <span>{t.round} {round + 1}/5</span>
            </div>
            {phase === "show" ? (
              <div className="memory-stage">
                <small>{name === "Word Scramble" ? t.unscramble : (challenge.target.includes("  ") ? t.rememberOrder : t.rememberItem)}</small>
                <div className="memory-item" aria-live="polite">
                  {name === "Word Scramble" ? challenge.instruction.replace("Unscramble: ", "") : displayGameValue(challenge.target, language)}
                </div>
                <p>{name === "Word Scramble" ? t.chooseWord : t.rememberCarefully}</p>
              </div>
            ) : (
              <div className="question-stage">
                <h3>{name === "Word Scramble" ? t.whichWord : t.exactQuestion}</h3>
                <div className="answer-grid game-options">
                  {challenge.options.map((o) => (
                    <button
                      className={answer === o ? "selected" : ""}
                      key={o}
                      onClick={() => setAnswer(o)}
                    >
                      {displayGameValue(o, language)}
                    </button>
                  ))}
                </div>
                <button
                  className="primary big-action"
                  disabled={!answer}
                  onClick={submit}
                >
                  {round === 4 ? t.seeScore : t.nextRound}
                </button>
              </div>
            )}
          </>
        )}
        {phase === "result" && (
          <div className="result detailed-result">
            <span>{score >= 75 ? "✨" : score >= 50 ? "🌱" : "💚"}</span>
            <h3>{activityText(name, language).name}</h3>
            <div className="result-score">
              <strong>{score}</strong>
              <small>{t.outOf100}</small>
            </div>
            <div className="result-breakdown">
              <div>
                <b>{correct}/5</b>
                <small>{t.correctAnswers}</small>
              </div>
              <div>
                <b>{Math.round(responseTotal / 5000) / 10}s</b>
                <small>{t.averageResponse}</small>
              </div>
              <div>
                <b>{level}/50</b>
                <small>{t.difficultyLevel}</small>
              </div>
              <div>
                <b>{score >= 70 && level < 50 ? level + 1 : level}</b>
                <small>{t.nextLevel}</small>
              </div>
              <div>
                <b>{streak} 🔥</b>
                <small>{t.dailyStreak}</small>
              </div>
            </div>
            <p>
              {score >= 70 && level < 50 ? `${t.level} ${level + 1} ${t.unlockedPair}` : score >= 70 ? t.highestLevel : t.gentlePractice}
            </p>
            <button
              className="primary big-action"
              onClick={() =>
                save(score, Math.round((Date.now() - started) / 1000))
              }
            >
              {score >= 70 && level < 50
                ? `${t.continueLevel} ${level + 1}`
                : t.saveFinish}
            </button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
