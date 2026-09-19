-- Migration: Speech Pattern Analysis Logs
CREATE TABLE IF NOT EXISTS speech_analysis_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  patient_email uuid NOT NULL REFERENCES profiles(email),
  transcript text NOT NULL,
  duration_ms integer NOT NULL,
  words_per_minute numeric(6,2),
  hesitation_count integer DEFAULT 0,
  repetition_count integer DEFAULT 0,
  filler_word_count integer DEFAULT 0,
  unique_word_ratio numeric(4,3),  -- Type-Token Ratio (0.000 to 1.000)
  avg_sentence_length numeric(6,2),
  sentiment_score numeric(4,3),
  analysis_json jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_speech_patient ON speech_analysis_logs(patient_email);

ALTER TABLE speech_analysis_logs ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'speech_logs_read') THEN
    CREATE POLICY speech_logs_read ON speech_analysis_logs
      FOR SELECT USING (
        auth.uid() = patient_email OR
        EXISTS (
          SELECT 1 FROM caregiver_patient_links cpl
          WHERE cpl.caregiver_id = auth.uid()
            AND cpl.patient_id = speech_analysis_logs.patient_email
            AND cpl.status = 'active'
        ) OR
        EXISTS (
          SELECT 1 FROM doctor_patient_links dpl
          WHERE dpl.doctor_email = auth.uid()
            AND dpl.patient_email = speech_analysis_logs.patient_email
            AND dpl.status = 'active'
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'speech_logs_write') THEN
    CREATE POLICY speech_logs_write ON speech_analysis_logs
      FOR INSERT WITH CHECK (auth.uid() = patient_email);
  END IF;
END $$;
