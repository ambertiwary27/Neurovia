import { env, context, withRuntime } from "@/lib/server/runtime";
import { assistantInputSchema, validateStrict } from "@/lib/validation";
import {
  directMemoryAnswer,
  retrieveMemories,
  type RagDocument,
} from "../../../lib/ml/rag";

type AssistantEnv = {
  DB: typeof env.DB;
  FREE_LLM_BASE_URL?: string;
  FREE_LLM_API_KEY?: string;
  FREE_LLM_MODEL?: string;
};

type Profile = {
  email: string;
  role: "patient" | "caregiver";
  linked_patient_email: string | null;
};

async function identity() {
  const user=context().user;
  const runtime=env as AssistantEnv;
  const profile=await runtime.DB.prepare("SELECT email,role,linked_patient_email FROM profiles WHERE email=?").bind(user.id).first<Profile>();
  if(!profile)return null;
  const link=profile.role==="caregiver"?await runtime.DB.prepare("SELECT patient_id FROM caregiver_patient_links WHERE caregiver_id=? AND status='active' ORDER BY id DESC LIMIT 1").bind(user.id).first<{patient_id:string}>():null;
  return {runtime,email:user.id,patientEmail:profile.role==="caregiver"?link?.patient_id:profile.role==="patient"?profile.email:null};
}

function urgent(question: string) {
  const text = question.toLowerCase();
  return [
    "suicide", "kill myself", "hurt myself", "self harm", "end my life",
    "आत्महत्या", "खुद को मार", "मर जाना", "जीना नहीं",
  ].some((phrase) => text.includes(phrase));
}

