import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

// Enable JSON parsing
app.use(express.json({ limit: '10mb' }));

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

// API endpoint for Lyria music generation
app.post('/api/generate-music', async (req, res) => {
  const { prompt, modelType } = req.body;

  if (!prompt) {
    return res.status(400).json({ success: false, error: '提示词（Prompt）不能为空。' });
  }

  // Determine model based on selected length/type
  // lyria-3-clip-preview is for clips up to 30s
  // lyria-3-pro-preview is for full-length tracks
  const selectedModel = modelType === 'pro' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

  try {
    const ai = getAIClient();

    console.log(`[Lyria] Generating music with model ${selectedModel} for prompt: "${prompt}"`);

    const response = await ai.models.generateContentStream({
      model: selectedModel,
      contents: prompt,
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
          // The first text part contains the generated lyrics
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      throw new Error('Lyria API returned no audio data. Please try a different prompt.');
    }

    return res.json({
      success: true,
      audioBase64,
      lyrics,
      mimeType,
      model: selectedModel,
    });

  } catch (error: any) {
    console.error('[Lyria Error]', error);
    return res.status(500).json({
      success: false,
      error: error.message || '未知错误。请检查 API 密钥设置是否正确，且已开通 Lyria 模型访问权限。',
    });
  }
});

// Serve API check endpoint
app.get('/api/check-config', (req, res) => {
  res.json({
    hasApiKey: !!process.env.GEMINI_API_KEY,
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
    app.get('*', (req, res) => {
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
