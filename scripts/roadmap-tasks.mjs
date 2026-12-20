import dotenv from "dotenv";
import postgres from "postgres";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, "..", ".env.local");

dotenv.config({ path: envPath });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error(`DATABASE_URL is not configured in ${envPath}`);
  process.exit(1);
}

const VALID_STATUSES = new Set(["todo", "in_progress", "done"]);
const [, , command, ...args] = process.argv;

const sql = postgres(connectionString, { prepare: false });

function stripBase64(value) {
  if (typeof value === "string" && value.startsWith("data:") && value.length > 200) {
    return "[omitted base64 data URL]";
  }
  if (Array.isArray(value)) return value.map(stripBase64);
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = stripBase64(v);
    }
    return out;
  }
  return value;
}

async function main() {
  if (command === "list") {
    const projects = (await sql`
      SELECT id, slug, name, base_url, is_active, (metadata::jsonb - 'homeBackgroundImageUrl') AS metadata
      FROM projects
      ORDER BY name ASC
    `).map((p) => ({ ...p, metadata: stripBase64(p.metadata) }));

    const pendingTasks = await sql`
      SELECT
        t.id,
        t.project_id,
        p.slug AS project_slug,
        p.name AS project_name,
        t.title,
        t.description,
        t.scheduled_date,
        t.priority,
        t.status,
        t.position,
        t.created_at,
        t.updated_at
      FROM tasks t
      JOIN projects p ON p.id = t.project_id
      WHERE t.status IN ('todo', 'in_progress')
      ORDER BY t.scheduled_date ASC, t.position ASC, t.created_at ASC
    `;

    console.log(JSON.stringify({ projects, pendingTasks }, null, 2));
    return;
  }

  if (command === "status") {
    const [taskId, nextStatus] = args;
    if (!taskId || !nextStatus || !VALID_STATUSES.has(nextStatus)) {
      console.error("Usage: node roadmap-tasks.mjs status <taskId> <todo|in_progress|done>");
      process.exitCode = 1;
      return;
    }

    const updatedRows = await sql`
      UPDATE tasks
      SET status = ${nextStatus}, updated_at = NOW()
      WHERE id = ${taskId}
      RETURNING id, project_id, title, status, scheduled_date, priority, updated_at
    `;

    if (updatedRows.length === 0) {
      console.error(`Task not found: ${taskId}`);
      process.exitCode = 1;
      return;
    }

    const updated = updatedRows[0];

    await sql`
      INSERT INTO audit_logs (project_id, source, action, status, payload)
      VALUES (
        ${updated.project_id},
        'admin',
        'roadmap_task_status_updated',
        'ok',
        ${sql.json({ taskId: updated.id, status: nextStatus })}
      )
    `;

    console.log(JSON.stringify({ task: updated }, null, 2));
    return;
  }

  console.error("Usage: node roadmap-tasks.mjs <list|status> ...");
  process.exitCode = 1;
}

try {
  await main();
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await sql.end();
}
