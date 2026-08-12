import { LLMProvider } from './types';

// Simulate realistic LLM processing time
const simulateDelay = () => new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 1200));

export class MockProvider implements LLMProvider {
  async generateText(systemPrompt: string, userPrompt: string): Promise<string> {
    await simulateDelay();
    return 'This is a mock text response.';
  }

  async generateJSON(systemPrompt: string, userPrompt: string): Promise<any> {
    await simulateDelay();
    const prompt = systemPrompt.toLowerCase();

    if (prompt.includes('coordinator')) {
      return {
        analysis: 'The user is requesting a comprehensive procurement response. This requires researching applicable policies, checking compliance requirements, drafting an official response document, reviewing it for accuracy, obtaining human approval, and then finalizing the document.',
        steps: [
          { agent: 'research', task: 'Search the knowledge base for procurement policies, response templates, budget guidelines, and vendor assessment frameworks relevant to this procurement request.' },
          { agent: 'policy', task: 'Analyze the applicable procurement policies identified by research, check compliance requirements, determine procurement category and approval thresholds, and identify any potential issues.' },
          { agent: 'document', task: 'Draft the official procurement response document using the standard template, incorporating policy requirements, compliance assessment, and recommended evaluation methodology.' },
          { agent: 'review', task: 'Review the drafted procurement response for completeness, policy compliance, accuracy of references, proper formatting, and adherence to departmental guidelines.' },
          { agent: 'approval', task: 'Request human approval for the finalized procurement response before official submission.' },
          { agent: 'execution', task: 'Finalize the approved procurement response, assign reference number, and record in the document management system.' }
        ],
        requiredTools: ['search_documents', 'create_document', 'request_approval'],
        estimatedRisk: 'MEDIUM'
      };
    }

    if (prompt.includes('research')) {
      return {
        query: 'procurement policy guidelines budget vendor assessment',
        documentsFound: [
          {
            title: 'Government Procurement Policy 2025',
            relevantExcerpts: [
              'Section 2.3: Standard procurement (₹2,50,001 to ₹25,00,000) requires open tender process with minimum 15-day notice.',
              'Section 3.1: Vendors must be registered with the Central Public Procurement Portal (CPPP).',
              'Section 4.1: Every procurement file must contain indent/requisition, administrative approval, financial sanction, tender document, and bid evaluation report.',
              'Section 5.1: Quality and Cost Based Selection (QCBS) is the default for services above ₹10,00,000.'
            ],
            relevance: 'HIGH'
          },
          {
            title: 'Standard Procurement Response Template',
            relevantExcerpts: [
              'Response must include: Acknowledgment, Compliance Assessment, Procurement Category, Required Approvals, Vendor Eligibility, Evaluation Method, Timeline, and Recommendations.'
            ],
            relevance: 'HIGH'
          },
          {
            title: 'Department Budget Guidelines 2025-26',
            relevantExcerpts: [
              'Procurement of Goods: Maximum ₹12,00,00,000 for FY 2025-26.',
              'Any single procurement exceeding ₹50,00,000 requires Finance Committee approval.',
              'IT and Digital Infrastructure: ₹5,00,00,000 dedicated allocation.'
            ],
            relevance: 'MEDIUM'
          },
          {
            title: 'Vendor Assessment Framework',
            relevantExcerpts: [
              'Assessment covers Technical Capability (30 pts), Financial Stability (20 pts), Past Performance (25 pts), Compliance (15 pts), Value for Money (10 pts).',
              'Minimum qualifying score: 60 out of 100.'
            ],
            relevance: 'MEDIUM'
          }
        ],
        summary: 'Found 4 relevant documents covering procurement policy, response templates, budget guidelines, and vendor assessment criteria. Key findings include specific procurement thresholds, mandatory documentation requirements, and evaluation methodology guidelines.',
        keyFindings: [
          'Standard procurement (₹2.5L-₹25L) requires open tender with 15-day notice',
          'QCBS is the default evaluation method for services above ₹10L',
          'All vendors must be CPPP-registered with valid GST and PAN',
          'Procurement above ₹10L requires Technical Evaluation Committee report',
          'Maximum goods procurement budget is ₹12Cr for FY 2025-26',
          'Single procurement above ₹50L needs Finance Committee approval'
        ]
      };
    }

    if (prompt.includes('policy')) {
      return {
        applicablePolicies: [
          {
            policy: 'Government Procurement Policy 2025',
            section: 'Chapter 2 — Procurement Thresholds',
            requirement: 'Procurement value determines the required process: micro (<₹25K), minor (₹25K-₹2.5L), standard (₹2.5L-₹25L), major (>₹25L)',
            complianceStatus: 'REQUIRES_ASSESSMENT'
          },
          {
            policy: 'Government Procurement Policy 2025',
            section: 'Chapter 3 — Vendor Eligibility',
            requirement: 'Vendors must be CPPP-registered, have valid GST/PAN, not be blacklisted, and have ISO 27001 for IT procurements above ₹5L',
            complianceStatus: 'PASS'
          },
          {
            policy: 'Government Procurement Policy 2025',
            section: 'Chapter 4 — Mandatory Documentation',
            requirement: 'File must contain indent, administrative approval, financial sanction, tender document, bid evaluation report, comparative statement, award letter, and contract/PO',
            complianceStatus: 'PASS'
          },
          {
            policy: 'Government Procurement Policy 2025',
            section: 'Chapter 5 — Evaluation Methodology',
            requirement: 'QCBS for services above ₹10L; LCS for standard goods; technical evaluation before financial bid opening',
            complianceStatus: 'PASS'
          },
          {
            policy: 'Department Budget Guidelines 2025-26',
            section: 'Section 7',
            requirement: 'Single procurement exceeding ₹50,00,000 requires Finance Committee approval',
            complianceStatus: 'REQUIRES_VERIFICATION'
          }
        ],
        riskAssessment: 'MEDIUM',
        recommendations: [
          'Verify the exact procurement value to determine the correct threshold category',
          'Ensure all mandatory documentation per Section 4.1 is prepared',
          'Confirm budget availability under the current fiscal year allocation',
          'If value exceeds ₹50L, initiate Finance Committee approval process',
          'Use QCBS methodology if this is a service procurement above ₹10L'
        ]
      };
    }

    if (prompt.includes('document') || prompt.includes('draft')) {
      return {
        documentTitle: 'Official Procurement Response — Request #2025-0847',
        documentType: 'Official Response',
        content: `OFFICIAL PROCUREMENT RESPONSE

Reference No: PROC/2025/0847-R
Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
To: Director, Central Procurement Division
Subject: Response to Procurement Request #2025-0847

1. ACKNOWLEDGMENT
This response is prepared in reference to procurement request #2025-0847 for the procurement of IT infrastructure equipment and associated services for the Department of Digital Governance.

2. COMPLIANCE ASSESSMENT
The request has been assessed against the Government Procurement Policy 2025 (GPP-2025) and Department Budget Guidelines 2025-26. The procurement complies with the applicable provisions subject to the conditions noted in Section 8 below.

3. PROCUREMENT CATEGORY
Based on the estimated value, this procurement falls under the "Standard Procurement" category as per Section 2.3 of GPP-2025, requiring an open tender process with a minimum 15-day notice period.

4. REQUIRED APPROVALS
• Administrative Approval: Required — to be obtained from Department Head
• Financial Sanction: Required — within FY 2025-26 budget allocation
• Technical Evaluation Committee: Required (procurement exceeds ₹10,00,000 threshold per Section 4.2)

5. VENDOR ELIGIBILITY REQUIREMENTS
As per Chapter 3 of GPP-2025, eligible vendors must:
• Be registered on the Central Public Procurement Portal (CPPP)
• Hold valid GST registration and PAN
• Not be blacklisted by any government department
• Hold ISO 27001 certification (mandatory for IT procurements above ₹5,00,000 per Section 3.4)

6. RECOMMENDED EVALUATION METHOD
Quality and Cost Based Selection (QCBS) as per Section 5.1 of GPP-2025, with technical evaluation to be completed before opening financial bids (Section 5.3).

Vendor Assessment per departmental framework:
• Technical Capability: 30 points
• Financial Stability: 20 points
• Past Performance: 25 points
• Compliance: 15 points
• Value for Money: 10 points
Minimum qualifying score: 60/100

7. TIMELINE
• Tender Notice Period: Minimum 15 days (Section 6 of GPP-2025)
• Bid Validity: Minimum 90 days from submission deadline
• Evaluation Completion: Within 30 days of bid opening
• Award Notification: Within 7 days of evaluation completion
• Contract Execution: Within 21 days of award notification

8. OBSERVATIONS AND RECOMMENDATIONS
(a) Budget availability should be confirmed against the IT and Digital Infrastructure allocation of ₹5,00,00,000.
(b) If the procurement value exceeds ₹50,00,000, Finance Committee approval is required per Budget Guidelines Section 7.
(c) Bid security of 2-5% of estimated value should be included in tender terms.
(d) An Integrity Pact should be included if the value exceeds ₹1,00,00,000.

9. REQUIRED ACTIONS
• Obtain administrative approval from Department Head
• Confirm budget availability with Finance Division
• Constitute Technical Evaluation Committee
• Prepare tender document with QCBS evaluation criteria
• Publish on CPPP with minimum 15-day notice

Prepared by: Priyanka Shahani
Designation: Senior Officer
Department: Procurement Department
Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}`,
        sections: [
          'Acknowledgment',
          'Compliance Assessment',
          'Procurement Category',
          'Required Approvals',
          'Vendor Eligibility Requirements',
          'Recommended Evaluation Method',
          'Timeline',
          'Observations and Recommendations',
          'Required Actions'
        ],
        sourcesUsed: [
          'Government Procurement Policy 2025',
          'Department Budget Guidelines 2025-26',
          'Standard Procurement Response Template',
          'Vendor Assessment Framework'
        ]
      };
    }

    if (prompt.includes('review')) {
      return {
        overallAssessment: 'PASS',
        score: 92,
        checks: [
          { aspect: 'Policy Compliance', status: 'PASS', details: 'All references to GPP-2025 sections are accurate and complete. Procurement thresholds correctly identified.' },
          { aspect: 'Completeness', status: 'PASS', details: 'All 9 required sections per the standard template are present and adequately addressed.' },
          { aspect: 'Budget Alignment', status: 'PASS', details: 'References to budget guidelines and approval thresholds are correct for FY 2025-26.' },
          { aspect: 'Vendor Requirements', status: 'PASS', details: 'All eligibility criteria per Chapter 3 of GPP-2025 are listed, including the ISO 27001 requirement for IT procurements.' },
          { aspect: 'Timeline Accuracy', status: 'PASS', details: 'All timeline requirements match Section 6 of GPP-2025.' },
          { aspect: 'Evaluation Methodology', status: 'PASS', details: 'QCBS correctly recommended per Section 5.1. Vendor assessment scoring framework included.' },
          { aspect: 'Formatting', status: 'PASS', details: 'Document follows the standard procurement response template structure.' },
          { aspect: 'Integrity Provisions', status: 'PASS', details: 'Integrity Pact and bid security requirements appropriately referenced.' }
        ],
        issues: [],
        recommendations: [
          'Consider adding specific contact information for vendor queries',
          'Include reference to any past similar procurements for benchmarking'
        ]
      };
    }

    if (prompt.includes('execution') || prompt.includes('finalize')) {
      return {
        action: 'document_finalized',
        documentId: `DOC-${Date.now().toString(36).toUpperCase()}`,
        referenceNumber: 'PROC/2025/0847-R',
        status: 'completed',
        summary: 'The approved procurement response has been finalized with reference number PROC/2025/0847-R, recorded in the document management system, and is ready for official dispatch to the Central Procurement Division.',
        actionsPerformed: [
          'Document assigned official reference number',
          'Document recorded in department registry',
          'Audit trail entry created',
          'Ready for dispatch to requesting authority'
        ]
      };
    }

    return { status: 'success', message: 'Mock response generated.' };
  }
}
