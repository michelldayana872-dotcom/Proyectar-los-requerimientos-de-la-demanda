import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Temporary snapshot store for sharing custom uploaded CSV/Excel datasets via QR link
const SNAPSHOT_FILE = '/tmp/siad-shared-snapshots.json';
const sharedSnapshots = new Map<string, { fileName: string; rawRows: Record<string, string>[]; createdAt: string }>();

try {
  if (fs.existsSync(SNAPSHOT_FILE)) {
    const raw = fs.readFileSync(SNAPSHOT_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Record<string, { fileName: string; rawRows: Record<string, string>[]; createdAt: string }>;
    Object.entries(parsed).forEach(([k, v]) => sharedSnapshots.set(k, v));
  }
} catch {
  // Ignore cache read error
}

function persistSnapshots() {
  try {
    const obj = Object.fromEntries(sharedSnapshots.entries());
    fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify(obj));
  } catch {
    // Ignore disk persistence error
  }
}

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// API endpoint to save a custom dataset snapshot for QR/link sharing
app.post('/api/share-snapshot', (req, res) => {
  try {
    const { fileName, rawRows } = req.body;
    if (!Array.isArray(rawRows) || rawRows.length === 0) {
      return res.status(400).json({ error: 'No hay filas de datos válidas para compartir.' });
    }
    const id = crypto.randomBytes(4).toString('hex');
    sharedSnapshots.set(id, {
      fileName: typeof fileName === 'string' && fileName ? fileName : 'Encuesta_Compartida.csv',
      rawRows,
      createdAt: new Date().toISOString(),
    });
    // Keep up to 50 recent snapshots
    if (sharedSnapshots.size > 50) {
      const oldestKey = sharedSnapshots.keys().next().value;
      if (oldestKey) sharedSnapshots.delete(oldestKey);
    }
    persistSnapshots();
    return res.json({ success: true, id });
  } catch (error: any) {
    return res.status(500).json({ error: error.message || 'Error al guardar enlace compartido.' });
  }
});

// API endpoint to retrieve a shared dataset snapshot
app.get('/api/share-snapshot/:id', (req, res) => {
  const snapshot = sharedSnapshots.get(req.params.id);
  if (!snapshot) {
    return res.status(404).json({ error: 'El enlace compartido no se encontró o expiró.' });
  }
  return res.json({ success: true, ...snapshot });
});

// API endpoint for Gemini-powered Demand Analysis
app.post('/api/ai-analyze', async (req, res) => {
  try {
    const { prompt, context } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Falta el prompt para el análisis.' });
    }

    if (!aiClient) {
      return res.status(503).json({
        error: 'Servicio de Gemini no configurado en el servidor (GEMINI_API_KEY no detectada). Se utilizará el motor analítico heurístico local.',
      });
    }

    const systemInstruction = `
Eres un experto economista senior y consultor en Investigación de Mercados y Análisis de la Demanda.
Tu objetivo es analizar los datos empíricos de encuestas (ej. Google Forms) para generar interpretaciones precisas, técnicas, rigurosas y académicas.
Debes distinguir claramente entre respuestas observadas en la muestra y estimaciones de demanda de mercado.
Estructura tus respuestas con:
1. Hallazgo Clave (Diagnóstico cuantitativo).
2. Interpretación de la Demanda (Elasticidad, intención de uso, sustitutos, fricciones).
3. Conclusiones y Recomendaciones Académicas o de Negocio.
Responde en español con tono profesional, objetivo y fundamentado.
`;

    const fullPrompt = `${context ? `[DATOS DE CONTEXTO]:\n${JSON.stringify(context, null, 2)}\n\n` : ''}[SOLICITUD]:\n${prompt}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: fullPrompt,
      config: {
        systemInstruction,
        temperature: 0.3,
      },
    });

    return res.json({
      success: true,
      analysis: response.text || 'No se pudo generar respuesta de texto.',
    });
  } catch (error: any) {
    console.error('Error in /api/ai-analyze:', error);
    return res.status(500).json({
      error: error.message || 'Error al procesar la solicitud con Gemini.',
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasGeminiKey: !!apiKey,
    timestamp: new Date().toISOString(),
  });
});

async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files in production
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'Endpoint not found' });
      }
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port} (${isDev ? 'development' : 'production'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
