import 'dotenv/config';
import http from 'http';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, type GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

interface GroundingSource {
  title: string;
  uri: string;
}

function extractGroundingSources(response: GenerateContentResponse): {
  sources: GroundingSource[];
  searchQueries: string[];
} {
  const metadata = response.candidates?.[0]?.groundingMetadata;
  const rawChunks = metadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: GroundingSource[] = [];

  for (const chunk of rawChunks) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title || uri || 'Web Source';
    if (uri && !seen.has(uri)) {
      seen.add(uri);
      sources.push({ title, uri });
    }
  }

  const searchQueries = metadata?.webSearchQueries ?? [];
  return { sources, searchQueries };
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 500,
      message: 'Gemini API key is not configured. Please check your Settings > Secrets panel.'
    };
  }
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected or lacks permission. Please verify the key in Settings > Secrets.'
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached for the Gemini API. Please wait a moment and try again.'
    };
  }
  if (rawMessage.includes('NOT_FOUND') || rawMessage.includes('404')) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint was not found or is currently unavailable.'
    };
  }
  return {
    status: 500,
    message: rawMessage || 'Failed to communicate with Gemini API.'
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Google Search Grounded Engineering & Census Lookup
  app.post('/api/gemini/search', async (req: Request, res: Response) => {
    try {
      const { query, context } = req.body as { query?: string; context?: string };
      if (!query || typeof query !== 'string' || !query.trim()) {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = [
        'You are a Senior Water Supply & Hydraulic Engineering Researcher for Hydrodemand Pro (prepared by M. Inam & Group), focused exclusively on Hayatabad Township, Peshawar, Khyber Pakhtunkhwa, Pakistan.',
        'Use Google Search to retrieve accurate, up-to-date demographic, PBS census (UC-55 & UC-56), PDA/WSSP tube-well water supply, Hayatabad Industrial Estate, and municipal water demand data specifically for Hayatabad, Peshawar.',
        'Provide concise, well-structured findings with exact numbers, years, and units (capita, L/c/d, MLD, m³/day, L/s, kW, m head) whenever available.',
        'Keep responses clear and actionable for civil and environmental engineers.'
      ].join(' ');

      const prompt = context
        ? `Project context:\n${context}\n\nSearch query: ${query.trim()}`
        : query.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }]
        }
      });

      const { sources, searchQueries } = extractGroundingSources(response);

      res.json({
        text: response.text ?? 'No response generated.',
        sources,
        searchQueries,
        modelUsed: 'gemini-4-hydrogen'
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Multi-turn Gemini Engineering Chatbot
  app.post('/api/gemini/chat', async (req: Request, res: Response) => {
    try {
      const { messages, taskMode = 'general', projectContext } = req.body as {
        messages?: { role: 'user' | 'model'; text: string }[];
        taskMode?: 'fast' | 'general' | 'deep' | 'search';
        projectContext?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Conversation messages are required.' });
        return;
      }

      const lastMessage = messages[messages.length - 1];
      if (!lastMessage || lastMessage.role !== 'user' || !lastMessage.text.trim()) {
        res.status(400).json({ error: 'Latest message must be a non-empty user prompt.' });
        return;
      }

      const ai = getAiClient();

      // Model & config routing
      let model = 'gemini-4-hydrogen';
      const config: Record<string, unknown> = {};

      if (taskMode === 'fast') {
        model = 'gemini-3.1-flash-lite';
      } else if (taskMode === 'deep') {
        model = 'gemini-4-hydrogen';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      } else if (taskMode === 'search') {
        model = 'gemini-4-hydrogen';
        config.tools = [{ googleSearch: {} }];
      } else {
        model = 'gemini-4-hydrogen';
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.MEDIUM };
      }

      const systemInstruction = [
        'You are the Hydrodemand Pro Engineering Assistant (M. Inam & Group) — a specialist dedicated to the Hayatabad, Peshawar water distribution system survey, including population forecasting across Phases 1–7 (UC-55 & UC-56), residential/commercial/institutional/HIE demand calculation, water treatment/chlorination sizing, deep tube-well & OHR pump duty (TDH & kW), and Hazen-Williams transmission/distribution pipe sizing.',
        'Give accurate, practical civil/environmental engineering guidance with explicit units (L/c/d, MLD, m³/d, m³/h, L/s, m/s, kW, HP).',
        'When the user asks about their current project numbers, reference the live Hayatabad, Peshawar survey telemetry provided below rather than guessing.',
        projectContext ? `\nLIVE PROJECT CONTEXT:\n${projectContext}` : ''
      ].join('\n');

      config.systemInstruction = systemInstruction;

      // Build prior conversation history (all turns except the latest user message)
      const history = messages.slice(0, -1).map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const chat = ai.chats.create({
        model,
        config,
        history
      });

      const response = await chat.sendMessage({
        message: lastMessage.text.trim()
      });

      const { sources, searchQueries } = extractGroundingSources(response);

      res.json({
        reply: response.text ?? 'No response generated.',
        modelUsed: model,
        taskMode,
        sources,
        searchQueries
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
        hmr: process.env.DISABLE_HMR !== 'true'
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Hydrodemand Pro server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
