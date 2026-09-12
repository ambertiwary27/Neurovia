-- Transaction-only synthetic accounts: every fixture is rolled back, including Auth rows.
BEGIN;
INSERT INTO auth.users(id) VALUES
 ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002'),
 ('00000000-0000-4000-8000-000000000003'),('00000000-0000-4000-8000-000000000004');
INSERT INTO profiles(email,display_name,role,patient_code,created_at,updated_at,consent_accepted) VALUES
 ('00000000-0000-4000-8000-000000000001','Synthetic patient','patient','TEST-PATIENT',now(),now(),1),
 ('00000000-0000-4000-8000-000000000002','Synthetic caregiver','caregiver','TEST-CARE',now(),now(),1),
 ('00000000-0000-4000-8000-000000000003','Synthetic doctor','doctor','TEST-DOCTOR',now(),now(),1),
 ('00000000-0000-4000-8000-000000000004','Synthetic unrelated patient','patient','TEST-OTHER',now(),now(),1);
INSERT INTO reminders(patient_email,title,due_at,created_by,created_at) VALUES('00000000-0000-4000-8000-000000000001','Synthetic reminder',now(),'00000000-0000-4000-8000-000000000001',now());
INSERT INTO patient_details(patient_email,date_of_birth,updated_at,updated_by) VALUES('00000000-0000-4000-8000-000000000001','1950-01-01',now(),'00000000-0000-4000-8000-000000000001');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM reminders) THEN RAISE EXCEPTION 'Unrelated read leaked'; END IF;
 UPDATE patient_details SET medications='ATTACK' WHERE patient_email='00000000-0000-4000-8000-000000000001';
 IF FOUND THEN RAISE EXCEPTION 'Unrelated update allowed'; END IF;
 BEGIN
  INSERT INTO reminders(patient_email,title,due_at,created_by,created_at) VALUES('00000000-0000-4000-8000-000000000001','ATTACK',now(),auth.uid(),now());
  RAISE EXCEPTION 'Cross-account insert allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
SELECT neurovia_private.request_care_link('TEST-PATIENT');
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM reminders) THEN RAISE EXCEPTION 'Pending caregiver can read'; END IF;
 BEGIN
  UPDATE caregiver_patient_links SET status='active';
  RAISE EXCEPTION 'Caregiver self-approval allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT neurovia_private.respond_care_link((SELECT id FROM caregiver_patient_links WHERE patient_id=auth.uid()),true);
DO $$ BEGIN
 IF (SELECT count(*) FROM reminders)<>1 THEN RAISE EXCEPTION 'Patient read failed'; END IF;
 BEGIN
  UPDATE patient_details SET date_of_birth='1970-01-01' WHERE patient_email=auth.uid();
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Immutable date changed';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 BEGIN
  UPDATE profiles SET role='doctor' WHERE email=auth.uid();
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Role changed';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 UPDATE reminders SET completed=1;
 IF (SELECT count(*) FROM reminder_history)<>1 THEN RAISE EXCEPTION 'Completion history missing'; END IF;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
INSERT INTO doctor_profiles(doctor_email,doctor_code,updated_at) VALUES(auth.uid(),'TEST-DR',now());
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM reminders) THEN RAISE EXCEPTION 'Unlinked doctor can read'; END IF;
 BEGIN
  UPDATE doctor_profiles SET verification_status='verified' WHERE doctor_email=auth.uid();
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Doctor self verification allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $$ BEGIN IF (SELECT count(*) FROM reminders)<>1 THEN RAISE EXCEPTION 'Linked caregiver cannot read'; END IF; END $$;
INSERT INTO doctor_patient_links(doctor_email,patient_email,caregiver_email,created_at) VALUES('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001',auth.uid(),now());
INSERT INTO safety_zones(patient_email,caregiver_email,center_lat,center_lng,enabled,updated_at) VALUES('00000000-0000-4000-8000-000000000001',auth.uid(),26,91,1,now());
DO $$ BEGIN
 BEGIN
  UPDATE safety_zones SET patient_consent_at=now();
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Caregiver forged consent';
 EXCEPTION WHEN raise_exception THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM reminders)<>1 THEN RAISE EXCEPTION 'Linked doctor cannot read'; END IF;
 UPDATE reminders SET title='ATTACK';
 IF FOUND THEN RAISE EXCEPTION 'Doctor changed reminders'; END IF;
END $$;
INSERT INTO appointments(doctor_email,patient_email,caregiver_email,starts_at,meeting_room,created_by,created_at,updated_at) VALUES(auth.uid(),'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002',now(),'synthetic-room',auth.uid(),now(),now());
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
UPDATE safety_zones SET patient_consent_at=now() WHERE patient_email=auth.uid();
INSERT INTO patient_locations(patient_email,latitude,longitude,accuracy_meters,recorded_at) VALUES(auth.uid(),26,91,20,now());
INSERT INTO care_notifications(patient_email,caregiver_email,kind,message,created_at) VALUES(auth.uid(),'00000000-0000-4000-8000-000000000002','emergency','Synthetic emergency',now());
INSERT INTO storage.objects(bucket_id,name) VALUES('patient-media',auth.uid()||'/synthetic.png');
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='patient-media') THEN RAISE EXCEPTION 'Private storage leaked'; END IF;
 IF EXISTS(SELECT 1 FROM patient_locations) THEN RAISE EXCEPTION 'Location leaked'; END IF;
 BEGIN
  INSERT INTO storage.objects(bucket_id,name) VALUES('patient-media','00000000-0000-4000-8000-000000000001/attack.png');
  RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='Cross-account storage upload allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
SELECT neurovia_private.revoke_care_link((SELECT id FROM caregiver_patient_links WHERE patient_id=auth.uid()));
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM reminders) OR EXISTS(SELECT 1 FROM patient_locations) OR EXISTS(SELECT 1 FROM care_notifications) OR EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='patient-media') THEN RAISE EXCEPTION 'Revoked caregiver retains access'; END IF;
END $$;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
DO $$ BEGIN IF EXISTS(SELECT 1 FROM reminders) THEN RAISE EXCEPTION 'Revoked doctor retains access'; END IF; END $$;
ROLLBACK;
SELECT 'PASS: four synthetic identities, isolation, patient approval, doctor access, immutability, consent, history, private storage and revocation' AS result;
