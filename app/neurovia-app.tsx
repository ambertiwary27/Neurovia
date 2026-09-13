"use client";
import { CareLinkApprovals } from "@/components/care-link-approvals";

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
type DashboardView = "overview" | "progress" | "reminders" | "games" | "care-team" | "safety";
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
};

const interfaceCopy: Record<string, Record<string, string>> = {
  en: {
    goodMorning: "Good morning", goodAfternoon: "Good afternoon", goodEvening: "Good evening",
    backHome: "Back to home", region: "Assam · Meghalaya · NER care", cognitiveProgress: "Cognitive progress",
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
    chooseActivities: "Choose from 10 activities", adaptiveLevels: "50 adaptive levels", aiPick: "AI pick",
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
    openReminders: "रिमाइंडर खोलें", brainGarden: "मस्तिष्क अभ्यास", playGame: "स्मृति खेल खेलें", chooseActivities: "10 गतिविधियों में से चुनें", adaptiveLevels: "50 अनुकूल स्तर", aiPick: "AI की पसंद",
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
    goodMorning:"সুপ্ৰভাত",goodAfternoon:"শুভ দুপৰীয়া",goodEvening:"শুভ সন্ধিয়া",backHome:"মূল পৃষ্ঠালৈ ঘূৰি যাওক",region:"অসম · মেঘালয় · উত্তৰ-পূব যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্ৰগতি",remindersPlan:"সোঁৱৰাই দিয়া আৰু যত্ন পৰিকল্পনা",adaptiveGames:"খাপ খোৱা স্মৃতি খেল",progressIntro:"প্ৰতিটো খেলৰ পাছৰ নম্বৰ, ধাৰা আৰু AI সিদ্ধান্ত চাওক।",remindersIntro:"আগন্তুক আৰু সম্পূৰ্ণ কাম চাওক।",gamesIntro:"বৰ্তমান স্তৰ অনুসৰি এটা খেল বাছক।",memoryPerformance:"স্মৃতিৰ প্ৰদৰ্শন",buildingBaseline:"আৰম্ভণিৰ মান তৈয়াৰ হৈছে",cognitiveLevel:"জ্ঞানীয় স্তৰ",averageScore:"গড় নম্বৰ",steadyImproving:"প্ৰদৰ্শন স্থিৰ বা উন্নত হৈছে।",lighterSession:"আজি পাতল অনুশীলনে সহায় কৰিব পাৰে।",startBaseline:"নিজৰ আৰম্ভণিৰ মান পাবলৈ পাঁচ ৰাউণ্ডৰ খেল শেষ কৰক।",memoriesFamily:"মোৰ স্মৃতি আৰু পৰিয়াল",emergency:"জৰুৰী — যত্ন লোৱা ব্যক্তিক জনাওক",careSpace:"আপোনাৰ যত্ন স্থান",whatDo:"আপুনি কি কৰিব বিচাৰে?",chooseArea:"এটা অংশ বাছক। বাকীখিনি আঁতৰি থাকিব।",insights:"অন্তৰ্দৃষ্টি",viewProgress:"মোৰ অগ্ৰগতি চাওক",recentAverage:"শেহতীয়া গড়",openReminders:"সোঁৱৰাই দিয়াবোৰ খোলক",brainGarden:"মগজুৰ বাগিচা",playGame:"স্মৃতি খেল খেলক",chooseActivities:"১০টা কাৰ্যৰ পৰা বাছক",adaptiveLevels:"৫০টা খাপ খোৱা স্তৰ",aiPick:"AI পছন্দ",level:"স্তৰ",best:"শ্ৰেষ্ঠ",pending:"বাকী",tapComplete:"সম্পূৰ্ণ হলে টেপ কৰক",tasksCompleted:"কাম সম্পূৰ্ণ",recentFirst:"শেহতীয়াকৈ সম্পূৰ্ণ কৰা কাম প্ৰথমে দেখুওৱা হৈছে।",showFewer:"কম দেখুৱাওক",viewAll:"সকলো চাওক",correct:"শুদ্ধ",round:"ৰাউণ্ড",rememberItem:"এই বস্তুটো মনত ৰাখক",rememberOrder:"বস্তুবোৰ ঠিক এই ক্ৰমত মনত ৰাখক",rememberCarefully:"সাৱধানে মনত ৰাখক—প্ৰশ্নটো সোনকালে আহিব।",exactQuestion:"আপুনি কোন বস্তু বা ক্ৰম দেখিছিল?",unscramble:"এই চিনাকি শব্দটো সজাওক",chooseWord:"সময় শেষ হোৱাৰ আগতে শুদ্ধ শব্দ বাছক।",whichWord:"শুদ্ধ শব্দ কোনটো?",nextRound:"পৰৱৰ্তী ৰাউণ্ড",seeScore:"মোৰ নম্বৰ চাওক",sessionComplete:"আপোনাৰ পাঁচ ৰাউণ্ডৰ স্মৃতি অনুশীলন সম্পূৰ্ণ।",outOf100:"১০০ৰ ভিতৰত",correctAnswers:"শুদ্ধ উত্তৰ",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতা স্তৰ",nextLevel:"পৰৱৰ্তী স্তৰ",dailyStreak:"দৈনিক ধাৰা",saveFinish:"নম্বৰ সাঁচি শেষ কৰক",continueLevel:"স্তৰলৈ আগবাঢ়ক",matched:"মিলিছে",misses:"ভুল",matchPairs:"মিলাওক",pairs:"যোৰ",hiddenCard:"ঢকা কাৰ্ড",score:"নম্বৰ",highestLevel:"আপুনি সৰ্বোচ্চ স্তৰ সম্পূৰ্ণ কৰিলে।",gentlePractice:"সহজ অনুশীলনৰ বাবে পুনৰ খেলক।",unlockedPair:"আৰু এটা যোৰৰ সৈতে খোলা হৈছে।",attempt:"চেষ্টা",tapStart:"৫ৰ ভিতৰত প্ৰথম চেষ্টা আৰম্ভ কৰিবলৈ টেপ কৰক",waitGreen:"সেউজীয়া হোৱালৈ অপেক্ষা কৰক…",tapNow:"এতিয়া টেপ কৰক!",tooSoon:"বেছি সোনকাল — ৭০০ ms জৰিমনা",fiveComplete:"পাঁচটা চেষ্টা সম্পূৰ্ণ",goodTap:"ভাল। পৰৱৰ্তী চেষ্টা কৰিবলৈ টেপ কৰক",respondGreen:"পেনেল সেউজীয়া হলেহে সঁহাৰি দিয়ক।",averageReaction:"ms গড় প্ৰতিক্ৰিয়া",accuracyFirst:"খৰখেদাতকৈ শুদ্ধতা গুৰুত্বপূৰ্ণ। পুনৰ চেষ্টা কৰক।",whoIs:"কোন হয়",chooseRelationship:"আপোনাৰ সৈতে সম্পৰ্ক বাছক।",recognised:"জনক শুদ্ধ চিনাক্ত",question:"প্ৰশ্ন",relationshipSister:"ভনী",relationshipBrother:"ভাই",relationshipDaughter:"জীয়ৰী",relationshipFather:"দেউতা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"পত্নী",relationshipHusband:"স্বামী",supportiveFooter:"কেৱল সহায়ক তথ্য — সদায় চিকিৎসকৰ পৰামৰ্শ মানক।",privateDesign:"গোপনীয়তাৰ বাবে নিৰ্মিত"
  },
  bn: {
    goodMorning:"সুপ্রভাত",goodAfternoon:"শুভ দুপুর",goodEvening:"শুভ সন্ধ্যা",backHome:"হোমে ফিরে যান",region:"আসাম · মেঘালয় · উত্তর-পূর্ব যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্রগতি",remindersPlan:"রিমাইন্ডার ও যত্ন পরিকল্পনা",adaptiveGames:"অভিযোজিত স্মৃতি খেলা",progressIntro:"প্রতিটি খেলার পর স্কোর, প্রবণতা ও AI সিদ্ধান্ত দেখুন।",remindersIntro:"আসন্ন ও সম্পন্ন কাজ দেখুন।",gamesIntro:"বর্তমান স্তরের উপযোগী খেলা বেছে নিন।",memoryPerformance:"স্মৃতির পারফরম্যান্স",buildingBaseline:"প্রাথমিক মান তৈরি হচ্ছে",cognitiveLevel:"জ্ঞানীয় স্তর",averageScore:"গড় স্কোর",steadyImproving:"পারফরম্যান্স স্থির বা উন্নত হচ্ছে।",lighterSession:"আজ হালকা অনুশীলন সাহায্য করতে পারে।",startBaseline:"নিজস্ব প্রাথমিক মান পেতে পাঁচ রাউন্ডের খেলা শেষ করুন।",memoriesFamily:"আমার স্মৃতি ও পরিবার",emergency:"জরুরি — পরিচর্যাকারীকে জানান",careSpace:"আপনার যত্নের স্থান",whatDo:"আপনি কী করতে চান?",chooseArea:"একটি বিভাগ বেছে নিন। বাকি সব আড়ালে থাকবে।",insights:"অন্তর্দৃষ্টি",viewProgress:"আমার অগ্রগতি দেখুন",recentAverage:"সাম্প্রতিক গড়",openReminders:"রিমাইন্ডার খুলুন",brainGarden:"মস্তিষ্কের বাগান",playGame:"স্মৃতি খেলা খেলুন",chooseActivities:"১০টি কার্যকলাপ থেকে বেছে নিন",adaptiveLevels:"৫০টি অভিযোজিত স্তর",aiPick:"AI পছন্দ",level:"স্তর",best:"সেরা",pending:"বাকি",tapComplete:"সম্পন্ন হলে ট্যাপ করুন",tasksCompleted:"কাজ সম্পন্ন",recentFirst:"সাম্প্রতিক সম্পন্ন কাজ আগে দেখানো হচ্ছে।",showFewer:"কম দেখান",viewAll:"সব দেখুন",correct:"সঠিক",round:"রাউন্ড",rememberItem:"এই বস্তুটি মনে রাখুন",rememberOrder:"বস্তুগুলো ঠিক এই ক্রমে মনে রাখুন",rememberCarefully:"মন দিয়ে মনে রাখুন—প্রশ্নটি দ্রুত আসবে।",exactQuestion:"আপনি কোন বস্তু বা ক্রম দেখেছিলেন?",unscramble:"পরিচিত শব্দটি সাজান",chooseWord:"সময় শেষ হওয়ার আগে সঠিক শব্দ বেছে নিন।",whichWord:"সঠিক শব্দ কোনটি?",nextRound:"পরের রাউন্ড",seeScore:"আমার স্কোর দেখুন",sessionComplete:"আপনার পাঁচ রাউন্ডের স্মৃতি অনুশীলন সম্পন্ন।",outOf100:"১০০-এর মধ্যে",correctAnswers:"সঠিক উত্তর",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতার স্তর",nextLevel:"পরের স্তর",dailyStreak:"দৈনিক ধারা",saveFinish:"স্কোর সেভ করে শেষ করুন",continueLevel:"স্তরে যান",matched:"মিলেছে",misses:"ভুল",matchPairs:"মেলান",pairs:"জোড়া",hiddenCard:"লুকানো কার্ড",score:"স্কোর",highestLevel:"আপনি সর্বোচ্চ স্তর সম্পন্ন করেছেন।",gentlePractice:"সহজ অনুশীলনের জন্য আবার খেলুন।",unlockedPair:"আরও একটি জোড়াসহ খুলেছে।",attempt:"চেষ্টা",tapStart:"৫টির প্রথম চেষ্টা শুরু করতে ট্যাপ করুন",waitGreen:"সবুজ হওয়া পর্যন্ত অপেক্ষা করুন…",tapNow:"এখন ট্যাপ করুন!",tooSoon:"খুব তাড়াতাড়ি — ৭০০ ms জরিমানা",fiveComplete:"পাঁচটি চেষ্টা সম্পন্ন",goodTap:"ভালো। পরের চেষ্টার জন্য ট্যাপ করুন",respondGreen:"প্যানেল সবুজ হলেই সাড়া দিন।",averageReaction:"ms গড় প্রতিক্রিয়া",accuracyFirst:"তাড়াহুড়োর চেয়ে সঠিকতা গুরুত্বপূর্ণ। আবার চেষ্টা করুন।",whoIs:"কে",chooseRelationship:"আপনার সঙ্গে সম্পর্ক বেছে নিন।",recognised:"জনকে সঠিক চিনেছেন",question:"প্রশ্ন",relationshipSister:"বোন",relationshipBrother:"ভাই",relationshipDaughter:"মেয়ে",relationshipFather:"বাবা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"স্ত্রী",relationshipHusband:"স্বামী",supportiveFooter:"শুধু সহায়ক তথ্য — সবসময় চিকিৎসকের পরামর্শ মানুন।",privateDesign:"গোপনীয়তাকে গুরুত্ব দিয়ে তৈরি"
  },
  kha: {
    goodMorning:"Khublei mynstep",goodAfternoon:"Khublei mynsngi",goodEvening:"Khublei janmiet",backHome:"Phai biang sha home",region:"Assam · Meghalaya · NER care",cognitiveProgress:"Ka jingkiew ha ka jingmut",remindersPlan:"Ki jingpynkynmaw bad ka plan sumar",adaptiveGames:"Ki jingïalehkai jingkynmaw",progressIntro:"Peit ïa ki score, ki jingkylla bad ki rai AI hadien man ka jingïalehkai.",remindersIntro:"Peit ïa ki kam ban wan bad kiba la dep.",gamesIntro:"Jied ka jingïalehkai katkum ka level mynta.",memoryPerformance:"Ka jingtrei ka jingkynmaw",buildingBaseline:"Dang tei ïa ka baseline",cognitiveLevel:"Level jingmut",averageScore:"Average score",steadyImproving:"Ka jingtrei ka neh ne ka nang bha.",lighterSession:"Ka session kaba suk ka lah ban iarap mynta.",startBaseline:"Pyndep ïa ka jingïalehkai san round ban ioh baseline.",memoriesFamily:"Ki jingkynmaw bad ka ïing",emergency:"Emergency — pyntip nongsumar",careSpace:"Ka jaka sumar jong phi",whatDo:"Phi kwah ban leh aiu?",chooseArea:"Jied tang kawei ka bynta.",insights:"Jingtip",viewProgress:"Peit ka jingkiew jong nga",recentAverage:"average ba dang shen",openReminders:"Plie ki jingpynkynmaw",brainGarden:"Ka kper jingmut",playGame:"Lehkai ka memory game",chooseActivities:"Jied na 10 tylli",adaptiveLevels:"50 tylli ki level",aiPick:"AI jied",level:"Level",best:"Ba bha tam",pending:"Dang sah",tapComplete:"Tap ynda la dep",tasksCompleted:"kam la dep",recentFirst:"Ki kam ba dang dep ki paw shwa.",showFewer:"Pynpaw khyndiat",viewAll:"Peit baroh",correct:"dei",round:"Round",rememberItem:"Kynmaw ïa kane",rememberOrder:"Kynmaw ïa kane ka jingïaid ryntih",rememberCarefully:"Kynmaw bha—ka jingkylli kan wan kloi.",exactQuestion:"Kaei kaba phi la iohi?",unscramble:"Pynbeit ïa kane ka kyntien",chooseWord:"Jied ka kyntien kaba dei shwa ban kut por.",whichWord:"Kano ka kyntien kaba dei?",nextRound:"Round ba bud",seeScore:"Peit score",sessionComplete:"Ka memory session san round ka la dep.",outOf100:"na 100",correctAnswers:"Jubab ba dei",averageResponse:"Por average",difficultyLevel:"Level jingeh",nextLevel:"Level ba bud",dailyStreak:"Daily streak",saveFinish:"Save score bad pynkut",continueLevel:"Bteng sha Level",matched:"la ïahap",misses:"bakla",matchPairs:"Pynïahap",pairs:"pair",hiddenCard:"Card ba rieh",score:"Score",highestLevel:"Phi la pyndep ïa ka level ba heh tam.",gentlePractice:"Lehkai biang na ka bynta ka practice kaba suk.",unlockedPair:"la plie bad sa kawei ka pair.",attempt:"Attempt",tapStart:"Tap ban sdang attempt 1 na 5",waitGreen:"Ap haduh ba kan long green…",tapNow:"TAP MYNTA!",tooSoon:"Kloi palat — 700 ms penalty",fiveComplete:"San attempt la dep",goodTap:"Bha. Tap ïa ka attempt ba bud",respondGreen:"Jubab tang ynda ka panel ka long green.",averageReaction:"ms average reaction",accuracyFirst:"Ka jubab ba dei ka kham kongsan. Pyrshang biang.",whoIs:"Uei/Uei ka",chooseRelationship:"Jied ka jingïadei bad phi.",recognised:"la ithuh bha",question:"Jingkylli",relationshipSister:"Para kynthei",relationshipBrother:"Para shynrang",relationshipDaughter:"Khun kynthei",relationshipFather:"Kpa",relationshipMother:"Kmiei",relationshipFriend:"Lok",relationshipWife:"Kmie",relationshipHusband:"Shynrang",supportiveFooter:"Jingtip jingïarap — bud ïa ka jingai jingmut doktor.",privateDesign:"La shna ban long shimet"
  },
  mni: {
    goodMorning:"নুংথাংবা অয়ুক",goodAfternoon:"নুংথাংবা নুমিদাং",goodEvening:"নুংথাংবা নুমিদাং",backHome:"হোমদা হল্লকউ",region:"অসম · মেঘালয় · NER কেয়র",cognitiveProgress:"খঙবা-নিংশিংবগী খোংচৎ",remindersPlan:"রিমাইন্দর অমসুং কেয়র প্লান",adaptiveGames:"খোংচৎ মতুং ইন্না হোংদোকপা মেমোরি গেম",progressIntro:"গেম খুদিংগী মতুংদা স্কোর, ট্রেন্দ অমসুং AI-গী ৱারেপ য়েংবিয়ু।",remindersIntro:"লাক্কদবা অমসুং লোইরবা থবকশিং য়েংবিয়ু।",gamesIntro:"হৌজিক্কী লেভেলগা চান্নবা গেম খল্লু।",memoryPerformance:"মেমোরি পারফোরমেন্স",buildingBaseline:"বেসলাইন শেমগৎলি",cognitiveLevel:"কগনিটিভ লেভেল",averageScore:"এভরেজ স্কোর",steadyImproving:"পারফোরমেন্স লেপ্পা নত্ত্রগা ফগৎলি।",lighterSession:"ঙসি লাইবা প্রেক্তিসনা মতেং পাংগনি।",startBaseline:"পার্সোনেল বেসলাইনগীদমক রাউন্দ মঙা লোইশিনবিয়ু।",memoriesFamily:"ঐগী নীংশিং অমসুং ইমুং",emergency:"ইমর্জেন্সি — কেয়রগিভরদা খঙহল্লু",careSpace:"নহাক্কী কেয়র স্পেস",whatDo:"নহাক করিগুম্বা তৌবা পাম্ব্রা?",chooseArea:"মফম অমা খল্লু। অতৈ অদু লোৎতুনা লৈগনি।",insights:"ইনসাইট",viewProgress:"ঐগী খোংচৎ য়েংবিয়ু",recentAverage:"নৌবা এভরেজ",openReminders:"রিমাইন্দরশিং হাংদোকউ",brainGarden:"ব্রেন গার্দেন",playGame:"মেমোরি গেম শানবিয়ু",chooseActivities:"এক্টিভিটি ১০দগী খল্লু",adaptiveLevels:"এদাপ্টিভ লেভেল ৫০",aiPick:"AI খল্লবা",level:"লেভেল",best:"খ্বাইদগী ফবা",pending:"লোইদ্রি",tapComplete:"লোইরবদা তেপ তৌবিয়ু",tasksCompleted:"থবক লোইরে",recentFirst:"খ্বাইদগী নৌনা লোইরবা থবক হান্না উৎলি।",showFewer:"খরা তম্না উৎলু",viewAll:"পুম্নমক য়েংবিয়ু",correct:"চুম্মি",round:"রাউন্দ",rememberItem:"পোৎ অসি নীংশিংবিয়ু",rememberOrder:"পোৎশিং অসি মথং-মনাও অসিদা নীংশিংবিয়ু",rememberCarefully:"চেকশিন্না নীংশিংবিয়ু—ৱাহং থুনা লাক্কনি।",exactQuestion:"নহাক্না করম্বা পোৎ নত্ত্রগা মথং উরম্বগে?",unscramble:"চঙশিন্নবা ৱাহৈ অসি মথং চুম্না শেম্মু",chooseWord:"মতম লোইদ্রিঙৈদা ৱাহৈ চুম্বা খল্লু।",whichWord:"ৱাহৈ চুম্বা করম্বনো?",nextRound:"মথংগী রাউন্দ",seeScore:"ঐগী স্কোর য়েংবিয়ু",sessionComplete:"নহাক্কী রাউন্দ মঙাগী মেমোরি সেসন লোইরে।",outOf100:"১০০দগী",correctAnswers:"পাউখুম চুম্বা",averageResponse:"এভরেজ মতম",difficultyLevel:"অরুবা লেভেল",nextLevel:"মথংগী লেভেল",dailyStreak:"নুমিদাংগী স্ত্রিক",saveFinish:"স্কোর সেভ তৌদুনা লোইশিনবিয়ু",continueLevel:"লেভেলদা মখা চত্থবিয়ু",matched:"চান্নরে",misses:"অশোয়বা",matchPairs:"চান্নহনবিয়ু",pairs:"পেয়র",hiddenCard:"লোৎলবা কার্দ",score:"স্কোর",highestLevel:"নহাক্না খ্বাইদগী ৱাংবা লেভেল লোইরে।",gentlePractice:"লাইবা প্রেক্তিসগীদমক অমুক শানবিয়ু।",unlockedPair:"পেয়র অমা হেন্না হাপতুনা হাংদোক্লে।",attempt:"হোৎনবা",tapStart:"মঙাদগী অহানবা হোৎনবা হৌনবা তেপ তৌবিয়ু",waitGreen:"অশংবা ওইদ্রিঙৈ ফাওবা ঙাইবিয়ু…",tapNow:"হৌজিক তেপ তৌবিয়ু!",tooSoon:"য়াম্না থুনা — ৭০০ ms পেনাল্টি",fiveComplete:"হোৎনবা মঙা লোইরে",goodTap:"ফরে। মথংগী হোৎনবগীদমক তেপ তৌবিয়ু",respondGreen:"পেনেল অশংবা ওইরবখক্তদা পাউখুম পীবিয়ু।",averageReaction:"ms এভরেজ রিএক্সন",accuracyFirst:"থুনা তৌবদগী চুম্না তৌবা হেন্না মরুওই। অমুক হোৎনবিয়ু।",whoIs:"কনানো",chooseRelationship:"নহাক্কা মখোয়গী মরী খল্লু।",recognised:"মী চুম্না শকখঙলে",question:"ৱাহং",relationshipSister:"নুপী মচা",relationshipBrother:"নুপা মচা",relationshipDaughter:"মচানুপী",relationshipFather:"মপা",relationshipMother:"মমা",relationshipFriend:"মরূপ",relationshipWife:"নুপী",relationshipHusband:"নুপা",supportiveFooter:"মতেংগী ঈপাউখক্তমক — ডোক্তরগী ৱারোল মতম পুম্নমক্তা ইল্লু।",privateDesign:"প্রাইভেসিগীদমক শেম্বা"
  },
  nag: {
    goodMorning:"Good morning",goodAfternoon:"Good afternoon",goodEvening:"Good evening",backHome:"Home te wapas jai",region:"Assam · Meghalaya · NER care",cognitiveProgress:"Monor progress",remindersPlan:"Reminder aru care plan",adaptiveGames:"Level hisab memory games",progressIntro:"Prottek game laga score, trend aru AI decision sabi.",remindersIntro:"Ahibole thaka aru complete kora kaam sabi.",gamesIntro:"Etiya laga level hisab ekta game choose koribi.",memoryPerformance:"Memory performance",buildingBaseline:"Baseline bonai ase",cognitiveLevel:"Monor level",averageScore:"Average score",steadyImproving:"Performance steady ase nohoile improve hoi ase.",lighterSession:"Aji olop easy practice korile bhal hobo.",startBaseline:"Nijor baseline banabole five-round game complete koribi.",memoriesFamily:"Moi laga memories aru family",emergency:"Emergency — caregiver ke jonabi",careSpace:"Apuni laga care space",whatDo:"Apuni ki koribo mon ase?",chooseArea:"Ekta section choose koribi. Baki sob side te thakibo.",insights:"Progress",viewProgress:"Moi laga progress sabi",recentAverage:"recent average",openReminders:"Reminder khulibi",brainGarden:"Brain garden",playGame:"Memory game khelibi",chooseActivities:"10 ta activity pora choose koribi",adaptiveLevels:"50 ta adaptive level",aiPick:"AI choice",level:"Level",best:"Best",pending:"Pending",tapComplete:"Complete hole tap koribi",tasksCompleted:"kaam complete",recentFirst:"Notun complete kora kaam age te dikhai ase.",showFewer:"Kom dikhabi",viewAll:"Sob sabi",correct:"thik",round:"Round",rememberItem:"Eitu item yaad rakhibi",rememberOrder:"Item khan ekdom eitu order te yaad rakhibi",rememberCarefully:"Bhal para yaad rakhibi—question joldi ahibo.",exactQuestion:"Apuni kun item nohoile order dikhise?",unscramble:"Eitu jana word thik order te sajabi",chooseWord:"Time khotom nohoar age thik word choose koribi.",whichWord:"Kun word thik ase?",nextRound:"Next round",seeScore:"Moi laga score sabi",sessionComplete:"Apuni laga five-round memory session complete hoise.",outOf100:"100 pora",correctAnswers:"Thik answer",averageResponse:"Average time",difficultyLevel:"Difficulty level",nextLevel:"Next level",dailyStreak:"Daily streak",saveFinish:"Score save kori finish",continueLevel:"Level te jai",matched:"match hoise",misses:"mistake",matchPairs:"Match",pairs:"pair",hiddenCard:"Lukha card",score:"Score",highestLevel:"Apuni sobse bisi level complete korise.",gentlePractice:"Easy practice nimite eitu level aru ekbar khelibi.",unlockedPair:"aru ekta pair logot unlock hoise.",attempt:"Attempt",tapStart:"5 pora attempt 1 start koribole tap koribi",waitGreen:"Green nohoa tak wait koribi…",tapNow:"ETIYA TAP KORIBI!",tooSoon:"Bisi joldi — 700 ms penalty",fiveComplete:"Five attempt complete",goodTap:"Bhal. Next attempt nimite tap koribi",respondGreen:"Panel green hole he tap koribi.",averageReaction:"ms average reaction",accuracyFirst:"Joldi pora thik answer bisi important. Aru ekbar try koribi.",whoIs:"Kun ase",chooseRelationship:"Apuni logot tai laga relation choose koribi.",recognised:"jon thik para sinise",question:"Question",relationshipSister:"Sister",relationshipBrother:"Brother",relationshipDaughter:"Daughter",relationshipFather:"Father",relationshipMother:"Mother",relationshipFriend:"Friend",relationshipWife:"Wife",relationshipHusband:"Husband",supportiveFooter:"Supportive information he — doctor laga advice hodai follow koribi.",privateDesign:"Privacy nimite bonai ase"
  }
};
const languageEssentials: Record<string, Record<string, string>> = {
  en: { secureFamily:"Secure care for every family",landingTitle:"Memory care feels lighter when you’re together.",landingSubtitle:"Neurovia connects gentle cognitive activities, daily reminders and trusted caregivers in one calm, private space.",encrypted:"Encrypted care records",controlAccess:"You control who connects",calmPath:"A calmer path forward",builtFor:"Built for patients and the people who care for them",footerDisclaimer:"Supportive information only — not a substitute for medical care.",northeast:"Made for North Eastern India" },
  hi: { secureFamily:"हर परिवार के लिए सुरक्षित देखभाल",landingTitle:"साथ होने पर स्मृति की देखभाल आसान लगती है।",landingSubtitle:"Neurovia शांत और निजी स्थान में स्मृति अभ्यास, दैनिक रिमाइंडर और भरोसेमंद देखभालकर्ताओं को जोड़ता है।",encrypted:"एन्क्रिप्टेड देखभाल रिकॉर्ड",controlAccess:"कौन जुड़ेगा, यह आप तय करते हैं",calmPath:"आगे बढ़ने का शांत रास्ता",builtFor:"मरीज़ों और उनकी देखभाल करने वालों के लिए बनाया गया",footerDisclaimer:"केवल सहायक जानकारी — चिकित्सा देखभाल का विकल्प नहीं।",northeast:"पूर्वोत्तर भारत के लिए बनाया गया",upcoming:"आने वाले",completedTab:"पूरे हुए",noUpcoming:"कोई आगामी रिमाइंडर नहीं",noCompleted:"अभी कोई पूरा रिमाइंडर नहीं" },
  as: { secureFamily:"প্ৰতিটো পৰিয়ালৰ বাবে সুৰক্ষিত যত্ন",landingTitle:"একে লগে থাকিলে স্মৃতিৰ যত্ন সহজ হয়।",landingSubtitle:"Neurovia-এ কোমল স্মৃতি অনুশীলন, দৈনিক সোঁৱৰাই দিয়া আৰু বিশ্বাসযোগ্য যত্ন লোৱা লোকক এটা শান্ত ব্যক্তিগত স্থানত সংযোগ কৰে।",encrypted:"এনক্ৰিপ্ট কৰা যত্নৰ নথি",controlAccess:"কোন সংযোগ কৰিব সেয়া আপুনি ঠিক কৰে",calmPath:"আগলৈ যোৱাৰ শান্ত পথ",builtFor:"ৰোগী আৰু যত্ন লোৱা লোকৰ বাবে নিৰ্মিত",footerDisclaimer:"কেৱল সহায়ক তথ্য — চিকিৎসাৰ বিকল্প নহয়।",northeast:"উত্তৰ-পূব ভাৰতৰ বাবে নিৰ্মিত",upcoming:"আগন্তুক",completedTab:"সম্পূৰ্ণ",noUpcoming:"কোনো আগন্তুক সোঁৱৰাই দিয়া নাই",noCompleted:"এতিয়াও কোনো সম্পূৰ্ণ সোঁৱৰাই দিয়া নাই" },
  bn: { secureFamily:"প্রতিটি পরিবারের জন্য নিরাপদ যত্ন",landingTitle:"একসঙ্গে থাকলে স্মৃতির যত্ন সহজ হয়।",landingSubtitle:"Neurovia কোমল স্মৃতি অনুশীলন, দৈনিক রিমাইন্ডার ও বিশ্বস্ত পরিচর্যাকারীদের একটি শান্ত ব্যক্তিগত স্থানে যুক্ত করে।",encrypted:"এনক্রিপ্ট করা যত্নের রেকর্ড",controlAccess:"কে যুক্ত হবে তা আপনি ঠিক করেন",calmPath:"সামনে এগোনোর শান্ত পথ",builtFor:"রোগী ও তাদের পরিচর্যাকারীদের জন্য তৈরি",footerDisclaimer:"শুধু সহায়ক তথ্য — চিকিৎসার বিকল্প নয়।",northeast:"উত্তর-পূর্ব ভারতের জন্য তৈরি",upcoming:"আসন্ন",completedTab:"সম্পন্ন",noUpcoming:"কোনো আসন্ন রিমাইন্ডার নেই",noCompleted:"এখনও কোনো সম্পন্ন রিমাইন্ডার নেই" },
  kha: { secureFamily:"Ka jingsumar kaba shngain ïa man ka ïing",landingTitle:"Ka jingsumar jingkynmaw ka kham suk haba ngi don lang.",landingSubtitle:"Neurovia ka pynïasoh ïa ki jingïalehkai jingmut, ki jingpynkynmaw bad ki nongsumar ha ka jaka kaba jai jai bad shimet.",encrypted:"Ki record sumar ba la kyrshan",controlAccess:"Phi jied mano ban pynïasoh",calmPath:"Ka lynti kaba jai jai sha khmat",builtFor:"La shna na ka bynta ki nongpang bad nongsumar",footerDisclaimer:"Jingtip jingïarap — kam bujli ïa ka jingsumar doktor.",northeast:"La shna na ka bynta North Eastern India",upcoming:"Ban wan",completedTab:"La dep",noUpcoming:"Ym don jingpynkynmaw ban wan",noCompleted:"Ym pat don jingpynkynmaw ba la dep" },
  mni: { secureFamily:"ইমুং খুদিংগীদমক শোয়দনা ঙম্লবা কেয়র",landingTitle:"লয়ননা লৈমিন্নরবদি নীংশিংবগী কেয়র লাইথোকই।",landingSubtitle:"Neurovia-না লাইবা মেমোরি এক্টিভিটি, নুমিৎসিগী রিমাইন্দর অমসুং থাজবা কেয়রগিভরশিং প্রাইভেত মফম অমদা পুনশিল্লি।",encrypted:"এনক্রিপ্ত তৌরবা কেয়র রেকোর্দ",controlAccess:"কনা লিংক তৌগদগে নহাক্না খল্লি",calmPath:"মাঙজৌননা চৎনবগী শান্ত লম্বী",builtFor:"পেসেন্ত অমসুং কেয়রগিভরশিংগীদমক শেম্বা",footerDisclaimer:"মতেংগী ঈপাউখক্তমক — মেদিকেল কেয়রগী মহুৎ শিন্দে।",northeast:"অৱাং-নোংপোক ভারতকীদমক শেম্বা",upcoming:"লাক্কদবা",completedTab:"লোইরবা",noUpcoming:"লাক্কদবা রিমাইন্দর লৈতে",noCompleted:"লোইরবা রিমাইন্দর লৈত্রি" },
  nag: { hello:"Aji ekta shanti laga din start koribi",subtitle:"Ekta ekta chutu step, apuni laga care circle logot.",today:"Aji",reminders:"Apuni laga reminder",activities:"Brain garden",add:"Reminder add koribi",done:"complete",play:"Khelibi",care:"Care overview",sessions:"Eitu hafta laga activity",comfort:"Average performance",adherence:"Reminder follow kora",connect:"Patient connect koribi",share:"Apuni laga private patient code",listen:"Hunibi",privacy:"Private care space",signin:"Secure sign in",role:"Apuni Neurovia kineka use koribo?",patient:"Moi patient ase",caregiver:"Moi caregiver ase",continue:"Agete jai",consent:"Moi bujise Neurovia supportive information diye, medical advice laga replacement nohoi.",empty:"Etiya eku schedule nai",timeline:"Notun activity",signout:"Sign out",upcoming:"Ahibole ase",completedTab:"Complete",noUpcoming:"Ahibole reminder nai",noCompleted:"Etiya complete reminder nai",secureFamily:"Prottek family nimite secure care",landingTitle:"Ekloge thakile memory care olop easy lage.",landingSubtitle:"Neurovia gentle memory activity, daily reminder aru trusted caregiver ke ekta shanti private space te connect kore.",encrypted:"Encrypted care record",controlAccess:"Kun connect koribo apuni decide kore",calmPath:"Agete jabole shanti laga rasta",builtFor:"Patient aru care kora manu nimite bonai ase",footerDisclaimer:"Supportive information he — medical care laga replacement nohoi.",northeast:"North Eastern India nimite bonai ase" }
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
  nag: {careTeam:"Care team",doctorAppointments:"Doctor aru appointment",connectDoctor:"Doctor logot connect koribi",safety:"Safety",mySafetyZone:"Moi laga safety zone",sharingActive:"Location share hoi ase",consentNeeded:"Permission lage",notActive:"Active nai",selectDoctor:"Doctor choose koribi",noDoctor:"Doctor connect nai",setSafetyZone:"Safety zone set koribi",boundaryActive:"Boundary active ase",notConfigured:"Set kora nai",careTeamIntro:"Trusted doctor, appointment aru call manage koribi.",safetyZone:"Safety zone",safetyIntro:"Permission logot boundary aru caregiver nimite clear alert.",doctorSelection:"Doctor selection",connectedDoctor:"Connected doctor",connectADoctor:"Doctor connect koribi",searchDoctors:"Doctor, specialty, city nohoile state bisaribi",connect:"Connect",myCareTeam:"Moi laga care team",scheduling:"Time set kora",newAppointment:"Notun appointment",dateTime:"Date aru time",consultationType:"Consultation type",videoCall:"Video call",voiceCall:"Voice call",inPerson:"Samna-samni",reasonBrief:"Karon (short te)",scheduleAppointment:"Appointment set koribi",consultations:"Consultation",appointments:"Appointment",noAppointments:"Appointment schedule nai.",verificationPending:"Verification baki ase",safetyBoundary:"Safety boundary",familiarSafeArea:"Jana safe area set koribi",live:"Live",notTracking:"Tracking nai",setSafeBoundary:"Safe boundary set koribi",findCentre:"Thik centre bisaribi",searchHome:"Ghor, landmark nohoile address bisaribi",search:"Bisaribi",usePatientLocation:"Patient laga location use koribi",useMyLocation:"Moi laga location use koribi",chooseAreaSize:"Area size choose koribi",zoneName:"Zone laga naam",customRadius:"Custom radius",metres:"metre",checkSave:"Check kori save koribi",saveSafetyZone:"Safety zone save koribi",locationSharing:"Location sharing",noZone:"Caregiver etiya safety zone set kora nai.",allowOnce:"Ekbar permission dibi",allowLocation:"Location allow kori start",outsideBoundary:"Boundary bahar te",insideBoundary:"Boundary bhitor te",waitingLocation:"Location wait kori ase",locationBlocked:"Location block ase",pauseDevice:"Eitu device te pause",enableTracking:"Automatic tracking on koribi",resumeTracking:"Tracking aru start koribi",withdrawConsent:"Permission hatai latest location delete koribi",boundaryAlerts:"Boundary alert",reviewed:"Sabi loise",needsAttention:"Attention lage",openMaps:"Google Maps te khulibi",markReviewed:"Reviewed mark koribi",trackingHow:"Automatic tracking kineka kaam kore"}
};
Object.entries(careSafetyCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
const careStatusCopy: Record<string, Record<string, string>> = {
  en: { appointmentMinute:"minute",statusScheduled:"Scheduled",statusCompleted:"Completed",statusCancelled:"Cancelled",homeSafetyZone:"Home safety zone" },
  hi: { appointmentMinute:"मिनट",statusScheduled:"निर्धारित",statusCompleted:"पूरा",statusCancelled:"रद्द",homeSafetyZone:"घर का सुरक्षा क्षेत्र" },
  as: { appointmentMinute:"মিনিট",statusScheduled:"নিৰ্ধাৰিত",statusCompleted:"সম্পূৰ্ণ",statusCancelled:"বাতিল",homeSafetyZone:"ঘৰৰ সুৰক্ষা অঞ্চল" },
  bn: { appointmentMinute:"মিনিট",statusScheduled:"নির্ধারিত",statusCompleted:"সম্পন্ন",statusCancelled:"বাতিল",homeSafetyZone:"বাড়ির নিরাপত্তা অঞ্চল" },
  kha: { appointmentMinute:"minit",statusScheduled:"La buh",statusCompleted:"La dep",statusCancelled:"La pynduh",homeSafetyZone:"Ka thaiñ jingshngain ïing" },
  mni: { appointmentMinute:"মিনিত",statusScheduled:"মতম লেপ্পা",statusCompleted:"লোইরে",statusCancelled:"কেনসেল তৌরে",homeSafetyZone:"য়ুমগী সেফ্তি জোন" },
  nag: { appointmentMinute:"minute",statusScheduled:"Schedule hoise",statusCompleted:"Complete",statusCancelled:"Cancel",homeSafetyZone:"Ghor laga safety zone" }
};
Object.entries(careStatusCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
const toolkitCopy: Record<string, Record<string, string>> = {
  en: {lifeStory:"Your private life story",lifeStoryIntro:"Photos, voices and family details stay linked to this patient ID.",photos:"Photos",voice:"Voice",family:"Family",myAI:"My AI",privacyTab:"Privacy",addMoment:"Add a life moment",momentHelp:"Marriage, children, celebrations, school days or any meaningful memory.",photo:"Photo",memoryTitle:"Memory title",memoryTitlePlaceholder:"Our wedding day",dateYear:"Date or year",whoHere:"Who is here?",whoHerePlaceholder:"Maya and Arun",whatHappened:"What happened?",storyPlaceholder:"Tell the story in simple words",saving:"Saving…",savePhoto:"Save photo privately",recordVoice:"Record a familiar voice",recordVoiceHelp:"Save a story, name, song, reassurance or family message.",recordingTitle:"Recording title",recordingPlaceholder:"Daughter’s welcome message",helpfulContext:"Helpful context",contextPlaceholder:"Who is speaking and what this means",stopSave:"Stop and save",startRecording:"Start voice recording",chooseAudio:"Or choose an audio file",addFamilyTree:"Add to the family tree",name:"Name",relationship:"Relationship",helpfulDetails:"Helpful details",detailsPlaceholder:"Lives in Guwahati, loves gardening",addFamily:"Add family member",familyEmpty:"Your family tree will appear here.",onlineAI:"Online AI",privateAssistant:"Private assistant",onlineHelp:"Using secure online help with your saved context.",privateHelp:"Working now with saved memories and on-device voice.",stopListening:"Stop listening",talkTo:"Talk to Neurovia",listeningNow:"I’m listening…",assistantHelp:"Speak naturally about your day, worries, family or memories. You can also type below.",yourQuestion:"Your question",questionPlaceholder:"Who is Maya? What happened at our wedding?",thinking:"Thinking…",askNeurovia:"Ask Neurovia",listenAgain:"Listen again",cognitiveScore:"Cognitive score",buildingBaselineShort:"Building baseline",adaptiveTracking:"Adaptive level {level}. Supportive pattern tracking only—not a medical diagnosis.",privacyControls:"Patient privacy controls",privacyOne:"Every request requires a valid signed-in account.",privacyTwo:"Photos and recordings are private and checked against the linked patient ID.",privacyThree:"Caregivers only see data after entering the patient’s private code.",privacyFour:"Face recognition enrollment needs the patient’s clear consent.",allowFace:"Allow encrypted face profile setup",allowFaceHelp:"Use only to recognize trusted family in this private care space. Never for surveillance.",addFace:"Add consented face photo",faceNote:"Face matching is prepared as a consent-based cloud integration. It will remain off until a verified recognition provider is connected.",savedPrivately:"Saved privately",couldNotSave:"Could not save",micNeeded:"Microphone permission is needed to record.",voiceCouldNotStart:"Voice input could not start. You can still type your question.",deleteMemory:"Delete",deleteConfirm:"Delete this memory permanently?",tapOpen:"Tap to open",noMemories:"No memories here yet. Add as many as you like."},
  hi: {lifeStory:"आपकी निजी जीवन कहानी",lifeStoryIntro:"फोटो, आवाज़ें और परिवार की जानकारी इसी मरीज़ आईडी से सुरक्षित जुड़ी रहती हैं।",photos:"फोटो",voice:"आवाज़",family:"परिवार",myAI:"मेरा AI",privacyTab:"गोपनीयता",addMoment:"जीवन का एक पल जोड़ें",momentHelp:"शादी, बच्चे, उत्सव, स्कूल के दिन या कोई भी खास याद।",photo:"फोटो",memoryTitle:"याद का शीर्षक",memoryTitlePlaceholder:"हमारी शादी का दिन",dateYear:"तारीख या वर्ष",whoHere:"यहाँ कौन है?",whoHerePlaceholder:"माया और अरुण",whatHappened:"क्या हुआ था?",storyPlaceholder:"कहानी आसान शब्दों में लिखें",saving:"सहेजा जा रहा है…",savePhoto:"फोटो निजी रूप से सहेजें",recordVoice:"पहचानी आवाज़ रिकॉर्ड करें",recordVoiceHelp:"कोई कहानी, नाम, गीत, भरोसा देने वाली बात या परिवार का संदेश सहेजें।",recordingTitle:"रिकॉर्डिंग का शीर्षक",recordingPlaceholder:"बेटी का स्वागत संदेश",helpfulContext:"सहायक जानकारी",contextPlaceholder:"कौन बोल रहा है और इसका क्या अर्थ है",stopSave:"रोकें और सहेजें",startRecording:"आवाज़ रिकॉर्ड करना शुरू करें",chooseAudio:"या ऑडियो फ़ाइल चुनें",addFamilyTree:"परिवार वृक्ष में जोड़ें",name:"नाम",relationship:"रिश्ता",helpfulDetails:"सहायक विवरण",detailsPlaceholder:"गुवाहाटी में रहती हैं, बागवानी पसंद है",addFamily:"परिवार का सदस्य जोड़ें",familyEmpty:"आपका परिवार वृक्ष यहाँ दिखाई देगा।",onlineAI:"ऑनलाइन AI",privateAssistant:"निजी सहायक",onlineHelp:"आपकी सहेजी जानकारी के साथ सुरक्षित ऑनलाइन सहायता का उपयोग हो रहा है।",privateHelp:"सहेजी यादों और डिवाइस की आवाज़ के साथ काम कर रहा है।",stopListening:"सुनना बंद करें",talkTo:"Neurovia से बात करें",listeningNow:"मैं सुन रहा हूँ…",assistantHelp:"अपने दिन, चिंता, परिवार या यादों के बारे में सहजता से बोलें। नीचे लिख भी सकते हैं।",yourQuestion:"आपका प्रश्न",questionPlaceholder:"माया कौन है? हमारी शादी में क्या हुआ था?",thinking:"सोच रहा हूँ…",askNeurovia:"Neurovia से पूछें",listenAgain:"फिर से सुनें",cognitiveScore:"संज्ञानात्मक स्कोर",buildingBaselineShort:"प्रारंभिक स्तर बन रहा है",adaptiveTracking:"अनुकूल स्तर {level}। यह केवल सहायक पैटर्न ट्रैकिंग है, चिकित्सकीय निदान नहीं।",privacyControls:"मरीज़ की गोपनीयता नियंत्रण",privacyOne:"हर अनुरोध के लिए सुरक्षित साइन-इन खाता आवश्यक है।",privacyTwo:"फोटो और रिकॉर्डिंग निजी हैं तथा जुड़ी मरीज़ आईडी से जाँची जाती हैं।",privacyThree:"देखभालकर्ता निजी मरीज़ कोड डालने के बाद ही डेटा देख सकते हैं।",privacyFour:"चेहरा पहचान प्रोफ़ाइल के लिए मरीज़ की स्पष्ट सहमति आवश्यक है।",allowFace:"एन्क्रिप्टेड चेहरा प्रोफ़ाइल की अनुमति दें",allowFaceHelp:"केवल इस निजी स्थान में भरोसेमंद परिवार को पहचानने के लिए। निगरानी के लिए कभी नहीं।",addFace:"सहमति वाली चेहरे की फोटो जोड़ें",faceNote:"चेहरा मिलान सहमति-आधारित क्लाउड सुविधा के रूप में तैयार है। सत्यापित प्रदाता जुड़ने तक यह बंद रहेगा।",savedPrivately:"निजी रूप से सहेजा गया",couldNotSave:"सहेजा नहीं जा सका",micNeeded:"रिकॉर्ड करने के लिए माइक्रोफोन की अनुमति आवश्यक है।",voiceCouldNotStart:"आवाज़ इनपुट शुरू नहीं हुआ। आप प्रश्न लिख सकते हैं।",deleteMemory:"मिटाएँ",deleteConfirm:"क्या इस याद को हमेशा के लिए मिटाना है?",tapOpen:"खोलने के लिए टैप करें",noMemories:"अभी यहाँ कोई याद नहीं है। आप जितनी चाहें जोड़ें।"},
  as: {lifeStory:"আপোনাৰ ব্যক্তিগত জীৱন কাহিনী",lifeStoryIntro:"ফটো, কণ্ঠ আৰু পৰিয়ালৰ তথ্য এই ৰোগী ID-ৰ সৈতে সুৰক্ষিত থাকে।",photos:"ফটো",voice:"কণ্ঠ",family:"পৰিয়াল",myAI:"মোৰ AI",privacyTab:"গোপনীয়তা",addMoment:"জীৱনৰ এটা মুহূৰ্ত যোগ কৰক",photo:"ফটো",memoryTitle:"স্মৃতিৰ শিৰোনাম",dateYear:"তাৰিখ বা বছৰ",whoHere:"ইয়াত কোন আছে?",whatHappened:"কি হৈছিল?",savePhoto:"ফটো গোপনে সাঁচক",recordVoice:"চিনাকি কণ্ঠ ৰেকৰ্ড কৰক",recordingTitle:"ৰেকৰ্ডিঙৰ শিৰোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"ৰখাই সাঁচক",startRecording:"কণ্ঠ ৰেকৰ্ড আৰম্ভ কৰক",chooseAudio:"বা অডিঅ’ ফাইল বাছক",addFamilyTree:"পৰিয়াল বৃক্ষত যোগ কৰক",name:"নাম",relationship:"সম্পৰ্ক",helpfulDetails:"সহায়ক বিৱৰণ",addFamily:"পৰিয়ালৰ সদস্য যোগ কৰক",familyEmpty:"আপোনাৰ পৰিয়াল বৃক্ষ ইয়াত দেখা যাব।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-ৰ সৈতে কথা পাতক",listeningNow:"মই শুনি আছোঁ…",yourQuestion:"আপোনাৰ প্ৰশ্ন",thinking:"ভাবি আছে…",askNeurovia:"Neurovia-ক সোধক",listenAgain:"পুনৰ শুনক",privacyControls:"ৰোগীৰ গোপনীয়তা নিয়ন্ত্ৰণ",deleteMemory:"মচক",deleteConfirm:"এই স্মৃতি স্থায়ীভাৱে মচিবনে?",tapOpen:"খোলিবলৈ টেপ কৰক",noMemories:"এতিয়াও কোনো স্মৃতি নাই। ইচ্ছামতে যোগ কৰক।"},
  bn: {lifeStory:"আপনার ব্যক্তিগত জীবনকথা",lifeStoryIntro:"ছবি, কণ্ঠ ও পরিবারের তথ্য এই রোগী ID-র সঙ্গে নিরাপদে যুক্ত থাকে।",photos:"ছবি",voice:"কণ্ঠ",family:"পরিবার",myAI:"আমার AI",privacyTab:"গোপনীয়তা",addMoment:"জীবনের একটি মুহূর্ত যোগ করুন",photo:"ছবি",memoryTitle:"স্মৃতির শিরোনাম",dateYear:"তারিখ বা বছর",whoHere:"এখানে কে আছেন?",whatHappened:"কী ঘটেছিল?",savePhoto:"ছবি ব্যক্তিগতভাবে সেভ করুন",recordVoice:"পরিচিত কণ্ঠ রেকর্ড করুন",recordingTitle:"রেকর্ডিংয়ের শিরোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"থামিয়ে সেভ করুন",startRecording:"কণ্ঠ রেকর্ড শুরু করুন",chooseAudio:"অথবা অডিও ফাইল বাছুন",addFamilyTree:"পরিবারের গাছে যোগ করুন",name:"নাম",relationship:"সম্পর্ক",helpfulDetails:"সহায়ক বিবরণ",addFamily:"পরিবারের সদস্য যোগ করুন",familyEmpty:"আপনার পরিবার এখানে দেখা যাবে।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-র সঙ্গে কথা বলুন",listeningNow:"আমি শুনছি…",yourQuestion:"আপনার প্রশ্ন",thinking:"ভাবছি…",askNeurovia:"Neurovia-কে জিজ্ঞাসা করুন",listenAgain:"আবার শুনুন",privacyControls:"রোগীর গোপনীয়তা নিয়ন্ত্রণ",deleteMemory:"মুছুন",deleteConfirm:"এই স্মৃতি স্থায়ীভাবে মুছবেন?",tapOpen:"খুলতে ট্যাপ করুন",noMemories:"এখনও কোনো স্মৃতি নেই। ইচ্ছেমতো যোগ করুন।"},
  kha: {lifeStory:"Ka jingïathuhkhana shimet jong phi",lifeStoryIntro:"Ki dur, ki sur bad ka jingtip ïing ki neh bad kane ka patient ID.",photos:"Ki dur",voice:"Sur",family:"Ka ïing",myAI:"AI jong nga",privacyTab:"Privacy",addMoment:"Pynrung kawei ka jingkynmaw",photo:"Dur",memoryTitle:"Kyrteng jingkynmaw",dateYear:"Tarik ne snem",whoHere:"Mano ba don hangne?",whatHappened:"Kaei kaba jia?",savePhoto:"Save dur shimet",recordVoice:"Record ïa ka sur ba ju tip",recordingTitle:"Kyrteng recording",helpfulContext:"Jingtip jingïarap",stopSave:"Pynsangeh bad save",startRecording:"Sdang voice recording",chooseAudio:"Ne jied audio file",addFamilyTree:"Pynrung ha family tree",name:"Kyrteng",relationship:"Jingïadei",helpfulDetails:"Ki detail jingïarap",addFamily:"Pynrung family member",familyEmpty:"Ka family tree kan paw hangne.",privateAssistant:"Private assistant",talkTo:"Kren bad Neurovia",listeningNow:"Nga dang sngap…",yourQuestion:"Ka jingkylli jong phi",thinking:"Dang pyrkhat…",askNeurovia:"Kylli Neurovia",listenAgain:"Sngap biang",privacyControls:"Patient privacy controls",deleteMemory:"Delete",deleteConfirm:"Delete ïa kane ka memory junom?",tapOpen:"Tap ban plie",noMemories:"Ym pat don memory hangne. Pynrung katba phi kwah."},
  mni: {lifeStory:"নহাক্কী প্রাইভেত পুন্সি ৱারী",lifeStoryIntro:"ফোতো, খোনজেল অমসুং ইমুংগী ঈপাউ পেসেন্ত ID অসিগা লোয়ননা সেফ ওইনা লৈ।",photos:"ফোতো",voice:"খোনজেল",family:"ইমুং",myAI:"ঐগী AI",privacyTab:"প্রাইভেসি",addMoment:"পুন্সিগী নীংশিংবা অমা হাপচিল্লু",photo:"ফোতো",memoryTitle:"নীংশিংবগী মমিং",dateYear:"তারিখ নত্রগা চহী",whoHere:"মফম অসিদা কনা লৈ?",whatHappened:"করি থোকখিবগে?",savePhoto:"ফোতো প্রাইভেত ওইনা সেভ তৌরো",recordVoice:"শকখঙবা খোনজেল রেকোর্দ তৌরো",recordingTitle:"রেকোর্দিংগী মমিং",helpfulContext:"মতেং ঈপাউ",stopSave:"লেপ্পা অমসুং সেভ",startRecording:"ভোইস রেকোর্দিং হৌরো",chooseAudio:"নত্রগা অদিও ফাইল খল্লু",addFamilyTree:"ইমুংগী ত্রীদা হাপচিল্লু",name:"মমিং",relationship:"মরী",helpfulDetails:"মতেং ঈপাউ",addFamily:"ইমুং মী হাপচিল্লু",familyEmpty:"নহাক্কী ইমুং ত্রী মফম অসিদা উগনি।",privateAssistant:"প্রাইভেত এসিস্তেন্ত",talkTo:"Neurovia-গা ৱারী শান্নৌ",listeningNow:"ঐ তারি…",yourQuestion:"নহাক্কী ৱাহং",thinking:"খল্লি…",askNeurovia:"Neurovia-দা হংউ",listenAgain:"অমুক তারো",privacyControls:"পেসেন্ত প্রাইভেসি কন্ত্রোল",deleteMemory:"মুথৎউ",deleteConfirm:"নীংশিংবা অসি মতম চুপ্পগীদমক মুথৎকদ্রা?",tapOpen:"হাংনবা তেপ তৌরো",noMemories:"হৌজিক ফাওবা নীংশিংবা লৈতে। পাম্বা মখৈ হাপচিল্লু।"},
  nag: {lifeStory:"Apuni laga private life story",lifeStoryIntro:"Photo, voice aru family details eitu patient ID logot safe thake.",photos:"Photo",voice:"Voice",family:"Family",myAI:"Moi laga AI",privacyTab:"Privacy",addMoment:"Life laga moment add koribi",photo:"Photo",memoryTitle:"Memory title",dateYear:"Date nohoile year",whoHere:"Yate kun ase?",whatHappened:"Ki hoise?",savePhoto:"Photo privately save koribi",recordVoice:"Jana voice record koribi",recordingTitle:"Recording title",helpfulContext:"Helpful context",stopSave:"Stop kori save",startRecording:"Voice recording start",chooseAudio:"Nohoile audio file choose koribi",addFamilyTree:"Family tree te add koribi",name:"Naam",relationship:"Relation",helpfulDetails:"Helpful detail",addFamily:"Family member add koribi",familyEmpty:"Apuni laga family tree yate dikhabo.",privateAssistant:"Private assistant",talkTo:"Neurovia logot kotha koribi",listeningNow:"Moi huni ase…",yourQuestion:"Apuni laga question",thinking:"Bhabi ase…",askNeurovia:"Neurovia ke hudibi",listenAgain:"Aru ekbar hunibi",privacyControls:"Patient privacy control",deleteMemory:"Delete",deleteConfirm:"Eitu memory permanently delete koribo?",tapOpen:"Khulibole tap koribi",noMemories:"Etiya memory nai. Jitna mon jai add koribi."}
};
Object.entries(toolkitCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
Object.entries(languageEssentials).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
Object.entries(interfaceCopy).forEach(([language, values]) => {
  copy[language] = { ...(copy.en || {}), ...(copy[language] || {}), ...values };
});
const languages = [
  { id: "en", name: "English" },
  { id: "hi", name: "हिन्दी" },
  { id: "as", name: "অসমীয়া" },
  { id: "bn", name: "বাংলা" },
  { id: "kha", name: "Khasi" },
  { id: "mni", name: "মৈতৈলোন্" },
  { id: "nag", name: "Nagamese" },
];
const activities = [
  { name: "Family Recognition", desc: "Recognise familiar family members", icon: "👨‍👩‍👧‍👦", tone: "mint" },
  {
    name: "Mahjong Memories",
    desc: "Match familiar Mahjong tiles",
    icon: "🀄",
    tone: "mint",
  },
  {
    name: "My Day",
    desc: "Put a daily routine in order",
    icon: "☀️",
    tone: "rose",
  },
  {
    name: "Colour Garden",
    desc: "Complete a familiar pattern",
    icon: "🌺",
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

export default function NeuroviaApp({
  protectedMode = false,
}: {
  protectedMode?: boolean;
}) {
  const [accessToken, setAccessToken] = useState(""),
    [authReady, setAuthReady] = useState(false);
  const [state, setState] = useState<State | null>(null),
    [loading, setLoading] = useState(protectedMode),
    [error, setError] = useState("");
  const loadingRef = useRef(false);
  const inFlightPostsRef = useRef(new Map<string, Promise<Record<string, unknown>>>());
  const [language, setLanguage] = useState("en"),
    [setup, setSetup] = useState(false),
    [role, setRole] = useState<"patient" | "caregiver" | "doctor">("patient"),
    [consent, setConsent] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false),
    [linkOpen, setLinkOpen] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [game, setGame] = useState<string | null>(null),
    [toolkitOpen, setToolkitOpen] = useState(false),
    [toolkitTab, setToolkitTab] = useState<CareToolkitTab>("memories");
  const [dashboardView, setDashboardView] = useState<DashboardView>("overview");
  const [pendingReminderIds, setPendingReminderIds] = useState<Set<number>>(() => new Set());
  const [emergencySending, setEmergencySending] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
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
      if (!activeToken)
        throw new Error("Please sign in again to open your care space.");
      let r = await fetch("/api/state", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (r.status === 401) {
        const { data, error: refreshError } =
          await supabase.auth.refreshSession();
        if (refreshError || !data.session)
          throw new Error("Your session expired. Please sign in again.");
        activeToken = data.session.access_token;
        setAccessToken(activeToken);
        r = await fetch("/api/state", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
      if (!r.ok)
        throw new Error(
          r.status === 401
            ? "Your session expired. Please sign in again."
            : "Your care space could not be loaded.",
        );
      const data = await r.json();
      setState(data);
      setLanguage(data.profile.preferred_language || "en");
      const doctorPortal = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("portal") === "doctor";
      setRole(!data.profile.consent_accepted && doctorPortal ? "doctor" : data.profile.role);
      setSetup(!data.profile.consent_accepted);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!protectedMode) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data.session;
      if (session) {
        setAccessToken(session.access_token);
        if (protectedMode) load(session.access_token);
      } else if (protectedMode) {
        window.location.replace("/auth");
      }
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) setAccessToken(session.access_token);
      else if (protectedMode) window.location.replace("/auth");
    });
    return () => {
      active = false;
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
      if (!r.ok) throw new Error(data.error || "Could not save");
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
  const languageLocales: Record<string, string> = { en: "en-IN", hi: "hi-IN", as: "as-IN", bn: "bn-IN", kha: "en-IN", mni: "mni-IN", nag: "en-IN" };
  const date = new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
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
      locale: languageLocales[language] || "en-IN",
      rate: 0.9,
    });
  };

  if (!protectedMode)
    return <Landing t={t} language={language} setLanguage={setLanguage} />;
  if (!authReady)
    return (
      <div className="loading">
        <div className="pulse-logo">
          <Brain />
        </div>
        <p>Opening Neurovia…</p>
      </div>
    );
  if (loading && !state)
    return (
      <div className="loading">
        <div className="pulse-logo">
          <Brain />
        </div>
        <p>Opening your private care space…</p>
      </div>
    );
  if (error && !state)
    return (
      <div className="loading">
        <ShieldCheck />
        <h1>We couldn’t open Neurovia</h1>
        <p>{error}</p>
        <button className="primary" onClick={() => load()}>
          Try again
        </button>
        <button
          className="text-link"
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.replace("/auth");
          }}
        >
          Sign in again
        </button>
      </div>
    );
  if (!state) return null;
  const isCaregiver = state.profile.role === "caregiver",
    isDoctor = state.profile.role === "doctor",
    patientName =
      state.patient?.display_name?.split(" ")[0] || "your loved one";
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
        setError("The reminder could not be saved. Please try again.");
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
    setSosModalOpen(true);
  };
  const voicePageSummary = dashboardView === "progress"
    ? `Cognitive progress. Current score ${state.cognitive.score} out of 100. Cognitive level ${state.cognitive.level} of 50. ${state.cognitive.rating || "Performance is being tracked"}. Recent model decisions and progress history are available on this page.`
    : dashboardView === "reminders"
      ? `Reminders. ${state.reminders.filter((item) => !item.completed).length} upcoming and ${completed} completed reminders. You can say add reminder.`
      : dashboardView === "games"
        ? `Cognitive games. ${Object.keys(state.gameLevels || {}).length || 10} activities track adaptive difficulty. ${state.ai?.recommendation?.activity ? `The recommended game is ${state.ai.recommendation.activity}.` : "Choose an available game."}`
        : dashboardView === "care-team"
          ? "Doctor and appointments. Review the connected doctor, upcoming appointments, and available call options."
          : dashboardView === "safety"
            ? `Safety zone. ${state.safetyZone?.enabled ? `The ${state.safetyZone.label} boundary is active.` : "No active safety boundary is configured."}`
            : `Neurovia home. Hello ${state.profile.display_name.split(" ")[0]}. Current cognitive score ${state.cognitive.score} out of 100 and level ${state.cognitive.level} of 50. You can open progress, reminders, games, memories, care team, or safety.`;
  const voiceResultsSummary = `Your current cognitive score is ${state.cognitive.score} out of 100, at level ${state.cognitive.level} of 50. ${state.cognitive.rating ? `Performance is ${state.cognitive.rating}.` : "A baseline is being built."} ${state.cognitive.trend > 0 ? `The recent trend improved by ${state.cognitive.trend} points.` : state.cognitive.trend < 0 ? `The recent trend decreased by ${Math.abs(state.cognitive.trend)} points. A gentler session may help.` : "The recent trend is steady."} This is supportive tracking and not a medical diagnosis.`;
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
    if (!response.ok || !data.answer) throw new Error(data.error || "Assistant unavailable");
    return { message: data.answer };
  };
  const voiceActions: VoiceActionMap = {
    GO_HOME: goToView("overview", "Opening home."),
    OPEN_DASHBOARD: goToView("overview", "Opening dashboard."),
    GO_BACK: () => {
      if (profileOpen) setProfileOpen(false);
      else if (toolkitOpen) setToolkitOpen(false);
      else if (reminderOpen) setReminderOpen(false);
      else if (game) setGame(null);
      else if (dashboardView !== "overview") setDashboardView("overview");
      else window.history.back();
      return { message: "Going back." };
    },
    OPEN_ANALYSIS: goToView("progress", "Opening cognitive analysis."),
    OPEN_RESULTS: goToView("progress", "Opening your results."),
    SHOW_RESULTS: goToView("progress", "Showing your current results."),
    SHOW_PREVIOUS_RESULTS: goToView("progress", "Showing previous analysis and model decisions."),
    OPEN_PROFILE: () => { setProfileOpen(true); return { message: isDoctor ? "Opening doctor profile." : "Opening patient information." }; },
    OPEN_REMINDERS: goToView("reminders", "Opening reminders."),
    OPEN_GAMES: goToView("games", "Opening cognitive games."),
    OPEN_CARE_TEAM: goToView("care-team", "Opening doctors and appointments."),
    OPEN_SAFETY: goToView("safety", "Opening the safety zone."),
    LOGOUT: async () => { await supabase.auth.signOut(); window.location.replace("/"); return { message: "Signing out." }; },
    ...(isDoctor ? {} : {
      ADD_REMINDER: () => { setReminderOpen(true); return { message: "Opening the add reminder form." }; },
    }),
    ...(!isDoctor && !isCaregiver ? {
      OPEN_MEMORIES: openToolkit("memories", "Opening your photos and memories."),
      OPEN_VOICE_MEMORIES: openToolkit("voice", "Opening your voice recordings."),
      OPEN_FAMILY: openToolkit("family", "Opening your family tree."),
      OPEN_PERSONAL_ASSISTANT: openToolkit("assistant", "Opening your personal assistant."),
      OPEN_MEMORY_PRIVACY: openToolkit("privacy", "Opening memory privacy controls."),
      UPLOAD_FILE: openToolkit("memories", "Opening private memories. Choose a photo to upload."),
      SEND_EMERGENCY: () => { setSosModalOpen(true); return { message: "Opening Emergency SOS screen now." }; },
      START_ANALYSIS: () => { setDashboardView("games"); return { message: "Neurovia updates cognitive analysis after a game. Opening games so you can begin an assessment." }; },
      ...(state.ai?.recommendation?.activity ? {
        START_RECOMMENDED_GAME: () => { setGame(state.ai!.recommendation.activity); return { message: `Starting ${state.ai!.recommendation.activity}.` }; },
      } : {}),
    } : {}),
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-menu">
          <button
            className="menu-button"
            onClick={() => setProfileOpen(true)}
            aria-label={isDoctor ? "Open doctor profile" : "Open patient information"}
            aria-expanded={profileOpen}
          >
            <Menu />
          </button>
          <Brand />
        </div>
        <div className="top-actions">
          <span className="secure">
            <ShieldCheck /> {t.privacy}
          </span>
          <label className="language">
            <Languages />
            <select
              aria-label="Language"
              value={language}
              onChange={async (e) => {
                const v = e.target.value;
                setLanguage(v);
                await post({
                  action: "profile",
                  role: state.profile.role,
                  language: v,
                  consent: true,
                });
              }}
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button className="icon-text" onClick={speak} aria-label="Read a summary of the current page">
            <Volume2 /> <span>{t.listen}</span>
          </button>
          <button
            className="avatar"
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.replace("/");
            }}
            aria-label={t.signout}
          >
            <LogOut />
          </button>
        </div>
      </header>
      <main className={`main-wrap ${dashboardView === "overview" && !isDoctor ? `overview-composition ${isCaregiver ? "caregiver-overview" : "patient-overview"}` : ""}`}>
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
                    : isCaregiver
                ? `Here is a calm view of ${patientName}’s week.`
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
          <DoctorDashboard state={state} t={t} save={post} reload={() => load()} />
        ) : isCaregiver ? (
          <Caregiver
            state={state}
            t={t}
            avg={avg}
            adherence={adherence}
            setLinkOpen={setLinkOpen}
            setReminderOpen={setReminderOpen}
            notifications={state.notifications || []}
            view={dashboardView}
            setView={setDashboardView}
            save={post}
            reload={() => load()}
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
        save={async (details) => { await post({ action: "doctor-profile:update", ...details }); await load(); }}
      /> : <PatientProfileSheet
        open={profileOpen}
        setOpen={setProfileOpen}
        patientName={state.patient?.display_name || state.profile.display_name}
        role={state.profile.role as "patient" | "caregiver"}
        preferredLanguage={state.patient?.preferred_language || state.profile.preferred_language}
        consentAccepted={Boolean(state.patient?.consent_accepted ?? state.profile.consent_accepted)}
        details={state.patientDetails}
        token={accessToken}
        connected={Boolean(state.patient)}
        save={async (details) => {
          await post({ action: "patient-details:update", details });
          await load();
        }}
        reload={() => load()}
      />}
      <SosEmergencyModal
        open={sosModalOpen}
        setOpen={setSosModalOpen}
        patientName={state.profile.display_name}
        onSosDispatched={() => {
          void load();
        }}
        post={post}
      />
      <ReminderDialog
        open={reminderOpen}
        setOpen={setReminderOpen}
        save={async (form) => {
          await post({ action: "reminder:add", ...form });
          setReminderOpen(false);
          await load();
        }}
      />
      <LinkDialog
        open={linkOpen}
        setOpen={setLinkOpen}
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
            save={async (score, duration) => {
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
              setError("Your score could not be saved. Please try again.");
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
      />
      <VoiceAssistant
        context={{
          view: dashboardView,
          role: state.profile.role,
          language,
          locale: languageLocales[language] || "en-IN",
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
    </div>
  );
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Brain />
      </span>
      <span>
        <b>Neurovia</b>
        <small>Cognitive care, together</small>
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
  return (
    <main className="landing">
      <nav>
        <Brand />
        <label className="language">
          <Languages />
          <select
            aria-label="Language"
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
      </nav>
      <section className="landing-grid">
        <div className="hero-copy">
          <span className="privacy-pill">
            <ShieldCheck /> {t.secureFamily}
          </span>
          <h1>{t.landingTitle}</h1>
          <p>{t.landingSubtitle}</p>
          <a className="primary sign-in" href="/auth">
            {t.signin}
            <ChevronRight />
          </a>
          <a className="doctor-entry" href="/auth?portal=doctor"><Stethoscope /> Doctor portal</a>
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
      <footer>
        <span>Neurovia</span>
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
}) {
  const [reminderView, setReminderView] = useState<"upcoming" | "completed">("upcoming");
  const [showAllCompleted, setShowAllCompleted] = useState(false);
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
              {new Intl.DateTimeFormat(undefined, {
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
  return (
    <>
      {view === "overview" && (
      <>
      <section className="cognitive-banner">
        <div className="score-orb">
          <Brain />
          <strong>{state.cognitive.score || "—"}</strong>
        </div>
        <div>
          <p className="eyebrow">{t.memoryPerformance}</p>
          <h2>
            {state.cognitive.rating || t.buildingBaseline} · {t.cognitiveLevel}{" "}
            {state.cognitive.level} of 50
          </h2>
          <p>
            {state.cognitive.score
              ? `${t.averageScore} ${state.cognitive.score}/100. ${state.cognitive.trend >= 0 ? t.steadyImproving : t.lighterSession}`
              : t.startBaseline}
          </p>
        </div>
        <button className="primary big-action" onClick={openToolkit}>
          <Images /> {t.memoriesFamily}
        </button>
        <button className="emergency-button" disabled={emergencySending} aria-busy={emergencySending} onClick={sendEmergency}>🚨 {emergencySending ? "Sending alert…" : t.emergency}</button>
      </section>
      <nav className="care-signal-strip" aria-label="Care space highlights">
        <button onClick={() => setView("reminders")}>
          <span>01 · {t.today}</span>
          <strong>{upcomingReminders.length} {t.upcoming}</strong>
        </button>
        <button onClick={() => setView("games")}>
          <span>02 · {t.aiPick}</span>
          <strong>{state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}</strong>
        </button>
        <button onClick={() => setView("care-team")}>
          <span>03 · {t.careTeam}</span>
          <strong>{state.doctorLink?.display_name || t.connectDoctor}</strong>
        </button>
      </nav>
      <section className="home-launches" aria-labelledby="home-launches-title">
        <div className="home-launches-head">
          <div><p className="eyebrow">{t.careSpace}</p><h2 id="home-launches-title">{t.whatDo}</h2></div>
          <p>{t.chooseArea}</p>
        </div>
        <div className="launch-grid">
          <button className="launch-card progress" data-index="01" onClick={() => setView("progress")}>
            <span className="launch-icon"><BarChart3 /></span>
            <span><small>{t.insights}</small><b>{t.viewProgress}</b><em>{state.cognitive.score || "—"}/100 {t.recentAverage}</em></span>
            <ChevronRight />
          </button>
          <button className="launch-card reminders" data-index="02" onClick={() => setView("reminders")}>
            <span className="launch-icon"><ClipboardCheck /></span>
            <span><small>{t.today}</small><b>{t.openReminders}</b><em>{upcomingReminders.length} {t.upcoming} · {completedReminders.length} {t.completedTab}</em></span>
            <ChevronRight />
          </button>
          <button className="launch-card games" data-index="03" onClick={() => setView("games")}>
            <span className="launch-icon"><Gamepad2 /></span>
            <span><small>{t.brainGarden}</small><b>{t.playGame}</b><em>{state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}</em></span>
            <ChevronRight />
          </button>
          <button className="launch-card care-team" data-index="04" onClick={() => setView("care-team")}>
            <span className="launch-icon"><Stethoscope /></span>
            <span><small>{t.careTeam}</small><b>{t.doctorAppointments}</b><em>{state.doctorLink?.display_name || t.connectDoctor}</em></span>
            <ChevronRight />
          </button>
          <button className="launch-card safety" data-index="05" onClick={() => setView("safety")}>
            <span className="launch-icon"><MapPin /></span>
            <span><small>{t.safety}</small><b>{t.mySafetyZone}</b><em>{state.safetyZone?.enabled ? (state.safetyZone.patient_consent_at ? t.sharingActive : t.consentNeeded) : t.notActive}</em></span>
            <ChevronRight />
          </button>
          <button className="launch-card sos-card" data-index="06" onClick={sendEmergency}>
            <span className="launch-icon">🚨</span>
            <span><small>1-Click SOS</small><b>{t.emergency}</b><em>Direct WhatsApp alert to caretaker with live GPS</em></span>
            <ChevronRight />
          </button>
        </div>
      </section>
      </>
      )}
      {view === "progress" && <>
      <ClinicalRiskDashboard
        report={state.clinicalRisk}
        weeklyReport={state.clinicalRiskWeekly}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        onPlay={(activity) => setGame(activity)}
      />
      <ModelDecisionTimeline decisions={state.aiDecisions || []} />
      </>}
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
          <div className="reminder-switch" role="tablist" aria-label="Reminder lists">
              <button role="tab" aria-selected={reminderView === "upcoming"} className={reminderView === "upcoming" ? "active" : ""} onClick={() => setReminderView("upcoming")}>
                {t.upcoming || "Upcoming"} <span>{upcomingReminders.length}</span>
              </button>
              <button role="tab" aria-selected={reminderView === "completed"} className={reminderView === "completed" ? "active" : ""} onClick={() => setReminderView("completed")}>
                {t.completedTab || "Completed"} <span>{completedReminders.length}</span>
              </button>
          </div>
          <div className="reminder-content" role="tabpanel">
            {reminderView === "upcoming" ? (
              reminderList(upcomingReminders, t.noUpcoming || "No upcoming reminders", true)
            ) : (
              <>
                <div className="completed-summary"><Check /><div><b>{completedReminders.length} {t.tasksCompleted}</b><span>{t.recentFirst}</span></div></div>
                <div className="completed-reminder-list">
                  {reminderList(showAllCompleted ? completedReminders : completedReminders.slice(0, 4), t.noCompleted || "No completed reminders yet")}
                </div>
                {completedReminders.length > 4 && <button className="completed-toggle" onClick={() => setShowAllCompleted((value) => !value)}>{showAllCompleted ? t.showFewer : `${t.viewAll} ${completedReminders.length}`}</button>}
              </>
            )}
          </div>
          <div className="goal">
            <span>{completed} of {state.reminders.length} {t.done}</span>
            <Progress
              value={state.reminders.length ? (completed / state.reminders.length) * 100 : 0}
              aria-label="Reminder completion"
            />
          </div>
        </div>
        <aside className="code-card">
          <ShieldCheck />
          <p>{t.share}</p>
          <strong>{state.profile.patient_code}</strong>
          <small>Share only with a caregiver you trust.</small>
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
          return <article className={`activity-card ${a.tone} ${recommended ? "recommended-game" : ""}`} key={a.name}>
            <span className="activity-icon">{a.icon}</span>
            <div>
              {recommended && <span className="ai-pick"><Sparkles /> {t.aiPick}</span>}
              <h3>{translated.name}</h3>
              <p>{translated.desc}</p>
              <span className="level">
                {t.level} {gameLevel}/50 · {t.best} {progress?.bestScore || 0}/100
              </span>
            </div>
            <button
              aria-label={`${t.play} ${a.name}`}
              onClick={() => setGame(a.name)}
            >
              {t.play}
              <ChevronRight />
            </button>
            <Progress
              value={progress?.bestScore || 0}
              aria-label={`${a.name} best score`}
            />
          </article>;
        })}
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="patient" t={t} save={save} reload={reload} />}
      {view === "safety" && <SafetyZonePanel state={state} role="patient" t={t} save={save} reload={reload} />}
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
}) {
  if (!state.patient)
    return (
      <div className="connect-empty">
        <div className="link-visual">
          <Link2 />
        </div>
        <h2>{t.connect}</h2>
        <p>
          Ask the patient for their private Neurovia code. You can disconnect at
          any time.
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
      {(view === "overview" || view === "games") && <>
      {notifications.length > 0 && <section className="alert-feed"><h2>Care notifications</h2>{notifications.map((n) => <div className="alert-item" key={n.id}><b>{n.kind === "emergency" ? "🚨 Emergency alert" : n.kind}</b><span>{n.message}</span><small>{new Date(n.created_at).toLocaleString()}</small></div>)}</section>}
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
          <Progress value={avg} aria-label="Average comfort" />
        </article>
        <article>
          <span>
            <Check /> {t.adherence}
          </span>
          <strong>{adherence}%</strong>
          <Progress value={adherence} aria-label="Reminder adherence" />
        </article>
      </div>
      <section className="home-launches caregiver-launches" aria-labelledby="caregiver-launches-title">
        <div className="home-launches-head"><div><p className="eyebrow">Care overview</p><h2 id="caregiver-launches-title">Choose an area to review</h2></div><p>Open one focused view at a time.</p></div>
        <div className="launch-grid">
          <button className="launch-card progress" data-index="01" onClick={() => setView("progress")}><span className="launch-icon"><BarChart3 /></span><span><small>Patient insights</small><b>Review progress</b><em>{avg || "—"}/100 recent average</em></span><ChevronRight /></button>
          <button className="launch-card reminders" data-index="02" onClick={() => setView("reminders")}><span className="launch-icon"><ClipboardCheck /></span><span><small>Care plan</small><b>Review reminders</b><em>{state.reminders.filter((item) => !item.completed).length} upcoming tasks</em></span><ChevronRight /></button>
          <button className="launch-card care-team" data-index="03" onClick={() => setView("care-team")}><span className="launch-icon"><Stethoscope /></span><span><small>{t.careTeam}</small><b>{t.selectDoctor}</b><em>{state.doctorLink?.display_name || t.noDoctor}</em></span><ChevronRight /></button>
          <button className="launch-card safety" data-index="04" onClick={() => setView("safety")}><span className="launch-icon"><MapPin /></span><span><small>{t.safety}</small><b>{t.setSafetyZone}</b><em>{state.safetyZone?.enabled ? t.boundaryActive : t.notConfigured}</em></span><ChevronRight /></button>
        </div>
      </section>
      </>}
      {view === "progress" && <>
      <ClinicalRiskDashboard
        report={state.clinicalRisk}
        weeklyReport={state.clinicalRiskWeekly}
        patientName={state.patient?.display_name?.split(" ")[0]}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        patientName={state.patient ? state.patient.display_name.split(" ")[0] : undefined}
      />
      <ModelDecisionTimeline
        decisions={state.aiDecisions || []}
        patientName={state.patient.display_name.split(" ")[0]}
      />
      </>}
      {view === "reminders" && <>
      <section className="section-head">
        <div>
          <p className="eyebrow">Care plan</p>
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
                  <small>{new Date(r.due_at).toLocaleString()}</small>
                </div>
                <span>{r.completed ? t.done : "Pending"}</span>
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
                  <b>{s.activity}</b>
                  <small>{new Date(s.completed_at).toLocaleDateString()}</small>
                </div>
                <span>Level {s.level}</span>
              </div>
            ))
          ) : (
            <p>No completed activities yet.</p>
          )}
        </div>
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="caregiver" t={t} save={save} reload={reload} />}
      {view === "safety" && <SafetyZonePanel state={state} role="caregiver" t={t} save={save} reload={reload} />}
    </>
  );
}

