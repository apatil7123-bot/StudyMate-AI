
import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = "gemini-helium";

const app = express();
app.use(express.json({ limit: "2mb" }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    const err = new Error(
      "Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets."
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getFriendlyError(error: unknown): { status: number; message: string } {
  const errObj = error as {
    status?: number;
    statusCode?: number;
    message?: string;
  };

  const rawMessage =
    errObj?.message || "Something went wrong while contacting Gemini AI.";

  const status = errObj?.statusCode || errObj?.status || 500;
  const lower = rawMessage.toLowerCase();

  if (lower.includes("gemini_api_key") || lower.includes("not configured")) {
    return {
      status: 500,
      message:
        "Gemini API key is missing on the server. Please check Settings > Secrets.",
    };
  }

  if (
    status === 403 ||
    lower.includes("permission_denied") ||
    lower.includes("api_key_invalid")
  ) {
    return {
      status: 403,
      message:
        "The Gemini API key was rejected. Please verify your API key in Settings > Secrets and try again.",
    };
  }

  if (
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  ) {
    return {
      status: 429,
      message:
        "AI rate limit or quota reached. Please wait a moment and try again, or check your key quota in Settings > Secrets.",
    };
  }

  if (status === 404 || lower.includes("not_found")) {
    return {
      status: 404,
      message:
        "The configured Gemini model could not be found. Please try again later.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage.length > 220
      ? rawMessage.slice(0, 220) + "…"
      : rawMessage,
  };
}

function extractJsonText(rawText: string | undefined): string {
  const trimmed = (rawText || "").trim();

  if (!trimmed) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);

  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

async function runStructuredInteraction<T>(params: {
  input: string;
  systemInstruction: string;
  schema: Record<string, unknown>;
  thinkingLevel?: "minimal" | "low" | "medium";
}): Promise<T> {
  const ai = getGeminiClient();
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: params.input,
        system_instruction: params.systemInstruction,
        generation_config: params.thinkingLevel
          ? { thinking_level: params.thinkingLevel }
          : undefined,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: params.schema,
        },
        store: false,
      });

      const jsonText = extractJsonText(interaction.output_text);

      return JSON.parse(jsonText) as T;
    } catch (err) {
      // Log the actual Gemini error in Render logs
      console.error("GEMINI API ERROR:", err);

      lastError = err;

      const errObj = err as { status?: number };
      const retryable =
        errObj?.status === 500 || errObj?.status === 503;

      if (!retryable || attempt === 1) {
        throw err;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, 600 * (attempt + 1))
      );
    }
  }

  throw lastError;
}