function privateAnswer(question: string, language: string, context: string) {
  const urgentCopy: Record<string, string> = {
    en: "I’m really sorry you’re feeling this way. Please do not stay alone. Call a trusted family member or caregiver now, and contact local emergency services if you may be in immediate danger.",
    hi: "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं। कृपया अभी अकेले न रहें। किसी भरोसेमंद परिवारजन या देखभालकर्ता को तुरंत बुलाएँ और यदि तत्काल खतरा हो तो स्थानीय आपातकालीन सेवा से संपर्क करें।",
    as: "আপুনি এনে অনুভৱ কৰাৰ বাবে মই বৰ দুখিত। অনুগ্ৰহ কৰি এতিয়া অকলে নাথাকিব। তৎক্ষণাত এজন বিশ্বাসযোগ্য পৰিয়ালৰ সদস্য বা যত্নকাৰীক মাতক আৰু জৰুৰী বিপদ হ'লে স্থানীয় জৰুৰীকালীন সেৱাত যোগাযোগ কৰক।",
    bn: "আপনি এমন বোধ করায় আমি সত্যিই দুঃখিত। দয়া করে এখন একা থাকবেন না। অবিলম্বে আপনার বিশ্বস্ত কোনো পরিবারের সদস্য বা পরিচর্যাকারীকে ডাকুন এবং জরুরি বিপদ থাকলে স্থানীয় জরুরি পরিষেবায় যোগাযোগ করুন।",
    ta: "நீங்கள் இவ்வாறு உணர்வதற்கு நான் மிகவும் வருந்துகிறேன். தயவுசெய்து இப்போது தனியாக இருக்காதீர்கள். நம்பகமான குடும்ப உறுப்பினர் அல்லது பராமரிப்பாளரை உடனே அழையுங்கள்; அவசர உதவி தேவைப்பட்டால் உள்ளூர் அவசர சேவையைத் தொடர்பு கொள்ளுங்கள்.",
    mr: "तुम्हाला असे वाटत असल्याबद्दल मला खूप वाईट वाटत आहे. कृपया आता एकटे राहू नका. विश्वासू कुटुंबीय किंवा काळजीवाहकांना लगेच बोलवा आणि तातडीचा धोका असल्यास स्थानिक आपत्कालीन सेवेशी संपर्क साधा.",
    mni: "অদোম অসুম্না খঞ্জবগী ঐ থমোই শোক্না নুংঙাইতে। চানবিদুনা হৌজিক মথন্তা লৈবিগনু। থাজনিংঙাই ওইবা ইমূংগী মীওই নৎত্রগা সেবাকৎপা অমবু খুদক্তা কৌবিয়ু অমসুং অথুবা তেংবাং দরকার ওইরবদি লমদম অসিগী ইমর্জেন্সি সর্বিসতা পাউ পীবিয়ু।",
    kha: "Nga sngewlem shisha ba phi sngew kumne. Sngewbha wat sah marwei mynta. Khot kloi ia uwei uba ha-iing ne u nongsumar ba phi shaniah, bad pyntip sha ki nongiarap ba kyrkieh lada don ka jingma.",
    nag: { en: "" }.en || "Moi bisi dukh pai ase apuni eneka feel kori ase. Etu homoi akela nathakibi. Joldi biswas kora ghor-manu nohoile caregiver-ke matibi aru dorkar hole emergency service-ke phone koribi.",
  };
  if (urgent(question)) {
    return urgentCopy[language] || urgentCopy.en;
  }
  const savedPrefix: Record<string, string> = {
    en: `I’m listening. From your securely saved information: ${context}`,
    hi: `मैं आपकी बात सुन रहा हूँ। आपकी सुरक्षित यादों में यह जानकारी मिली: ${context}`,
    as: `মই আপোনাৰ কথা শুনি আছোঁ। আপোনাৰ সুৰক্ষিত তথ্যত এইখিনি পোৱা গ'ল: ${context}`,
    bn: `আমি আপনার কথা শুনছি। আপনার সুরক্ষিত তথ্যে এটি পাওয়া গেছে: ${context}`,
    ta: `நான் கேட்கிறேன். உங்கள் பாதுகாப்பான தகவலில் இருந்து: ${context}`,
    mr: `मी ऐकत आहे. तुमच्या सुरक्षित माहितीमधून हे सापडले: ${context}`,
    mni: `ঐ তাবা হৌরি। নহাক্কী অশোই-অঙাম থোকহন্দবা মেমোরিদগী ফংবা পাউ: ${context}`,
    kha: `Nga dang sngap. Na ki jingkynmaw ba la sumar bha jong phi: ${context}`,
    nag: `Moi huni ase. Apunar bhal pora rakha kotha pora: ${context}`,
  };
  if (context) {
    return savedPrefix[language] || savedPrefix.en;
  }
  const clean = question.toLowerCase();
  const isHindiDetected = language === "hi" || /[\u0900-\u097F]|\b(?:kaun|kya|aap|tum|namaste|madad|batao)\b/i.test(question);
  const effectiveLang = language === "en" && isHindiDetected ? "hi" : language;
  const introCopy: Record<string, string> = {
    en: "I’m Neurovia, your personal cognitive care companion. I'm here to help you remember cherished moments and family, keep track of your daily routine and medications, and practice gentle brain games with you.",
    hi: "नमस्ते! मैं न्यूरोविया हूँ—आपका शांत, सुरक्षित और व्यक्तिगत देखभाल साथी। मैं आपकी यादों को सहेजने, दवाइयों व दिनचर्या का ध्यान रखने, और दिमाग को सक्रिय रखने वाले अभ्यासों में आपकी मदद करता हूँ।",
    as: "নমস্কাৰ! মই নিউৰ'ভিয়া—আপোনাৰ শান্ত, সুৰক্ষিত ব্যক্তিগত যত্ন সংগী। মই আপোনাৰ মৰমৰ স্মৃতিবোৰ সাঁচি ৰখাত, দৈনন্দিন ৰুটিন ও দৰবৰ সময় মনত পেলোৱাত আৰু সহজ মগজুৰ ব্যায়ামত সহায় কৰোঁ।",
    bn: "নমস্কার! আমি নিউরোভিয়া—আপনার শান্ত, নিরাপদ ব্যক্তিগত পরিচর্যা সঙ্গী। আপনার প্রিয় স্মৃতি ও পরিবারের কথা মনে রাখতে, দৈনন্দিন নিয়ম ও ওষুধের সময় মনে করাতে এবং সহজ মস্তিষ্কের খেলায় সাহায্য করতে আমি এখানে আছি।",
    ta: "வணக்கம்! நான் நியூரோவியா — உங்கள் அமைதியான, பாதுகாப்பான அறிவாற்றல் பராமரிப்புத் துணைவர். உங்கள் அன்பான நினைவுகள், அன்றாட நடைமுறை மற்றும் மருந்துகளை நினைவில் கொள்ளவும் எளிய மூளைப் பயிற்சிகளைச் செய்யவும் உதவுகிறேன்.",
    mr: "नमस्कार! मी न्युरोव्हिया आहे — तुमचा शांत, सुरक्षित आणि वैयक्तিক काळजी साथीदार. तुमच्या आठवणी जपणे, दैनंदिन वेळापत्रक व औषधे लक्षात ठेवणे आणि सोपे मेंदूचे खेळ खेळण्यात मी मदत करतो.",
    mni: "খুরুমজরি! ঐ নুউরোভিয়া নি — নহাক্কী অশোই-অঙাম থোকহন্দবা সেবাকৎপা মরুপ। ঐনা নহাক্কী নুংশিবা নীংশিংবশিং, নুমিৎ খুদিংগী থৌরম অমসুং হিদাক-লাংথক নীংশিংবদা মতেং পাংগনি।",
    kha: "Khublei! Nga dei u Neurovia—u paralok sumar jingsngewthuh jong phi. Nga iarap ban kynmaw ia ki jingjia ba kordor, ka rukom im man la ka sngi bad ki dawai, bad ban leh ia ki jingialehkai pyrkhat ba jem.",
    nag: "Khublei / Namaste! Moi Neurovia ase — apunar bhal pora care kora sathi. Moi apunar purana yaad, dawai homoi aru sob din-raat kam yaad rakhile aru dimag laga halka game khelile modot kore.",
  };
  if (/(?:who is neurovia|what is neurovia|who are you|what are you|tell me about neurovia|what can you do|how can you help|neurovia kya hai|neurovia kaun hai|tum kaun ho|aap kaun ho|न्यूरोविया कौन|न्यूरोविया क्या|तुम कौन हो|आप कौन हैं|आप क्या कर सकते)/i.test(clean)) {
    return introCopy[effectiveLang] || introCopy.en;
  }
  const fallbackCopy: Record<string, string> = {
    en: "I’m listening. You can tell me about your day, family, memories or worries. Add memories or family details first for more personal answers.",
    hi: "मैं आपकी बात सुन रहा हूँ। आप मुझे अपने दिन, परिवार, यादों या चिंता के बारे में बता सकते हैं। अधिक व्यक्तिगत उत्तर के लिए पहले कुछ यादें या परिवार की जानकारी जोड़ें।",
    as: "মই আপোনাৰ কথা শুনি আছোঁ। আপোনাৰ দিনটো, পৰিয়াল বা স্মৃতিৰ বিষয়ে মোক ক'ব পাৰে। ব্যক্তিগত উত্তৰৰ বাবে প্ৰথমে কিছু স্মৃতি বা পৰিয়ালৰ তথ্য যোগ দিয়ক।",
    bn: "আমি আপনার কথা শুনছি। আপনার দিন, পরিবার, স্মৃতি বা চিন্তার কথা আমাকে বলতে পারেন। আরও ব্যক্তিগত উত্তরের জন্য প্রথমে কিছু স্মৃতি বা পরিবারের তথ্য যোগ করুন।",
    ta: "நான் கேட்டுக்கொண்டிருக்கிறேன். உங்கள் நாள், குடும்பம், நினைவுகள் அல்லது கவலைகளைப் பற்றி என்னிடம் பேசலாம். மேலும் தனிப்பட்ட பதில்களுக்கு முதலில் குடும்பம் மற்றும் நினைவுத் தகவலைச் சேர்க்கவும்.",
    mr: "मी तुमचे म्हणणे ऐकत आहे. तुम्ही तुमच्या दिवसाविषयी, कुटुंबाविषयी किंवा आठवणींविषयी मला सांगू शकता. अधिक वैयक्तিক उत्तरांसाठी कृपया काही आठवणी किंवा कुटुंबाची माहिती जोडा.",
    mni: "ঐ নহাক্কী ক্থা তাবা হৌরি। অদোম্না নহাক্কী নুমিৎ, ইমূং নৎত্রগা নীংশিংবশিংগী মতাংদা হায়বিবা য়াগনি। অহেনবা পাউখুমগীদমক অহানবদা নীংশিংবা খরা হাপ্পিয়ু।",
    kha: "Nga dang sngap ia phi. Phi lah ban iathuh shaphang ka sngi, ka iing ka sem, ne ki jingkynmaw jong phi. Bynrap shwa ia ki jingtip jong ka iing na ka bynta ki jubab ba kham jan.",
    nag: "Moi huni ase. Apuni din, ghor-manu nohoile purana yaad kotha koi dibo pare. Aro bhal jawab pabo karne agey yaad aru ghor-manu kotha rakhibi.",
  };
  return fallbackCopy[effectiveLang] || fallbackCopy.en;
}

