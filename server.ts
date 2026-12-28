import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request } from 'express';
import fs from 'fs';
import { createServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '30d',
    immutable: true,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// ---------------------------------------------------------------------------
// Server-side Admin Authentication (Username + Password only)
// ---------------------------------------------------------------------------
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 8;

interface ClaimedAdmin {
  username: string;
  salt: string;
  hash: string;
}

interface AdminSession {
  username: string;
  expiresAt: number;
}

let claimedAdmin: ClaimedAdmin | null = null;
const adminSessions = new Map<string, AdminSession>();
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const rawPassword = process.env.ADMIN_PASSWORD?.trim() || '';
  if (!rawPassword || rawPassword === 'MY_ADMIN_PASSWORD') {
    return null;
  }
  const rawUsername = process.env.ADMIN_USERNAME?.trim() || '';
  const username = rawUsername && rawUsername !== 'MY_ADMIN_USERNAME' ? rawUsername : 'admin';
  return { username, password: rawPassword };
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const finalSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, finalSalt, 64).toString('hex');
  return { salt: finalSalt, hash };
}

function safeDigestEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function verifyScryptHash(password: string, salt: string, storedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function createAdminSession(username: string): string {
  // Prune expired sessions opportunistically
  const now = Date.now();
  for (const [tok, sess] of adminSessions.entries()) {
    if (sess.expiresAt <= now) adminSessions.delete(tok);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  adminSessions.set(token, { username, expiresAt: now + SESSION_TTL_MS });
  return token;
}

function getBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

function getActiveAdminSession(req: Request): { token: string; username: string } | null {
  const token = getBearerToken(req);
  if (!token) return null;
  const session = adminSessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    adminSessions.delete(token);
    return null;
  }
  return { token, username: session.username };
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(clientKey: string): boolean {
  const entry = failedLoginAttempts.get(clientKey);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    failedLoginAttempts.delete(clientKey);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedLogin(clientKey: string): void {
  const now = Date.now();
  const entry = failedLoginAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    failedLoginAttempts.set(clientKey, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function isValidUsername(username: string): boolean {
  return username.length >= 3 && username.length <= 40 && /^[a-zA-Z0-9._@-]+$/.test(username);
}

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

// Admin auth status
app.get('/api/admin/auth/status', (req, res) => {
  const envCreds = getEnvAdminCredentials();
  const activeSession = getActiveAdminSession(req);
  const configured = Boolean(envCreds || claimedAdmin);
  const source = envCreds ? 'env' : claimedAdmin ? 'setup' : null;
  res.json({
    configured,
    authenticated: Boolean(activeSession),
    username: activeSession?.username || null,
    source,
  });
});

// One-time first-run admin credential claim (locked once env secret is set or claimed)
app.post('/api/admin/auth/setup', (req, res) => {
  if (getEnvAdminCredentials() || claimedAdmin) {
    res.status(409).json({
      error: 'Admin credentials are already configured. Please sign in with your username and password.',
    });
    return;
  }

  const body = req.body ?? {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidUsername(username)) {
    res.status(400).json({
      error: 'Username must be 3 to 40 characters using letters, numbers, dots, underscores, @, or hyphens.',
    });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  claimedAdmin = { username, salt, hash };
  const token = createAdminSession(username);
  res.status(201).json({ token, username, source: 'setup' });
});

// Admin username + password login
app.post('/api/admin/auth/login', (req, res) => {
  const clientKey = getClientKey(req);
  if (isRateLimited(clientKey)) {
    res.status(429).json({
      error: 'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
    });
    return;
  }

  const body = req.body ?? {};
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!username || !password) {
    res.status(400).json({ error: 'Enter both your admin username and password.' });
    return;
  }

  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const userMatch = safeDigestEqual(username.toLowerCase(), envCreds.username.toLowerCase());
    const passMatch = safeDigestEqual(password, envCreds.password);
    if (!userMatch || !passMatch) {
      recordFailedLogin(clientKey);
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }
    failedLoginAttempts.delete(clientKey);
    const token = createAdminSession(envCreds.username);
    res.json({ token, username: envCreds.username, source: 'env' });
    return;
  }

  if (!claimedAdmin) {
    res.status(409).json({
      error: 'Admin credentials have not been set up yet.',
    });
    return;
  }

  const userMatch = safeDigestEqual(username.toLowerCase(), claimedAdmin.username.toLowerCase());
  const passMatch = verifyScryptHash(password, claimedAdmin.salt, claimedAdmin.hash);
  if (!userMatch || !passMatch) {
    recordFailedLogin(clientKey);
    res.status(401).json({ error: 'Invalid admin username or password.' });
    return;
  }

  failedLoginAttempts.delete(clientKey);
  const token = createAdminSession(claimedAdmin.username);
  res.json({ token, username: claimedAdmin.username, source: 'setup' });
});

// Admin logout (revokes bearer token)
app.post('/api/admin/auth/logout', (req, res) => {
  const token = getBearerToken(req);
  if (token) {
    adminSessions.delete(token);
  }
  res.json({ ok: true });
});

// Admin sari photograph upload (authenticated, MIME + magic-byte validated)
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

app.post('/api/admin/upload-image', (req, res) => {
  if (!getActiveAdminSession(req)) {
    res.status(401).json({ error: 'Admin sign-in is required to upload photographs.' });
    return;
  }

  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({ error: 'Only JPEG, PNG, or WebP images are supported.' });
    return;
  }

  const mimeType = match[1];
  const ext = ALLOWED_IMAGE_TYPES[mimeType];
  const buffer = Buffer.from(match[2], 'base64');

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    res.status(413).json({ error: 'Uploaded image must be under 2 MB.' });
    return;
  }

  if (!hasValidImageSignature(buffer, mimeType)) {
    res.status(400).json({ error: 'Invalid image file content. Please upload a valid photo.' });
    return;
  }

  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  } catch {
    res.status(500).json({ error: 'Unable to save uploaded image. Please try again.' });
  }
});

// Real-time Indian PIN Code verification via India Post API
const INDIA_PIN_PATTERN = /^[1-9][0-9]{5}$/;

app.get('/api/pincode/:pin', async (req, res) => {
  const pin = String(req.params.pin || '').trim();
  if (!INDIA_PIN_PATTERN.test(pin)) {
    res.status(400).json({
      valid: false,
      error: 'Enter a valid 6-digit Indian PIN code (cannot start with 0).',
    });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);
  try {
    const upstream = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!upstream.ok) {
      res.status(502).json({
        valid: false,
        unavailable: true,
        error: 'PIN verification service is temporarily unavailable. Please try again.',
      });
      return;
    }

    const payload = (await upstream.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{
        Name?: string;
        District?: string;
        Division?: string;
        State?: string;
      }> | null;
    }>;

    const record = Array.isArray(payload) ? payload[0] : null;
    const office = record?.PostOffice && record.PostOffice.length > 0 ? record.PostOffice[0] : null;
    if (record?.Status !== 'Success' || !office) {
      res.status(404).json({
        valid: false,
        error: `PIN code ${pin} was not found. Please check and enter a valid Indian PIN code.`,
      });
      return;
    }

    res.json({
      valid: true,
      pin,
      office: office.Name || '',
      district: office.District || office.Division || '',
      state: office.State || '',
    });
  } catch {
    res.status(502).json({
      valid: false,
      unavailable: true,
      error: 'Could not reach the PIN verification service. Please try again.',
    });
  } finally {
    clearTimeout(timeoutId);
  }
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
        'You are the head sari stylist at KARUJA SAREE EMPORIUM, a luxury heritage and modern sari boutique. Return crisp, practical styling notes.',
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
    console.log(`KARUJA SAREE EMPORIUM server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
