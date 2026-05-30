import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

export default sql;

export async function initDB() {
  await sql`
    CREATE TABLE IF NOT EXISTS cards (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      line1 TEXT NOT NULL,
      line2 TEXT NOT NULL,
      line3 TEXT NOT NULL,
      mastery INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
}

export type Card = {
  id: number;
  title: string;
  line1: string;
  line2: string;
  line3: string;
  mastery: number; // 0=未設定, 1=覚えていない, 2=うろ覚え, 3=完璧
  created_at: string;
  updated_at: string;
};
