import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { SearchDocumentsTool } from "./implementations/search-documents";
import { CreateDocumentTool } from "./implementations/create-document";
import { ReadFileTool } from "./implementations/read-file";
import { RequestApprovalTool } from "./implementations/request-approval";
import { UpdateDocumentTool } from "./implementations/update-document";

// Map custom tools to LangChain DynamicStructuredTools
export const getLangchainTools = (context: any) => {
  return [
    new DynamicStructuredTool({
      name: SearchDocumentsTool.name,
      description: SearchDocumentsTool.description,
      schema: z.object({
        query: z.string().describe("The search query to look for in the knowledge base"),
      }),
      func: async ({ query }) => {
        const results = await SearchDocumentsTool.execute({ query }, context);
        return JSON.stringify(results);
      },
    }),
    new DynamicStructuredTool({
      name: CreateDocumentTool.name,
      description: CreateDocumentTool.description,
      schema: z.object({
        title: z.string().describe("Title of the document"),
        content: z.string().describe("Markdown content of the document"),
        type: z.string().optional().describe("Type of document (e.g. Official Response)"),
      }),
      func: async (input) => {
        const result = await CreateDocumentTool.execute(input, context);
        return JSON.stringify(result);
      },
    }),
    new DynamicStructuredTool({
      name: ReadFileTool.name,
      description: ReadFileTool.description,
      schema: z.object({
        id: z.string().describe("The ID of the document or file to read from the knowledge base"),
      }),
      func: async (input) => {
        const result = await ReadFileTool.execute(input, context);
        return JSON.stringify(result);
      },
    }),
    new DynamicStructuredTool({
      name: RequestApprovalTool.name,
      description: RequestApprovalTool.description,
      schema: z.object({
        reason: z.string().describe("Reason for approval"),
        action_description: z.string().describe("Description of the action to be approved"),
        proposed_changes: z.string().describe("Any proposed changes to be approved"),
      }),
      func: async (input) => {
        const result = await RequestApprovalTool.execute(input, context);
        return JSON.stringify(result);
      },
    }),
    new DynamicStructuredTool({
      name: UpdateDocumentTool.name,
      description: UpdateDocumentTool.description,
      schema: z.object({
        id: z.string().describe("The ID of the document to edit"),
        title: z.string().optional().describe("New title, if changing"),
        content: z.string().optional().describe("New content of the document/CSV"),
        tags: z.array(z.string()).optional().describe("New tags"),
      }),
      func: async (input) => {
        const result = await UpdateDocumentTool.execute(input, context);
        return JSON.stringify(result);
      },
    })
  ];
};
