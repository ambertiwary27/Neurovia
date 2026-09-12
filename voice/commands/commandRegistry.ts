import type { VoiceCommandDefinition, VoiceCommandId, VoiceRole, VoiceView } from "../types/voice";

export const commandRegistry: VoiceCommandDefinition[] = [
  { id: "GO_HOME", category: "navigation", description: "Go to the Neurovia home view", patterns: ["go home", "open home", "take me home", "home page", "होम खोलो", "घर चलो"] },
  { id: "GO_BACK", category: "navigation", description: "Return to the previous view", patterns: ["go back", "previous page", "take me back", "back", "वापस जाओ", "पीछे जाओ"] },
  { id: "OPEN_DASHBOARD", category: "navigation", description: "Open the care dashboard", patterns: ["open dashboard", "go to dashboard", "show dashboard", "open overview"] },
  { id: "OPEN_ANALYSIS", category: "navigation", description: "Open cognitive progress and analysis", patterns: ["open analysis", "go to analysis", "show analysis", "take me to analysis", "open progress", "विश्लेषण खोलो", "प्रगति दिखाओ"] },
  { id: "OPEN_RESULTS", category: "navigation", description: "Open cognitive results", patterns: ["open results", "go to results", "show my results", "view results"] },
  { id: "OPEN_PROFILE", category: "navigation", description: "Open patient or doctor information", patterns: ["open profile", "show profile", "open patient information", "show my information"] },
  { id: "OPEN_REMINDERS", category: "navigation", description: "Open reminders", patterns: ["open reminders", "show reminders", "go to reminders", "what are my reminders", "रिमाइंडर खोलो", "रिमाइंडर दिखाओ", "রিমাইন্ডার দেখাও", "সোঁৱৰাই দিয়াবোৰ খোলক"] },
  { id: "OPEN_GAMES", category: "navigation", description: "Open cognitive games", patterns: ["open games", "show games", "play games", "go to games", "open brain garden", "गेम खोलो", "खेल खोलो", "মগজুর খেলা খোলো", "মগজুৰ খেল খোলক"] },
  { id: "OPEN_MEMORIES", category: "navigation", description: "Open private photos and memories", patterns: ["open memories", "show my memories", "open photos", "show my photos", "open photo tab", "আমার স্মৃতি খোলো", "মোৰ স্মৃতি খোলক", "ইমুংগী স্মৃতি খোল্লু"], roles: ["patient"] },
  { id: "OPEN_VOICE_MEMORIES", category: "navigation", description: "Open private voice recordings", patterns: ["open voice memories", "open voice recordings", "show recordings", "open voice tab", "show my recordings"], roles: ["patient"] },
  { id: "OPEN_FAMILY", category: "navigation", description: "Open the family tree", patterns: ["open family", "show my family", "open family tree", "show family tree", "open family tab"], roles: ["patient"] },
  { id: "OPEN_PERSONAL_ASSISTANT", category: "navigation", description: "Open the personal memory assistant", patterns: ["open personal assistant", "open my ai", "open ai tab", "talk about my memories"], roles: ["patient"] },
  { id: "OPEN_MEMORY_PRIVACY", category: "navigation", description: "Open memory privacy controls", patterns: ["open memory privacy", "open privacy tab", "show memory privacy"], roles: ["patient"] },
  { id: "OPEN_CARE_TEAM", category: "navigation", description: "Open doctors and appointments", patterns: ["open care team", "show doctors", "open appointments", "open doctor", "ডাক্তারের অ্যাপয়েন্টমেন্ট খুলুন", "ডাক্তাৰৰ এপইণ্টমেণ্ট খোলক"] },
  { id: "OPEN_SAFETY", category: "navigation", description: "Open the safety zone", patterns: ["open safety", "open safety zone", "show location boundary", "open location", "নিরাপত্তা জোন খোলো", "সুৰক্ষা অঞ্চল খোলক"] },
  { id: "START_ANALYSIS", category: "analysis", description: "Begin a cognitive assessment through an existing game", patterns: ["start analysis", "begin analysis", "run analysis", "start a new analysis"] },
  { id: "START_RECOMMENDED_GAME", category: "analysis", description: "Start the recommended cognitive game", patterns: ["start recommended game", "play recommended game", "start game", "begin game"], roles: ["patient"] },
  { id: "SHOW_RESULTS", category: "analysis", description: "Show current cognitive results", patterns: ["show results", "show my result", "what is my result", "show cognitive score"] },
  { id: "SHOW_PREVIOUS_RESULTS", category: "analysis", description: "Show previous cognitive decisions", patterns: ["show previous analysis", "show previous results", "show result history", "show decision history"] },
  { id: "ADD_REMINDER", category: "application", description: "Open the existing add-reminder form", patterns: ["add reminder", "create reminder", "new reminder", "schedule reminder", "मुझे शाम सात बजे दवाई याद दिलाना", "সন্ধ্যা সাতটায় ওষুধ খাওয়ার কথা মনে করিয়ে দাও", "মোক সন্ধিয়া সাত বজাত ঔষধ খাবলৈ মনত পেলাই দিবা"], roles: ["patient", "caregiver"] },
  { id: "UPLOAD_FILE", category: "application", description: "Open the existing private memories upload area", patterns: ["upload a file", "upload file", "add a photo", "upload photo"], roles: ["patient"] },
  { id: "SCROLL_UP", category: "page", description: "Scroll up", patterns: ["scroll up", "move up", "page up", "ऊपर जाओ"] },
  { id: "SCROLL_DOWN", category: "page", description: "Scroll down", patterns: ["scroll down", "move down", "page down", "नीचे जाओ"] },
  { id: "READ_PAGE", category: "page", description: "Read a concise summary of this page", patterns: ["read this page", "read page", "what is on this page", "describe this page", "यह पेज पढ़ो", "पेज पढ़ो"] },
  { id: "READ_RESULTS", category: "page", description: "Read the current cognitive results", patterns: ["read results", "read the results", "explain this result", "explain my result", "what are my results"] },
  { id: "HELP", category: "application", description: "Hear relevant voice commands", patterns: ["help", "voice help", "what can i say", "available commands", "show commands", "मदद", "कमांड बताओ"] },
  { id: "LOGOUT", category: "application", description: "Sign out of Neurovia", patterns: ["logout", "log out", "sign out", "logout of neurovia"], requiresConfirmation: true },
  { id: "SEND_EMERGENCY", category: "application", description: "Notify the connected caregiver", patterns: ["emergency", "send emergency", "i need help", "notify my caregiver", "आपातकाल", "জরুরি সাহায্য", "জৰুৰী সহায় লাগে", "মদত পায়বৰো"], roles: ["patient"], requiresConfirmation: true },
  { id: "SETTINGS", category: "application", description: "Open voice settings", patterns: ["voice settings", "open voice settings", "settings"] },
  { id: "ENABLE_VOICE", category: "accessibility", description: "Enable spoken feedback", patterns: ["enable voice", "turn on voice feedback", "voice feedback on"] },
  { id: "DISABLE_VOICE", category: "accessibility", description: "Disable spoken feedback", patterns: ["disable voice", "turn off voice feedback", "voice feedback off", "stop talking"] },
  { id: "REPEAT_LAST_RESPONSE", category: "accessibility", description: "Repeat the last response", patterns: ["repeat", "say that again", "repeat last response"] },
  { id: "SLOW_DOWN", category: "accessibility", description: "Speak more slowly", patterns: ["slow down", "speak slower", "talk slower"] },
  { id: "SPEED_UP", category: "accessibility", description: "Speak more quickly", patterns: ["speed up", "speak faster", "talk faster"] },
];

export function getCommand(id: VoiceCommandId) {
  return commandRegistry.find((command) => command.id === id);
}

export function commandsForContext(view: VoiceView, role: VoiceRole) {
  const relevantIds: Partial<Record<VoiceView, VoiceCommandId[]>> = {
    overview: ["OPEN_ANALYSIS", "OPEN_REMINDERS", "OPEN_GAMES", "READ_PAGE"],
    progress: ["READ_RESULTS", "SHOW_PREVIOUS_RESULTS", "OPEN_GAMES", "GO_HOME"],
    reminders: ["ADD_REMINDER", "READ_PAGE", "GO_HOME"],
    games: ["START_RECOMMENDED_GAME", "READ_PAGE", "GO_HOME"],
    "care-team": ["READ_PAGE", "GO_HOME", "OPEN_PROFILE"],
    safety: ["READ_PAGE", "GO_HOME", "SEND_EMERGENCY"],
  };
  const ids = [...(relevantIds[view] || []), "HELP" as VoiceCommandId, "GO_BACK" as VoiceCommandId];
  return ids
    .map((id) => getCommand(id))
    .filter((command): command is VoiceCommandDefinition => Boolean(command && (!command.roles || command.roles.includes(role))));
}
