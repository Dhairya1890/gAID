require('dotenv').config();
const postgres = require('postgres');
const sql = postgres(process.env.supabase_connection_string, {ssl:'require'});
sql`DELETE FROM knowledge_base WHERE id IN ('kb-1', 'kb-2')`
  .then(() => {
    console.log("Deleted mock policies");
    process.exit(0);
  })
  .catch(console.error);
