# Neurovia voice accessibility

## Purpose and safety boundary

Voice is an alternative frontend input for the existing Neurovia application. It calls the same React actions used by touch, mouse, and keyboard controls. It does not duplicate authentication, database writes, reminders, emergency logic, or media storage.

Only commands in the explicit registry can execute. Voice text is never evaluated as code. Sign-out and emergency alerts require a separate spoken **yes** confirmation. A low-confidence match is suggested rather than executed.

## Architecture

| Layer | Files | Responsibility |
| --- | --- | --- |
| UI | `voice/VoiceAssistant/*` | Floating microphone, status panel, settings, ARIA live output, state display |
| Recognition | `voice/speech/*Recognizer*`, `whisper.worker.ts` | Pluggable recognizer interface, browser fallback, lazy on-device Whisper worker |
| Language | `voice/i18n.ts`, `VoiceLanguageSelector.tsx` | Saved English, Hindi, Assamese, Bengali and Meitei/Manipuri locale selection |
| Speech output | `voice/speech/SpeechSynthesizer.ts` | One abstraction over the browser Speech Synthesis API |
| Commands | `voice/commands/*` | Registry, normalization, fuzzy intent matching, role/context checks, routing |
| Natural-language understanding | `voice/nlu/*` | Rule-first parsing, visible-control catalogue, and lazy local SLM interpretation |
| Generic frontend control | `voice/accessibility/frontendController.ts` | Safely activates visible controls and edits labelled fields through normal DOM events |
| Reading | `voice/accessibility/accessibilityReader.ts` | Concise semantic DOM fallback; structured application summaries are preferred |
| Automation accessibility | `registerWebMCP.ts` | Feature-detected tools that reuse existing navigation and page-summary actions |

The global assistant is mounted once in `NeuroviaApp`. The older header reader and the personal-memory assistant now use the same speech abstractions. The global assistant can also pass conversational questions to the existing authenticated personal-memory RAG endpoint.

## Natural-language SLM

Neurovia uses **SmolLM2-135M-Instruct** through Transformers.js as its optional local small language model. The model is Apache-2.0 licensed, requires no paid API key, and runs in a Web Worker using quantized ONNX weights. It is substantially lighter than the previous Qwen2.5-0.5B model and is lazy-loaded only when the direct command parser and deterministic UI-language parser cannot confidently understand an action request.

The default model is `onnx-community/SmolLM2-135M-Instruct-ONNX-MHA`. It can be replaced without changing the voice UI:

```bash
NEXT_PUBLIC_VOICE_SLM_MODEL=onnx-community/SmolLM2-135M-Instruct-ONNX-MHA npm run dev
```

The SLM is an **intent router**, not an autonomous agent. It may return only one allowlisted intent: a registered command, activate a currently visible control, fill/focus a labelled field, select an existing option, read a visible element, or unknown. Its output is parsed as constrained JSON, validated, and resolved against the live accessibility tree. It cannot execute JavaScript, call arbitrary APIs, bypass authentication, or invent backend actions.

### Understanding flow

1. Try the fast registered-command and fuzzy matcher.
2. Recognize clear control phrases such as “enter follow-up in reason” without loading a model.
3. Answer greetings and ordinary social phrases immediately without loading a model.
4. Route all informal, personal, or open-ended questions to the existing authenticated memory assistant without loading the local intent model.
5. If an unusual action request is still unresolved, lazy-load SmolLM2 and provide only the current role, page, approved commands, and visible accessible controls.
6. Validate the returned intent against the command registry and current DOM.
7. Call the same click, input, change, and React actions used by touch or keyboard.
8. Require spoken confirmation for risky actions.

No transcript is persisted by this layer.

## Recognition modes

**Browser speech (default):** New devices start with the browser recognizer for the fastest, most reliable first-run experience. Users can explicitly choose Local Whisper in Voice settings when on-device privacy is preferred.

