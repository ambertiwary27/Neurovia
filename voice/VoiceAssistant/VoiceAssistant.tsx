"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { commandRegistry, commandsForContext, getCommand } from "../commands/commandRegistry";
import { isAffirmative, isNegative, parseVoiceCommand } from "../commands/commandParser";
import { routeVoiceCommand } from "../commands/commandRouter";
import { conciseText, readMeaningfulPage } from "../accessibility/accessibilityReader";
import { registerVoiceWebMCP } from "../accessibility/registerWebMCP";
import { executeFrontendIntent, requiresFrontendConfirmation } from "../accessibility/frontendController";
import { collectVisibleControls } from "../nlu/controlCatalog";
import { LocalSlmInterpreter } from "../nlu/LocalSlmInterpreter";
import { parseFrontendInstruction } from "../nlu/ruleInterpreter";
import { looksConversational, looksLikeActionRequest, quickConversationReply } from "../conversation/conversationRouter";
import type { FrontendIntent } from "../nlu/types";
import { createSpeechRecognizer, type SpeechRecognizer } from "../speech/SpeechRecognizer";
import { getSpeechSynthesizer } from "../speech/SpeechSynthesizer";
import type { ParsedVoiceCommand, RecognitionMode, VoiceAssistantContext, VoiceCommandDefinition, VoiceState } from "../types/voice";
import { VoiceButton } from "./VoiceButton";
import { VoiceOverlay } from "./VoiceOverlay";
import { VoiceLanguageSelector } from "./VoiceLanguageSelector";
import { analyzeSpeech } from "@/lib/services/speechAnalysisService";

const MODE_KEY = "neurovia-voice-recognition-mode";
const FEEDBACK_KEY = "neurovia-voice-feedback";
const RATE_KEY = "neurovia-voice-rate";

