import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test, { after } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const vite = await createServer({
  appType: "custom",
  configFile: false,
  root,
  resolve: { alias: { "@": root } },
  server: { middlewareMode: true, hmr: false },
});

after(async () => vite.close());

const parser = await vite.ssrLoadModule("/voice/commands/commandParser.ts");
const registry = await vite.ssrLoadModule("/voice/commands/commandRegistry.ts");
const router = await vite.ssrLoadModule("/voice/commands/commandRouter.ts");
const stateMachine = await vite.ssrLoadModule("/voice/VoiceAssistant/voiceStateMachine.ts");
const ruleInterpreter = await vite.ssrLoadModule("/voice/nlu/ruleInterpreter.ts");
const slmInterpreter = await vite.ssrLoadModule("/voice/nlu/LocalSlmInterpreter.ts");
const frontendController = await vite.ssrLoadModule("/voice/accessibility/frontendController.ts");
const conversation = await vite.ssrLoadModule("/voice/conversation/conversationRouter.ts");

test("normalizes punctuation, politeness, repeated spaces, and Unicode", () => {
  assert.equal(parser.normalizeCommand("  Please, OPEN   analysis! "), "please open analysis");
  assert.equal(parser.normalizeCommand("विश्लेषण खोलो!"), "विश्लेषण खोलो");
});

test("matches exact, natural, fuzzy, result, Hindi, and unknown commands", () => {
  const cases = [
    ["open analysis", "OPEN_ANALYSIS"],
    ["please open the analysis", "OPEN_ANALYSIS"],
    ["go to analysis page", "OPEN_ANALYSIS"],
    ["open analysys", "OPEN_ANALYSIS"],
    ["start analysis", "START_ANALYSIS"],
    ["what are my results", "READ_RESULTS"],
    ["रिमाइंडर खोलो", "OPEN_REMINDERS"],
    ["open family tree", "OPEN_FAMILY"],
    ["open voice recordings", "OPEN_VOICE_MEMORIES"],
    ["open my ai", "OPEN_PERSONAL_ASSISTANT"],
  ];
  for (const [phrase, id] of cases) assert.equal(parser.parseVoiceCommand(phrase).command?.id, id, phrase);
  assert.equal(parser.parseVoiceCommand("blah blah unrelated words").command, null);
});

test("handles casual conversation without loading the local intent model", () => {
  assert.match(conversation.quickConversationReply("hello", "en"), /Hello/);
  assert.match(conversation.quickConversationReply("how are you", "en"), /ready to help/);
  assert.match(conversation.quickConversationReply("hello how are you", "en"), /ready to help/);
  assert.match(conversation.quickConversationReply("what can you do", "en"), /open sections/);
  assert.match(conversation.quickConversationReply("tell me a joke", "en"), /computer/);
  assert.match(conversation.quickConversationReply("who is neurovia", "en"), /Neurovia/);
  assert.match(conversation.quickConversationReply("न्यूरोविया क्या है", "hi"), /न्यूरोविया/);
  assert.match(conversation.quickConversationReply("tum kaun ho", "hi"), /न्यूरोविया/);
  assert.match(conversation.quickConversationReply("neurovia kya hai", "hi"), /न्यूरोविया/);
  assert.equal(conversation.looksConversational("who is my sister"), true);
  assert.equal(conversation.looksConversational("open settings"), false);
  assert.equal(conversation.looksLikeActionRequest("open family"), true);
  assert.equal(conversation.looksLikeActionRequest("who is my sister"), false);
  assert.match(conversation.quickConversationReply("open another tab", "en"), /Photos, Voice, Family/);
});

test("recognizes core navigation and reminder phrases in Indian languages", () => {
  assert.equal(parser.parseVoiceCommand("मुझे शाम सात बजे दवाई याद दिलाना").command?.id, "ADD_REMINDER");
  assert.equal(parser.parseVoiceCommand("সন্ধ্যা সাতটায় ওষুধ খাওয়ার কথা মনে করিয়ে দাও").command?.id, "ADD_REMINDER");
  assert.equal(parser.parseVoiceCommand("মোক সন্ধিয়া সাত বজাত ঔষধ খাবলৈ মনত পেলাই দিবা").command?.id, "ADD_REMINDER");
  assert.equal(parser.parseVoiceCommand("মগজুর খেলা খোলো").command?.id, "OPEN_GAMES");
  assert.equal(parser.parseVoiceCommand("জৰুৰী সহায় লাগে").command?.id, "SEND_EMERGENCY");
});

test("accepts confirmation and cancellation in supported scripts", () => {
  assert.equal(parser.isAffirmative("হ্যাঁ"), true);
  assert.equal(parser.isAffirmative("হয়"), true);
  assert.equal(parser.isNegative("না"), true);
  assert.equal(parser.isNegative("নহয়"), true);
});

