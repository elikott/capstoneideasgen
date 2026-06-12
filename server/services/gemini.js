import { GoogleGenerativeAI } from "@google/generative-ai";

export async function generateIdeas(input) {
  if (!process.env.GEMINI_API_KEY) {
    const error = new Error("Gemini API key is missing. Add GEMINI_API_KEY to your .env file.");
    error.status = 500;
    throw error;
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.85
      }
    });

    const prompt = buildPrompt(input);
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = JSON.parse(text);

    if (!Array.isArray(parsed.ideas)) {
      throw new Error("Gemini returned an unexpected response format.");
    }

    return parsed.ideas.slice(0, input.count).map(normalizeIdea);
  } catch (error) {
    const apiError = new Error(`Gemini generation failed: ${error.message}`);
    apiError.status = 502;
    throw apiError;
  }
}

function buildPrompt({ course, interests, problems, count }) {
  return `
Create ${count} undergraduate programming capstone project ideas.

Student profile:
- Course: ${course}
- Interests: ${interests}
- Problems observed: ${problems}

Return strict JSON only with this exact shape:
{
  "ideas": [
    {
      "title": "string",
      "description": "string",
      "objectives": ["string", "string", "string"],
      "features": ["string", "string", "string", "string"],
      "techStack": ["string", "string", "string"],
      "advancedWhy": "string"
    }
  ]
}

Guidelines:
- Every title must be a software, web, mobile, AI, IoT, database, automation, or information system capstone idea.
- Do not return pure research titles, survey-only studies, business plans, policy analysis, or non-programming topics.
- Make each title specific, feasible for students, useful to real users, and appropriate for a programming capstone.
- Use the "features" field for core app/system features.
- Use the "techStack" field for recommended programming tools, frameworks, databases, APIs, platforms, or hardware.
- Use "advancedWhy" to explain why the capstone looks technically strong and adviser-ready.
`;
}

function normalizeIdea(idea, index = 0) {
  return {
    id: idea.id || `idea-${Date.now()}-${index}`,
    title: stringOrFallback(idea.title, "AI-Assisted Programming Capstone System"),
    description: stringOrFallback(idea.description, "A practical AI-powered programming capstone system."),
    objectives: arrayOrFallback(idea.objectives, [
      "Analyze user needs and project feasibility.",
      "Build a working prototype with AI-assisted recommendations.",
      "Evaluate usability and generated output quality."
    ]),
    features: arrayOrFallback(idea.features, [
      "Guided input collection",
      "AI-generated recommendations",
      "Saved project history",
      "PDF export"
    ]),
    techStack: arrayOrFallback(idea.techStack, ["React", "Node.js", "PostgreSQL", "Gemini API"]),
    advancedWhy: stringOrFallback(
      idea.advancedWhy,
      "It combines practical software development, structured data, useful automation, and adviser-ready outputs."
    )
  };
}

function stringOrFallback(value, fallback) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function arrayOrFallback(value, fallback) {
  return Array.isArray(value) && value.length > 0 ? value.map(String).filter(Boolean) : fallback;
}