function DoctorDashboard({ state, t, save, reload }: { state: State; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void> }) {
  const profile = state.doctorProfile;
  return <>
    <section className="doctor-hero">
      <div className="doctor-mark"><Stethoscope /></div>
      <div><p className="eyebrow">Clinical workspace</p><h2>{profile?.specialty || "Complete your doctor profile"}</h2><p>{profile?.clinic_name || "Add your registration and practice details before connecting patients."}</p></div>
      {profile?.doctor_code && <div className="doctor-code"><small>Doctor connection code</small><strong>{profile.doctor_code}</strong><span>Share only with a patient’s caregiver</span></div>}
    </section>
    <section className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? "Identity verified" : "Verification pending"}</b><p>Registration and HPR details must be verified before this profile should be treated as a verified medical professional.</p></div></section>
    <CareTeamPanel state={state} role="doctor" t={t} save={save} reload={reload} />
  </>;
}

function appointmentCallUrl(item: Appointment) {
  const voiceConfig = item.mode === "voice" ? "#config.startWithVideoMuted=true" : "";
  return `https://meet.jit.si/${encodeURIComponent(item.meeting_room)}${voiceConfig}`;
}

function CareTeamPanel({ state, role, t, save, reload }: { state: State; role: "patient" | "caregiver" | "doctor"; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void> }) {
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
        <div className="doctor-directory">{matchingDoctors.slice(0, 8).map((item) => <article key={item.doctor_email}><DoctorSummary doctor={item} name={item.display_name} t={t} /><button className="secondary" disabled={busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { await save({ action: "doctor:connect", code: item.doctor_code }); setNotice(`${t.connectedDoctor}: Dr. ${item.display_name}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not connect doctor"); } finally { setBusy(false); } }}>{busy ? "Connecting…" : t.selectDoctor}</button></article>)}</div>
        <p className="or-divider"><span>{t.orPrivateCode}</span></p>
        <div className="inline-form"><input value={doctorCode} disabled={busy} onChange={(event) => setDoctorCode(event.target.value.toUpperCase())} placeholder="DR-XXXXXX" aria-label={t.orPrivateCode} /><button className="primary" disabled={!doctorCode || busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { const result = await save({ action: "doctor:connect", code: doctorCode }); setNotice(`${t.connectedDoctor}: ${String(result.doctorName || "doctor")}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not connect doctor"); } finally { setBusy(false); } }}>{busy ? "Connecting…" : t.connect}</button></div>
      </>}
    </section>}
    {role === "patient" && <section className="care-card">
      <div className="care-card-title"><Stethoscope /><div><p className="eyebrow">{t.myCareTeam}</p><h2>{state.doctorLink?.display_name || t.noDoctor}</h2></div></div>
      {state.doctorLink ? <DoctorSummary doctor={state.doctorLink} name={state.doctorLink.display_name} t={t} /> : <p>{t.caregiverConnectHelp}</p>}
    </section>}
    {role === "doctor" && <section className="care-card">
      <div className="care-card-title"><Users /><div><p className="eyebrow">Patient group</p><h2>{state.doctorPatients?.length || 0} connected patients</h2></div></div>
      <div className="patient-roster">{state.doctorPatients?.length ? state.doctorPatients.map((patient) => <button key={patient.patient_email} className={patientEmail === patient.patient_email ? "active" : ""} onClick={() => setPatientEmail(patient.patient_email)}><CircleUserRound /><span><b>{patient.display_name}</b><small>{patient.patient_code}</small></span><ChevronRight /></button>) : <p>No patients are connected yet. Share your doctor code with a caregiver.</p>}</div>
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
        <div><b>{item.patient_name || item.doctor_name || state.doctorLink?.display_name || t.careAppointment}</b><time>{new Date(item.starts_at).toLocaleString()}</time><small>{item.reason || `${item.duration_minutes} ${t.appointmentMinute} · ${item.mode === "voice" ? t.voiceCall : item.mode === "video" ? t.videoCall : t.inPerson}`}</small></div>
        <span className={`status-chip ${item.status}`}>{item.status === "scheduled" ? t.statusScheduled : item.status === "completed" ? t.statusCompleted : item.status === "cancelled" ? t.statusCancelled : item.status}</span>
        {item.status === "scheduled" && item.mode !== "in-person" && <a className="call-button" href={appointmentCallUrl(item)} target="_blank" rel="noreferrer">{t.join} {item.mode === "voice" ? t.voiceCall : t.videoCall}<ChevronRight /></a>}
      </article>) : <div className="empty compact"><CalendarDays /><p>{t.noAppointments}</p></div>}</div>
      <p className="call-privacy"><ShieldCheck /> Calls open in Jitsi Meet. Do not put patient names or medical details in meeting-room titles. A production clinical service should use a self-hosted or audited telehealth deployment.</p>
    </section>
    {role === "doctor" && patientEmail && (
      <section className="care-card doctor-clinical-review-card wide-card">
        <div className="care-card-title">
          <Brain />
          <div>
            <p className="eyebrow">Clinical Risk Review</p>
            <h2>{state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name || "Patient"}’s Trajectory</h2>
          </div>
        </div>
        <ClinicalRiskDashboard
          report={patientData?.clinicalRisk || state.clinicalRisk}
          weeklyReport={patientData?.clinicalRiskWeekly || state.clinicalRiskWeekly}
          patientName={state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name}
        />
      </section>
    )}
    {notice && <p className="care-notice" role="status">{notice}</p>}
  </div>;
}

function DoctorSummary({ doctor, name, t }: { doctor: DoctorProfile; name: string; t: Record<string, string> }) {
  return <div className="doctor-summary"><div className="doctor-avatar"><Stethoscope /></div><div><h3>Dr. {name}</h3><p>{doctor.specialty}</p><span>{[doctor.clinic_name, doctor.city, doctor.state].filter(Boolean).join(" · ")}</span><small className={doctor.verification_status === "verified" ? "verified" : "pending"}><ShieldCheck /> {doctor.verification_status === "verified" ? t.verifiedRegistration : t.verificationPending}</small></div></div>;
}

function SafetyZonePanel({ state, role, t, save, reload }: { state: State; role: "patient" | "caregiver"; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void> }) {
  const zoneButtonCopy = ({
    "Save safety zone": { saved: "Safety zone saved", changes: "Save changes" },
    "सुरक्षा क्षेत्र सहेजें": { saved: "सुरक्षा क्षेत्र सहेजा गया", changes: "बदलाव सहेजें" },
    "সুৰক্ষা অঞ্চল সাঁচক": { saved: "সুৰক্ষা অঞ্চল সাঁচি থোৱা হৈছে", changes: "পৰিবৰ্তন সাঁচক" },
    "নিরাপত্তা অঞ্চল সেভ করুন": { saved: "নিরাপত্তা অঞ্চল সেভ হয়েছে", changes: "পরিবর্তন সেভ করুন" },
    "সেফ্তি জোন সেভ তৌবা": { saved: "সেফ্তি জোন সেভ তৌরে", changes: "অহোংবা সেভ তৌবা" },
    "Safety zone save koribi": { saved: "Safety zone save hoise", changes: "Changes save koribi" },
  } as Record<string, { saved: string; changes: string }>)[t.saveSafetyZone] || { saved: "Safety zone saved", changes: "Save changes" };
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
    const timer = window.setInterval(() => { void reload(); }, 15000);
    return () => window.clearInterval(timer);
  }, [role, reload]);
  useEffect(() => {
    if (!mapHost.current) return;
    let disposed = false;
    let map: import("leaflet").Map | null = null;
    void import("leaflet").then((L) => {
      if (disposed || !mapHost.current) return;
      map = L.map(mapHost.current, { zoomControl: true, attributionControl: true }).setView([latitude, longitude], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      const boundary = L.circle([latitude, longitude], { radius, color: "#6558f5", fillColor: "#bdb6ff", fillOpacity: 0.16, weight: 3 }).addTo(map);
      const pin = L.marker([latitude, longitude], { draggable: role === "caregiver", icon: L.divIcon({ className: "zone-centre-marker", html: "<span></span>", iconSize: [34, 42], iconAnchor: [17, 40] }) }).bindTooltip(role === "caregiver" ? "Drag to move the boundary centre" : "Safety-zone centre").addTo(map);
      if (role === "caregiver") pin.on("dragend", () => { const point = pin.getLatLng(); setLatitude(point.lat); setLongitude(point.lng); setZoneSaved(false); setConfirmDistantCentre(false); });
      if (state.lastLocation) L.circleMarker([state.lastLocation.latitude, state.lastLocation.longitude], { radius: 8, color: "#fff", weight: 3, fillColor: inside === false ? "#b91c1c" : "#1d4ed8", fillOpacity: 1 }).bindTooltip("Patient's latest location").addTo(map);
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
        <div className="centre-actions">{state.lastLocation && <button className="secondary" disabled={Boolean(pendingAction)} onClick={() => { setLatitude(state.lastLocation!.latitude); setLongitude(state.lastLocation!.longitude); setZoneSaved(false); setConfirmDistantCentre(false); setStatus(t.usePatientLocation); }}><MapPin /> {t.usePatientLocation}</button>}<button className="secondary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "locate"} onClick={locate}><Navigation /> {pendingAction === "locate" ? "Finding location…" : t.useMyLocation}</button></div>
        <div className="map-help">{t.mapHelp}</div>
        <div className="boundary-step"><span className="step-number">2</span><div><b>{t.chooseAreaSize}</b><small>{t.circleUpdates}</small></div></div>
        <label><span>{t.zoneName}</span><input value={label} onChange={(event) => { setLabel(event.target.value); setZoneSaved(false); }} /></label>
        <div className="radius-presets">{[100, 250, 500, 1000].map((metres) => <button key={metres} className={radius === metres ? "active" : ""} onClick={() => { setRadius(metres); setZoneSaved(false); }}>{metres >= 1000 ? `${metres / 1000} km` : `${metres} m`}</button>)}</div>
        <label><span>{t.customRadius}: {radius} {t.metres}</span><input type="range" min="100" max="3000" step="50" value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setZoneSaved(false); }} /></label>
        <div className="boundary-step"><span className="step-number">3</span><div><b>{t.checkSave}</b><small>{t.consentRemains}</small></div></div>
        {distantCentre && <label className="centre-warning"><input type="checkbox" checked={confirmDistantCentre} onChange={(event) => setConfirmDistantCentre(event.target.checked)} /><span><b>Check the centre</b>The chosen centre is about {Math.round(patientDistance || 0)} m from the patient's latest location. Tick only if this is intentional.</span></label>}
        <button className={`primary zone-save-button ${zoneSaved ? "saved" : ""}`} disabled={zoneSaved || Boolean(pendingAction) || (distantCentre && !confirmDistantCentre)} aria-busy={pendingAction === "save-zone"} onClick={async () => { if (!beginAction("save-zone")) return; setStatus(""); try { await save({ action: "safety-zone:update", latitude, longitude, radiusMeters: radius, label, enabled: true }); setZoneSaved(true); setConfirmDistantCentre(false); await reload(); } catch (error) { setZoneSaved(false); setStatus(error instanceof Error ? error.message : "Could not save zone"); } finally { finishAction(); } }}>{pendingAction === "save-zone" ? "Saving zone…" : zoneSaved ? `✓ ${zoneButtonCopy.saved}` : state.safetyZone ? zoneButtonCopy.changes : t.saveSafetyZone}</button>
      </> : <>
        <h2>{t.locationSharing}</h2><p>{t.caregiverSetBoundary}</p>
        {!state.safetyZone ? <p className="privacy-warning">{t.noZone}</p> : !state.safetyZone.patient_consent_at ? <><div className="one-time-consent"><ShieldCheck /><div><b>{t.allowOnce}</b><p>{t.futureTracking}</p></div></div><button className="primary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "grant-consent"} onClick={grantConsent}>{pendingAction === "grant-consent" ? "Enabling location…" : t.allowLocation}</button></> : <>
          <div className={`zone-status ${inside === false ? "outside" : inside === true ? "inside" : ""}`}><MapPin /><div><b>{inside === false ? t.outsideBoundary : inside === true ? t.insideBoundary : t.waitingLocation}</b><span>{status || t.startTracking}</span></div></div>
          {permissionState === "denied" && <div className="permission-help"><b>{t.locationBlocked}</b><span>{t.locationHelp}</span></div>}
          <button className={tracking ? "danger-button" : "primary"} onClick={tracking ? stopTracking : () => startTracking(false)}>{tracking ? t.pauseDevice : permissionState === "prompt" || permissionState === "unknown" ? t.enableTracking : t.resumeTracking}</button>
          <button className="text-link" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "withdraw-consent"} onClick={async () => { if (!beginAction("withdraw-consent")) return; stopTracking(); try { await save({ action: "safety-zone:consent", consent: false }); await reload(); } catch (error) { setStatus(error instanceof Error ? error.message : "Could not withdraw consent"); } finally { finishAction(); } }}>{pendingAction === "withdraw-consent" ? "Updating…" : t.withdrawConsent}</button>
        </>}
      </>}
      {role === "caregiver" && state.safetyAlerts?.length ? <div className="safety-alert-list"><h3>{t.boundaryAlerts}</h3>{state.safetyAlerts.map((alert) => <article key={alert.id} className={alert.acknowledged_at ? "acknowledged" : ""}><Bell /><div><b>{alert.acknowledged_at ? t.reviewed : t.needsAttention}</b><p>{alert.message}</p><small>{new Date(alert.created_at).toLocaleString()}</small><a href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`} target="_blank" rel="noreferrer">{t.openMaps}</a></div>{!alert.acknowledged_at && <button disabled={Boolean(pendingAction)} aria-busy={pendingAction === `alert-${alert.id}`} onClick={async () => { if (!beginAction(`alert-${alert.id}`)) return; try { await save({ action: "safety-alert:ack", id: alert.id }); await reload(); } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update alert"); } finally { finishAction(); } }}>{pendingAction === `alert-${alert.id}` ? "Updating…" : t.markReviewed}</button>}</article>)}</div> : null}
      {status && <p className="care-notice" role="status">{status}</p>}
      <div className="privacy-warning"><ShieldCheck /><p><b>{t.trackingHow}</b><br />{t.trackingExplanation}</p></div>
    </section>
  </div>;
}

function DoctorProfileSheet({ open, setOpen, profile, displayName, save }: { open: boolean; setOpen: (value: boolean) => void; profile: DoctorProfile | null; displayName: string; save: (details: Record<string, unknown>) => Promise<void> }) {
  const [draft, setDraft] = useState({ registrationNumber: "", hprId: "", specialty: "General medicine", clinicName: "", city: "", state: "", phone: "", bio: "" });
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { if (open && profile) setDraft({ registrationNumber: profile.registration_number, hprId: profile.hpr_id, specialty: profile.specialty, clinicName: profile.clinic_name, city: profile.city, state: profile.state, phone: profile.phone, bio: profile.bio }); }, [open, profile]);
  const update = (key: keyof typeof draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  return <Sheet open={open} onOpenChange={setOpen}><SheetContent side="right" className="profile-sheet doctor-profile-sheet"><SheetHeader><span className="profile-kicker"><Stethoscope /> Doctor profile</span><SheetTitle>Dr. {displayName}</SheetTitle><SheetDescription>Professional details shown to connected caregivers and patients.</SheetDescription></SheetHeader><div className="profile-sheet-scroll"><form className="doctor-profile-form" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(""); try { await save(draft); setOpen(false); } catch (err) { setError(err instanceof Error ? err.message : "Could not save profile"); } finally { setBusy(false); } }}>
    <div className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? "Verified doctor" : "Verification pending"}</b><p>Enter the same details used in India’s Healthcare Professionals Registry. Neurovia does not automatically verify credentials yet.</p></div></div>
    <div className="profile-field-grid"><InfoField label="Medical registration number"><input required value={draft.registrationNumber} onChange={(e) => update("registrationNumber", e.target.value)} /></InfoField><InfoField label="ABDM HPR ID (recommended)"><input value={draft.hprId} onChange={(e) => update("hprId", e.target.value)} /></InfoField><InfoField label="Specialty"><input value={draft.specialty} onChange={(e) => update("specialty", e.target.value)} /></InfoField><InfoField label="Clinic / hospital"><input value={draft.clinicName} onChange={(e) => update("clinicName", e.target.value)} /></InfoField><InfoField label="City"><input value={draft.city} onChange={(e) => update("city", e.target.value)} /></InfoField><InfoField label="State"><input value={draft.state} onChange={(e) => update("state", e.target.value)} /></InfoField><InfoField label="Professional phone"><input value={draft.phone} onChange={(e) => update("phone", e.target.value)} /></InfoField><InfoTextarea label="About your practice" value={draft.bio} onChange={(value) => update("bio", value)} /></div>
    {profile?.doctor_code && <div className="doctor-code"><small>Your private connection code</small><strong>{profile.doctor_code}</strong></div>}{error && <p className="auth-error">{error}</p>}<button className="primary" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save doctor profile"}</button>
  </form></div></SheetContent></Sheet>;
}
function ClinicalRiskDashboard({
  report,
  weeklyReport,
  patientName,
}: {
  report?: ClinicalRiskReport;
  weeklyReport?: ClinicalRiskReport;
  patientName?: string;
}) {
  const [interval, setInterval] = useState<"monthly" | "weekly">("monthly");
  const [activePeriodIndex, setActivePeriodIndex] = useState<number | null>(null);

  const activeReport = interval === "weekly" ? (weeklyReport || report) : report;
  const timeline = activeReport?.timeline || [];
  const selectedPeriod =
    activePeriodIndex !== null && timeline[activePeriodIndex]
      ? timeline[activePeriodIndex]
      : timeline.at(-1);

  if (!activeReport || timeline.length === 0) {
    return (
      <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
        <div className="clinical-risk-head">
          <div>
            <p className="eyebrow"><ShieldCheck /> Clinically Informed AI Staging</p>
            <h2 id="clinical-risk-title">
              {patientName ? `${patientName}’s Cognitive-Risk Progression` : "Cognitive-Risk Progression Tracking"}
            </h2>
            <p>Longitudinal cognitive risk tracking based on clinical dementia staging benchmarks (OASIS-2 cohort &amp; CDR scale analogs).</p>
          </div>
        </div>
        <div className="clinical-empty-card">
          <Brain />
          <div>
            <h3>Baseline assessment in progress</h3>
            <p>Play cognitive games to begin weekly and monthly longitudinal risk tracking. The AI model will compare performance periods to identify improving, stable, or declining trajectories.</p>
          </div>
        </div>
        <div className="clinical-disclaimer-box" role="note">
          <ShieldCheck />
          <p>
            <strong>Clinical Safety Notice:</strong> {CLINICAL_DISCLAIMER}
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
    period: p.period,
    dateLabel: p.dateLabel,
    riskScore: p.riskScore,
    averageScore: p.averageScore,
    memoryScore: p.memoryScore,
    attentionScore: p.attentionScore,
    riskLevel: p.riskLevel,
    trend: p.trend,
    trendDescription: p.trendDescription,
    clinicalStage: p.clinicalStage,
    sessionCount: p.sessionCount,
    idx,
  }));

  return (
    <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
      <div className="clinical-risk-head">
        <div>
          <p className="eyebrow"><ShieldCheck /> Clinically Informed AI Staging</p>
          <h2 id="clinical-risk-title">
            {patientName
              ? `${patientName}’s Cognitive-Risk Progression`
              : "Cognitive-Risk Progression Tracking"}
          </h2>
          <p>
            AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs.
          </p>
        </div>
        <div className="interval-toggle-group" role="group" aria-label="Risk tracking interval">
          <button
            type="button"
            className={interval === "monthly" ? "active" : ""}
            onClick={() => {
              setInterval("monthly");
              setActivePeriodIndex(null);
            }}
            aria-pressed={interval === "monthly"}
          >
            Monthly timeline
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
            Weekly timeline
          </button>
        </div>
      </div>

      {/* Hero Status Banner */}
      <div className={`clinical-risk-hero ${levelColorClass}`}>
        <div className="hero-primary">
          <div className="hero-badges">
            <span className={`risk-tier-badge ${levelColorClass}`}>
              <ShieldCheck /> {currentLevel}
            </span>
            <span className={`trend-status-badge ${trendColorClass}`}>
              <TrendIcon /> {currentTrend}
            </span>
          </div>
          <h3 className="hero-trajectory">
            {selectedPeriod?.trendDescription || activeReport.currentDescription}
          </h3>
          <p className="hero-stage-subtitle">
            {selectedPeriod?.clinicalStage || (currentLevel === "Low Risk"
              ? "Normal / Minimal Task Impairment (CDR 0 Analog)"
              : currentLevel === "Moderate Risk"
              ? "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)"
              : "Elevated Functional Deficit (CDR 1+ Analog)")}
          </p>
          <p className="hero-rationale">
            {selectedPeriod?.clinicalRationale || "Consistent task response patterns observed across memory and attention exercises."}
          </p>
        </div>

        <div className="hero-metrics-grid">
          <div className="metric-cell">
            <span className="metric-label">AI Risk Score</span>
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
            <span className="metric-hint">Lower score = lower cognitive risk</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">Memory Retention</span>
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
            <span className="metric-hint">Recall &amp; recognition tasks</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">Attention &amp; Executive</span>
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
            <span className="metric-hint">Speed &amp; visual sequencing</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">Performance Stability</span>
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
            <span className="metric-hint">Low fatigue variance</span>
          </div>
        </div>
      </div>

      {/* Trajectory Milestones Timeline */}
      <div className="clinical-timeline-section">
        <div className="section-title-line">
          <div>
            <h3>Period-by-Period Risk Milestones</h3>
            <p>Chronological cognitive-risk classifications. Click any milestone to inspect clinical details.</p>
          </div>
          {activeReport.overallRiskDelta !== 0 && (
            <span className={`delta-summary-chip ${activeReport.overallRiskDelta < 0 ? "positive" : "negative"}`}>
              {activeReport.overallRiskDelta < 0
                ? `${Math.abs(activeReport.overallRiskDelta)} pt risk reduction since baseline`
                : `+${activeReport.overallRiskDelta} pt risk increase since baseline`}
            </span>
          )}
        </div>

        <div className="timeline-cards-strip" role="list" aria-label="Cognitive-risk milestones">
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
                  <span className="period-date-badge">{period.dateLabel}</span>
                </div>

                <div className="card-period-title">
                  <h4>{period.period}</h4>
                  <span className={`mini-tier-badge ${periodLevelClass}`}>{period.riskLevel}</span>
                </div>

                <div className={`card-trajectory-statement ${periodTrendClass}`}>
                  <PeriodTrendIcon />
                  <strong>{period.trendDescription}</strong>
                </div>

                <div className="card-stats-row">
                  <div>
                    <small>Task score</small>
                    <b>{period.averageScore}%</b>
                  </div>
                  <div>
                    <small>Risk score</small>
                    <b>{period.riskScore}</b>
                  </div>
                  <div>
                    <small>Sessions</small>
                    <b>{period.sessionCount}</b>
                  </div>
                </div>

                <p className="card-rationale">{period.clinicalRationale}</p>
              </article>
            );
          })}
        </div>

        {timeline.length === 1 && (
          <div className="timeline-continuation-note">
            <Sparkles />
            <div>
              <b>Initial baseline recorded ({timeline[0].period})</b>
              <p>As you continue engaging in daily and weekly exercises, Neurovia will track multi-period comparisons (e.g. Month 1 → High Risk, Month 2 → High Risk (slight improvement), Month 3 → Moderate Risk (improved), Month 4 → Low Risk (significant improvement)).</p>
            </div>
          </div>
        )}
      </div>

      {/* Trajectory Graph */}
      <div className="clinical-chart-panel">
        <div className="chart-panel-header">
          <div>
            <h3>Longitudinal Risk &amp; Accuracy Timeline</h3>
            <p>Risk Score (inverted gauge, lower is safer) compared to task performance over time.</p>
          </div>
          <div className="chart-legend-custom">
            <span className="legend-item risk"><span className="legend-color risk" /> Risk Score (0-100)</span>
            <span className="legend-item score"><span className="legend-color score" /> Task Accuracy (0-100)</span>
            <span className="legend-item low-zone"><span className="legend-color low" /> Low Risk (≤28)</span>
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
                        <span>Risk Score: <b>{d.riskScore}/100</b></span>
                        <span>Task Accuracy: <b>{d.averageScore}%</b></span>
                        {d.memoryScore !== null && <span>Memory: <b>{d.memoryScore}%</b></span>}
                        {d.attentionScore !== null && <span>Attention: <b>{d.attentionScore}%</b></span>}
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
                label={{ value: "Low Risk Threshold", position: "insideTopRight", fill: "#059669", fontSize: 11 }}
              />
              <ReferenceLine
                y={58}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: "Moderate / MCI Threshold", position: "insideTopRight", fill: "#d97706", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="riskScore"
                stroke="#5c52e8"
                strokeWidth={3}
                dot={{ r: 5, fill: "#5c52e8" }}
                activeDot={{ r: 7 }}
                name="Risk Score"
              />
              <Line
                type="monotone"
                dataKey="averageScore"
                stroke="#10b981"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={{ r: 4, fill: "#10b981" }}
                activeDot={{ r: 6 }}
                name="Task Accuracy"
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
            <h4>Clinical Staging Framework (OASIS-2 &amp; CDR Scale Analogs)</h4>
            <p>How Neurovia translates longitudinal task interactions into clinical risk estimates:</p>
          </div>
        </div>
        <div className="evidence-points-grid">
          <div className="evidence-point">
            <b>CDR 0 Analog (Score 80–100)</b>
            <p>Normal task engagement with high recall and executive stability. Minimal risk pattern.</p>
          </div>
          <div className="evidence-point">
            <b>CDR 0.5 MCI Pattern (Score 58–79)</b>
            <p>Mild Cognitive Impairment analog showing subtle memory delays or response latency.</p>
          </div>
          <div className="evidence-point">
            <b>CDR 1+ Deficit Analog (Score &lt; 58)</b>
            <p>Elevated functional challenge across dual domains, requiring closer caregiver support.</p>
          </div>
        </div>
      </div>

      {/* Mandatory Non-Diagnostic Clinical Safety Disclaimer */}
      <div className="clinical-disclaimer-box" role="note">
        <ShieldCheck />
        <p>
          <strong>Clinical Framing &amp; Safety Notice:</strong>{" "}
          {activeReport.clinicalDisclaimer || CLINICAL_DISCLAIMER}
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
}: {
  history: CognitivePoint[];
  recommendation?: GameRecommendation;
  onPlay?: (activity: string) => void;
  patientName?: string;
}) {
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const chartData = history.map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(undefined, {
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
    metric ? `${metric.first} → ${metric.last} (${metric.last - metric.first >= 0 ? "+" : ""}${metric.last - metric.first})` : "More games needed";
  return (
    <section className="ai-dashboard" aria-labelledby="ai-dashboard-title">
      <div className="ai-dashboard-head">
        <div>
          <p className="eyebrow"><BarChart3 /> Cognitive AI</p>
          <h2 id="ai-dashboard-title">{patientName ? `${patientName}’s longitudinal progress` : "Your longitudinal progress"}</h2>
          <p>Game performance over time. Supportive tracking only—not a diagnosis.</p>
        </div>
        <div className="chart-head-actions">
          <span className={`trend-chip ${change < 0 ? "down" : ""}`}>
            {visibleData.length < 2 ? "Building baseline" : `${change >= 0 ? "+" : ""}${change} point trend`}
          </span>
          <div className="range-switch" aria-label="Chart time range">
            {(["7", "30", "all"] as const).map((value) => (
              <button key={value} type="button" className={range === value ? "active" : ""} onClick={() => setRange(value)} aria-pressed={range === value}>
                {value === "all" ? "All" : `${value} days`}
              </button>
            ))}
          </div>
        </div>
      </div>
      {visibleData.length > 0 && (
        <div className="chart-milestones" aria-label="Progress period">
          <span><b>Baseline</b><small>{visibleData[0].label}</small></span>
          <span><b>Latest check-in</b><small>{visibleData.at(-1)!.label}</small></span>
        </div>
      )}
      <div className="trend-chart" role="img" aria-label="Longitudinal game performance chart">
          {visibleData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#dbe8e5" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value, name) => [value, name === "memoryScore" ? "Memory games" : name === "attentionScore" ? "Attention games" : name === "score" ? "Overall score" : "7-day trend"]} />
                <Line connectNulls type="monotone" dataKey="memoryScore" stroke="#2f76d2" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line connectNulls type="monotone" dataKey="attentionScore" stroke="#d9822b" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="score" stroke="#6558f5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="movingAverage" stroke="#7651b5" strokeWidth={3} strokeDasharray="8 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty"><Brain /><b>Your chart starts after the first completed game.</b></div>
          )}
      </div>
      <div className="chart-legend" aria-label="Chart legend">
        <span className="memory">Memory games</span><span className="attention">Attention games</span><span className="overall">Overall score</span><span className="average">7-day trend</span>
      </div>
      <div className="progress-summary">
        <article><Brain /><div><b>Memory</b><span>{formatChange(memory)}</span></div></article>
        <article><Activity /><div><b>Attention</b><span>{formatChange(attention)}</span></div></article>
        <article><TrendingUp /><div><b>Overall</b><span>{formatChange(overall)}</span></div></article>
        <article><BarChart3 /><div><b>Sessions</b><span>{totalSessions} completed</span></div></article>
      </div>
      {recommendation && (
        <div className="ai-dashboard-grid recommendation-row">
          <aside className="recommendation-card">
            <span><Sparkles /> Recommended next</span>
            <h3>{recommendation.activity}</h3>
            <p>{recommendation.reason}</p>
            <small>{recommendation.algorithm} · {recommendation.confidence}% confidence</small>
            {onPlay && <button className="primary" onClick={() => onPlay(recommendation.activity)}>Play recommended game <ChevronRight /></button>}
          </aside>
          <div className="chart-explainer"><b>How to read this</b><p>Higher lines mean stronger scores in completed games. Compare the colored lines to see which type of practice is changing.</p></div>
        </div>
      )}
    </section>
  );
}

function ModelDecisionTimeline({
  decisions,
  patientName,
}: {
  decisions: ModelDecision[];
  patientName?: string;
}) {
  return (
    <section className="decision-panel" aria-labelledby="decision-panel-title">
      <div className="decision-heading">
        <div>
          <p className="eyebrow"><Brain /> AI decision history</p>
          <h2 id="decision-panel-title">
            {patientName ? `${patientName}’s progress changes` : "What changed after each game"}
          </h2>
          <p>See the score, level adjustment and reason used by the adaptive model.</p>
        </div>
        <span className="model-badge">Random Forest</span>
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
                      <h3>{decision.activity}</h3>
                      <time>{decision.completedAt && !isNaN(new Date(decision.completedAt).getTime()) ? new Date(decision.completedAt).toLocaleString() : "Recently"}</time>
                    </div>
                    <span className={`decision-status ${decision.label}`}>{decision.title}</span>
                  </div>
                  <div className="decision-metrics">
                    <span><small>Game score</small><b>{decision.score}/100</b></span>
                    <span><small>Level change</small><b>{decision.playedLevel} → {decision.nextLevel}</b></span>
                    <span><small>Model confidence</small><b>{decision.confidence}%</b></span>
                  </div>
                  <p><strong>Why:</strong> {decision.reason}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="decision-empty">
          <Brain />
          <div><b>No AI decisions yet</b><p>Complete a game to see why Neurovia keeps, raises or lowers its level.</p></div>
        </div>
      )}
    </section>
  );
}

type PatientDetailsForm = PatientDetails & { preferred_language: string };

function PatientProfileSheet({
  open,
  setOpen,
  patientName,
  role,
  preferredLanguage,
  consentAccepted,
  details,
  token,
  connected,
  save,
  reload,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  patientName: string;
  role: "patient" | "caregiver";
  preferredLanguage: string;
  consentAccepted: boolean;
  details: PatientDetails;
  token: string;
  connected: boolean;
  save: (details: PatientDetailsForm) => Promise<void>;
  reload: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<PatientDetailsForm>({
    ...details,
    preferred_language: preferredLanguage,
    callmebot_api_key: details.callmebot_api_key || (details.caregiver_notes?.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? ""),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const age = ageFromDate(draft.date_of_birth);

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
  const uploadPhoto = async (file: File) => {
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.append("kind", "profile");
      form.append("file", file);
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload photo");
      setMessage("Profile photo updated.");
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not upload photo");
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };
  const removePhoto = async () => {
    if (!window.confirm("Remove this profile photo?")) return;
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/media?profile=1", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not remove photo");
      setPhotoUrl("");
      setMessage("Profile photo removed.");
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove photo");
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="profile-sheet">
        <SheetHeader className="profile-sheet-header">
          <span className="profile-kicker"><ShieldCheck /> Private patient profile</span>
          <SheetTitle>Patient information</SheetTitle>
          <SheetDescription>
            {role === "caregiver"
              ? "Update the linked patient’s care details. Their name stays locked."
              : "Keep important care details together. Your name stays locked."}
          </SheetDescription>
        </SheetHeader>
        {!connected ? (
          <div className="profile-not-connected">
            <Link2 />
            <h3>Connect a patient first</h3>
            <p>Use the patient’s private Neurovia code, then return here to manage their information.</p>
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
                setMessage("Patient information saved securely.");
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Could not save patient information");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="profile-sheet-scroll">
              <div className="profile-identity">
                <div className="profile-photo">
                  {photoUrl ? <img src={photoUrl} alt={`${patientName} profile`} /> : <CircleUserRound />}
                </div>
                <div>
                  <b>{patientName}</b>
                  <span>{role === "caregiver" ? "Linked patient" : "Patient account"}</span>
                  <div className="photo-actions">
                    <label className="photo-button">
                      <Camera /> {photoUrl ? "Change photo" : "Add photo"}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={busy}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadPhoto(file);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    {photoUrl && <button type="button" className="photo-remove" disabled={busy} onClick={removePhoto}>Remove</button>}
                  </div>
                </div>
              </div>
              <Tabs defaultValue="profile" className="profile-tabs">
                <TabsList aria-label="Patient information sections">
                  <TabsTrigger value="profile">My profile</TabsTrigger>
                  <TabsTrigger value="health">Health & visits</TabsTrigger>
                  <TabsTrigger value="care">Care & emergency</TabsTrigger>
                  <TabsTrigger value="preferences">Preferences & privacy</TabsTrigger>
                </TabsList>
                <TabsContent value="profile" className="profile-tab-content">
                  <div className="profile-section-intro"><CircleUserRound /><div><h3>Personal details</h3><p>Basic information used throughout the care space.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Patient name" hint="Set when the account was created and cannot be changed">
                      <input value={patientName} readOnly aria-readonly="true" />
                    </InfoField>
                    <div className="info-field">
                      <span>Date of birth</span>
                      <DateOfBirthPicker
                        value={draft.date_of_birth}
                        disabled={Boolean(details.date_of_birth)}
                        onChange={(value) => update("date_of_birth", value)}
                      />
                      <small>
                        {details.date_of_birth
                          ? `${age === null ? "Age unavailable" : `${age} years old`} · saved permanently`
                          : "Choose the day, month and year · can be entered once"}
                      </small>
                    </div>
                    <InfoField label="Gender" hint={details.gender ? "Saved permanently" : "Can be selected once"}><select value={draft.gender} disabled={Boolean(details.gender)} onChange={(e) => update("gender", e.target.value)}><option value="">Select</option><option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option></select></InfoField>
                    <InfoField label="Blood group" hint={details.blood_group ? "Saved permanently" : "Can be selected once"}><select value={draft.blood_group} disabled={Boolean(details.blood_group)} onChange={(e) => update("blood_group", e.target.value)}><option value="">Select</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-","Unknown"].map((group) => <option key={group}>{group}</option>)}</select></InfoField>
                    <InfoField label="Height (cm)" hint={details.height_cm !== null ? "Saved permanently" : "Can be entered once"}><input type="number" inputMode="numeric" min="50" max="250" value={draft.height_cm ?? ""} disabled={details.height_cm !== null} onChange={(e) => update("height_cm", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label="Weight (kg)"><input type="number" inputMode="numeric" min="10" max="350" value={draft.weight_kg ?? ""} onChange={(e) => update("weight_kg", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label="Preferred language"><select value={draft.preferred_language} onChange={(e) => update("preferred_language", e.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></InfoField>
                  </div>
                  <InfoTextarea label="Home address" value={draft.home_address} onChange={(value) => update("home_address", value)} />
                </TabsContent>
                <TabsContent value="health" className="profile-tab-content">
                  <div className="profile-section-intro"><Activity /><div><h3>Health and appointments</h3><p>Care information—not a diagnosis or replacement for medical records.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Doctor’s name"><input value={draft.doctor_name} onChange={(e) => update("doctor_name", e.target.value)} placeholder="Dr. name" /></InfoField>
                    <InfoField label="Doctor’s phone"><input type="tel" inputMode="tel" value={draft.doctor_phone} onChange={(e) => update("doctor_phone", e.target.value)} placeholder="Phone number" /></InfoField>
                    <InfoField label="Hospital or clinic"><input value={draft.clinic_name} onChange={(e) => update("clinic_name", e.target.value)} /></InfoField>
                    <InfoField label="Last appointment"><input type="datetime-local" value={draft.last_appointment} onChange={(e) => update("last_appointment", e.target.value)} /></InfoField>
                    <InfoField label="Upcoming appointment"><input type="datetime-local" value={draft.next_appointment} onChange={(e) => update("next_appointment", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label="Medicines and timings" value={draft.medications} onChange={(value) => update("medications", value)} placeholder="Medicine, dose and time" />
                  <InfoTextarea label="Allergies" value={draft.allergies} onChange={(value) => update("allergies", value)} placeholder="Food or medicine allergies" />
                  <InfoTextarea label="Important medical conditions" value={draft.medical_conditions} onChange={(value) => update("medical_conditions", value)} />
                  <InfoTextarea label="Hearing, eyesight or mobility support" value={draft.accessibility_needs} onChange={(value) => update("accessibility_needs", value)} />
                </TabsContent>
                <TabsContent value="care" className="profile-tab-content">
                  <div className="profile-section-intro"><HeartHandshake /><div><h3>Caregiver and emergency</h3><p>People and instructions to use when help is needed.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Primary caretaker"><input value={draft.caregiver_name} onChange={(e) => update("caregiver_name", e.target.value)} /></InfoField>
                    <InfoField label="Caretaker WhatsApp phone" hint="Include country code without + (e.g. 919876543210)"><input type="tel" inputMode="tel" value={draft.caregiver_phone} onChange={(e) => update("caregiver_phone", e.target.value)} placeholder="e.g. 919876543210" /></InfoField>
                    <InfoField label="CallMeBot WhatsApp API Key" hint="For 1-click silent background WhatsApp SOS"><input value={draft.callmebot_api_key || ""} onChange={(e) => update("callmebot_api_key", e.target.value)} placeholder="e.g. 123456" /></InfoField>
                    <InfoField label="Secondary emergency phone"><input type="tel" inputMode="tel" value={draft.emergency_contact_phone} onChange={(e) => update("emergency_contact_phone", e.target.value)} /></InfoField>
                  </div>
                  <div className="callmebot-setup-callout">
                    <Sparkles />
                    <div>
                      <b>Enable 1-Click Silent WhatsApp SOS (100% Free):</b>
                      <p>
                        1. Open WhatsApp and message <code>I allow callmebot to send me messages</code> to{" "}
                        <a href="https://wa.me/34644444961?text=I%20allow%20callmebot%20to%20send%20me%20messages" target="_blank" rel="noreferrer">
                          +34 644 44 49 61
                        </a>.
                        <br />
                        2. Enter the received API key above. Patient's 1-click SOS will silently reach your WhatsApp with their live Google Maps location!
                      </p>
                    </div>
                  </div>
                  <InfoTextarea label="Emergency instructions" value={draft.emergency_instructions} onChange={(value) => update("emergency_instructions", value)} placeholder="Who to call first and what the caregiver should know" />
                  {(draft.caregiver_phone || draft.emergency_contact_phone) && (
                    <div className="quick-call-row">
                      {draft.caregiver_phone && <a href={`tel:${draft.caregiver_phone}`}><Phone /> Call caretaker</a>}
                      {draft.emergency_contact_phone && <a href={`tel:${draft.emergency_contact_phone}`}><Phone /> Call emergency contact</a>}
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="preferences" className="profile-tab-content">
                  <div className="profile-section-intro"><Sparkles /><div><h3>Personal-care preferences</h3><p>These details help caregivers and the personal assistant respond more personally.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Favourite activities"><input value={draft.favorite_activities} onChange={(e) => update("favorite_activities", e.target.value)} /></InfoField>
                    <InfoField label="Favourite food"><input value={draft.favorite_food} onChange={(e) => update("favorite_food", e.target.value)} /></InfoField>
                    <InfoField label="Favourite music"><input value={draft.favorite_music} onChange={(e) => update("favorite_music", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label="Normal daily routine" value={draft.daily_routine} onChange={(value) => update("daily_routine", value)} />
                  <InfoTextarea label="What makes the patient comfortable" value={draft.comfort_notes} onChange={(value) => update("comfort_notes", value)} />
                  <InfoTextarea label="Things that may cause confusion or distress" value={draft.distress_triggers} onChange={(value) => update("distress_triggers", value)} />
                  <InfoTextarea label="How to help me" value={draft.help_instructions} onChange={(value) => update("help_instructions", value)} />
                  <InfoTextarea label="Caregiver notes" value={draft.caregiver_notes} onChange={(value) => update("caregiver_notes", value)} />
                  <div className="profile-privacy-card">
                    <ShieldCheck />
                    <div>
                      <h3>Privacy and account</h3>
                      <p>Only this patient and their connected caregiver can open these details.</p>
                      <span className={consentAccepted ? "consent-ok" : "consent-needed"}>{consentAccepted ? "Supportive-care consent recorded" : "Consent needs attention"}</span>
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
                    >Download my data</button>
                  </div>
                </TabsContent>
              </Tabs>
              {details.updated_at && <p className="profile-updated">Last updated {new Date(details.updated_at).toLocaleString()}</p>}
            </div>
            <div className="profile-savebar">
              <span aria-live="polite">{message}</span>
              <button className="primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save patient information"}</button>
            </div>
          </form>
        )}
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
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  patientName: string;
  onSosDispatched?: () => void;
  post: (data: Record<string, unknown>) => Promise<any>;
}) {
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
      setErrorMsg(err instanceof Error ? err.message : "Failed to trigger emergency alert");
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
              <DialogTitle className="sos-title">Emergency SOS Alert</DialogTitle>
              <DialogDescription id="sos-modal-desc" className="sos-description">
                Notifying your connected caretaker immediately
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {status === "countdown" && (
          <div className="sos-countdown-view">
            <div className="sos-countdown-circle">
              <span className="sos-countdown-number">{countdown}</span>
              <span className="sos-countdown-label">seconds</span>
            </div>
            <p className="sos-status-text">
              Emergency alert sending automatically in <b>{countdown}s</b>.
            </p>
            {coords && (
              <p className="sos-coords-pill">
                <MapPin className="sos-mini-icon" /> Live GPS: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            )}
            <div className="sos-button-group">
              <button
                type="button"
                className="sos-send-now-btn"
                onClick={() => void triggerDispatch()}
              >
                🚨 Send Alert Now
              </button>
              <button
                type="button"
                className="sos-cancel-btn"
                onClick={handleCancel}
              >
                Cancel Alert
              </button>
            </div>
          </div>
        )}

        {status === "sending" && (
          <div className="sos-sending-view">
            <div className="sos-pulse-ring" />
            <p className="sos-status-text">
              Contacting caretaker via WhatsApp & logging safety alert…
            </p>
            <p className="sos-sub-text">Please keep this window open.</p>
          </div>
        )}

        {status === "sent" && result && (() => {
          const isSilent = Boolean(result.silentDispatched || result.sentSilently);
          const waUrl = result.whatsappUrl || result.whatsappDirectUrl;
          const phoneUrl = result.phoneUrl || result.phoneDialerUrl;
          const phoneNum = result.recipientPhone || result.targetPhone;
          const caretakerName = result.recipientName || "Caretaker";

          return (
            <div className="sos-sent-view">
              {isSilent ? (
                <div className="sos-success-card">
                  <div className="sos-success-icon">✅</div>
                  <h3>WhatsApp Alert Sent Silently!</h3>
                  <p>
                    A direct emergency WhatsApp message was delivered to{" "}
                    <b>{caretakerName}</b>{" "}
                    {phoneNum ? `(${phoneNum})` : ""}.
                  </p>
                </div>
              ) : (
                <div className="sos-warning-card">
                  <div className="sos-warning-icon">⚠️</div>
                  <h3>In-App Safety Alert Recorded</h3>
                  <p>
                    {result.error
                      ? result.error
                      : `Caretaker ${caretakerName} does not have CallMeBot silent delivery activated yet.`}
                  </p>
                  <p className="sos-sub-text">
                    Tap below to send via WhatsApp in 1 click or call immediately:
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
                  <MapPin className="sos-mini-icon" /> View Live Location on Google Maps ↗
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
                    {isSilent ? "Open WhatsApp Chat" : "🟢 Send WhatsApp Message (1-Click)"}
                  </a>
                )}
                {phoneUrl && (
                  <a
                    href={phoneUrl}
                    className="sos-action-btn phone-btn"
                  >
                    <Phone className="sos-mini-icon" /> Call Caretaker ({phoneNum || ""})
                  </a>
                )}
              </div>

              {!isSilent && (
                <div className="sos-tip-box">
                  💡 <b>Tip for Caregiver:</b> To enable 100% silent zero-click WhatsApp delivery, get a free CallMeBot key (message <i>&quot;I allow callmebot to send me messages&quot;</i> to +34 644 44 49 61 on WhatsApp) and add it in Care Profile!
                </div>
              )}

              <button
                type="button"
                className="sos-close-btn"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
          );
        })()}

        {status === "error" && (
          <div className="sos-error-view">
            <div className="sos-warning-card">
              <div className="sos-warning-icon">⚠️</div>
              <h3>Emergency Alert Note</h3>
              <p>{errorMsg}</p>
            </div>
            <div className="sos-action-buttons">
              <button
                type="button"
                className="sos-send-now-btn"
                onClick={() => void triggerDispatch()}
              >
                Try Again
              </button>
              <button
                type="button"
                className="sos-close-btn"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function InfoField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="info-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function DateOfBirthPicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (value: string) => void }) {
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
    () => Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date(2000, index, 1))),
    [],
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
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(new Date(Number(year), Number(month) - 1, Number(day)))
    : "";

  return (
    <div className="dob-control">
      <div className="dob-picker" role="group" aria-label="Date of birth">
        <div className="dob-part">
          <span aria-hidden="true">Day</span>
          <select aria-label="Birth day" value={day} disabled={disabled || !month || !year} onChange={(event) => { setDay(event.target.value); commit(year, month, event.target.value); }}>
            <option value="">Day</option>
            {Array.from({ length: dayCount }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">Month</span>
          <select aria-label="Birth month" value={month} disabled={disabled || !year} onChange={(event) => changeMonth(event.target.value)}>
            <option value="">Month</option>
            {months.map((name, index) => (
              <option key={name} value={index + 1} disabled={Number(year) === today.getFullYear() && index > today.getMonth()}>{name}</option>
            ))}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">Year</span>
          <select aria-label="Birth year" value={year} disabled={disabled} onChange={(event) => changeYear(event.target.value)}>
            <option value="">Year</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {formattedDate && <output className="dob-preview" aria-live="polite">Selected: {formattedDate}</output>}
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
            Choose your role. This controls what you can see and change.
          </DialogDescription>
        </DialogHeader>
        <div className="role-grid">
          <button
            className={role === "patient" ? "selected" : ""}
            onClick={() => setRole("patient")}
          >
            <CircleUserRound />
            <b>{t.patient}</b>
            <small>Activities, reminders and your private code</small>
          </button>
          <button
            className={role === "caregiver" ? "selected" : ""}
            onClick={() => setRole("caregiver")}
          >
            <HeartHandshake />
            <b>{t.caregiver}</b>
            <small>Connect and support a patient</small>
          </button>
          <button
            className={role === "doctor" ? "selected" : ""}
            onClick={() => setRole("doctor")}
          >
            <Stethoscope />
            <b>I am a doctor</b>
            <small>Manage patients, appointments and consultations</small>
          </button>
        </div>
        <label className="field">
          <span>Preferred language</span>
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
          {saving ? "Saving…" : t.continue}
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
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (f: Record<string, string>) => Promise<void>;
}) {
  const [title, setTitle] = useState(""),
    [dueAt, setDueAt] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a gentle reminder</DialogTitle>
          <DialogDescription>
            The patient and connected caregiver will both see it.
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>Reminder</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Morning medicine"
            maxLength={100}
          />
        </label>
        <label className="field">
          <span>Date and time</span>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Helpful note</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="After breakfast"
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
              setError(e instanceof Error ? e.message : "Could not save");
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? "Creating reminder…" : "Save reminder"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function LinkDialog({
  open,
  setOpen,
  save,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (c: string) => Promise<void>;
}) {
  const [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect a patient</DialogTitle>
          <DialogDescription>
            Enter the private code shown in the patient’s Neurovia account. The patient must approve your request before you can access their records.
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>Patient code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="NV-ABC123"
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
              setError(e instanceof Error ? e.message : "Code not found");
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? "Sending request…" : "Request access"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function CareToolkit({
  open,
  setOpen,
  token,
  cognitive,
  language,
  requestedTab,
  setRequestedTab,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  token: string;
  cognitive: Cognitive;
  language: string;
  requestedTab: CareToolkitTab;
  setRequestedTab: (tab: CareToolkitTab) => void;
}) {
  const t = copy[language] || copy.en;
  const tab = requestedTab;
  const [memories, setMemories] = useState<MemoryItem[]>([]),
    [family, setFamily] = useState<FamilyMember[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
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
  const recorder = useRef<MediaRecorder | null>(null),
    chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [listening, setListening] = useState(false);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"private" | "online">("private");
  const recognition = useRef<SpeechRecognizer | null>(null);
  const busyRef = useRef(false);
  const headers = { Authorization: `Bearer ${token}` };
  const load = async () => {
    const r = await fetch("/api/media", { headers });
    if (r.ok) {
      const d = await r.json();
      setMemories(d.memories || []);
      setFamily(d.family || []);
    }
  };
  useEffect(() => {
    if (open) load();
    return () => { void recognition.current?.destroy(); };
  }, [open]);
  const upload = async (selected = file, kind: "photo" | "voice" = "photo") => {
    if (!selected || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData();
      form.set("file", selected);
      form.set("kind", kind);
      form.set("title", title || selected.name);
      form.set("description", description);
      form.set("happenedOn", happenedOn);
      form.set("familyMember", familyMember);
      const r = await fetch("/api/media", {
        method: "POST",
        headers: {...headers, "Idempotency-Key": crypto.randomUUID()},
        body: form,
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || t.couldNotSave);
      setMessage(t.savedPrivately);
      setFile(null);
      setTitle("");
      setDescription("");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t.couldNotSave);
    } finally {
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
    const isHindi = language === "hi";
    const q = rawQuestion.toLowerCase();
    const urgent = [
      "suicide", "kill myself", "hurt myself", "self harm", "end my life",
      "आत्महत्या", "खुद को मार", "मर जाना", "जीना नहीं",
    ].some((phrase) => q.includes(phrase));
    if (urgent) {
      return isHindi
        ? "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं। कृपया अभी अकेले न रहें। किसी भरोसेमंद परिवारजन या देखभालकर्ता को तुरंत बुलाएँ और यदि तत्काल खतरा हो तो स्थानीय आपातकालीन सेवा से संपर्क करें।"
        : "I’m really sorry you’re feeling this way. Please do not stay alone. Call a trusted family member or caregiver now, and contact local emergency services if you may be in immediate danger.";
    }
    const people = family
        .map(
          (f) =>
            `${f.name} is your ${f.relationship}${f.notes ? `, ${f.notes}` : ""}`,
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
        ? `${isHindi ? "मुझे ये निजी यादें मिलीं" : "I found these personal memories"}: ${matching.map((m) => m.title).join(", ")}. ${matching
            .map((m) => m.description)
            .filter(Boolean)
            .join(" ")}`
        : people
          ? isHindi
            ? `आपकी निजी पारिवारिक जानकारी के अनुसार: ${people}। आप किसी नाम, उत्सव, स्थान या वर्ष के बारे में पूछ सकते हैं।`
            : `From your private family information: ${people}. You can ask me about a name, celebration, place, or year.`
          : isHindi
            ? "मैं आपकी बात सुन रहा हूँ। मेरे पास अभी पर्याप्त निजी जानकारी नहीं है। परिवार का सदस्य, फोटो का विवरण या आवाज़ की याद जोड़ें, ताकि मैं अधिक व्यक्तिगत उत्तर दे सकूँ।"
            : "I’m listening. I don’t have enough personal information yet. Add a family member, photo caption, or voice memory so I can answer more personally.";
  };
  const speakAnswer = (text: string) => {
    const locale = ({ hi: "hi-IN", as: "as-IN", bn: "bn-IN", mni: "mni-IN" } as Record<string, string>)[language] || "en-IN";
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
    const locale = ({ hi: "hi-IN", as: "as-IN", bn: "bn-IN", mni: "mni-IN" } as Record<string, string>)[language] || "en-IN";
    try {
      await recognition.current?.destroy();
      const instance = await createSpeechRecognizer("browser", locale);
      instance.onTranscript(({ text: transcript, final }) => {
        if (!final) return;
      setQuestion(transcript);
      setListening(false);
      if (transcript) void ask(transcript);
      });
      instance.onError((error) => { setListening(false); setMessage(error.message); });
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
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-label={`${label} tab`}
              className={tab === id ? "active" : ""}
              onClick={() => setRequestedTab(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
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
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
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
              <button
                className="primary big-action"
                disabled={!file || busy}
                aria-busy={busy}
                onClick={() => upload()}
              >
                {busy ? t.saving : t.savePhoto}
              </button>
            </div>
            <MemoryList
              items={memories.filter((m) => m.kind === "photo")}
              token={token}
              t={t}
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
                  placeholder="Maya"
                />
              </label>
              <label className="field">
                <span>{t.relationship}</span>
                <input
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Daughter"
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
                    setPersonName("");
                    setRelationship("");
                    setNotes("");
                    setMessage(t.savedPrivately);
                    await load();
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : t.couldNotSave);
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
                  <article key={f.id}>
                    <span>
                      <CircleUserRound />
                    </span>
                    <div>
                      <b>{f.name}</b>
                      <small>{f.relationship}</small>
                      <p>{f.notes}</p>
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
                accept="image/*"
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
      </DialogContent>
    </Dialog>
  );
}
function MemoryList({ items, token, t }: { items: MemoryItem[]; token: string; t: Record<string, string> }) {
  const [pendingId, setPendingId] = useState<number | null>(null);
  const pendingRef = useRef<number | null>(null);
  const [mediaError,setMediaError]=useState("");
  const replaceItem=async(id:number,file:File,kind:string)=>{
    if(pendingRef.current!==null)return;
    pendingRef.current=id;setPendingId(id);setMediaError("");
    try {
      const form=new FormData();form.set("id",String(id));form.set("kind",kind);form.set("file",file);
      const response=await fetch("/api/media",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Idempotency-Key":crypto.randomUUID()},body:form});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not replace file");
    } catch(error){setMediaError(error instanceof Error?error.message:"Could not replace file");}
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
    } catch(error) { setMediaError(error instanceof Error?error.message:"Could not open or delete file"); } finally {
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
    } catch(error) { setMediaError(error instanceof Error?error.message:"Could not open or delete file"); } finally {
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
                {m.happened_on || new Date(m.created_at).toLocaleDateString()}
                {m.family_member ? ` · ${m.family_member}` : ""}
              </small>
              <p>{m.description || t.tapOpen}</p>
            </div>
          </button><label className="replace-memory">Replace file (up to 4 MB)<input type="file" disabled={pendingId!==null} accept={m.kind==="photo"?"image/jpeg,image/png,image/webp,image/gif":"audio/*"} aria-label={`Replace ${m.title}`} onChange={e=>{const file=e.target.files?.[0];if(file)void replaceItem(m.id,file,m.kind);e.target.value="";}} /></label><button className="delete-memory" disabled={pendingId !== null} aria-busy={pendingId === m.id} onClick={() => void deleteItem(m.id)} aria-label={`${t.deleteMemory} ${m.title}`}>{pendingId === m.id ? "Working…" : t.deleteMemory}</button></div>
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
  as: { look: "ছবিবোৰ মন দি চাওক", changed: "সলনি হোৱা ছবিখনত টেপ কৰক", personal: "এই খেলত আপোনাৰ সাঁচি থোৱা ফটো ব্যৱহাৰ হৈছে।", fallback: "খেলটো ব্যক্তিগত কৰিবলৈ দুটা জীৱন-কাহিনীৰ ফটো যোগ কৰক।", loading: "আপোনাৰ ব্যক্তিগত ফটো সাজু হৈছে…" },
  bn: { look: "ছবিগুলো মন দিয়ে দেখুন", changed: "যে ছবিটি বদলেছে সেটিতে ট্যাপ করুন", personal: "এই খেলটিতে আপনার সেভ করা ছবি ব্যবহার হচ্ছে।", fallback: "খেলটি ব্যক্তিগত করতে জীবনকথায় দুটি ছবি যোগ করুন।", loading: "আপনার ব্যক্তিগত ছবি প্রস্তুত হচ্ছে…" },
  kha: { look: "Peit bha ïa kine ki dur", changed: "Tap ïa ka dur ba kylla", personal: "Ki dur ba phi save la pyndonkam ha kane ka game.", fallback: "Pynrung ar tylli ki life-story photo ban pynlong shimet.", loading: "Dang pynkhreh ïa ki dur shimet…" },
  mni: { look: "ফোতোশিংসি চেকশিন্না য়েংবিয়ু", changed: "হোংলবা ফোতোদা তেপ তৌবিয়ু", personal: "গেম অসিদা নহাক্কী সেভ তৌরবা ফোতো শিজিন্নরি।", fallback: "গেম অসি পার্সোনেল ওইনবা লাইফ-স্তোরীদা ফোতো অনী হাপচিল্লু।", loading: "নহাক্কী প্রাইভেত ফোতো শেম্বা লৈ…" },
  nag: { look: "Picture khan bhal para sabibi", changed: "Change hua picture te tap koribi", personal: "Eitu game te apuni save kora photo use kori ase.", fallback: "Game personal koribole life story te dui photo add koribi.", loading: "Apuni laga private photo ready kori ase…" },
};

const familiarPictureCards = ["🏠", "🌳", "☕", "🚌", "📕", "🌺", "🧺", "🎵", "🍎", "🔑", "👓", "🕰️"];

function PhotoMemoryGame({ memories, accessToken, level, close, save, language, t }: { memories: MemoryItem[]; accessToken: string; level: number; close: () => void; save: (s: number, d: number) => Promise<void>; language: string; t: Record<string, string> }) {
  const ui = pictureGameUi[language] || pictureGameUi.en;
  const photos = useMemo(() => memories.filter((item) => item.kind === "photo").slice(0, 8), [memories]);
  const [photoUrls, setPhotoUrls] = useState<Record<number, string>>({});
  const [cards, setCards] = useState<string[]>([]), [open, setOpen] = useState<number[]>([]), [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0), [locked, setLocked] = useState(false), [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [started, setStarted] = useState(Date.now()), [streak, setStreak] = useState(currentDailyStreak);
  const pictureSource = useMemo(() => {
    const privatePhotos = photos.map((item) => `photo:${item.id}`);
    return [...privatePhotos, ...familiarPictureCards.filter((item) => !privatePhotos.includes(item))];
  }, [photos]);
  const pairCount = Math.min(pictureSource.length, Math.min(8, Math.max(3, level + 2)));

  useEffect(() => {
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
    const chosen = shuffled(pictureSource, Date.now()).slice(0, pairCount);
    setCards(shuffled(chosen.flatMap((item) => [item, item]), Date.now() + 97));
    setOpen([]); setMatched([]); setMistakes(0); setLocked(false); setFinishedScore(null); setStarted(Date.now());
  }, [level, pairCount, pictureSource]);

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
    if (!token.startsWith("photo:")) return <span aria-hidden="true">{token}</span>;
    const id = Number(token.split(":")[1]), memory = photos.find((item) => item.id === id), url = photoUrls[id];
    return url ? <img src={url} alt={memory?.title || "Personal memory"} /> : <span className="photo-loading" aria-label={ui.loading}>…</span>;
  };
  return <Dialog open onOpenChange={(value) => !value && close()}><DialogContent className="game-dialog advanced-game"><DialogHeader><DialogTitle>{activityText("Photo Memories", language).name}</DialogTitle><DialogDescription>{t.level} {level}/50 · {pairCount} {t.pairs}</DialogDescription></DialogHeader>{finishedScore === null ? <><p className="personal-game-note">{photos.length >= 2 ? ui.personal : ui.fallback}</p><div className="round-status"><span>{matched.length / 2} {t.matched}</span><Progress value={cards.length ? matched.length / cards.length * 100 : 0}/><span>{mistakes} {t.misses}</span></div><div className="pair-board picture-pair-board">{cards.map((item, index) => { const visible = open.includes(index) || matched.includes(index); return <button key={`${item}-${index}`} className={`${visible ? "revealed" : ""} ${matched.includes(index) ? "matched" : ""}`} onClick={() => choose(index)} aria-label={visible ? (photos.find((photo) => `photo:${photo.id}` === item)?.title || item) : t.hiddenCard}>{visible ? renderPicture(item) : "?"}</button>; })}</div></> : <div className="result detailed-result"><span>🖼️</span><h3>{activityText("Photo Memories", language).name}</h3><div className="result-score"><strong>{finishedScore}</strong><small>{t.outOf100}</small></div><div className="result-breakdown"><div><b>{finishedScore}</b><small>{t.score}</small></div><div><b>{mistakes}</b><small>{t.misses}</small></div><div><b>{streak} 🔥</b><small>{t.dailyStreak}</small></div></div><button className="primary big-action" onClick={() => save(finishedScore, Math.round((Date.now() - started) / 1000))}>{finishedScore >= 70 && level < 50 ? `${t.continueLevel} ${level + 1}` : t.saveFinish}</button></div>}</DialogContent></Dialog>;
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
  save: (s: number, d: number) => Promise<void>;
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
  if (!name || !challenge) return null;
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
                aria-label="Game progress"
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
