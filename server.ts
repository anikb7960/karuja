import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '2mb' }));

// Shared Gemini client (server-side only)
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Personalized Sari Styling Advice powered by gemini-helium (Interactions API)
app.post('/api/stylist', async (req, res) => {
  try {
    const body = req.body ?? {};
    const sariName = typeof body.sariName === 'string' ? body.sariName.slice(0, 120) : '';
    const fabric = typeof body.fabric === 'string' ? body.fabric.slice(0, 60) : '';
    const occasion = typeof body.occasion === 'string' ? body.occasion.slice(0, 60) : '';
    const drapeStyle = typeof body.drapeStyle === 'string' ? body.drapeStyle.slice(0, 60) : 'Nivi';
    const blouseTone = typeof body.blouseTone === 'string' ? body.blouseTone.slice(0, 60) : 'Matching Silk';
    const customerNote = typeof body.customerNote === 'string' ? body.customerNote.slice(0, 300) : '';

    if (!sariName || !fabric) {
      res.status(400).json({ error: 'Sari name and fabric are required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Styling service is currently unavailable. Please configure GEMINI_API_KEY in Secrets.',
      });
      return;
    }

    const prompt = [
      `Provide concise, refined couture styling advice for wearing this sari:`,
      `- Sari: ${sariName} (${fabric})`,
      `- Occasion: ${occasion || 'Festive'}`,
      `- Chosen drape style: ${drapeStyle}`,
      `- Blouse shade: ${blouseTone}`,
      customerNote ? `- Guest preference: ${customerNote}` : '',
      `Keep every recommendation grounded, practical, and graceful.`,
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are the head sari stylist at Katha & Loom, a luxury heritage and modern sari boutique. Return crisp, practical styling notes.',
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            blousePairing: { type: 'string', description: 'Tailoring cut and sleeve pairing suggestion.' },
            jewelry: { type: 'string', description: 'Metal tone, earrings, and necklace advice.' },
            drapeTip: { type: 'string', description: 'Pleat width and pallu pinning guidance.' },
            hairAndMakeup: { type: 'string', description: 'Hairstyle and subtle beauty accent.' },
            footwear: { type: 'string', description: 'Footwear height and finish recommendation.' },
          },
          required: ['blousePairing', 'jewelry', 'drapeTip', 'hairAndMakeup', 'footwear'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText);
    res.json({ advice: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to generate styling advice.';
    console.error('Stylist API error:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = createServer(app);

  if (isProd) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Katha & Loom server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
