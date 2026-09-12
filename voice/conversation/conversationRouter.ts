import { normalizeCommand } from "../commands/commandParser";

const greetings = /^(?:hi|hello|hey|hello there|hi neurovia|hey neurovia|good morning|good afternoon|good evening|namaste|नमस्ते|हेलो)(?:\s+(?:how are you|how are you doing|कैसे हो|आप कैसे हैं))?$/i;
const wellbeing = /^(?:how are you|how are you doing|are you okay|कैसे हो|आप कैसे हैं)$/i;
const thanks = /^(?:thank you|thanks|thank you neurovia|धन्यवाद|शुक्रिया)$/i;
const farewells = /^(?:bye|goodbye|see you|बाय|अलविदा)$/i;
const identity = /^(?:who are you|what is your name|what s your name|तुम कौन हो|आपका नाम क्या है)$/i;
const capabilities = /^(?:what can you do|how can you help me|help me understand what you can do|तुम क्या कर सकते हो|आप मेरी कैसे मदद कर सकते हैं)$/i;
const jokes = /^(?:tell me a joke|say something funny|make me laugh|कोई चुटकुला सुनाओ)$/i;

export function quickConversationReply(rawText: string, language: string) {
  const text = normalizeCommand(rawText);
  const replies: Record<string, { greeting: string; wellbeing: string; thanks: string; bye: string }> = {
    en: { greeting: "Hello! I’m doing well and I’m ready to help. How can I help you today?", wellbeing: "I’m doing well and I’m ready to help. How are you feeling today?", thanks: "You’re welcome. I’m here whenever you need me.", bye: "Goodbye for now. Take care." },
    hi: { greeting: "नमस्ते! मैं ठीक हूँ और आपकी मदद के लिए तैयार हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?", wellbeing: "मैं ठीक हूँ और आपकी मदद के लिए तैयार हूँ। आज आप कैसे महसूस कर रहे हैं?", thanks: "आपका स्वागत है। जब भी ज़रूरत हो, मैं यहाँ हूँ।", bye: "फिर मिलेंगे। अपना ध्यान रखिए।" },
    as: { greeting: "নমস্কাৰ! মই ভালেই আছোঁ আৰু আপোনাক সহায় কৰিবলৈ সাজু। আজি মই কেনেকৈ সহায় কৰিব পাৰোঁ?", wellbeing: "মই ভালেই আছোঁ আৰু সহায় কৰিবলৈ সাজু। আজি আপুনি কেনে অনুভৱ কৰিছে?", thanks: "আপোনাক স্বাগতম। যেতিয়াই প্ৰয়োজন হয় মই ইয়াত আছোঁ।", bye: "পুনৰ লগ পাম। নিজৰ যত্ন লওক।" },
    bn: { greeting: "নমস্কার! আমি ভালো আছি এবং সাহায্য করতে প্রস্তুত। আজ কীভাবে সাহায্য করতে পারি?", wellbeing: "আমি ভালো আছি এবং সাহায্য করতে প্রস্তুত। আজ আপনি কেমন অনুভব করছেন?", thanks: "আপনাকে স্বাগতম। যখনই দরকার, আমি এখানে আছি।", bye: "আবার দেখা হবে। নিজের যত্ন নিন।" },
    mni: { greeting: "নুংশিবা! ঐ শীংই অমসুং মতেং পাংনবা শেম শারে। ঙসি করিগুম্বা মতেং পাংগদগে?", wellbeing: "ঐ শীংই অমসুং মতেং পাংনবা শেম শারে। ঙসি নহাক কেমন অনুভব তৌরি?", thanks: "থাগৎচরি। নহাক্কী মতমদা ঐ মফম অসিদা লৈগনি।", bye: "অমুক ফাওবা। নহাক্কী মশা শেম শাবিয়ু।" },
  };
  const localized = replies[language] || replies.en;
  if (greetings.test(text)) return localized.greeting;
  if (wellbeing.test(text)) return localized.wellbeing;
  if (identity.test(text)) return language === "hi" ? "मैं न्यूरोविया हूँ—आपकी यादों, दिनचर्या, खेलों और देखभाल में मदद करने वाला वॉइस सहायक।" : "I’m Neurovia, your voice assistant for memories, daily routines, cognitive games and care support.";
  if (capabilities.test(text)) return language === "hi" ? "मैं पेज खोल सकता हूँ, रिमाइंडर और खेल चला सकता हूँ, पेज पढ़ सकता हूँ और आपकी सुरक्षित यादों से उत्तर दे सकता हूँ।" : "I can open sections, manage reminders and games, read the page, and answer from your securely saved memories.";
  if (jokes.test(text)) return language === "hi" ? "ज़रूर—कंप्यूटर डॉक्टर के पास क्यों गया? क्योंकि उसे वायरस हो गया था!" : "Of course. Why did the computer visit the doctor? Because it caught a virus!";
  if (thanks.test(text)) return localized.thanks;
  if (farewells.test(text)) return localized.bye;
  if (/\b(?:other|another)\s+tab\b/i.test(text)) return language === "hi"
    ? "कृपया टैब का नाम बोलें: फ़ोटो, आवाज़, परिवार, मेरा AI या गोपनीयता।"
    : "Please name the tab you want: Photos, Voice, Family, My AI, or Privacy.";
  return null;
}

export function looksConversational(rawText: string) {
  const text = normalizeCommand(rawText);
  if (!text) return false;
  return /^(?:hi|hello|hey|good morning|good afternoon|good evening|who|what|when|where|why|how|is|are|do|does|did|can|could|would|tell me|please tell|i feel|i am feeling|i m feeling|मुझे|मैं|कौन|क्या|कब|कहाँ|क्यों|कैसे)\b/i.test(text)
    || /\b(?:feel|feeling|worried|confused|lonely|sad|happy|family|sister|brother|mother|father|doctor|medicine|memory)\b/i.test(text);
}

export function looksLikeActionRequest(rawText: string) {
  return /^(?:click|tap|press|activate|choose|select|open|show|start|play|mark|check|join|save|submit|continue|next|close|delete|remove|record|connect|scroll|go|take me|upload|add|set|change|enter|type|write|fill|focus|move|खोल|दिखा|शुरू|चलो|जोड़|याद दिला|খোল|দেখাও|শুরু|যোগ|মনত পেলাই|খোলক|দিয়ক|হাপচিল্লু|হৌরো)\b/i.test(normalizeCommand(rawText));
}
