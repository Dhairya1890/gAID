import fs from 'fs';

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runTest() {
  const API_URL = 'http://localhost:3001/api';
  console.log('Starting E2E test for GovFlow AI Workflow...');

  try {
    // 1. Create a task (Procurement request)
    console.log('1. Creating a task...');
    const taskRes = await fetch(`${API_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Procurement Request Response',
        description: 'Prepare a response to this procurement request, check the applicable policy, identify missing information, draft the official response, and submit it for my approval.'
      })
    });
    
    if (!taskRes.ok) throw new Error(`Task creation failed: ${taskRes.statusText}`);
    const taskData = await taskRes.json();
    const taskId = taskData.task.id;
    const workflowId = taskData.workflowId;
    console.log(`Task created! ID: ${taskId}, Workflow ID: ${workflowId}`);

    // 2. Poll until workflow reaches pending_approval
    console.log('2. Waiting for agents to run and request approval...');
    let workflowStatus = 'running';
    while (workflowStatus === 'running' || workflowStatus === 'in_progress') {
      await delay(2000); // 2 seconds
      const pollRes = await fetch(`${API_URL}/tasks/${taskId}`);
      if (!pollRes.ok) throw new Error('Failed to fetch task status');
      const pollData = await pollRes.json();
      workflowStatus = pollData.workflow?.status || 'running';
      console.log(`Current workflow status: ${workflowStatus}, Current step: ${pollData.workflow?.current_step}`);
      
      if (workflowStatus === 'failed' || workflowStatus === 'rejected') {
        throw new Error(`Workflow failed with status: ${workflowStatus}`);
      }
    }
    
    if (workflowStatus !== 'pending_approval') {
       console.log('Unexpected workflow status:', workflowStatus);
    } else {
       console.log('Workflow reached pending_approval state!');
    }

    // 3. Find the approval request
    console.log('3. Finding the approval request...');
    const appRes = await fetch(`${API_URL}/approvals`);
    const approvals = await appRes.json();
    const approval = approvals.find((a: any) => a.workflow_id === workflowId && a.status === 'pending');
    
    if (!approval) {
      throw new Error('Approval request not found for workflow');
    }
    console.log(`Found pending approval request: ${approval.id}`);

    // 4. Approve the request
    console.log('4. Approving the request...');
    const approveRes = await fetch(`${API_URL}/approvals/${approval.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'approved',
        reason: 'Looks good from E2E test.'
      })
    });
    if (!approveRes.ok) throw new Error(`Approval failed: ${approveRes.statusText}`);
    console.log('Approval submitted successfully.');

    // 5. Poll until workflow is completed
    console.log('5. Waiting for workflow to complete...');
    while (workflowStatus !== 'completed' && workflowStatus !== 'failed') {
      await delay(2000);
      const pollRes = await fetch(`${API_URL}/tasks/${taskId}`);
      const pollData = await pollRes.json();
      workflowStatus = pollData.workflow?.status;
      console.log(`Current workflow status: ${workflowStatus}`);
    }

    if (workflowStatus === 'completed') {
      console.log('Workflow completed successfully!');
      
      // 6. Verify audit logs
      const finalTaskRes = await fetch(`${API_URL}/tasks/${taskId}`);
      const finalTask = await finalTaskRes.json();
      if (finalTask.audit && finalTask.audit.length > 0) {
        console.log(`Verified: Found ${finalTask.audit.length} audit events.`);
        console.log('E2E TEST PASSED! 🚀');
      } else {
        console.log('Warning: No audit events found, test might be incomplete.');
      }
    } else {
      console.error('Workflow did not complete successfully.');
    }

  } catch (error) {
    console.error('E2E TEST FAILED:', error);
    process.exit(1);
  }
}

runTest();
