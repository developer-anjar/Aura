import "dotenv/config";
import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

async function testGroq() {
  try {
    console.log("Connecting to Groq API...");

    const response = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",

      messages: [
        {
          role: "user",
          content: "Hello AURA! Reply in one short sentence.",
        },
      ],
    });

    console.log("\nAPI CONNECTED SUCCESSFULLY!");

    console.log(
      "AURA Response:",
      response.choices[0].message.content
    );

  } catch (error) {
    console.error("\nAPI CONNECTION FAILED!");

    console.error("Error:", error.message);
  }
}

testGroq();