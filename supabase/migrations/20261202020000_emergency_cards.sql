-- Feature 3: Family-entered Emergency Card (one row per patient)
CREATE TABLE IF NOT EXISTS emergency_cards (
  patient_email uuid PRIMARY KEY REFERENCES profiles(email) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  age text NOT NULL DEFAULT '' CHECK (char_length(age) <= 20),
  home_address text NOT NULL DEFAULT '' CHECK (char_length(home_address) <= 300),
  emergency_contacts jsonb NOT NULL DEFAULT '[]'::jsonb,
  doctor_name text NOT NULL DEFAULT '' CHECK (char_length(doctor_name) <= 120),
  doctor_phone text NOT NULL DEFAULT '' CHECK (char_length(doctor_phone) <= 40),
  medicines text NOT NULL DEFAULT '' CHECK (char_length(medicines) <= 1000),
  allergies text NOT NULL DEFAULT '' CHECK (char_length(allergies) <= 500),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES profiles(email) ON DELETE SET NULL
);

ALTER TABLE emergency_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY emergency_cards_patient_select
  ON emergency_cards
  FOR SELECT
  TO authenticated
  USING (patient_email = (SELECT auth.uid()));

CREATE POLICY emergency_cards_caregiver_all
  ON emergency_cards
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM caregiver_patient_links l
      WHERE l.patient_id = emergency_cards.patient_email
        AND l.caregiver_id = (SELECT auth.uid())
        AND l.status = 'active'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM caregiver_patient_links l
      WHERE l.patient_id = emergency_cards.patient_email
        AND l.caregiver_id = (SELECT auth.uid())
        AND l.status = 'active'
    )
  );
