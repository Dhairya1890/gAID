import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import * as dotenv from "dotenv";
dotenv.config();

async function test() {
  try {
    const embeddings = new GoogleGenerativeAIEmbeddings({
      modelName: "embedding-001",
      apiKey: process.env.GOOGLE_API_KEY
    });
    const res = await embeddings.embedQuery("Hello");
    console.log("Embedding Length:", res.length);
  } catch(e) {
    console.error("Embedding Error:", e.message);
  }
}

test();
