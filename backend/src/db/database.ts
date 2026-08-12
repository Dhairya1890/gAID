import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'govflow.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// Initialize database schema
export const initDb = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL,
      permissions TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL,
      workflow_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    );

    CREATE TABLE IF NOT EXISTS workflows (
      id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      template_id TEXT NOT NULL,
      status TEXT NOT NULL,
      plan TEXT,
      current_step INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (task_id) REFERENCES tasks (id)
    );

    CREATE TABLE IF NOT EXISTS workflow_steps (
      id TEXT PRIMARY KEY,
      workflow_id TEXT NOT NULL,
      agent_id TEXT NOT NULL,
      status TEXT NOT NULL,
      input TEXT,
      output TEXT,
      started_at DATETIME,
      completed_at DATETIME,
      FOREIGN KEY (workflow_id) REFERENCES workflows (id)
    );

    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL,
      config TEXT NOT NULL
    );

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
      decided_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workflow_id) REFERENCES workflows (id),
      FOREIGN KEY (step_id) REFERENCES workflow_steps (id)
    );

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      department TEXT NOT NULL,
      tags TEXT,
      created_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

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
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS knowledge_base (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT NOT NULL,
      department TEXT NOT NULL,
      source TEXT,
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed user
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (userCount.count === 0) {
    db.prepare(`
      INSERT INTO users (id, name, email, role, department, permissions)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      'user-1',
      'Priyanka Shahani',
      'priyanka@govflow.local',
      'Senior Officer',
      'Procurement Department',
      JSON.stringify(['read:documents', 'write:documents', 'approve:procurement'])
    );
  }

  // Seed knowledge base
  const kbCount = db.prepare('SELECT COUNT(*) as count FROM knowledge_base').get() as { count: number };
  if (kbCount.count === 0) {
    const insertKb = db.prepare(`
      INSERT INTO knowledge_base (id, title, content, type, department, source, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertKb.run(
      'kb-1',
      'Government Procurement Policy 2025',
      `GOVERNMENT PROCUREMENT POLICY 2025
Ministry of Finance — Department of Expenditure

Chapter 1: General Provisions
1.1 This policy applies to all procurement of goods, services, and works by government departments.
1.2 All procurement must follow principles of transparency, fair competition, and value for money.
1.3 Procurement officers must declare any conflict of interest before participating in procurement processes.

Chapter 2: Procurement Thresholds and Approval Requirements
2.1 Micro-procurement (up to ₹25,000): Direct purchase, single quotation acceptable.
2.2 Minor procurement (₹25,001 to ₹2,50,000): Minimum 3 written quotations required.
2.3 Standard procurement (₹2,50,001 to ₹25,00,000): Open tender process, minimum 15-day notice.
2.4 Major procurement (above ₹25,00,000): Open tender, minimum 30-day notice, pre-qualification may be required.
2.5 Emergency procurement: Head of Department may authorize single-source procurement with documented justification.

Chapter 3: Vendor Eligibility
3.1 Vendors must be registered with the Central Public Procurement Portal (CPPP).
3.2 Vendors must have valid GST registration and PAN.
3.3 Vendors must not be blacklisted by any government department.
3.4 For IT procurements above ₹5,00,000, vendors must have ISO 27001 certification.
3.5 For construction works, vendors must have appropriate class registration with PWD.

Chapter 4: Mandatory Documentation
4.1 Every procurement file must contain: Indent/requisition, administrative approval, financial sanction, tender document, bid evaluation report, comparative statement, award letter, contract/PO.
4.2 For procurement above ₹10,00,000, a Technical Evaluation Committee (TEC) report is mandatory.
4.3 All bid evaluation criteria must be published in the tender document before bid submission.

Chapter 5: Evaluation Methodology
5.1 Quality and Cost Based Selection (QCBS): Default for services above ₹10,00,000.
5.2 Least Cost Selection (LCS): For standard goods with clear specifications.
5.3 Technical evaluation must be completed before opening financial bids.
5.4 No negotiation with L1 bidder except in single-bid situations with documented justification.

Chapter 6: Timeline Requirements
6.1 Bid validity: Minimum 90 days from submission deadline.
6.2 Evaluation completion: Within 30 days of bid opening.
6.3 Award notification: Within 7 days of evaluation completion.
6.4 Contract execution: Within 21 days of award notification.

Chapter 7: Integrity and Anti-Corruption
7.1 All procurement above ₹1,00,00,000 must include an Integrity Pact.
7.2 Bid security of 2-5% of estimated value is mandatory for standard and major procurement.
7.3 Performance security of 5-10% of contract value must be furnished within 15 days of award.`,
      'Policy',
      'Finance',
      'Ministry of Finance',
      '["procurement", "policy", "finance"]'
    );

    insertKb.run(
      'kb-2',
      'Standard Procurement Response Template',
      `OFFICIAL PROCUREMENT RESPONSE

Reference No: [DEPT]/PROC/[YEAR]-[SEQ]
Date: [DATE]
To: [REQUESTING AUTHORITY]
Subject: Response to Procurement Request — [SUBJECT]

1. ACKNOWLEDGMENT
This response is prepared in reference to procurement request [REQ_NUMBER] dated [REQ_DATE] for [DESCRIPTION].

2. COMPLIANCE ASSESSMENT
[Assessment of compliance with Government Procurement Policy 2025]

3. PROCUREMENT CATEGORY
Based on the estimated value of ₹[AMOUNT], this procurement falls under [CATEGORY] category as per Section 2 of GPP-2025.

4. REQUIRED APPROVALS
- Administrative Approval: [STATUS]
- Financial Sanction: [STATUS]
- Technical Evaluation Committee: [REQUIRED/NOT REQUIRED]

5. VENDOR ELIGIBILITY REQUIREMENTS
[List of applicable vendor eligibility criteria per Section 3 of GPP-2025]

6. RECOMMENDED EVALUATION METHOD
[QCBS/LCS/Other] as per Section 5 of GPP-2025.

7. TIMELINE
[Proposed timeline per Section 6 requirements]

8. OBSERVATIONS AND RECOMMENDATIONS
[Key observations, potential issues, and recommendations]

9. REQUIRED ACTIONS
[List of actions needed to proceed]

Prepared by: [OFFICER NAME]
Designation: [DESIGNATION]
Department: [DEPARTMENT]
Date: [DATE]`,
      'Template',
      'Procurement',
      'Procurement Division',
      '["template", "response", "procurement"]'
    );

    insertKb.run(
      'kb-3',
      'Department Budget Guidelines 2025-26',
      `DEPARTMENT BUDGET GUIDELINES 2025-26
Finance Division

1. Annual Budget Allocation: ₹45,00,00,000 (45 Crore)
2. Capital Expenditure Limit: 35% of total budget
3. Revenue Expenditure: 65% of total budget
4. IT and Digital Infrastructure: ₹5,00,00,000 (dedicated allocation)
5. Procurement of Goods: Maximum ₹12,00,00,000 for FY 2025-26
6. Contingency Reserve: 5% of total budget (₹2,25,00,000)
7. Any single procurement exceeding ₹50,00,000 requires Finance Committee approval.
8. Quarterly budget utilization reports mandatory.
9. Re-appropriation between heads requires prior approval of Financial Advisor.
10. Unspent balance does not carry forward without specific sanction.`,
      'Guideline',
      'Finance',
      'Finance Division',
      '["budget", "finance", "guidelines"]'
    );

    insertKb.run(
      'kb-4',
      'Vendor Assessment Framework',
      `VENDOR ASSESSMENT FRAMEWORK
Procurement Division

Assessment Criteria:
1. Technical Capability (30 points)
   - Relevant experience: 10 points
   - Technical resources: 10 points
   - Quality certifications: 10 points

2. Financial Stability (20 points)
   - Annual turnover (min 3x contract value): 10 points
   - Positive net worth: 5 points
   - No pending tax disputes: 5 points

3. Past Performance (25 points)
   - Completion record: 10 points
   - Client satisfaction: 10 points
   - No blacklisting history: 5 points

4. Compliance (15 points)
   - Valid registrations: 5 points
   - Insurance coverage: 5 points
   - Labour law compliance: 5 points

5. Value for Money (10 points)
   - Price competitiveness: 5 points
   - Total cost of ownership: 5 points

Minimum qualifying score: 60 out of 100`,
      'Framework',
      'Procurement',
      'Procurement Division',
      '["vendor", "assessment", "procurement"]'
    );
  }
};

export default db;
