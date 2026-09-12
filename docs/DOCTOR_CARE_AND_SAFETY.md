# Neurovia doctor care and safety zones

## What was added

### Doctor care workspace

- A separate **Doctor portal** entry on the sign-in page. Authentication still uses the same Supabase email/password system; authorization is controlled by Neurovia's server-side profile role.
- Doctor professional profiles with medical registration number, optional ABDM HPR ID, specialty, clinic, city, state, phone, biography, and an explicit verification status.
- A doctor directory for signed-in caregivers, searchable by doctor name, specialty, city, or state.
- Caregiver doctor selection by directory or private doctor code.
- One doctor can manage a group of connected patients.
- Doctors and caregivers can schedule video, voice, or in-person appointments.
- Patients, caregivers, and doctors see the relevant appointment list. Online appointments open an opaque Jitsi room that contains no patient name or medical detail.

### Safety zones

- The caregiver follows a three-step boundary setup: find the centre, choose the radius, then review and save.
- The centre can be found by India address/landmark search, the patient's latest location, the caregiver device location, a map tap, or a draggable centre pin.
- Radius presets (100 m, 250 m, 500 m, 1 km) and a custom 100–3,000 m slider make the boundary easier to understand.
- If the selected centre is unusually far from the patient's latest location, Neurovia requires an explicit check before saving. This prevents the common mistake of saving the caregiver's location as the patient's home.
- The patient explicitly consents once. That database consent remains active when a caregiver edits the boundary and on future visits until the patient withdraws it.
- When browser location permission is already granted, tracking resumes automatically whenever Neurovia is open. The patient can pause tracking on the current device or withdraw consent and delete the latest location.
- Neurovia stores only the latest patient location rather than a movement history.
- The server calculates boundary distance and accounts for the accuracy reported by the device.
- A caregiver alert requires three reliable outside readings over at least ten seconds. Low-accuracy readings never trigger an alert. The first GPS fix therefore cannot create a false exit alert.
- A confirmed transition from inside to outside creates a caregiver notification and a safety alert with distance and GPS accuracy plus a Google Maps link.
- Repeated updates while already outside do not create duplicate exit alerts.
- Caregivers can mark safety alerts as reviewed.
- While the caregiver keeps the Safety Zone screen open, it refreshes alerts every 15 seconds.

## Authorization model

- Supabase Auth verifies the signed-in user on every API request.
- The role used for authorization is read from Neurovia's server-side `profiles` table, not editable user metadata.
- A patient can share only their own device location.
- A caregiver can configure a safety zone only for their linked patient.
- A doctor or linked caregiver can schedule an appointment only when an active doctor-patient link exists.
- Doctor credentials are marked **pending** until an administrator or future ABDM HPR integration verifies them. A pending label must never be presented as verification.

## Data model

Migration `drizzle/0007_doctor_care_and_safety_zones.sql` adds:

- `doctor_profiles`
- `doctor_patient_links`
- `appointments`
- `safety_zones`
- `patient_locations`
- `safety_alerts`

Indexes cover directory filtering, active care relationships, appointment timelines, and caregiver alert timelines.

## Safety and production limitations

### Telemedicine

The current Jitsi integration is a practical prototype. Before treating Neurovia as a clinical telemedicine service:

1. Verify every doctor's registration against the appropriate medical council and/or ABDM Healthcare Professionals Registry.
2. Record the identities of the patient and registered medical practitioner, capture consultation consent, and keep auditable appointment/consultation records.
3. Use a self-hosted or contractually audited video service with appropriate data-processing, retention, access-control, and incident-response terms.
4. Complete legal, clinical-safety, privacy, security, and prescription-workflow review for India.

### Geofencing

The web app uses the W3C Geolocation API. Neurovia can persist the patient's consent and automatically resume tracking when the site opens, but a browser cannot continue reliable tracking after its app/tab is closed. Browser or operating-system privacy settings may also revoke permission. The product must not claim guaranteed background protection.

For reliable background monitoring in a future mobile app, wrap the web experience in a native Android/iOS shell and implement:

- Android Geofencing API with a background transition receiver and push notifications.
- Apple Core Location region monitoring with the required background capability and clear permission education.
- Server push (APNs/FCM) to caregivers, alert escalation, device-health checks, and last-update warnings.

## Primary implementation references

- India Ministry of Health and Family Welfare, Telemedicine Practice Guidelines: https://esanjeevani.mohfw.gov.in/assets/guidelines/Telemedicine_Practice_Guidelines.pdf
- Ayushman Bharat Digital Mission, Healthcare Professionals Registry: https://abdm.gov.in/healthcare-professionals
- Jitsi Meet IFrame API and mobile support: https://jitsi.github.io/handbook/docs/dev-guide/dev-guide-iframe/
- W3C Geolocation API and privacy guidance: https://www.w3.org/TR/geolocation/
- Google Android Geofencing API: https://developers.google.com/location-context/geofencing
- Apple Core Location region monitoring: https://developer.apple.com/documentation/corelocation/monitoring-the-user-s-proximity-to-geographic-regions
- Google Maps JavaScript geometry reference: https://developers.google.com/maps/documentation/javascript/geometry
- India Digital Personal Data Protection Act and Rules: https://www.meity.gov.in/documents/act-and-policies
