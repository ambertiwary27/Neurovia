# Neurovia visual design system

This document defines the shared visual language used throughout Neurovia. It is presentation-only: authentication, data access, ML models, voice actions, maps, appointments, reminders, and game behaviour remain owned by their existing modules.

## Direction

Neurovia uses an editorial health-tech style: calm warm surfaces, expressive but restrained display typography, highly readable controls, soft gradients, precise borders, and strong contrast. The aim is to feel reassuring and human without looking clinical or childish.

## Typography

- **Display:** Instrument Serif for Latin headings, followed by Noto/system serif fallbacks for non-Latin scripts.
- **Interface and body:** DM Sans, followed by Noto/system sans-serif fallbacks.
- Display typography is reserved for page titles, section headings, major card titles, and key numbers.
- Controls, labels, help text, forms, data, games, and long copy always use the sans-serif stack.
- Body copy remains at least 16px. Compact labels remain at least 12px and use stronger weight and spacing.

Fonts are loaded with preconnect hints and `display=swap`. The fallback stack keeps the interface usable if the hosted font is unavailable.

## Colour tokens

| Token | Value | Purpose |
| --- | --- | --- |
| `--ink` | `#111827` | Primary text, buttons, high-emphasis surfaces |
| `--paper` | `#f4f0e8` | Application background |
| `--surface` | `#fffdf9` | Cards, dialogs, forms |
| `--surface-soft` | `#ece8df` | Tabs and grouped controls |
| `--muted` | `#666778` | Supporting text |
| `--line` | `#ded9d0` | Borders and dividers |
| `--cobalt` | `#5c52e8` | Focus, active states, AI emphasis |
| `--mint` | `#ebe9ff` | Soft accent surface |
| `--destructive` | `#b93838` | Emergency and destructive actions |

Status colours retain semantic meaning. Colour is never the only indicator: labels, icons, outlines, or text are also present.

Legacy component variables named `--teal` and `--teal2` are retained for compatibility, but now resolve to cobalt and violet. New components must not introduce green or teal brand colours. Dark navy, ivory, peach, lavender, cobalt and white form the complete interface palette. Red is reserved for emergency, destructive and danger states.

## Surfaces and spacing

- Major page panels use 24–30px corner radii on desktop and 20–23px on mobile.
- Cards use a thin neutral border. Shadows are soft and reserved for hierarchy, dialogs, and floating controls.
- The welcome area uses a peach-to-lilac wash to introduce warmth without reducing text contrast.
- High-priority summaries use an ink-dark surface with light text.
- Page width is capped at 1240px with responsive outer spacing.

## Controls

- Primary actions use ink-dark pill buttons and shift to cobalt on hover.
- Secondary actions use light surfaces, neutral borders, and cobalt hover/focus treatment.
- Touch targets are at least 46px high; primary actions are at least 50px.
- All interactive elements have visible keyboard focus rings.
- Tabs use a quiet warm container and a dark selected pill.

## Component application

The shared system covers:

- sticky navigation and brand;
- welcome and dashboard launch areas;
- performance summaries and AI decision history;
- reminders and completed/upcoming states;
- cognitive-game cards and game dialogs;
- memory, family, voice, and privacy tools;
- authentication and account forms;
- doctor profiles, rosters, and appointments;
- safety-zone controls, maps, and alerts;
- voice-assistant button, status panel, and settings;
- all responsive layouts and modal surfaces.

## Dashboard composition

The dashboard uses an asymmetric editorial workspace rather than a conventional stack of equal cards:

- The first desktop viewport is split into a large patient/caregiver welcome workspace and a narrower live-insight rail.
- The patient insight rail contains the current cognitive score, level, memory tools, and emergency action.
- The caregiver insight rail uses three stacked cards for weekly sessions, average performance, and reminder adherence.
- Primary actions are available directly inside the welcome workspace; the user does not need to search the header.
- A three-part care-signal strip links directly to today's reminders, the AI-recommended activity, and the care team.
- Feature destinations use numbered editorial modules with intentionally varied widths rather than identical dashboard tiles.
- The progress and care-team modules use dark emphasis surfaces to create a clear starting point.
- On mobile, the asymmetric grid becomes a single logical reading order: welcome, insights, care signals, then destinations.

The landing page follows the same structure with a large editorial message on the left and a composed stack of care cards on the right. This keeps the public and authenticated experiences visibly related.

## Responsive and accessibility rules