export function VoiceAssistant({ context }: { context: VoiceAssistantContext }) {
  const [voiceState, setVoiceState] = useState<VoiceState>("IDLE");
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("");
  const [mode, setMode] = useState<RecognitionMode>(() => {
    if (typeof window === "undefined") return "browser";
    const saved = localStorage.getItem(MODE_KEY);
    return saved === "browser" || saved === "whisper" ? saved : "browser";
  });
  const [feedback, setFeedback] = useState(() => typeof window === "undefined" || localStorage.getItem(FEEDBACK_KEY) !== "false");
  const [pendingConfirmation, setPendingConfirmation] = useState<VoiceCommandDefinition | null>(null);
  const [pendingFrontendConfirmation, setPendingFrontendConfirmation] = useState<FrontendIntent | null>(null);
  const [pendingSuggestion, setPendingSuggestion] = useState<VoiceCommandDefinition | null>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const interpreterRef = useRef<LocalSlmInterpreter | null>(null);
  const lastResponseRef = useRef("");
  const mountedRef = useRef(true);
  const openRef = useRef(false);
  const continuousRef = useRef(true);
  const synthesizer = useMemo(() => getSpeechSynthesizer(), []);

  useEffect(() => {
    mountedRef.current = true;
    const savedRate = Number(localStorage.getItem(RATE_KEY));
    if (savedRate >= 0.6 && savedRate <= 1.5) synthesizer.setRate(savedRate);
    return () => {
      mountedRef.current = false;
      synthesizer.stop();
      void recognizerRef.current?.destroy();
      interpreterRef.current?.destroy();
    };
  }, [synthesizer]);

  useEffect(() => { synthesizer.setEnabled(feedback); }, [feedback, synthesizer]);

  const startListeningTurn = useCallback(async () => {
    if (!mountedRef.current || !continuousRef.current || !openRef.current) return;
    try {
      setVoiceState("LISTENING");
      const isHindi = context.language === "hi";
      setStatus(isHindi ? "सुन रहा हूँ... बोलिए।" : "Listening... speak freely.");
      await recognizerRef.current?.start();
    } catch {
      // already listening or starting
    }
  }, [context.language]);

  const announce = useCallback(async (message: string, speak = true) => {
    if (!mountedRef.current) return;
    setResponse(message);
    setStatus(message);
    lastResponseRef.current = message;
    const isHindi = /[\u0900-\u097F]/.test(message) || context.language === "hi";
    const speechLocale = isHindi ? "hi-IN" : context.locale;
    if (!speak || !feedback || !synthesizer.isEnabled()) {
      if (continuousRef.current && openRef.current) {
        setTimeout(() => void startListeningTurn(), 400);
      } else {
        setVoiceState("IDLE");
      }
      return;
    }
    setVoiceState("SPEAKING");
    try { await synthesizer.speak(message, { locale: speechLocale }); }
    catch { setStatus(`${message} Spoken feedback is unavailable on this browser.`); }
    finally {
      if (mountedRef.current) {
        if (continuousRef.current && openRef.current) {
          setTimeout(() => void startListeningTurn(), 450);
        } else {
          setVoiceState("IDLE");
        }
      }
    }
  }, [context.language, context.locale, feedback, startListeningTurn, synthesizer]);

  const builtInActions = useMemo(() => ({
    SCROLL_DOWN: () => { window.scrollBy({ top: Math.max(window.innerHeight * 0.75, 420), behavior: "smooth" }); return { message: "Scrolling down." }; },
    SCROLL_UP: () => { window.scrollBy({ top: -Math.max(window.innerHeight * 0.75, 420), behavior: "smooth" }); return { message: "Scrolling up." }; },
    READ_PAGE: () => ({ message: conciseText(context.pageSummary || readMeaningfulPage()) }),
    READ_RESULTS: () => ({ message: conciseText(context.resultsSummary || "No cognitive results are available yet.") }),
    HELP: () => ({ message: `You can say: ${commandsForContext(context.view, context.role).slice(0, 6).map((command) => command.patterns[0]).join(". ")}.` }),
    SETTINGS: () => { setSettingsOpen(true); return { message: "Voice settings opened." }; },
    ENABLE_VOICE: () => { setFeedback(true); synthesizer.setEnabled(true); localStorage.setItem(FEEDBACK_KEY, "true"); return { message: "Voice feedback is on." }; },
    DISABLE_VOICE: () => { setFeedback(false); synthesizer.setEnabled(false); localStorage.setItem(FEEDBACK_KEY, "false"); return { message: "Voice feedback is off." }; },
    REPEAT_LAST_RESPONSE: () => ({ message: lastResponseRef.current || "There is no previous response to repeat." }),
    SLOW_DOWN: () => { const rate = Math.max(0.6, synthesizer.getRate() - 0.15); synthesizer.setRate(rate); localStorage.setItem(RATE_KEY, String(rate)); return { message: "I will speak more slowly." }; },
    SPEED_UP: () => { const rate = Math.min(1.5, synthesizer.getRate() + 0.15); synthesizer.setRate(rate); localStorage.setItem(RATE_KEY, String(rate)); return { message: "I will speak more quickly." }; },
  }), [context.pageSummary, context.resultsSummary, context.role, context.view, synthesizer]);

  const execute = useCallback(async (command: VoiceCommandDefinition) => {
    setVoiceState("EXECUTING");
    setStatus(`Executing ${command.description.toLowerCase()}.`);
    try {
      const routed = await routeVoiceCommand(command, {
        view: context.view,
        role: context.role,
        actions: { ...context.actions, ...builtInActions },
      });
      await announce(routed.result.message);
    } catch {
      setVoiceState("ERROR");
      await announce("That command could not be completed. Please try again.");
    }
  }, [announce, builtInActions, context.actions, context.role, context.view]);

  const executeFrontend = useCallback(async (intent: FrontendIntent) => {
    setVoiceState("EXECUTING");
    setStatus("Carrying out the requested on-screen action.");
    try {
      const result = await executeFrontendIntent(intent);
      await announce(result.message);
    } catch {
      setVoiceState("ERROR");
      await announce("That on-screen action could not be completed. Please try again.");
    }
  }, [announce]);

  const handleParsedCommand = useCallback(async (parsed: ParsedVoiceCommand) => {
    if (!parsed.command) {
      if (parsed.suggestion) {
        setPendingSuggestion(parsed.suggestion);
        await announce(`I am not certain. Did you mean ${parsed.suggestion.patterns[0]}?`);
      } else {
        await announce("I didn't understand that command. You can say help to hear available commands.");
      }
      return;
    }
    if (parsed.command.requiresConfirmation) {
      setPendingConfirmation(parsed.command);
      const prompt = parsed.command.id === "LOGOUT"
        ? "Are you sure you want to sign out? Say yes to confirm or no to cancel."
        : "Are you sure you want to notify your caregiver that you need emergency help? Say yes to confirm or no to cancel.";
      await announce(prompt);
      return;
    }
    await execute(parsed.command);
  }, [announce, execute]);

  const converse = useCallback(async (clean: string) => {
    const quickReply = quickConversationReply(clean, context.language);
    if (quickReply) {
      await announce(quickReply);
      return;
    }
    if (!context.converse) {
      await announce("I can help with Neurovia and the controls visible on this screen. Say help to hear suggestions.");
      return;
    }
    setVoiceState("EXECUTING");
    setStatus("Thinking about your question.");
    try {
      const result = await context.converse(clean);
      await announce(result.message);
    } catch {
      setVoiceState("ERROR");
      await announce("I couldn’t answer that just now. Please try again.");
    }
  }, [announce, context]);

  const processTranscript = useCallback(async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    setTranscript(clean);
    setVoiceState("PROCESSING");
    setStatus(`You said: ${clean}`);

    // Background acoustic & linguistic biomarker analysis
    try {
      const words = clean.split(/\s+/).length;
      const estimatedDurationMs = Math.max(1500, words * 450);
      const analysis = analyzeSpeech(clean, estimatedDurationMs);
      fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "speech:save",
          transcript: clean,
          durationMs: estimatedDurationMs,
          wordsPerMinute: analysis.wordsPerMinute,
          hesitationCount: analysis.hesitationCount,
          repetitionCount: analysis.repetitionCount,
          fillerWordCount: analysis.fillerWordCount,
          uniqueWordRatio: analysis.uniqueWordRatio,
          avgSentenceLength: analysis.avgSentenceLength,
          sentimentScore: analysis.sentimentScore,
          analysisJson: analysis,
        }),
      }).catch(() => {});
    } catch {}

    if (/(?:^|\s)(?:bye|goodbye|see you|bye bye|stop|exit|अलविदा|बंद करो|बस करो|चुप रहो|रुक जाओ)(?:\s|$)/i.test(clean)) {
      continuousRef.current = false;
      const isHindi = /[\u0900-\u097F]/.test(clean) || context.language === "hi";
      const byeReply = isHindi ? "फिर मिलेंगे! अपना ध्यान रखिए।" : "Goodbye! Tap Voice anytime you want to talk.";
      await announce(byeReply);
      setTimeout(() => {
        if (mountedRef.current) closeVoiceSession();
      }, 1500);
      return;
    }

    if (pendingConfirmation || pendingFrontendConfirmation || pendingSuggestion) {
      if (isAffirmative(clean)) {
        const command = pendingConfirmation || pendingSuggestion;
        const frontendIntent = pendingFrontendConfirmation;
        setPendingConfirmation(null);
        setPendingFrontendConfirmation(null);
        setPendingSuggestion(null);
        if (command) await execute(command);
        else if (frontendIntent) await executeFrontend(frontendIntent);
        return;
      }
      if (isNegative(clean)) {
        setPendingConfirmation(null);
        setPendingFrontendConfirmation(null);
        setPendingSuggestion(null);
        await announce("Cancelled.");
        return;
      }
      await announce("Please say yes to confirm or no to cancel.");
      return;
    }
    const parsed = parseVoiceCommand(clean);
    if (parsed.command) {
      await handleParsedCommand(parsed);
      return;
    }

    const quickReply = quickConversationReply(clean, context.language);
    // Questions and informal conversation use the existing protected assistant.
    // The local SLM is reserved for unresolved action requests, so casual speech
    // never waits for a large model download.
    if (quickReply || looksConversational(clean) || !looksLikeActionRequest(clean)) {
      await converse(clean);
      return;
    }

    const ruleIntent = parseFrontendInstruction(clean);
    if (ruleIntent) {
      if (requiresFrontendConfirmation(ruleIntent)) {
        setPendingFrontendConfirmation(ruleIntent);
        await announce(`Are you sure you want to ${ruleIntent.target}? Say yes to confirm or no to cancel.`);
      } else {
        await executeFrontend(ruleIntent);
      }
      return;
    }

    setVoiceState("LOADING");
    setStatus("Understanding your request with the private language model.");
    try {
      const interpreter = interpreterRef.current || new LocalSlmInterpreter();
      interpreterRef.current = interpreter;
      interpreter.onStatus((message) => {
        if (mountedRef.current) setStatus(message);
      });
      const intent = await interpreter.interpret({
        transcript: clean,
        view: context.view,
        role: context.role,
        language: context.language,
        commands: commandRegistry
          .filter((command) => !command.roles || command.roles.includes(context.role))
          .map((command) => ({ id: command.id, description: command.description, examples: command.patterns.slice(0, 4) })),
        controls: collectVisibleControls(),
      });
      if (intent.confidence < 0.62 || intent.kind === "UNKNOWN") {
        await handleParsedCommand(parsed);
        return;
      }
      if (intent.kind === "REGISTERED_COMMAND" && intent.commandId) {
        const command = getCommand(intent.commandId);
        if (command) await handleParsedCommand({ command, confidence: intent.confidence, normalizedText: clean });
        else await announce("That action is not available.");
        return;
      }
      if (requiresFrontendConfirmation(intent)) {
        setPendingFrontendConfirmation(intent);
        await announce(`Are you sure you want to ${intent.target}? Say yes to confirm or no to cancel.`);
        return;
      }
      await executeFrontend(intent);
    } catch {
      await announce("I couldn’t match that request to this screen. Try saying the name of the button or tab you want.");
    }
  }, [announce, context.language, context.role, context.view, converse, execute, executeFrontend, handleParsedCommand, pendingConfirmation, pendingFrontendConfirmation, pendingSuggestion]);

  const processTranscriptRef = useRef(processTranscript);
  useEffect(() => {
    processTranscriptRef.current = processTranscript;
  }, [processTranscript]);

  const closeVoiceSession = useCallback(() => {
    continuousRef.current = false;
    openRef.current = false;
    synthesizer.stop();
    void recognizerRef.current?.stop();
    setOpen(false);
    setVoiceState("IDLE");
    setStatus(context.language === "hi" ? "वॉइस सहायक बंद हुआ।" : "Voice assistant closed.");
  }, [context.language, synthesizer]);

  const connectRecognizer = useCallback((recognizer: SpeechRecognizer, selectedMode: RecognitionMode) => {
    recognizerRef.current = recognizer;
    recognizer.onStatus((message) => {
      if (!mountedRef.current) return;
      setStatus(message);
      if (message.startsWith("Listening")) setVoiceState("LISTENING");
      if (message.includes("Transcribing") || message.includes("Processing")) setVoiceState("PROCESSING");
    });
    recognizer.onError((error) => {
      if (!mountedRef.current) return;
      if (selectedMode === "whisper" && error.code === "model-load-failed") return;
      if (error.code === "no-speech" && continuousRef.current && openRef.current) {
        const prompt = context.language === "hi" ? "मैं सुन रहा हूँ... बोलिए।" : "Still listening... speak whenever you're ready.";
        setStatus(prompt);
        setTimeout(() => {
          if (mountedRef.current && continuousRef.current && openRef.current) {
            recognizerRef.current?.start().catch(() => {});
          }
        }, 500);
        return;
      }
      setVoiceState("ERROR");
      setStatus(error.message);
      setResponse(error.message);
      if (feedback) void synthesizer.speak(error.message, { locale: context.locale }).catch(() => undefined);
    });
    recognizer.onTranscript((result) => {
      if (!result.final) return;
      void recognizer.stop().then(() => processTranscriptRef.current(result.text));
    });
  }, [context.language, context.locale, feedback, synthesizer]);

  const activate = useCallback(async () => {
    if (open && (voiceState === "LISTENING" || voiceState === "SPEAKING" || voiceState === "PROCESSING")) {
      closeVoiceSession();
      return;
    }
    openRef.current = true;
    continuousRef.current = true;
    setOpen(true);
    synthesizer.stop();
    setTranscript("");
    setResponse("");
    setVoiceState("LOADING");
    setStatus(mode === "whisper" ? "Preparing the private speech model." : "Preparing microphone.");
    try {
      await recognizerRef.current?.destroy();
      const locale = context.language === "hi" ? "hi-IN" : context.locale;
      const recognizer = await createSpeechRecognizer(mode, locale);
      connectRecognizer(recognizer, mode);
      await recognizer.start();
      setVoiceState("LISTENING");
      setStatus(context.language === "hi" ? "सुन रहा हूँ... बोलिए。" : "Listening... speak freely.");
    } catch (error) {
      if (!mountedRef.current) return;
      if (mode === "whisper") {
        try {
          await recognizerRef.current?.destroy();
          setMode("browser");
          localStorage.setItem(MODE_KEY, "browser");
          setResponse("");
          setStatus("The private speech model is unavailable, so I switched to faster browser speech.");
          const locale = context.language === "hi" ? "hi-IN" : context.locale;
          const fallback = await createSpeechRecognizer("browser", locale);
          connectRecognizer(fallback, "browser");
          await fallback.start();
          setVoiceState("LISTENING");
          return;
        } catch {}
      }
      setVoiceState("ERROR");
      const message = error instanceof Error ? error.message : "Voice assistant could not start.";
      setStatus(message);
      setResponse(message);
    }
  }, [closeVoiceSession, connectRecognizer, context.language, context.locale, mode, open, synthesizer, voiceState]);

  const changeMode = useCallback((next: RecognitionMode) => {
    void recognizerRef.current?.destroy();
    recognizerRef.current = null;
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
    setStatus(next === "whisper" ? "Local Whisper selected." : "Browser speech selected.");
  }, []);

  const toggleFeedback = useCallback(() => {
    const next = !feedback;
    setFeedback(next);
    synthesizer.setEnabled(next);
    localStorage.setItem(FEEDBACK_KEY, String(next));
    setStatus(`Voice feedback ${next ? "enabled" : "disabled"}.`);
  }, [feedback, synthesizer]);

  const changeLanguage = useCallback(async (next: string) => {
    void context.onLanguageChange?.(next);
    const isHindi = next === "hi";
    setStatus(`Voice language: ${isHindi ? "हिन्दी" : "English"}.`);
    const newLocale = isHindi ? "hi-IN" : "en-IN";
    try {
      await recognizerRef.current?.destroy();
      const recognizer = await createSpeechRecognizer(mode, newLocale);
      connectRecognizer(recognizer, mode);
      if (continuousRef.current && openRef.current) {
        await recognizer.start();
        setVoiceState("LISTENING");
        setStatus(isHindi ? "सुन रहा हूँ... बोलिए。" : "Listening... speak freely.");
      }
    } catch {}
  }, [connectRecognizer, context, mode]);

  useEffect(() => registerVoiceWebMCP(
    { ...context.actions, ...builtInActions },
    () => context.view,
    () => context.pageSummary,
  ), [builtInActions, context.actions, context.pageSummary, context.view]);

  return (
    <div className="voice-access-root">
      <div className="sr-only" aria-live="polite" aria-atomic="true">{status}</div>
      <VoiceOverlay
        open={open}
        state={voiceState}
        transcript={transcript}
        response={response}
        status={status}
        feedback={feedback}
        mode={mode}
        suggestions={commandsForContext(context.view, context.role).slice(0, 3).map((command) => command.patterns[0])}
        settingsOpen={settingsOpen}
        language={context.language}
        onClose={closeVoiceSession}
        onToggleFeedback={toggleFeedback}
        onModeChange={changeMode}
        onToggleSettings={() => setSettingsOpen((current) => !current)}
        onSelectSuggestion={(text) => void processTranscript(text)}
        onLanguageChange={changeLanguage}
      />
      <VoiceLanguageSelector language={context.language} onChange={changeLanguage} />
      <VoiceButton state={voiceState} language={context.language} onActivate={() => void activate()} />
    </div>
  );
}