**Local Whisper:** On first microphone use, the worker lazy-loads Transformers.js 3.8.1 and `onnx-community/whisper-tiny.en` from their public CDNs. For non-English interface locales it selects multilingual `onnx-community/whisper-tiny`. Model inference runs in the worker with WebGPU when available and WASM otherwise. Browser caching avoids downloading the model every time. Recorded audio is held only in memory, sent to the worker, and discarded after transcription. If the runtime or model cannot load, Neurovia automatically switches that device to browser speech instead of leaving the interface in an error or loading state.

**Browser speech (recommended):** Faster start and broader low-powered-device compatibility. Depending on browser/vendor, recognition may use a browser-operated online service.

The model can be changed at build time:

```bash
NEXT_PUBLIC_WHISPER_MODEL=onnx-community/whisper-base.en npm run dev
```

No environment variable is required for the default model.

## Multilingual speech and optional Flask adapter

The voice selector supports English (`en-IN`), Hindi (`hi-IN`), Assamese (`as-IN`), Bengali (`bn-IN`) and Meitei/Manipuri (`mni-IN`). The selected preference is saved through the existing patient profile. Browser recognition receives the same locale, and browser speech synthesis selects the closest available operating-system voice.

For Safari or browsers without SpeechRecognition, `backend/voice_service.py` provides optional Flask endpoints: `POST /api/voice/transcribe`, `POST /api/voice/process`, and `POST /api/voice/speak`. The transcription provider is replaceable and is prepared for an AI4Bharat IndicConformer checkpoint via `INDICCONFORMER_MODEL`; it returns a simple 503 response when that optional dependency is not installed. Audio is processed in memory and is not logged. The current hosted Neurovia Site does not run this optional Flask process; configure `NEXT_PUBLIC_VOICE_BACKEND_URL` and deploy the Flask service separately before using it as a server fallback.

## Supported commands

The parser accepts aliases, polite wording, punctuation, minor misspellings, and selected Hindi aliases.

- Navigation: `go home`, `go back`, `open dashboard`, `open analysis`, `open results`, `open profile`, `open reminders`, `open games`, `open memories`, `open photos`, `open voice recordings`, `open family`, `open my AI`, `open privacy tab`, `open care team`, `open safety zone`; Hindi, Assamese, Bengali and Meitei aliases are included for core reminders, games, memories, care-team, safety and emergency actions.
- Cognitive workflow: `start analysis`, `start recommended game`, `show results`, `show previous analysis`
- Page control: `scroll up`, `scroll down`, `read this page`, `read results`, `explain my result`
- Application: `add reminder`, `upload a file`, `help`, `logout`, `emergency`, `voice settings`
- Accessibility: `enable voice`, `disable voice`, `repeat`, `slow down`, `speed up`

Natural variations are also supported. For example, “I want to check whether I have medicine today” can resolve to reminders even though it is not a hard-coded phrase.

Greetings such as “hello”, “how are you”, “thank you” and “goodbye” answer instantly. Personal questions such as “who is my sister?” or “what medicine do I take?” use the same protected, patient-scoped RAG assistant available in the My AI tab. If the Family dialog is open, each tab is a direct target, so “open voice tab”, “open family tab”, and “open my AI” stay inside that dialog.

## Full on-screen control

The assistant can operate currently visible, accessible controls without adding duplicate application logic:

- Activate buttons, tabs and links: “press completed”, “choose family”, “join the video call”, “save safety zone”.
- Choose a numbered game answer: “option two”.
- Fill labelled fields: “enter follow-up visit in reason”, “set zone name to home”.
- Select an existing dropdown option: “select voice call for consultation type”.
- Focus uploads and inputs: “focus the photo field”. File selection itself remains a protected browser action.
- Read a visible area: “read the appointments section”.
- Close or continue modal workflows: “close”, “continue”, “next”, “save”.

Controls must have a usable accessible name. If a component is disabled, hidden, absent for the current role, or unavailable in the current workflow, voice control does not bypass that state.

Commands are filtered by account role. For example, doctors cannot open a patient-only memories dialog. `start analysis` does not call a new API; it opens the existing cognitive game workflow because Neurovia updates its analysis after completed games.

## Running and testing

```bash
npm run dev
npm run test
npm run lint
```

Manual microphone test:

1. Open `/dashboard` over HTTPS and sign in.
2. Select **Voice**, then allow microphone access.
3. With Local Whisper selected, wait for the one-time model download. Say a command and tap **Stop**; the 12-second safety timer also stops recording.
4. Say a natural action request that is not in the registry, such as “I would like to see whether I have any medicine due today.” Only unresolved action requests may load the one-time SmolLM2 model.
5. Test a visible control, field, select menu and numbered game option. Verify that the same UI handlers run as touch/keyboard input.
6. Verify the transcript, spoken response, active view, focus/scroll result, and ARIA live status.
7. Test denied permission, no speech, offline first load, feedback OFF, keyboard activation, iPhone Safari, Android Chrome, and desktop Chrome/Edge/Firefox.
8. Switch to Browser speech to validate the fallback separately.
9. Say `logout` and verify nothing happens until a second recording says `yes`. Repeat for `emergency`, delete, and location-consent removal with suitable test accounts.

Automated tests cover normalization, natural/fuzzy/Hindi matching, unknown commands, confirmation rules, context/role routing, state transitions, and ARIA control markup.

## Browser and mobile compatibility

- TTS uses Speech Synthesis and available operating-system voices; voice quality/language coverage differs by device.
- Local Whisper needs `getUserMedia`, `MediaRecorder`, Web Audio, module workers, WebAssembly, and an HTTPS origin. WebGPU is optional.
- Local SmolLM2 uses a module worker, WebAssembly and optionally WebGPU. Its first download is substantially larger than the direct command parser, so deterministic commands remain the fast path.
- Browser speech is strongest in Chromium and Safari implementations and can be unavailable in Firefox.
- The microphone is touch- and keyboard-accessible and respects safe-area insets. The status panel is capped to the mobile viewport and scrolls independently.
- A future native Android/iOS app can replace `SpeechRecognizer` and `SpeechSynthesizer` implementations without changing the command registry or app actions.

## Privacy and known limitations

- Microphone audio and transcripts are not logged or persisted by this feature.
- The first local-model use needs a network connection to fetch runtime/model files; subsequent availability depends on browser cache retention. Greetings and personal questions do not wait for the local intent model. Unresolved SLM requests time out instead of remaining in a permanent loading state.
- SmolLM2-135M-Instruct is free to run and Apache-2.0 licensed, but model downloads still use the user's bandwidth and device memory. No third-party inference API is called.
- Public Local Whisper and SmolLM2 model downloads do not require an API key. An API key is needed only if a separately configured hosted inference provider requires one.
- After one local-model failure or timeout, Neurovia uses its fast built-in understanding for the rest of that page session instead of repeatedly downloading or showing a stuck loading state.
- The lightweight SmolLM2 model can still misunderstand ambiguous requests. Low-confidence results do not execute; important actions require confirmation.
- For maximum supply-chain control and offline-first deployment, self-host a pinned Transformers.js bundle and model files, then update the worker runtime/model URLs.
- Tiny Whisper is optimized for speed and may be less accurate for accents, noisy rooms, soft speech, names, or long utterances. Commands should be short.
- Hardware microphone permission and real TTS voice availability cannot be fully proven by unit tests; each target device/browser must pass the manual matrix before clinical or production reliance.
- This accessibility feature is supportive and does not make Neurovia a medical device or an emergency-service replacement.
# Mobile dialog regression fix

Game and family/memory portal dialogs now reset the independent CSS `translate`
property as well as `transform` when anchored to the mobile viewport. Previously,
Tailwind's centering translate remained active and moved half the dialog outside
the viewport even though the mobile top/left coordinates were correct.

Mobile family tabs wrap into three columns with large touch targets; every panel
uses a single-column, shrinkable layout. Dialog content remains vertically
scrollable, including game results and next-level controls. No application action,
API, authentication, or game scoring logic was changed.

Regression checks: at 360, 390 and 430px widths, open each game and its result;
switch Photos → Voice → Family → My AI → Privacy; verify dialog left edge is
inside the viewport, close control remains accessible, and bottom actions can be
reached by scrolling. Repeat with touch-device emulation and enlarged text.
