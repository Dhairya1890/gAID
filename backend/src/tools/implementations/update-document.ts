import db from "../../db/database";
import { KnowledgeStore } from "../../knowledge/store";

export const UpdateDocumentTool = {
  name: "update_document",
  description: "Updates the content or metadata of an existing document in the knowledge base. Use this to edit CSVs, text files, or official documents.",
  execute: async (
    input: { id: string; title?: string; content?: string; tags?: string[] },
    context: any
  ) => {
    try {
      // Check if it exists in documents table
      let docs = await db`SELECT * FROM documents WHERE id = ${input.id}`;
      let table = 'documents';
      
      if (docs.length === 0) {
        // Check knowledge_base
        docs = await db`SELECT * FROM knowledge_base WHERE id = ${input.id}`;
        table = 'knowledge_base';
      }

      if (docs.length === 0) {
        return { success: false, error: `Document with ID ${input.id} not found.` };
      }

      const doc = docs[0];
      const newTitle = input.title ?? doc.title;
      const newContent = input.content ?? doc.content;
      const newTags = input.tags ? JSON.stringify(input.tags) : doc.tags;

      if (table === 'documents') {
        await db`
          UPDATE documents 
          SET title = ${newTitle}, content = ${newContent}, tags = ${newTags}
          WHERE id = ${input.id}
        `;
      } else {
        await db`
          UPDATE knowledge_base 
          SET title = ${newTitle}, content = ${newContent}, tags = ${newTags}
          WHERE id = ${input.id}
        `;
      }

      return {
        success: true,
        message: `Successfully updated document ${input.id}.`,
        updatedFields: { title: !!input.title, content: !!input.content, tags: !!input.tags }
      };
    } catch (err: any) {
      console.error('UpdateDocumentTool error:', err);
      return { success: false, error: err.message };
    }
  }
};
