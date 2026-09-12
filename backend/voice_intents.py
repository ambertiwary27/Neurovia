"""Provider-neutral multilingual intent parsing for the optional Flask adapter."""
from __future__ import annotations

import re

INTENT_PHRASES = {
    "create_reminder": ("create reminder", "add reminder", "याद दिलाना", "রিমাইন্ডার", "মনত পেলাই"),
    "list_reminders": ("upcoming reminders", "show reminders", "रिमाइंडर दिखाओ", "রিমাইন্ডার দেখাও", "সোঁৱৰাই দিয়াবোৰ"),
    "open_games": ("open games", "cognitive games", "गेम खोलो", "মগজুর খেলা খোলো", "মগজুৰ খেল খোলক"),
    "open_memories": ("open memories", "show my memories", "मेरी यादें", "আমার স্মৃতি", "মোৰ স্মৃতি"),
    "contact_caregiver": ("contact my caregiver", "call caregiver", "देखभालकर्ता को", "যত্নকারীকে", "কেয়াৰগিভাৰ"),
    "send_emergency_alert": ("emergency", "send emergency", "आपातकाल", "জরুরি", "জৰুৰী"),
    "save_safety_zone": ("save safety zone", "safety zone", "सुरक्षा क्षेत्र", "নিরাপত্তা জোন", "সুৰক্ষা অঞ্চল"),
}


def normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.casefold().strip())


def parse_intent(text: str, language: str) -> dict:
    clean = normalize(text)
    for intent, phrases in INTENT_PHRASES.items():
        if any(normalize(phrase) in clean for phrase in phrases):
            result = {"intent": intent, "language": language, "parameters": {}}
            if intent == "create_reminder":
                result["parameters"] = {"title": "Take medicine" if any(word in clean for word in ("medicine", "दवाई", "ওষুধ", "ঔষধ")) else "Reminder", "time": _extract_time(clean)}
            return result
    return {"intent": "unknown_command", "language": language, "parameters": {}}


def _extract_time(text: str) -> str | None:
    match = re.search(r"\b(1[0-2]|0?[1-9])\s*(?::|\.)?\s*(\d{2})?\s*(am|pm)\b", text, re.I)
    if not match:
        return None
    hour = int(match.group(1))
    minute = int(match.group(2) or 0)
    if match.group(3).lower() == "pm" and hour < 12:
        hour += 12
    if match.group(3).lower() == "am" and hour == 12:
        hour = 0
    return f"{hour:02d}:{minute:02d}"