// 1. AI Topic Explainer
app.post("/api/explain", async (req: Request, res: Response) => {
  try {
    const topic =
      typeof req.body?.topic === "string" ? req.body.topic.trim() : "";

    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";

    const level =
      req.body?.level === "intermediate" || req.body?.level === "exam"
        ? req.body.level
        : "beginner";

    if (topic.length < 2) {
      res.status(400).json({ error: "Please enter a topic to explain." });
      return;
    }

    if (topic.length > 500) {
      res.status(400).json({
        error: "Please keep the topic under 500 characters.",
      });
      return;
    }

    const levelGuidance =
      level === "beginner"
        ? "Beginner-friendly level: use very simple everyday English, avoid heavy jargon, and explain concepts as if teaching a first-year college student seeing it for the first time."
        : level === "intermediate"
          ? "Intermediate college level: balance clear simple language with accurate academic terminology, mechanisms, and how ideas connect."
          : "Exam-ready level: concise, structured, high-scoring precision covering definitions, core formulas or mechanisms, edge cases, and what examiners test most.";

    const prompt = [
      `Explain the following topic clearly for a college student: "${topic}".`,
      subject ? `Subject / Course context: ${subject}.` : "",
      `Explanation depth: ${levelGuidance}`,
      "Include 4 to 6 logical step-by-step sections, 3 to 5 key terms with crisp definitions, 2 to 4 common mistakes students make, one memorable real-world analogy, and one practical exam tip.",
    ]
      .filter(Boolean)
      .join("\n");

    const data = await runStructuredInteraction({
      input: prompt,
      systemInstruction:
        "You are an expert, patient college tutor who makes difficult concepts feel simple and crystal clear. Write in plain, natural English. Never use filler greetings or meta commentary.",
      thinkingLevel: "low",
      schema: {
        type: "object",
        properties: {
          title: { type: "string", description: "Clean topic title." },
          levelLabel: {
            type: "string",
            description: "Short readable label such as Beginner Guide, College Level, or Exam-Ready Summary.",
          },
          summary: {
            type: "string",
            description: "A 2 to 3 sentence plain-English overview.",
          },
          analogy: {
            type: "string",
            description: "A relatable everyday analogy explaining the core idea.",
          },
          steps: {
            type: "array",
            items: {
              type: "object",
              properties: {
                stepNumber: { type: "integer" },
                heading: { type: "string" },
                explanation: { type: "string" },
                keyPoint: {
                  type: "string",
                  description: "One crisp takeaway sentence for this step.",
                },
              },
              required: [
                "stepNumber",
                "heading",
                "explanation",
                "keyPoint",
              ],
            },
          },
          keyTerms: {
            type: "array",
            items: {
              type: "object",
              properties: {
                term: { type: "string" },
                definition: { type: "string" },
              },
              required: ["term", "definition"],
            },
          },
          commonMistakes: {
            type: "array",
            items: { type: "string" },
          },
          examTip: { type: "string" },
        },
        required: [
          "title",
          "levelLabel",
          "summary",
          "analogy",
          "steps",
          "keyTerms",
          "commonMistakes",
          "examTip",
        ],
      },
    });

    res.json(data);
  } catch (error) {
    const friendly = getFriendlyError(error);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

// 2. Smart Notes Generator
app.post("/api/notes", async (req: Request, res: Response) => {
  try {
    const sourceText =
      typeof req.body?.sourceText === "string"
        ? req.body.sourceText.trim()
        : "";

    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";

    const format =
      req.body?.format === "cheatsheet" || req.body?.format === "flashcards"
        ? req.body.format
        : "revision";

    if (sourceText.length < 3) {
      res.status(400).json({
        error: "Please enter a topic or paste your lecture text.",
      });
      return;
    }

    if (sourceText.length > 15000) {
      res.status(400).json({
        error: "Input text is too long. Please keep it under 15,000 characters.",
      });
      return;
    }

    const formatInstruction =
      format === "cheatsheet"
        ? "Format style: Ultra-condensed Exam Cheat Sheet. Keep bullet points sharp, scannable, and packed with essential formulas, rules, dates, or comparisons."
        : format === "flashcards"
          ? "Format style: Active-Recall Flashcards focus. Keep sections compact and create 6 high-value question-and-answer flashcards suitable for fast memorization."
          : "Format style: Balanced Revision Notes. Organize clearly into 3 to 5 logical sections with crisp, easy-to-remember bullet points plus 4 to 5 flashcards.";

    const prompt = [
      "Create short, useful college study revision notes based on the following topic or material:",
      subject ? `Subject: ${subject}` : "",
      formatInstruction,
      "---",
      sourceText,
      "---",
      "Make sure every bullet point is concise, accurate, and easy to revise the night before an exam.",
    ]
      .filter(Boolean)
      .join("\n");

    const data = await runStructuredInteraction({
      input: prompt,
      systemInstruction:
        "You are an academic note-taking assistant helping college students turn complex topics or raw lecture text into crisp, high-yield revision sheets. Use simple, clear English and avoid fluff.",
      thinkingLevel: "low",
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          overview: {
            type: "string",
            description: "One or two sentence summary of what these notes cover.",
          },
          sections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                heading: { type: "string" },
                bullets: {
                  type: "array",
                  items: { type: "string" },
                },
              },
              required: ["heading", "bullets"],
            },
          },
          keyTerms: {
            type: "array",
            items: {
              type: "object",
              properties: {
                term: { type: "string" },
                definition: { type: "string" },
              },
              required: ["term", "definition"],
            },
          },
          flashcards: {
            type: "array",
            items: {
              type: "object",
              properties: {
                front: { type: "string", description: "Short question or prompt." },
                back: { type: "string", description: "Clear, concise answer." },
              },
              required: ["front", "back"],
            },
          },
          quickRecall: {
            type: "array",
            items: { type: "string" },
            description:
              "3 rapid self-check questions students should be able to answer without looking.",
          },
        },
        required: [
          "title",
          "overview",
          "sections",
          "keyTerms",
          "flashcards",
          "quickRecall",
        ],
      },
    });

    res.json(data);
  } catch (error) {
    const friendly = getFriendlyError(error);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

// 3. MCQ Quiz Generator
app.post("/api/quiz", async (req: Request, res: Response) => {
  try {
    const topic =
      typeof req.body?.topic === "string" ? req.body.topic.trim() : "";

    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";

    const difficulty =
      req.body?.difficulty === "easy" || req.body?.difficulty === "hard"
        ? req.body.difficulty
        : "medium";

    const rawCount = Number(req.body?.count);

    const count = Number.isFinite(rawCount)
      ? Math.min(8, Math.max(3, Math.round(rawCount)))
      : 5;

    if (topic.length < 2) {
      res.status(400).json({
        error: "Please enter a topic for the quiz.",
      });
      return;
    }

    if (topic.length > 500) {
      res.status(400).json({
        error: "Please keep the quiz topic under 500 characters.",
      });
      return;
    }

    const prompt = [
      `Generate exactly ${count} multiple-choice questions (MCQs) to test a college student's understanding of: "${topic}".`,
      subject ? `Subject / Course context: ${subject}.` : "",
      `Difficulty level: ${difficulty}.`,
      "Rules:",
      "- Every question must have EXACTLY 4 distinct options.",
      "- Vary the correct answer index (0, 1, 2, or 3) across questions so answers are well distributed.",
      "- Double-check factual accuracy and ensure exactly ONE option is unambiguously correct.",
      "- Write a clear, beginner-friendly explanation for why the correct option is right.",
    ]
      .filter(Boolean)
      .join("\n");

    const data = await runStructuredInteraction<{
      title: string;
      questions: Array<{
        id: number;
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    }>({
      input: prompt,
      systemInstruction:
        "You are a careful college exam writer. Create realistic, unambiguous multiple-choice questions with plausible distractors and concise explanations.",
      thinkingLevel: "medium",
      schema: {
        type: "object",
        properties: {
          title: { type: "string" },
          questions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "integer" },
                question: { type: "string" },
                options: {
                  type: "array",
                  items: { type: "string" },
                  description: "Exactly 4 answer choices.",
                },
                correctIndex: {
                  type: "integer",
                  description: "Zero-based index of the correct option (0, 1, 2, or 3).",
                },
                explanation: {
                  type: "string",
                  description: "Clear explanation of why the correct option is right.",
                },
              },
              required: [
                "id",
                "question",
                "options",
                "correctIndex",
                "explanation",
              ],
            },
          },
        },
        required: ["title", "questions"],
      },
    });

    const normalizedQuestions = (data.questions || []).map((q, idx) => {
      const options = Array.isArray(q.options) ? q.options.slice(0, 4) : [];

      const correctIndex =
        typeof q.correctIndex === "number" &&
        q.correctIndex >= 0 &&
        q.correctIndex < options.length
          ? q.correctIndex
          : 0;

      return {
        id: idx + 1,
        question: q.question,
        options,
        correctIndex,
        explanation: q.explanation,
      };
    });

    res.json({
      title: data.title || `${topic} Quiz`,
      questions: normalizedQuestions,
    });
  } catch (error) {
    const friendly = getFriendlyError(error);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

// 4. Doubt Solver
app.post("/api/doubt", async (req: Request, res: Response) => {
  try {
    const message =
      typeof req.body?.message === "string" ? req.body.message.trim() : "";

    const subject =
      typeof req.body?.subject === "string" ? req.body.subject.trim() : "";

    const rawHistory: unknown[] = Array.isArray(req.body?.history)
      ? req.body.history
      : [];

    if (message.length < 2) {
      res.status(400).json({
        error: "Please type your question before sending.",
      });
      return;
    }

    if (message.length > 3000) {
      res.status(400).json({
        error: "Please keep your question under 3,000 characters.",
      });
      return;
    }

    const recentHistory = rawHistory
      .filter(
        (m: unknown): m is { role: "user" | "assistant"; text: string } =>
          typeof m === "object" &&
          m !== null &&
          ((m as { role?: unknown }).role === "user" ||
            (m as { role?: unknown }).role === "assistant") &&
          typeof (m as { text?: unknown }).text === "string"
      )
      .slice(-8);

    const contextBlock =
      recentHistory.length > 0
        ? [
            "Conversation so far:",
            ...recentHistory.map(
              (item) =>
                `${item.role === "user" ? "Student" : "Tutor"}: ${item.text.slice(0, 800)}`
            ),
            "",
          ].join("\n")
        : "";

    const prompt = [
      subject ? `Subject: ${subject}` : "",
      contextBlock,
      `Student's new question: ${message}`,
      "",
      "Respond warmly and directly. Give a clear main answer, concise step-by-step reasoning if helpful (empty array if not needed), one brief example or analogy (empty string if not needed), and 2 to 3 short natural follow-up questions the student might want to ask next.",
    ]
      .filter(Boolean)
      .join("\n");

    const data = await runStructuredInteraction({
      input: prompt,
      systemInstruction:
        "You are a friendly, clear college doubt-solving tutor. Help students actually understand the 'why' behind every answer in simple English. If a student makes a misconception, gently clarify it. Stay concise and structured.",
      thinkingLevel: "low",
      schema: {
        type: "object",
        properties: {
          answer: {
            type: "string",
            description: "Direct, easy-to-read explanation answering the student's question.",
          },
          keySteps: {
            type: "array",
            items: { type: "string" },
            description:
              "Ordered reasoning steps or key points (2 to 5 short items, or empty array for very brief questions).",
          },
          example: {
            type: "string",
            description:
              "One short concrete example, formula walkthrough, or analogy (empty string if unnecessary).",
          },
          followUpSuggestions: {
            type: "array",
            items: { type: "string" },
            description:
              "2 to 3 short follow-up questions the student can click to learn deeper.",
          },
        },
        required: [
          "answer",
          "keySteps",
          "example",
          "followUpSuggestions",
        ],
      },
    });

    res.json(data);
  } catch (error) {
    const friendly = getFriendlyError(error);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

// Mount Vite middleware in development or serve built static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");

    app.use(express.static(distPath));

    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GenAI Study Assistant running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
