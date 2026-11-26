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
import { analyzeSpeech } from "@/lib/services/speechAnalysisService";
import { useTranslation, LOCALE_BY_LANGUAGE, LANGUAGES_META, normalizeLanguage, getDictionary } from "@/lib/i18n";

const MODE_KEY = "neurovia-voice-recognition-mode";
const FEEDBACK_KEY = "neurovia-voice-feedback";
const RATE_KEY = "neurovia-voice-rate";

export function VoiceAssistant({ context }: { context: VoiceAssistantContext }) {
  const { dict } = useTranslation();
  const v = dict.voice;
  const vr = v.responses;
  const normalizedLang = normalizeLanguage(context.language);
  const resolvedLocale = LOCALE_BY_LANGUAGE[normalizedLang] || context.locale || "en-IN";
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
      setStatus(v.listeningPrompt);
      await recognizerRef.current?.start();
    } catch {
      // already listening or starting
    }
  }, [v.listeningPrompt]);

  const announce = useCallback(async (message: string, speak = true) => {
    if (!mountedRef.current) return;
    setResponse(message);
    setStatus(message);
    lastResponseRef.current = message;
    const isHindi = /[\u0900-\u097F]/.test(message) && normalizedLang === "en";
    const speechLocale = isHindi ? "hi-IN" : resolvedLocale;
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
    catch { setStatus(`${message} ${v.spokenUnavailableSuffix}`); }
    finally {
      if (mountedRef.current) {
        if (continuousRef.current && openRef.current) {
          setTimeout(() => void startListeningTurn(), 450);
        } else {
          setVoiceState("IDLE");
        }
      }
    }
  }, [feedback, normalizedLang, resolvedLocale, startListeningTurn, synthesizer, v.spokenUnavailableSuffix]);

  const builtInActions = useMemo(() => ({
    SCROLL_DOWN: () => { window.scrollBy({ top: Math.max(window.innerHeight * 0.75, 420), behavior: "smooth" }); return { message: vr.scrollingDown }; },
    SCROLL_UP: () => { window.scrollBy({ top: -Math.max(window.innerHeight * 0.75, 420), behavior: "smooth" }); return { message: vr.scrollingUp }; },
    READ_PAGE: () => ({ message: conciseText(context.pageSummary || readMeaningfulPage()) }),
    READ_RESULTS: () => ({ message: conciseText(context.resultsSummary || vr.noCognitiveResults) }),
    HELP: () => ({ message: `${vr.generalHelp} ${commandsForContext(context.view, context.role).slice(0, 6).map((command) => command.patterns[0]).join(". ")}.` }),
    SETTINGS: () => { setSettingsOpen(true); return { message: vr.settingsOpened }; },
    ENABLE_VOICE: () => { setFeedback(true); synthesizer.setEnabled(true); localStorage.setItem(FEEDBACK_KEY, "true"); return { message: vr.feedbackOn }; },
    DISABLE_VOICE: () => { setFeedback(false); synthesizer.setEnabled(false); localStorage.setItem(FEEDBACK_KEY, "false"); return { message: vr.feedbackOff }; },
    REPEAT_LAST_RESPONSE: () => ({ message: lastResponseRef.current || vr.noPreviousResponse }),
    SLOW_DOWN: () => { const rate = Math.max(0.6, synthesizer.getRate() - 0.15); synthesizer.setRate(rate); localStorage.setItem(RATE_KEY, String(rate)); return { message: vr.speakSlower }; },
    SPEED_UP: () => { const rate = Math.min(1.5, synthesizer.getRate() + 0.15); synthesizer.setRate(rate); localStorage.setItem(RATE_KEY, String(rate)); return { message: vr.speakFaster }; },
  }), [context.pageSummary, context.resultsSummary, context.role, context.view, synthesizer, vr]);

  const execute = useCallback(async (command: VoiceCommandDefinition) => {
    setVoiceState("EXECUTING");
    setStatus(`${vr.carryingOutAction} (${command.description.toLowerCase()})`);
    try {
      const routed = await routeVoiceCommand(command, {
        view: context.view,
        role: context.role,
        actions: { ...context.actions, ...builtInActions },
      });
      await announce(routed.result.message);
    } catch {
      setVoiceState("ERROR");
      await announce(vr.cmdFailed);
    }
  }, [announce, builtInActions, context.actions, context.role, context.view, vr]);

  const executeFrontend = useCallback(async (intent: FrontendIntent) => {
    setVoiceState("EXECUTING");
    setStatus(vr.carryingOutAction);
    try {
      const result = await executeFrontendIntent(intent);
      await announce(result.message);
    } catch {
      setVoiceState("ERROR");
      await announce(vr.actionFailed);
    }
  }, [announce, vr]);

  const handleParsedCommand = useCallback(async (parsed: ParsedVoiceCommand) => {
    if (!parsed.command) {
      if (parsed.suggestion) {
        setPendingSuggestion(parsed.suggestion);
        await announce(`${vr.didNotUnderstand} (${parsed.suggestion.patterns[0]})`);
      } else {
        await announce(vr.didNotUnderstand);
      }
      return;
    }
    if (parsed.command.requiresConfirmation) {
      setPendingConfirmation(parsed.command);
      const prompt = parsed.command.id === "LOGOUT"
        ? vr.confirmSignOut
        : vr.confirmEmergency;
      await announce(prompt);
      return;
    }
    await execute(parsed.command);
  }, [announce, execute, vr]);

  const converse = useCallback(async (clean: string) => {
    const quickReply = quickConversationReply(clean, context.language);
    if (quickReply) {
      await announce(quickReply);
      return;
    }
    if (!context.converse) {
      await announce(vr.generalHelp);
      return;
    }
    setVoiceState("EXECUTING");
    setStatus(vr.thinking);
    try {
      const result = await context.converse(clean);
      await announce(result.message);
    } catch {
      setVoiceState("ERROR");
      await announce(vr.couldNotAnswer);
    }
  }, [announce, context, vr]);

  const processTranscript = useCallback(async (rawText: string) => {
    const clean = rawText.trim();
    if (!clean) return;
    setTranscript(clean);
    setVoiceState("PROCESSING");
    setStatus(`${v.youSaidLabel}: ${clean}`);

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
      await announce(vr.goodbye);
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
        await announce(dict.common.cancel);
        return;
      }
      await announce(vr.confirmYesNo);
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
        await announce(`${vr.confirmYesNo} (${ruleIntent.target})`);
      } else {
        await executeFrontend(ruleIntent);
      }
      return;
    }

    setVoiceState("LOADING");
    setStatus(vr.preparingSlm);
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
        else await announce(vr.actionUnavailable);
        return;
      }
      if (requiresFrontendConfirmation(intent)) {
        setPendingFrontendConfirmation(intent);
        await announce(`${vr.confirmYesNo} (${intent.target})`);
        return;
      }
      await executeFrontend(intent);
    } catch {
      await announce(vr.unmatchedAction);
    }
  }, [announce, context.language, context.role, context.view, converse, dict.common.cancel, execute, executeFrontend, handleParsedCommand, pendingConfirmation, pendingFrontendConfirmation, pendingSuggestion, v.youSaidLabel, vr]);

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
    setStatus(vr.closed);
  }, [synthesizer, vr.closed]);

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
        setStatus(vr.stillListening);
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
      if (feedback) void synthesizer.speak(error.message, { locale: resolvedLocale }).catch(() => undefined);
    });
    recognizer.onTranscript((result) => {
      if (!result.final) return;
      void recognizer.stop().then(() => processTranscriptRef.current(result.text));
    });
  }, [feedback, resolvedLocale, synthesizer, vr.stillListening]);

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
    setStatus(mode === "whisper" ? vr.preparingWhisper : vr.preparingMic);
    try {
      await recognizerRef.current?.destroy();
      const recognizer = await createSpeechRecognizer(mode, resolvedLocale);
      connectRecognizer(recognizer, mode);
      await recognizer.start();
      setVoiceState("LISTENING");
      setStatus(v.listeningPrompt);
    } catch (error) {
      if (!mountedRef.current) return;
      if (mode === "whisper") {
        try {
          await recognizerRef.current?.destroy();
          setMode("browser");
          localStorage.setItem(MODE_KEY, "browser");
          setResponse("");
          setStatus(vr.whisperUnavailableFallback);
          const fallback = await createSpeechRecognizer("browser", resolvedLocale);
          connectRecognizer(fallback, "browser");
          await fallback.start();
          setVoiceState("LISTENING");
          return;
        } catch {}
      }
      setVoiceState("ERROR");
      const message = error instanceof Error ? error.message : vr.couldNotStart;
      setStatus(message);
      setResponse(message);
    }
  }, [closeVoiceSession, connectRecognizer, mode, open, resolvedLocale, synthesizer, v.listeningPrompt, voiceState, vr]);

  const changeMode = useCallback((next: RecognitionMode) => {
    void recognizerRef.current?.destroy();
    recognizerRef.current = null;
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
    setStatus(next === "whisper" ? vr.whisperSelected : vr.browserSelected);
  }, [vr.browserSelected, vr.whisperSelected]);

  const toggleFeedback = useCallback(() => {
    const next = !feedback;
    setFeedback(next);
    synthesizer.setEnabled(next);
    localStorage.setItem(FEEDBACK_KEY, String(next));
    setStatus(next ? vr.feedbackOn : vr.feedbackOff);
  }, [feedback, synthesizer, vr.feedbackOff, vr.feedbackOn]);

  const changeLanguage = useCallback(async (next: string) => {
    void context.onLanguageChange?.(next);
    const nextNorm = normalizeLanguage(next);
    const nextDict = getDictionary(nextNorm);
    const nextLabel = LANGUAGES_META[nextNorm].nativeName;
    setStatus(`${nextDict.nav.switchLanguage}: ${nextLabel}`);
    const newLocale = LOCALE_BY_LANGUAGE[nextNorm] || "en-IN";
    try {
      await recognizerRef.current?.destroy();
      const recognizer = await createSpeechRecognizer(mode, newLocale);
      connectRecognizer(recognizer, mode);
      if (continuousRef.current && openRef.current) {
        await recognizer.start();
        setVoiceState("LISTENING");
        setStatus(nextDict.voice.listeningPrompt);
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
      <VoiceButton state={voiceState} language={context.language} onActivate={() => void activate()} />
    </div>
  );
}
