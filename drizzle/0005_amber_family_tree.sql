INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Asha','Mother','Mother of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='asha');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Dharmendra Tiwary','Father','Father of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='dharmendra tiwary');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Divya','Eldest sister','Eldest sister in the family',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='divya');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Sristi','Sister','After Amber in the sibling order',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='sristi');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Khushi','Sister','Between Divya and Sristi in the sibling order',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='khushi');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Simran','Friend','Friend of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='simran');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Premanjan','Brother','Brother of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='premanjan');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Ramawati Devi','Grandmother','Grandmother of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='ramawati devi');
--> statement-breakpoint
INSERT INTO family_members (patient_email,name,relationship,notes,created_at)
SELECT 'ambertiwary27@gmail.com','Krishna Kant Tiwary','Grandfather','Grandfather of Amber',datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM family_members WHERE patient_email='ambertiwary27@gmail.com' AND lower(name)='krishna kant tiwary');
