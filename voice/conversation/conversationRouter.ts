import { normalizeCommand } from "../commands/commandParser";

const greetings = /^(?:hi|hello|hey|hello there|hi neurovia|hey neurovia|good morning|good afternoon|good evening|namaste|नमस्ते|हेलो)(?:\s+(?:how are you|how are you doing|कैसे हो|आप कैसे हैं))?$/i;
const wellbeing = /^(?:how are you|how are you doing|are you okay|कैसे हो|आप कैसे हैं)$/i;
const thanks = /^(?:thank you|thanks|thank you neurovia|धन्यवाद|शुक्रिया)$/i;
const farewells = /^(?:bye|goodbye|see you|बाय|अलविदा)$/i;
const identity = /^(?:who are you|what is your name|what s your name|who is neurovia|what is neurovia|tell me about neurovia|about neurovia|who made you|who created you|तुम कौन हो|आप कौन हैं|आपका नाम क्या है|न्यूरोविया क्या है|न्यूरोविया कौन है|न्यूरोविया के बारे में बताओ)$/i;
const capabilities = /^(?:what can you do|how can you help me|how can you help|what do you do|help me understand what you can do|what are you able to do|tell me what you can do|तुम क्या कर सकते हो|आप क्या कर सकते हैं|आप मेरी कैसे मदद कर सकते हैं|तुम मेरी क्या मदद कर सकते हो)$/i;
const jokes = /^(?:tell me a joke|say something funny|make me laugh|कोई चुटकुला सुनाओ)$/i;

