import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// Lazy Google GenAI Client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!genAIClient) {
    genAIClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

// Model fallback order: Try gemini-3.8-flash first (top free tier model), then gemini-3.1-flash-lite
const CANDIDATE_MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite"];

function cleanAndParseJson<T = any>(rawText: string): T | null {
  if (!rawText) return null;
  let text = rawText.trim();

  // Strip markdown code fences
  if (text.startsWith("```json")) {
    text = text.slice(7);
  } else if (text.startsWith("```")) {
    text = text.slice(3);
  }
  if (text.endsWith("```")) {
    text = text.slice(0, -3);
  }
  text = text.trim();

  try {
    return JSON.parse(text) as T;
  } catch {
    // Attempt to find the outermost valid JSON object { ... }
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.substring(firstBrace, lastBrace + 1)) as T;
      } catch {
        // ignore
      }
    }
    return null;
  }
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: any;
    systemInstruction?: string;
    temperature?: number;
    responseMimeType?: string;
  }
) {
  let lastError: any = null;
  for (const model of CANDIDATE_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          temperature: params.temperature ?? 0.1,
          responseMimeType: params.responseMimeType ?? "application/json",
        },
      });
      if (response && response.text) {
        return response;
      }
    } catch (err: any) {
      console.warn(`Model ${model} failed, attempting next candidate:`, err?.message || err);
      lastError = err;
    }
  }
  throw lastError || new Error("All AI models unavailable");
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", aiEnabled: Boolean(process.env.GEMINI_API_KEY) });
});

