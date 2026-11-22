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
  const hindi = language === "hi";
  if (urgent(question)) {
    return hindi
      ? "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं। कृपया अभी अकेले न रहें। किसी भरोसेमंद परिवारजन या देखभालकर्ता को तुरंत बुलाएँ और यदि तत्काल खतरा हो तो स्थानीय आपातकालीन सेवा से संपर्क करें।"
      : "I’m really sorry you’re feeling this way. Please do not stay alone. Call a trusted family member or caregiver now, and contact local emergency services if you may be in immediate danger.";
  }
  if (context) {
    return hindi
      ? `मैं आपकी बात सुन रहा हूँ। आपकी सुरक्षित यादों में यह जानकारी मिली: ${context}`
      : `I’m listening. From your securely saved information: ${context}`;
  }
  const clean = question.toLowerCase();
  const isHindi = hindi || /[\u0900-\u097F]|\b(?:kaun|kya|aap|tum|namaste|madad|batao)\b/i.test(question);
  if (/(?:who is neurovia|what is neurovia|who are you|what are you|tell me about neurovia|what can you do|how can you help|neurovia kya hai|neurovia kaun hai|tum kaun ho|aap kaun ho|न्यूरोविया कौन|न्यूरोविया क्या|तुम कौन हो|आप कौन हैं|आप क्या कर सकते)/i.test(clean)) {
    return isHindi
      ? "नमस्ते! मैं न्यूरोविया हूँ—आपका शांत, सुरक्षित और व्यक्तिगत देखभाल साथी। मैं आपकी यादों को सहेजने, दवाइयों व दिनचर्या का ध्यान रखने, और दिमाग को सक्रिय रखने वाले अभ्यासों में आपकी मदद करता हूँ।"
      : "I’m Neurovia, your personal cognitive care companion. I'm here to help you remember cherished moments and family, keep track of your daily routine and medications, and practice gentle brain games with you.";
  }
  return hindi
    ? "मैं आपकी बात सुन रहा हूँ। आप मुझे अपने दिन, परिवार, यादों या चिंता के बारे में बता सकते हैं। अधिक व्यक्तिगत उत्तर के लिए पहले कुछ यादें या परिवार की जानकारी जोड़ें।"
    : "I’m listening. You can tell me about your day, family, memories or worries. Add memories or family details first for more personal answers.";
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
            content: `You are Neurovia, a calm cognitive-care companion. Reply in ${({ en: "simple English", hi: "simple Hindi", as: "simple Assamese", bn: "simple Bengali", mni: "simple Meitei (Manipuri)" } as Record<string, string>)[language]}. Be warm, brief and concrete. Use saved context only when relevant; never invent memories. Do not diagnose or replace clinicians. For medical concerns, suggest contacting a qualified professional. Saved patient context:\n${context || "No saved context yet."}`,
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
