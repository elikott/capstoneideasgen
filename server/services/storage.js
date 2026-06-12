import { neon } from "@neondatabase/serverless";

let sql;

function getSql() {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  if (!sql) {
    sql = neon(process.env.DATABASE_URL);
  }

  return sql;
}

export async function ensureSchema() {
  const db = getSql();
  if (!db) {
    return;
  }

  await db`
    CREATE TABLE IF NOT EXISTS thesis_ideas (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      course TEXT NOT NULL,
      interests TEXT NOT NULL,
      skills TEXT NOT NULL,
      problems TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      objectives JSONB NOT NULL,
      features JSONB NOT NULL,
      tech_stack JSONB NOT NULL,
      advanced_why TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
}

export async function saveIdeaBatch(input, ideas) {
  const db = getSql();
  if (!db) {
    return [];
  }

  const saved = [];

  for (const idea of ideas) {
    const rows = await db`
      INSERT INTO thesis_ideas (
        course,
        interests,
        skills,
        problems,
        title,
        description,
        objectives,
        features,
        tech_stack,
        advanced_why
      )
      VALUES (
        ${input.course},
        ${input.interests},
        ${input.skills},
        ${input.problems},
        ${idea.title},
        ${idea.description},
        ${JSON.stringify(idea.objectives)}::jsonb,
        ${JSON.stringify(idea.features)}::jsonb,
        ${JSON.stringify(idea.techStack)}::jsonb,
        ${idea.advancedWhy}
      )
      RETURNING
        id,
        title,
        description,
        objectives,
        features,
        tech_stack,
        advanced_why,
        created_at
    `;

    saved.push(fromRow(rows[0]));
  }

  return saved;
}

export async function getRecentIdeas() {
  const db = getSql();
  if (!db) {
    return [];
  }

  const rows = await db`
    SELECT
      id,
      title,
      description,
      objectives,
      features,
      tech_stack,
      advanced_why,
      created_at
    FROM thesis_ideas
    ORDER BY created_at DESC
    LIMIT 6
  `;

  return rows.map(fromRow);
}

function fromRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    objectives: row.objectives,
    features: row.features,
    techStack: row.tech_stack,
    advancedWhy: row.advanced_why,
    createdAt: row.created_at
  };
}
