import fs from "node:fs";
import { randomInt } from "node:crypto";
import postgres from "postgres";

const envContent = fs.readFileSync(".env.local", "utf8");
let dbUrl = "";
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (trimmed.startsWith("DATABASE_URL=")) {
    dbUrl = trimmed.slice("DATABASE_URL=".length).trim().replace(/^["']|["']$/g, "");
    break;
  }
}

if (!dbUrl) {
  throw new Error("DATABASE_URL not found in .env.local");
}

const sql = postgres(dbUrl, { max: 1 });

async function main() {
  const existingRows = await sql`SELECT patient_code FROM profiles`;
  const used = new Set(existingRows.map((r) => String(r.patient_code)));

  const legacyRows = await sql`
    SELECT email, char_length(patient_code) AS len
    FROM profiles
    WHERE char_length(patient_code) > 8
  `;

  console.log(`Found ${legacyRows.length} profile(s) with long patient_code (> 8 chars).`);
  if (legacyRows.length === 0) {
    await sql.end();
    return;
  }

  await sql.begin(async (tx) => {
    await tx.unsafe("ALTER TABLE profiles DISABLE TRIGGER guard_profile");
    try {
      for (const row of legacyRows) {
        let nextCode = "";
        do {
          nextCode = String(randomInt(10000000, 100000000));
        } while (used.has(nextCode));
        used.add(nextCode);

        await tx`
          UPDATE profiles
          SET patient_code = ${nextCode}
          WHERE email = ${row.email}
        `;
      }
    } finally {
      await tx.unsafe("ALTER TABLE profiles ENABLE TRIGGER guard_profile");
    }
  });

  const summary = await sql`
    SELECT char_length(patient_code) AS len, count(*)::int AS cnt
    FROM profiles
    GROUP BY 1
    ORDER BY 1
  `;
  console.log("Updated patient_code length distribution:", summary);
  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
