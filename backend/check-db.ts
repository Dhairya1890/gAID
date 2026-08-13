import db from './src/db/database';

async function check() {
  await db`UPDATE users SET permissions = '["*"]' WHERE id = 'user-1'`;
  const users = await db`SELECT * FROM users`;
  console.log("Users updated:", JSON.stringify(users, null, 2));
  process.exit(0);
}

check();