export function quickConversationReply(rawText: string, language: string) {
  const text = normalizeCommand(rawText);
  const replies: Record<string, { greeting: string; wellbeing: string; thanks: string; bye: string; identity: string; capabilities: string }> = {
    en: {
      greeting: "Hello! I’m doing well and I’m ready to help. How can I help you today?",
      wellbeing: "I’m doing well and I’m ready to help. How are you feeling today?",
      thanks: "You’re welcome. I’m here whenever you need me.",
      bye: "Goodbye for now. Take care of yourself.",
      identity: "Hello! I’m Neurovia, your personal cognitive care companion. I'm here to help you remember the moments and people that matter, keep track of your daily routine, and practice gentle brain games with you.",
      capabilities: "I can open sections, manage reminders and games, answer questions about your family and memories, or just keep you company.",
    },
    hi: {
      greeting: "नमस्ते! मैं ठीक हूँ और आपकी मदद के लिए तैयार हूँ। आज मैं आपकी कैसे मदद कर सकता हूँ?",
      wellbeing: "मैं ठीक हूँ और आपकी मदद के लिए तैयार हूँ। आज आप कैसा महसूस कर रहे हैं?",
      thanks: "आपका स्वागत है। जब भी ज़रूरत हो, मैं आपके साथ हूँ।",
      bye: "फिर मिलेंगे। अपना ख्याल रखिएगा।",
      identity: "नमस्ते! मैं न्यूरोविया हूँ—आपका अपना देखभाल साथी। मैं आपकी यादों को सहेजने, रोज़ की दिनचर्या व दवाइयों का ध्यान रखने, और मस्तिष्क को तरोताज़ा रखने वाले खेलों में आपकी मदद के लिए हमेशा यहाँ हूँ।",
      capabilities: "मैं आपके परिवार व यादों के बारे में बता सकता हूँ, रिमाइंडर और दवाइयाँ याद दिला सकता हूँ, दिमाग की कसरत के खेल शुरू कर सकता हूँ, और जब भी आप चाहें बातचीत कर सकता हूँ।",
    },
    as: {
      greeting: "নমস্কাৰ! মই ভালেই আছোঁ আৰু আপোনাক সহায় কৰিবলৈ সাজু। আজি মই কেনেকৈ সহায় কৰিব পাৰোঁ?",
      wellbeing: "মই ভালেই আছোঁ আৰু সহায় কৰিবলৈ সাজু। আজি আপুনি কেনে অনুভৱ কৰিছে?",
      thanks: "আপোনাক স্বাগতম। যেতিয়াই প্ৰয়োজন হয় মই ইয়াত আছোঁ।",
      bye: "পুনৰ লগ পাম। নিজৰ যত্ন লওক।",
      identity: "নমস্কাৰ! মই নিউৰ’ভিয়া—আপোনাৰ ব্যক্তিগত যত্ন সংগী। আপোনাৰ স্মৃতি, দৈনন্দিন কাম আৰু মগজুৰ খেলত সহায় কৰিবলৈ মই সাজু আছোঁ।",
      capabilities: "মই আপোনাক পৰিয়াল আৰু স্মৃতিৰ বিষয়ে জনাব পাৰোঁ, সোঁৱৰণী পৰিচালনা কৰিব পাৰোঁ, আৰু মগজুৰ খেল খেলাত সহায় কৰিব পাৰোঁ।",
    },
    bn: {
      greeting: "নমস্কার! আমি ভালো আছি এবং সাহায্য করতে প্রস্তুত। আজ কীভাবে সাহায্য করতে পারি?",
      wellbeing: "আমি ভালো আছি এবং সাহায্য করতে প্রস্তুত। আজ আপনি কেমন অনুভব করছেন?",
      thanks: "আপনাকে স্বাগতম। যখনই দরকার, আমি এখানে আছি।",
      bye: "আবার দেখা হবে। নিজের যত্ন নিন।",
      identity: "নমস্কার! আমি নিউরোভিয়া—আপনার ব্যক্তিগত যত্নের সঙ্গী। আপনার স্মৃতি, দৈনন্দিন রুটিন এবং মস্তিষ্কের খেলায় সাহায্য করতে আমি সর্বদা প্রস্তুত।",
      capabilities: "আমি আপনার পরিবার ও স্মৃতি সম্পর্কে উত্তর দিতে পারি, ওষুধ ও রিমাইন্ডার মনে করাতে পারি, এবং মস্তিষ্কের অনুশীলন করাতে পারি।",
    },
    mni: {
      greeting: "নুংশিবা! ঐ শীংই অমসুং মতেং পাংনবা শেম শারে। ঙসি করিগুম্বা মতেং পাংগদগে?",
      wellbeing: "ঐ শীংই অমসুং মতেং পাংনবা শেম শারে। ঙসি নহাক কেমন অনুভব তৌরি?",
      thanks: "থাগৎচরি। নহাক্কী মতমদা ঐ মফম অসিদা লৈগনি।",
      bye: "অমুক ফাওবা। নহাক্কী মশা শেম শাবিয়ু।",
      identity: "নুংশিবা! ঐ নিউরোভিয়ানি—নহাক্কী যত্নগী মরূপনি। নহাক্কী নীংশিংবা, নোংমগী থবক অমসুং ৱাখলগী শান্ন-খোৎনবদা মতেং পাংনবা ঐ মফম অসিদা লৈরি।",
      capabilities: "ঐনা নহাক্কী ইমুং-মনুংগী ৱাফম খঙহনবা ঙম্মী, রিমাইন্ডারশিং শেন্নবা ঙম্মী অমসুং ৱাখলগী শান্ন-খোৎনবশিং হৌদোকপা ঙম্মী।",
    },
  };
  const localized = replies[language] || replies.en;
  if (greetings.test(text)) return localized.greeting;
  if (wellbeing.test(text)) return localized.wellbeing;
  if (identity.test(text)) return localized.identity;
  if (capabilities.test(text)) return localized.capabilities;
  if (jokes.test(text)) return language === "hi" ? "ज़रूर—कंप्यूटर डॉक्टर के पास क्यों गया? क्योंकि उसे वायरस हो गया था!" : "Of course! Why did the computer visit the doctor? Because it caught a virus!";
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
