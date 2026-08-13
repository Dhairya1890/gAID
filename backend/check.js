const postgres = require('postgres');
const sql = postgres('postgresql://postgres.sdeqxpvdjgotrcdotblw:4LTzK3slQzVMeDVb@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres');
sql`SELECT id, agent_id, status, output, started_at FROM workflow_steps ORDER BY started_at DESC LIMIT 5`
  .then(console.log)
  .catch(console.error)
  .finally(() => sql.end());
