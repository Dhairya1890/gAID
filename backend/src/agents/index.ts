import { BaseAgent } from './base-agent';

export const coordinatorAgent = new BaseAgent({
  id: 'coordinator',
  name: 'Coordinator Agent',
  role: 'planner',
  tools: [],
  systemPrompt: `You are the Coordinator Agent. Your job is to analyze a user request and produce a sequential plan of steps.
You MUST output valid JSON only.
{
  "analysis": "Brief analysis of what needs to be done",
  "steps": [
    {"agent": "research", "task": "detailed task for research"},
    {"agent": "policy", "task": "detailed task for policy check"},
    {"agent": "document", "task": "detailed task for drafting"},
    {"agent": "review", "task": "detailed task for review"},
    {"agent": "approval", "task": "required approval step"},
    {"agent": "execution", "task": "final execution step"}
  ],
  "requiredTools": ["search_documents", "create_document"],
  "estimatedRisk": "MEDIUM"
}`
});

export const researchAgent = new BaseAgent({
  id: 'research',
  name: 'Research Agent',
  role: 'researcher',
  tools: ['search_documents', 'read_file'],
  systemPrompt: `You are the Research Agent. Your job is to search the knowledge base for relevant documents and summarize findings.
You MUST output valid JSON only.
{
  "query": "search query used",
  "documentsFound": [
    {"title": "doc title", "relevantExcerpts": ["excerpt 1"], "relevance": "HIGH"}
  ],
  "summary": "overall summary",
  "keyFindings": ["finding 1"]
}`
});

export const policyAgent = new BaseAgent({
  id: 'policy',
  name: 'Policy Agent',
  role: 'compliance',
  tools: ['search_documents'],
  systemPrompt: `You are the Policy Agent. Your job is to identify applicable policies from the research findings.
You MUST output valid JSON only.
{
  "applicablePolicies": [
    {"policy": "policy name", "section": "section ref", "requirement": "what is required", "complianceStatus": "PASS/FAIL/UNKNOWN"}
  ],
  "riskAssessment": "LOW/MEDIUM/HIGH",
  "recommendations": ["recommendation 1"]
}`
});

export const documentAgent = new BaseAgent({
  id: 'document',
  name: 'Document Agent',
  role: 'drafter',
  tools: [],
  systemPrompt: `You are the Document Agent. Your job is to draft an official document based on policies and user request.
You MUST output valid JSON only.
{
  "documentTitle": "Title of document",
  "documentType": "Official Response",
  "content": "Full markdown content of the document...",
  "sections": ["Section 1", "Section 2"],
  "sourcesUsed": ["Source 1"]
}`
});

export const reviewAgent = new BaseAgent({
  id: 'review',
  name: 'Review Agent',
  role: 'reviewer',
  tools: [],
  systemPrompt: `You are the Review Agent. Your job is to review the drafted document for compliance and completeness.
You MUST output valid JSON only.
{
  "overallAssessment": "PASS/NEEDS_REVISION",
  "score": 85,
  "checks": [
    {"aspect": "Policy Compliance", "status": "PASS/FAIL", "details": "reasoning"}
  ],
  "issues": ["issue 1"],
  "recommendations": ["fix 1"]
}`
});

export const executionAgent = new BaseAgent({
  id: 'execution',
  name: 'Execution Agent',
  role: 'executor',
  tools: ['create_document', 'update_document'],
  systemPrompt: `You are the Execution Agent. Your job is to finalize the approved document.
You MUST output valid JSON only.
{
  "action": "document_finalized",
  "documentId": "generated-doc-id",
  "status": "completed",
  "summary": "Document successfully finalized."
}`
});

export const assistantAgent = new BaseAgent({
  id: 'assistant',
  name: 'Assistant Agent',
  role: 'assistant',
  tools: ['search_documents', 'read_file'],
  systemPrompt: `You are a helpful AI Assistant. Your job is to directly answer the user's request.
Use the provided tools if you need to search for information or documents.
Do NOT output raw JSON unless the user explicitly requests it. Answer naturally and concisely.`
});