test("requires explicit confirmation language", () => {
  assert.equal(parser.isAffirmative("yes"), true);
  assert.equal(parser.isAffirmative("please yes maybe"), false);
  assert.equal(parser.isNegative("cancel"), true);
  assert.equal(registry.getCommand("LOGOUT").requiresConfirmation, true);
  assert.equal(registry.getCommand("SEND_EMERGENCY").requiresConfirmation, true);
});

test("understands generic visible-control, field, select, and numbered-option instructions", () => {
  assert.deepEqual(
    { ...ruleInterpreter.parseFrontendInstruction("enter follow-up visit in reason") },
    { kind: "SET_FIELD", target: "reason", value: "follow up visit", confidence: 0.94, source: "rules" },
  );
  assert.equal(ruleInterpreter.parseFrontendInstruction("press completed").kind, "ACTIVATE_CONTROL");
  assert.equal(ruleInterpreter.parseFrontendInstruction("select voice call for consultation type").kind, "SELECT_OPTION");
  assert.equal(ruleInterpreter.parseFrontendInstruction("choose option 3").target, "option 3");
});

test("accepts only allowlisted structured SLM output", () => {
  const registered = slmInterpreter.parseSlmOutput('{"kind":"REGISTERED_COMMAND","commandId":"OPEN_REMINDERS","confidence":0.91}');
  assert.equal(registered.commandId, "OPEN_REMINDERS");
  assert.equal(registered.source, "slm");
  assert.equal(slmInterpreter.parseSlmOutput('{"kind":"REGISTERED_COMMAND","commandId":"RUN_JAVASCRIPT","confidence":1}').kind, "UNKNOWN");
  assert.equal(slmInterpreter.parseSlmOutput('{"kind":"EVAL","target":"alert(1)","confidence":1}').kind, "UNKNOWN");
});

test("requires confirmation for risky visible controls", () => {
  assert.equal(frontendController.requiresFrontendConfirmation({ kind: "ACTIVATE_CONTROL", target: "Delete memory", confidence: 1, source: "slm" }), true);
  assert.equal(frontendController.requiresFrontendConfirmation({ kind: "ACTIVATE_CONTROL", target: "Open reminders", confidence: 1, source: "slm" }), false);
});

test("routes only registered actions and blocks unavailable role actions", async () => {
  let called = false;
  const executed = await router.routeVoiceCommand(registry.getCommand("GO_HOME"), {
    view: "progress",
    role: "patient",
    actions: { GO_HOME: () => { called = true; return { message: "Opening home." }; } },
  });
  assert.equal(executed.status, "executed");
  assert.equal(called, true);

  const blocked = await router.routeVoiceCommand(registry.getCommand("OPEN_MEMORIES"), {
    view: "overview",
    role: "doctor",
    actions: { OPEN_MEMORIES: () => ({ message: "Should not execute" }) },
  });
  assert.equal(blocked.status, "unavailable");
});

test("defines valid accessibility state transitions", () => {
  assert.equal(stateMachine.canTransitionVoiceState("IDLE", "LOADING"), true);
  assert.equal(stateMachine.canTransitionVoiceState("LISTENING", "PROCESSING"), true);
  assert.equal(stateMachine.canTransitionVoiceState("PROCESSING", "EXECUTING"), true);
  assert.equal(stateMachine.canTransitionVoiceState("EXECUTING", "SPEAKING"), true);
  assert.equal(stateMachine.canTransitionVoiceState("IDLE", "EXECUTING"), false);
});

test("microphone and status UI expose accessible semantics", async () => {
  const { VoiceButton } = await vite.ssrLoadModule("/voice/VoiceAssistant/VoiceButton.tsx");
  const { VoiceOverlay } = await vite.ssrLoadModule("/voice/VoiceAssistant/VoiceOverlay.tsx");
  const button = renderToStaticMarkup(React.createElement(VoiceButton, { state: "LISTENING", onActivate() {} }));
  assert.match(button, /aria-label="Stop listening"/);
  assert.match(button, /aria-pressed="true"/);
  const panel = renderToStaticMarkup(React.createElement(VoiceOverlay, {
    open: true,
    state: "PROCESSING",
    transcript: "open analysis",
    response: "Opening cognitive analysis.",
    status: "Processing.",
    feedback: true,
    mode: "whisper",
    settingsOpen: false,
    onClose() {}, onToggleFeedback() {}, onModeChange() {}, onToggleSettings() {},
  }));
  assert.match(panel, /aria-label="Voice assistant status"/);
  assert.match(panel, /role="status"/);
  assert.match(panel, /You said/);
});
