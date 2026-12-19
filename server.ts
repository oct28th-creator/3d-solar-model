import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parsing
app.use(express.json({ limit: '2mb' }));

// Initialise GoogleGenAI client on the server side
let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not configured in your environment secrets.');
    }
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

const ALLOWED_MODELS: Record<string, string> = {
  clip: 'lyria-3-clip-preview',
  pro: 'lyria-3-pro-preview',
};

// API endpoint for Lyria music generation
app.post('/api/generate-music', async (req, res) => {
  const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const modelKey = req.body?.modelType === 'pro' ? 'pro' : 'clip';

  if (!rawPrompt) {
    return res.status(400).json({ success: false, error: '提示词（Prompt）不能为空。' });
  }

  if (rawPrompt.length > 500) {
    return res.status(400).json({ success: false, error: '提示词长度请控制在 500 字以内。' });
  }

  const selectedModel = ALLOWED_MODELS[modelKey];

  try {
    const ai = getAIClient();

    console.log(`[Lyria] Generating music with model ${selectedModel}`);

    const response = await ai.models.generateContentStream({
      model: selectedModel,
      contents: rawPrompt,
    });

    let audioBase64 = '';
    let lyrics = '';
    let mimeType = 'audio/wav';

    for await (const chunk of response) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text && !lyrics) {
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      throw new Error('Lyria API 未返回音频数据，请尝试更换提示词。');
    }

    return res.json({
      success: true,
      audioBase64,
      lyrics,
      mimeType,
      model: selectedModel,
    });
  } catch (error: unknown) {
    console.error('[Lyria Error]', error);
    const message =
      error instanceof Error
        ? error.message
        : '未知错误。请检查 API 密钥设置是否正确，且已开通 Lyria 模型访问权限。';
    return res.status(500).json({
      success: false,
      error: message,
    });
  }
});

// Serve API check endpoint
app.get('/api/check-config', (_req, res) => {
  res.json({
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Configure Vite or Static server
async function configureServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] CosmicSim Solar Observatory server started at http://localhost:${PORT}`);
  });
}

configureServer().catch((err) => {
  console.error('[Server Error during boot]', err);
});