// AI Assistant Conversational Math Tutor & Problem Solver
app.post("/api/ai-assistant/chat", async (req, res) => {
  try {
    const {
      message,
      history = [],
      mode = "solve",
      topic = "General Mathematics",
      image,
      persona = "tutor",
    } = req.body;
    if ((!message || typeof message !== "string") && !image) {
      return res.status(400).json({ error: "Missing message query or photo" });
    }

    const ai = getGenAI();
    if (!ai) {
      // Local fallback tutor response when GEMINI_API_KEY is not configured
      const photoNote = image ? " (Photo attached)" : "";
      return res.json({
        success: true,
        result: {
          reply: `**AI Assistant (Interactive Standby Mode):**\n\nTo activate live Gemini AI symbolic reasoning, photo question recognition, and dynamic real-time step derivations, please ensure your \`GEMINI_API_KEY\` is configured in your project secrets.\n\n*Question Received:* "${message || 'Solve problem in photo'}"${photoNote}\n\n*Suggested Solving Strategy for ${topic}:*\n1. **Transcribe Given Data**: Extract all coefficients, equations, coordinates, or geometric constraints.\n2. **Identify Governing Principle**: Determine the primary theorem, derivative/integral relation, or algebraic identity.\n3. **Isolate Target Unknown**: Perform symbolic simplifications and check boundary/domain constraints.\n4. **Verify Solution**: Test limiting behavior or substitute the result back into the original formulation.\n\nYou can also explore GenMath's dedicated tools: **Calculus** (for symbolic $\\frac{d}{dx}$ and $\\int$), **Graph** (for curves & geometry intersections), **Complex** (for $z^n = w$ roots), **CAS** (for Polynomial Long Division), and **Matrices**.`,
          finalAnswer: "Configure GEMINI_API_KEY for dynamic real-time AI solutions",
          keyInsight: "Active practice and checking boundary conditions solidify mathematical intuition.",
          alternativeMethod: "Try solving geometrically or testing with numerical approximations in the Calculator tab.",
          commonPitfall: "Neglecting domain restrictions or sign flips when dividing by negative quantities.",
          verification: "Differentiate indefinite integrals or plug numerical roots back into the original expression.",
          steps: [
            {
              step: 1,
              title: "System Ready",
              latex: "\\text{API Key needed for live AI chat & photo recognition}",
              explanation: "Local calculators, graphers, and symbolic CAS tabs remain 100% active and functional."
            }
          ],
          suggestedFollowUps: [
            "How do I use the Calculus Tab for symbolic derivatives?",
            "How do I plot geometric shapes and intersections?",
            "How do I compute matrix determinants and inverses?"
          ],
          interactiveQuiz: {
            question: "Which theorem states that a continuous function on $[a, b]$ takes on every intermediate value between $f(a)$ and $f(b)$?",
            options: [
              "Intermediate Value Theorem (IVT)",
              "Mean Value Theorem (MVT)",
              "Rolle's Theorem",
              "Extreme Value Theorem (EVT)"
            ],
            correctIndex: 0,
            explanation: "The Intermediate Value Theorem (IVT) guarantees that for any continuous function on a closed interval $[a, b]$, every value between $f(a)$ and $f(b)$ is attained at least once."
          },
          plotData: null
        }
      });
    }

    const personaInstructions: Record<string, string> = {
      tutor: "You are an encouraging, patient, and pedagogical master tutor. Break complex ideas down into accessible chunks, celebrate learner effort, and use clear guiding questions.",
      rigorous: "You are a distinguished university professor of pure mathematics. Provide formal theorem statements with hypotheses, exact mathematical notation, rigorous proofs, and state all edge cases and domain constraints.",
      intuitive: "You are an intuitive visual mathematical guide. Emphasize geometric pictures, real-world analogies, spatial intuition, and explain *why* something is true conceptually before introducing dense algebra.",
      exam: "You are an elite competitive exam prep coach. Focus on high-yield shortcuts, mental math verification tricks, common test trap warnings, speed techniques, and exam elimination strategies.",
    };

    const selectedPersonaInstruction = personaInstructions[persona] || personaInstructions.tutor;

    const systemInstruction = `You are GenMath AI Assistant, a world-class interactive mathematics tutor, research assistant, and problem solver.
You assist students and researchers in solving, verifying, and learning questions across all areas of mathematics:
- Single & Multivariable Calculus (Limits, Derivatives, Integrals, Series, ODEs, PDEs)
- Algebra, Polynomials, and Complex Numbers
- Coordinate & Analytic Geometry (Lines, Circles, Conics, 3D Vectors, Orthogonal Projections)
- Linear Algebra (Matrices, Eigenvalues, Determinants, Systems)
- Differential Equations & Transforms
- Probability, Statistics & Combinatorics
- Physics & Applied Math (Mechanics, Kinematics, Circuits)

TEACHING PERSONA:
${selectedPersonaInstruction}

PHOTO & IMAGE QUESTIONS:
You can accept and process photo questions! The user may attach a photo or snapshot of a textbook question, handwritten homework, chalkboard/whiteboard, geometric figure, or graph.
When an image is provided:
1. Carefully transcribe the exact mathematical problem and any labels/diagrams from the image.
2. Provide a rigorous, step-by-step mathematical proof or solution.
3. If the image depicts a geometry or vector projection problem, identify all points, lines, angles, or vectors clearly.

Current Mode: ${mode} (Options: 'solve', 'hint', 'concept', 'practice', 'simplify', 'alternative', 'quiz')
Current Topic Area: ${topic}
Current Tutoring Persona: ${persona}

Behavior Rules by Mode:
- 'solve': Provide a crystal-clear, rigorous step-by-step solution. Include the mathematical reason for each transition. Highlight the final answer clearly.
- 'hint': Provide 1-2 constructive, Socratic hints guiding the student without directly revealing the final answer. Ask an encouraging question.
- 'concept': Explain the theory, intuition, geometric significance, and common pitfalls with concrete visual analogies.
- 'practice': Present 1 or 2 high-quality math problems matching the user's focus with hints and step solutions. Always include an 'interactiveQuiz' for the user to test themselves.
- 'simplify': Explain in ultra-clear, simple language as if teaching a beginner student, using everyday visual intuition.
- 'alternative': Present a completely different solving method or geometric/analytic perspective for the same question.
- 'quiz': Ask a quick follow-up test question with multiple-choice options to check if the user understood the core concept. Always include 'interactiveQuiz'.

Formatting Rules:
- Return ONLY a valid JSON object matching the schema below.
- In 'reply', use rich Markdown with LaTeX: inline math using single dollar signs (e.g. $f(x) = x^2$) and display math using double dollar signs (e.g. $$\\int x dx = \\frac{x^2}{2} + C$$).
- In 'finalAnswer', provide the concise final answer in LaTeX (or 'N/A' if conceptual/hint).
- In 'steps', break down the solution into discrete, numbered steps. Each step MUST have step number, title, concise LaTeX formula, and helpful explanation.
- In 'keyInsight', give a 1-sentence punchy mathematical intuition or takeaway.
- In 'alternativeMethod', give 1-2 sentences summarizing an alternate strategy (e.g. substitution vs parts, geometric vs algebraic).
- In 'commonPitfall', give 1 sentence warning about the most common mistake students make on this exact problem.
- In 'verification', provide 1 sentence showing how to verify or sanity check this answer (e.g., differentiating the result, plugging back into original equation, boundary check).
- In 'suggestedFollowUps', supply 3-4 interactive, exciting follow-up prompts the user could click to continue the lesson.
- In 'plotData', if the question or solution involves graphable functions (e.g. 'y = x^2 - 4') or geometric shapes (circles, lines, parabolas), populate 'hasGraphable': true, 'functionExpressions', and 'shapes'.
- In 'interactiveQuiz' (especially when mode is 'quiz', 'practice', or when testing understanding): provide a multiple-choice question object with 'question', 'options' (array of 3-4 strings), 'correctIndex' (0-indexed integer), and 'explanation'.
- In 'bridgeAction' (optional): if this mathematical problem strongly maps to one of GenMath's built-in tools, provide { "targetTab": "graph" | "calculus" | "cas" | "calculator", "label": "e.g. Plot in Graph Tab", "expression": "e.g. sin(x) / x" }.

Schema:
{
  "reply": "Markdown with LaTeX",
  "finalAnswer": "LaTeX string",
  "keyInsight": "Short core intuition sentence",
  "alternativeMethod": "Alternative method summary",
  "commonPitfall": "Common trap or mistake",
  "verification": "How to verify the result",
  "steps": [
    {
      "step": 1,
      "title": "Title of step",
      "latex": "LaTeX formula",
      "explanation": "Explanation text"
    }
  ],
  "suggestedFollowUps": ["Question 1", "Question 2", "Question 3"],
  "plotData": {
    "hasGraphable": false,
    "functionExpressions": [],
    "shapes": []
  },
  "interactiveQuiz": {
    "question": "Question text in LaTeX or markdown",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "explanation": "Detailed explanation of correct answer"
  },
  "bridgeAction": {
    "targetTab": "graph",
    "label": "Plot curve in Graph Tab",
    "expression": "x^2 - 4"
  }
}
Output pure JSON without code fences.`;

    const contents: Array<{ role: string; parts: any[] }> = [];

    if (Array.isArray(history)) {
      for (const h of history.slice(-6)) {
        if (h && h.content) {
          contents.push({
            role: h.role === "assistant" || h.role === "model" ? "model" : "user",
            parts: [{ text: String(h.content) }]
          });
        }
      }
    }

    // Build user parts including multimodal image part if provided
    const userParts: any[] = [];
    if (image && typeof image === "string") {
      const match = image.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        userParts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          }
        });
      } else {
        userParts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: image,
          }
        });
      }
    }

    const promptText = message && message.trim()
      ? `User Question / Request: ${message}\nRequested Mode: ${mode}\nTopic: ${topic}`
      : `Please analyze and solve the mathematical problem shown in the attached image with full step-by-step derivation.\nRequested Mode: ${mode}\nTopic: ${topic}`;

    userParts.push({ text: promptText });
    contents.push({ role: "user", parts: userParts });

    const response = await generateWithFallback(ai, {
      contents,
      systemInstruction,
      temperature: mode === "hint" ? 0.3 : 0.1,
      responseMimeType: "application/json",
    });

    const text = response.text || "{}";
    const parsed = cleanAndParseJson(text);

    if (parsed) {
      res.json({ success: true, result: parsed });
    } else {
      res.json({
        success: true,
        result: {
          reply: text,
          finalAnswer: "Refer to detailed explanation",
          steps: [],
          suggestedFollowUps: ["Can you explain the main step in simpler terms?"]
        }
      });
    }
  } catch (err: unknown) {
    console.error("AI Assistant error:", err);
    const message = err instanceof Error ? err.message : "Internal error";
    res.status(500).json({ error: message });
  }
});

