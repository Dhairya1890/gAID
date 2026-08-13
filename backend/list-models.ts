import * as dotenv from "dotenv";
dotenv.config();

async function run() {
  try {
    const key = process.env.GOOGLE_API_KEY;
    console.log("Using key:", key?.substring(0, 5) + "...");
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    const data = await response.json();
    if (data.models) {
      console.log("Available models:");
      data.models.forEach((m: any) => console.log(m.name, "-", m.supportedGenerationMethods.join(', ')));
    } else {
      console.log("Error from API:", data);
    }
  } catch(e) {
    console.error("Fetch Error:", e.message);
  }
}

run();
