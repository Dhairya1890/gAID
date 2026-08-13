import postgres from 'postgres';
import dotenv from 'dotenv';
dotenv.config();

const connectionString = process.env.supabase_connection_string;
if (!connectionString) {
  throw new Error("Missing supabase_connection_string in .env");
}

const sql = postgres(connectionString, {
  ssl: 'require',
  max: 10,
  idle_timeout: 20,
  max_lifetime: 60 * 30
});

export const initDb = async () => {
  // Initialize database schema

  // --- Departments (must come before users) ---
  await sql`
    CREATE TABLE IF NOT EXISTS departments (
      id   TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      head_user_id TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      department_id TEXT REFERENCES departments(id),
      permissions TEXT NOT NULL
    )
  `;

  // Migrate: add department_id to users if it doesn't exist yet
  await sql`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id TEXT REFERENCES departments(id)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL,
      workflow_id TEXT,
      department_id TEXT REFERENCES departments(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `;

  // Migrate: add department_id to tasks if it doesn't exist yet
  await sql`
    ALTER TABLE tasks ADD COLUMN IF NOT EXISTS department_id TEXT REFERENCES departments(id)
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      template_id TEXT NOT NULL,
      status TEXT NOT NULL,
      plan TEXT,
      current_step INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks (id)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS workflow_steps (
      id TEXT PRIMARY KEY,
      workflow_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      status TEXT NOT NULL,
      input TEXT,
      output TEXT,
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows (id)
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL,
      config TEXT NOT NULL
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS approvals (
      id TEXT PRIMARY KEY,
      workflow_id TEXT NOT NULL,
      step_id TEXT NOT NULL,
      status TEXT NOT NULL,
      action_description TEXT NOT NULL,
      reason TEXT,
      proposed_changes TEXT,
      agent_id TEXT NOT NULL,
      decided_by TEXT,
      decision TEXT,
      decision_reason TEXT,
      decided_at TIMESTAMP,
      target_user_id TEXT REFERENCES users(id),
      target_department_id TEXT REFERENCES departments(id),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows (id),
      FOREIGN KEY (step_id) REFERENCES workflow_steps (id)
    )
  `;

  // Migrate approvals table
  await sql`ALTER TABLE approvals ADD COLUMN IF NOT EXISTS target_user_id TEXT REFERENCES users(id)`;
  await sql`ALTER TABLE approvals ADD COLUMN IF NOT EXISTS target_department_id TEXT REFERENCES departments(id)`;

  await sql`
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      department TEXT NOT NULL,
      tags TEXT,
      created_by TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS audit_events (
      id TEXT PRIMARY KEY,
      workflow_id TEXT,
      task_id TEXT,
      user_id TEXT,
      agent_name TEXT,
      action TEXT NOT NULL,
      tool_used TEXT,
      resource TEXT,
      input_summary TEXT,
      output_summary TEXT,
      permission_decision TEXT,
      approval_status TEXT,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      department TEXT NOT NULL,
      source TEXT,
      tags TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;

  // Seed departments
  const deptCount = await sql`SELECT COUNT(*) as count FROM departments`;
  if (parseInt(deptCount[0].count) === 0) {
    const defaultDepts = [
      { id: 'dept-procurement', name: 'Procurement', description: 'Manages sourcing, vendor relations and procurement workflows' },
      { id: 'dept-finance',     name: 'Finance',     description: 'Handles budgets, financial reporting and approvals' },
      { id: 'dept-it',          name: 'IT',           description: 'Manages technology infrastructure and software systems' },
      { id: 'dept-legal',       name: 'Legal',        description: 'Oversees contracts, compliance and legal review' },
      { id: 'dept-hr',          name: 'HR',           description: 'Human resources, onboarding and personnel management' },
    ];
    for (const dept of defaultDepts) {
      await sql`
        INSERT INTO departments (id, name, description)
        VALUES (${dept.id}, ${dept.name}, ${dept.description})
      `;
    }
  }

  // Seed user
  const userCount = await sql`SELECT COUNT(*) as count FROM users`;
  if (parseInt(userCount[0].count) === 0) {
    await sql`
      INSERT INTO users (id, name, email, role, department, department_id, permissions)
      VALUES (
        'user-1',
        'Priyanka Shahani',
        'priyanka@cognis.local',
        'Senior Officer',
        'Procurement Department',
        'dept-procurement',
        ${JSON.stringify(['read:documents', 'write:documents', 'approve:procurement'])}
      )
    `;
  } else {
    // Backfill department_id for existing seeded user if missing
    await sql`
      UPDATE users SET department_id = 'dept-procurement'
      WHERE id = 'user-1' AND department_id IS NULL
    `;
  }

  // Knowledge base seed removed
};

export default sql;