// Step-by-Step AI Solver for Deep CAS, Advanced Integration & Problem Solving
app.post("/api/ai-solve", async (req, res) => {
  try {
    const { problem, topic, mode = "step_by_step" } = req.body;
    if (!problem) {
      return res.status(400).json({ error: "Missing problem expression or query" });
    }

    const ai = getGenAI();
    if (!ai) {
      return res.status(503).json({
        error: "AI Symbolic Engine is not configured (GEMINI_API_KEY missing). Standard local engine is active.",
        fallback: true
      });
    }

    const prompt = `You are the core symbolic mathematics engine and master tutor for GenMath (an advanced CAS, Calculus, and higher-level math question solving system).
The user requested solving or analyzing the following problem:
Topic: ${topic || "General Mathematics"}
Mode: ${mode}
Problem:
"""
${problem}
"""

Please provide a rigorous, precise, step-by-step mathematical explanation.
Format your output as valid JSON matching this schema:
{
  "finalAnswer": "string in LaTeX or clean math notation",
  "summary": "one-sentence concise summary of the result",
  "steps": [
    {
      "step": 1,
      "title": "Short title (e.g., Identify Indeterminate Form, Apply Chain Rule, Substitute)",
      "latex": "LaTeX code for the mathematical step or formula",
      "explanation": "Clear explanation of rule applied"
    }
  ],
  "rulesApplied": ["Rule name 1", "Rule name 2"],
  "properties": {
    "domain": "optional string",
    "range": "optional string",
    "criticalPoints": "optional string",
    "notes": "optional notes, edge cases or mathematical insights"
  }
}
Output ONLY the raw JSON object, without markdown code fences or backticks.`;

    const response = await generateWithFallback(ai, {
      contents: prompt,
      temperature: 0.1,
      responseMimeType: "application/json",
    });

    const text = response.text || "{}";
    const parsed = cleanAndParseJson(text);

    if (parsed) {
      res.json({ success: true, result: parsed });
    } else {
      res.json({
        success: true,
        result: {
          finalAnswer: "N/A",
          summary: text,
          steps: [
            {
              step: 1,
              title: "Solution Overview",
              latex: "\\text{Consult detailed explanation}",
              explanation: text
            }
          ]
        }
      });
    }
  } catch (err: unknown) {
    console.error("AI Solve error:", err);
    const message = err instanceof Error ? err.message : "Internal error";
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GenMath server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
