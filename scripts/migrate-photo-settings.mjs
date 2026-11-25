import fs from "fs";
import postgres from "postgres";

const envContent = fs.readFileSync(".env.local", "utf8");
const env = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eqIdx = trimmed.indexOf("=");
  if (eqIdx !== -1) {
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[trimmed.slice(0, eqIdx).trim()] = val;
  }
}

const sql = postgres(env.DATABASE_URL, { max: 1 });

async function migrate() {
  console.log("Applying photo customization column migrations...");
  await sql`
    ALTER TABLE family_members 
    ADD COLUMN IF NOT EXISTS photo_key text,
    ADD COLUMN IF NOT EXISTS photo_content_type text,
    ADD COLUMN IF NOT EXISTS photo_settings jsonb;
  `;
  console.log("✓ family_members columns added/verified.");

  await sql`
    ALTER TABLE patient_details 
    ADD COLUMN IF NOT EXISTS profile_photo_crop_settings jsonb;
  `;
  console.log("✓ patient_details columns added/verified.");

  await sql.end();
}

migrate().catch(console.error);
