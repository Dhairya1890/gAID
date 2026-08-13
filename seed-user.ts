import db from './backend/src/db/database.js';

const run = async () => {
  try {
    // Ensure IT department exists (it's seeded as dept-it)
    // Check if user-2 already exists
    const res = await db`SELECT * FROM users WHERE id = 'user-2'`;
    if (res.length > 0) {
      console.log('User-2 already exists');
      process.exit(0);
    }

    // Insert user-2 without admin permissions
    await db`
      INSERT INTO users (id, name, email, role, department, department_id, permissions)
      VALUES (
        'user-2',
        'Test IT Employee',
        'it@cognis.local',
        'Employee',
        'IT Department',
        'dept-it',
        ${JSON.stringify(['read:documents', 'write:documents'])}
      )
    `;
    console.log('Successfully added IT user (it@cognis.local)');
  } catch (err) {
    console.error('Failed:', err);
  } finally {
    process.exit(0);
  }
};

run();