- Layouts collapse before content becomes cramped.
- Dialogs fit inside the dynamic mobile viewport and remain scrollable.
- Multi-tab toolbars scroll horizontally on narrow screens instead of clipping.
- Text is not communicated as an image and does not rely on decorative fonts for comprehension.
- Important text and controls retain high contrast against warm and gradient surfaces.
- Reduced-motion preferences continue to disable voice-button animation.
- Existing semantic HTML, ARIA labels, live regions, keyboard controls, and focus management are preserved.

## Maintenance

New screens should use the shared CSS variables rather than introducing unrelated colours or font stacks. Reuse existing card, button, input, tab, and heading patterns. Any new status must include a text label in addition to colour.

## Async action and duplicate-click contract

Every action that writes data or waits for a device/network response must follow the same interaction contract:

- Change the button label immediately to a specific progress message such as **Creating reminder…**, **Saving zone…**, **Connecting…**, or **Updating…**.
- Set `disabled` and `aria-busy="true"` for the complete duration of the operation. The shared stylesheet adds a visible spinner and a distinct violet working colour.
- Keep an in-memory synchronous guard as well as React state for upload, delete, geolocation, and other direct-fetch actions. This closes the small gap before React renders the disabled state.
- Route state mutations through the shared `post` function. It reuses an identical in-flight request instead of sending duplicates, which prevents rapid taps from creating repeated reminders, appointments, connections, alerts, or game sessions.
- Show a clear success or failure message in the existing status/live region and always restore the control in `finally` so a failed request never leaves the screen locked.
- Use an optimistic UI only when the change is reversible. Reminder completion updates immediately, blocks a second tap for that reminder, and rolls back if saving fails.
- Never rely on colour alone: progress text, `aria-busy`, disabled state, and the visible status message must communicate what is happening.

New async controls must follow this contract before they are added to a user flow.

The safety-zone save control keeps its confirmation inside the button: after a successful save it becomes a solid green, disabled **Safety zone saved** state. Editing the zone name, centre, radius preset, or custom-radius slider immediately restores the active **Save changes** state. A separate success notice is intentionally not shown.

## Date-of-birth input

The patient profile uses an accessible three-part date picker instead of the browser-dependent calendar popup:

- Year, month, and day are selected independently with large touch-friendly controls.
- Month length and leap years are handled automatically, and future dates cannot be selected.
- The selected date is shown in a readable format before saving while the stored value remains the existing `YYYY-MM-DD` format.
- The existing one-time-entry rule is preserved; after the date is saved, all three controls remain visibly locked.

## Cognitive game library

Neurovia now includes 13 short, adaptive activities. The three picture-led additions are deliberately original and use the patient’s own context where possible:

- **Photo Memories** — a private picture-pair game. It loads the patient’s saved life-story photos when at least two are available, and uses familiar picture cards as a gentle fallback.
- **What Changed?** — a visual change-detection task. The patient first sees a small picture tray, then identifies the position that changed.
- **Picture Path** — an ordered visual-recall task using familiar household and daily-life symbols.

The activity mix is based on publicly described mechanics from BrainHQ (attention, speed, memory, people skills, intelligence and navigation), Lumosity (memory matrix, familiar-face recall, selective attention and task switching), and CogniFit (adaptive memory, attention, perception, coordination and reasoning). Neurovia does not copy their names, artwork, questions or implementation:

- BrainHQ exercise categories: https://www.brainhq.com/why-brainhq/about-the-brainhq-exercises
- BrainHQ memory exercises: https://www.brainhq.com/why-brainhq/about-the-brainhq-exercises/memory/
- Lumosity memory games: https://www.lumosity.com/en/brain-games/memory-games/
- Lumosity attention games: https://www.lumosity.com/en/brain-games/attention-games/
- CogniFit adaptive cognitive training: https://www.cognifit.com/in/cognitive-brain-training

Personalisation rules:

- Use a patient’s saved photos first for Photo Memories; do not upload or permanently store new game recordings.
- Keep rounds short, show one clear instruction, and use large touch targets.
- Randomise option positions and picture order on every session.
- Continue sending each score through the existing adaptive-difficulty model and AI decision history.
- Treat scores as supportive activity feedback, not diagnosis. The National Institute on Aging notes that evidence for commercial brain-training apps should not be overstated: https://www.nia.nih.gov/health/cognitive-health-and-older-adults
- Keep activities tailored to preferences and personal history, consistent with NICE dementia guidance: https://www.nice.org.uk/guidance/ng97/chapter/Recommendations/
