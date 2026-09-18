# Neurovia Cognitive Game Analytics & Domain Mapping

## 1. Overview

Neurovia features a comprehensive suite of **11 targeted cognitive games** designed specifically for elderly adults and patients experiencing dementia. 

Games are accessible, calming, frustration-free, and support multi-modal interaction including **touch**, **canvas drawing**, **Web Speech voice recognition**, and **keyboard/click fallback**.

Each completed game session is processed through the Normalized Game Analytics Service ([`lib/services/gameAnalyticsService.ts`](file:///Users/amberkumartiwary/Desktop/neurovia/lib/services/gameAnalyticsService.ts)), extracting fine-grained raw metrics and projecting them onto standardized clinical cognitive domains on a $0 - 100$ scale.

---

## 2. Game Catalog & Domain Coverage

| Game Name | Primary Cognitive Domains | Interactive Mechanism | Key Raw Metrics Captured |
| :--- | :--- | :--- | :--- |
| **1. Green Reaction** *(Reaction Time)* | `reaction_speed`, `attention` | Wait for visual trigger then single tap/click | `reactionTimeMs`, `attempts`, `errors`, `accuracy` |
| **2. Color Recall** | `visual_memory`, `attention`, `working_memory` | 3x3 / 4x4 grid color position memorization | `accuracy`, `errors`, `completionTimeMs`, `attempts` |
| **3. Copy The Drawing** | `visuospatial`, `visual_memory` | HTML5 interactive canvas stroke drawing | `strokesCount`, `similarityScore`, `accuracy`, `completionTimeMs` |
| **4. Memory Match** *(Mahjong/Photo)* | `memory`, `attention`, `visual_memory` | Paired tile/photo card flipping | `moves`, `errors`, `completionTimeMs`, `accuracy` |
| **5. Sequence Memory** *(Steps/Grid)* | `working_memory`, `attention` | Recalling expanding sequence of numbers/tiles | `level`, `accuracy`, `errors`, `reactionTimeMs` |
| **6. Pattern Recall** | `working_memory`, `retention` | Multi-step Simon-style auditory/visual repeat | `level`, `accuracy`, `errors`, `completionTimeMs` |
| **7. Name The Picture** | `language`, `memory` | Everyday object naming via voice or text | `speechRecognized`, `accuracy`, `reactionTimeMs`, `retries` |
| **8. Category Challenge** | `verbal_fluency`, `language` | 30-second timed word listing (voice/text) | `uniqueWordsCount`, `duplicateWordsCount`, `totalSpoken` |
| **9. Story Recall** | `memory`, `language`, `retention` | TTS audio story listening + comprehension Qs | `accuracy`, `correctAnswers`, `completionTimeMs` |
| **10. Describe The Scene** | `language`, `verbal_fluency`, `visuospatial` | Open description of rich picture scenes | `conceptsMatched`, `speechDurationSeconds`, `fluencyScore` |
| **11. Find The Way** | `planning`, `visuospatial`, `attention` | 5x5 labyrinth maze pathfinding | `moves`, `wrongTurns`, `completionTimeMs`, `accuracy` |

---

## 3. Raw Metric Normalization Formulas

Raw telemetry varies across modalities (milliseconds, coordinates, stroke paths, word counts). The service converts raw values into normalized $0 - 100$ domain scores:

### 3.1 Reaction Speed
$$\text{Speed Score} = \max\left(0, \min\left(100, \text{round}\left(\frac{850 - \text{RT}_{\text{ms}}}{600} \times 100\right)\right)\right)$$
- 250ms or faster yields 100 points.
- 850ms or slower yields 0 points.
- Combined as $70\%$ speed score + $30\%$ accuracy.

### 3.2 Visuospatial & Canvas Drawing Accuracy
Drawing similarity compares user canvas bounding box, stroke counts, and point density against target reference vectors:
$$\text{Score} = \max\left(10, \min\left(100, 40 + \text{Similarity} \times 60 - \text{ExcessiveStrokes} \times 5\right)\right)$$

### 3.3 Verbal Fluency & Category Listing
Evaluates unique semantic words generated within 30 seconds against age-normed expectations:
$$\text{Fluency Score} = \min\left(100, \text{UniqueWords} \times 12\right)$$
- 8 unique words in 30 seconds maps to $\approx 96/100$.

---

## 4. Personal Cognitive Baseline Tracking

Because elderly individuals exhibit diverse pre-morbid abilities, Neurovia tracks individual baselines in `patient_cognitive_baselines`:
- `memory_baseline`
- `attention_baseline`
- `reaction_baseline`
- `accuracy_baseline`
- `language_baseline`
- `visuospatial_baseline`
- `executive_baseline`

### 4.1 Calibration Phase
- **Sessions 1 - 5**: Baseline establishment phase. The system computes rolling exponential moving averages to establish baseline norms.
- **Subsequent Sessions**: Ongoing performance is tracked as percentage deviation from the established baseline, insulating the patient from rigid static criteria.

---

## 5. Interaction with Adaptive Difficulty

- Session results update the adaptive difficulty engine.
- High accuracy ($>75\%$) with fast reaction times unlocks higher difficulty stages (e.g., larger grids, faster sequence presentations, additional maze obstacles).
- When fatigue or distress is detected (e.g. repeated errors or prolonged response times), the system gently eases difficulty without discouraging the patient.