async function handlePOST(request: Request) {
  const auth = await identity();
  if (!auth?.patientEmail) return Response.json({ error: "Sign in or connect a patient" }, { status: 401 });

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const validation = validateStrict(assistantInputSchema, rawBody);
  if (!validation.success) {
    return Response.json({ error: validation.error, validationErrors: validation.errors }, { status: 400 });
  }

  const question = validation.data.question;
  const language = validation.data.language || "en";

  const [familyRows, memoryRows, patientDetails] = await Promise.all([
    auth.runtime.DB.prepare(
      "SELECT name,relationship,notes FROM family_members WHERE patient_email=? ORDER BY id DESC LIMIT 30",
    ).bind(auth.patientEmail).all<{ name: string; relationship: string; notes: string }>(),
    auth.runtime.DB.prepare(
      "SELECT title,description,happened_on,family_member FROM memory_items WHERE patient_email=? ORDER BY COALESCE(happened_on,created_at) DESC LIMIT 40",
    ).bind(auth.patientEmail).all<{ title: string; description: string; happened_on: string | null; family_member: string }>(),
    auth.runtime.DB.prepare(
      `SELECT doctor_name,clinic_name,next_appointment,medications,allergies,medical_conditions,
       accessibility_needs,caregiver_name,favorite_activities,favorite_food,favorite_music,
       daily_routine,comfort_notes,distress_triggers,help_instructions
       FROM patient_details WHERE patient_email=?`,
    ).bind(auth.patientEmail).first<Record<string, string>>(),
  ]);
  const profileLabels: Record<string, string> = {
    doctor_name: "Doctor", clinic_name: "Clinic", next_appointment: "Upcoming appointment",
    medications: "Medicines and timings", allergies: "Allergies", medical_conditions: "Medical conditions",
    accessibility_needs: "Accessibility support", caregiver_name: "Primary caretaker",
    favorite_activities: "Favourite activities", favorite_food: "Favourite food",
    favorite_music: "Favourite music", daily_routine: "Daily routine",
    comfort_notes: "Comfort preferences", distress_triggers: "Distress triggers",
    help_instructions: "How to help",
  };
  const documents: RagDocument[] = [
    ...familyRows.results.map((item: { name: string; relationship: string; notes: string }, index: number) => ({
      id: `family-${index}`,
      source: "family" as const,
      name: item.name,
      relationship: item.relationship,
      text: `${item.name} is the patient's ${item.relationship}${item.notes ? `. ${item.notes}` : ""}`,
    })),
    ...memoryRows.results.map((item: { title: string; description: string; happened_on: string | null; family_member: string }, index: number) => ({
      id: `memory-${index}`,
      source: "memory" as const,
      title: item.title,
      text: `${item.title}${item.happened_on ? `, on ${item.happened_on}` : ""}${item.family_member ? `, with ${item.family_member}` : ""}${item.description ? `. ${item.description}` : ""}`,
    })),
    ...Object.entries(patientDetails || {})
      .filter(([, value]) => String(value || "").trim())
      .map(([key, value]) => ({
        id: `profile-${key}`,
        source: "profile" as const,
        title: profileLabels[key] || key,
        text: `${profileLabels[key] || key}: ${String(value).trim()}`,
      })),
  ];
  const retrieved = retrieveMemories(question, documents, 6);
  const selected = retrieved;
  const context = selected.map((document) => document.text).join("\n").slice(0, 6000);
  const directAnswer = directMemoryAnswer(question, selected, language);

  if (directAnswer) {
    return Response.json({
      answer: directAnswer,
      mode: "private",
      retrieval: "intent-aware patient memory RAG",
      sourcesUsed: selected.map((document) => document.source),
    });
  }

  if (urgent(question) || !auth.runtime.FREE_LLM_BASE_URL) {
    return Response.json({
      answer: privateAnswer(question, language, context.slice(0, 900)),
      mode: "private",
      retrieval: "BM25-style lexical RAG",
      sourcesUsed: selected.map((document) => document.source),
    });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const baseUrl = auth.runtime.FREE_LLM_BASE_URL.replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        ...(auth.runtime.FREE_LLM_API_KEY
          ? { authorization: `Bearer ${auth.runtime.FREE_LLM_API_KEY}` }
          : {}),
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: auth.runtime.FREE_LLM_MODEL || "microsoft/Phi-4-mini-instruct",
        temperature: 0.2,
        max_tokens: 260,
        messages: [
          {
            role: "developer",
            content: `You are Neurovia, a calm cognitive-care companion. Reply in ${({ en: "simple English", hi: "simple Hindi", as: "simple Assamese", bn: "simple Bengali", kha: "simple Khasi", mni: "simple Meitei (Manipuri)", nag: "simple Nagamese", ta: "simple Tamil", mr: "simple Marathi" } as Record<string, string>)[language] || "simple English"}. Be warm, brief and concrete. Use saved context only when relevant; never invent memories. Do not diagnose or replace clinicians. For medical concerns, suggest contacting a qualified professional. Saved patient context:\n${context || "No saved context yet."}`,
          },
          { role: "user", content: question },
        ],
      }),
    });
    if (!response.ok) throw new Error("Online assistant unavailable");
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const answer = data.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("Empty answer");
    return Response.json({
      answer,
      mode: "online",
      model: auth.runtime.FREE_LLM_MODEL || "microsoft/Phi-4-mini-instruct",
      retrieval: "BM25-style lexical RAG",
      sourcesUsed: selected.map((document) => document.source),
    });
  } catch {
    return Response.json({ answer: privateAnswer(question, language, context.slice(0, 900)), mode: "private" });
  } finally {
    clearTimeout(timer);
  }
}

export const POST = withRuntime(handlePOST);

export const runtime = "nodejs";
