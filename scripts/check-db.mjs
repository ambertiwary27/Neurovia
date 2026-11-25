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

async function main() {
  const familyCols = await sql`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'family_members'
    ORDER BY ordinal_position
  `;
  console.log("family_members columns:", familyCols);

  const patientCols = await sql`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'patient_details'
    ORDER BY ordinal_position
  `;
  console.log("patient_details columns:", patientCols);
  await sql.end();
}

main().catch(console.error);
