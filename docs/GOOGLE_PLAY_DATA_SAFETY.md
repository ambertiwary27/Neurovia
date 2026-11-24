# Neurovia Care — Google Play Data Safety Form Specifications

This document outlines the exact answers and technical evidence for the **Data Safety** questionnaire in Google Play Console (Check H17 / Pre-Launch Security Audit).

---

## 1. High-Level Declarations

| Question | Answer | Notes |
| :--- | :--- | :--- |
| **Does your app collect or share any user data?** | **Yes** | Collects essential account, cognitive wellness, and safety data. |
| **Is all user data encrypted in transit?** | **Yes** | Enforced across all endpoints via HTTPS / TLS 1.3. Strict Transport Security (`max-age=63072000; includeSubDomains; preload`). |
| **Do you provide a way for users to request data deletion?** | **Yes** | Automated self-serve deletion available in App Settings (`/api/account/delete`). Full erasure of account, media, and records. |
| **Is this app designed for or directed to children under 13?** | **No** | Regulated cognitive care application. Minors require verifiable parent/guardian consent under DPDP Act & COPPA. |

---

## 2. Data Collection & Sharing Inventory

### A. Location
* **Approximate Location**: Collected (Yes) / Shared (No)
  * **Purpose**: Safety Zone monitoring and emergency SOS alerts.
  * **Ephemerality**: Only stored when tracking is actively permitted by the user/guardian.
* **Precise Location**: Collected (Yes) / Shared (No)
  * **Purpose**: Geofence alerts for wander prevention.
  * **User Control**: Optional permission; user can withdraw consent anytime.

### B. Personal Information
* **Name**: Collected (Yes) / Shared (No)
  * **Purpose**: Account functionality, personalizing care circles.
* **Email Address**: Collected (Yes) / Shared (No)
  * **Purpose**: Account management, authentication, security notifications, password resets.
* **Phone Number**: Collected (Yes) / Shared (No)
  * **Purpose**: Primary caregiver emergency SMS alerts via Fast2SMS.

### C. Health & Fitness
* **Health Data (Cognitive & Mental Wellness)**: Collected (Yes) / Shared (No)
  * **Data**: Game interaction timestamps, reaction times, memory scores, longitudinal CDR risk trajectories, Zarit Burden Interview caregiver scores.
  * **Purpose**: App functionality, longitudinal cognitive wellness tracking, PDF clinical summary for treating physicians.
  * **Sharing**: Never sold or shared with advertisers or third parties.

### D. Photos and Videos
* **Photos**: Collected (Yes) / Shared (No)
  * **Purpose**: Life-story memory photos uploaded to private Memories vault for personalized memory recognition activities.
  * **Access Control**: Scoped strictly to authenticated user's care circle.

### E. Audio Files
* **Voice / Sound Recordings**: Collected (Yes) / Shared (No)
  * **Purpose**: Spoken voice assistance, acoustic speech timing analysis, and personalized audio memory notes.
  * **Processing**: Audio processed securely via authenticated APIs or browser-native Web Speech API.

### F. Financial Information
* **User Payment Info**: NOT Collected by Neurovia.
  * Processed directly via Razorpay SDK (PCI-DSS Level 1 compliant gateway). Neurovia servers never store or access raw card or UPI credentials.

---

## 3. Security Practices

1. **Encryption in Transit**: All communications use HTTPS with TLS 1.3 and HSTS preloading.
2. **Encryption at Rest**: PostgreSQL database storage hosted on Supabase is encrypted with AES-256.
3. **Authentication**: Supabase Auth with secure JWT sessions, `SameSite=Lax` cookies, and rate limiting with exponential backoff.
4. **Data Portability**: Users can export their complete health and activity records anytime via Settings (`/api/account/export`).
5. **Data Deletion**: Complete account and record purge via `/api/account/delete`.
