/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));

// Lazy initialize Gemini AI with safe checks
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not defined in environment variables. Gemini features may fail.');
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey || 'DUMMY_KEY_FOR_BUILD',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Helper to retry transient 503 Service Unavailable / Overload errors
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2, delayMs = 1000): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error: any) {
      attempt++;
      const errorStr = String(error?.message || error || '');
      const isUnavailable = 
        error?.status === 503 ||
        error?.code === 503 ||
        errorStr.includes('503') ||
        errorStr.includes('UNAVAILABLE') ||
        errorStr.includes('high demand') ||
        errorStr.includes('Service Unavailable') ||
        errorStr.includes('overloaded');

      if (isUnavailable && attempt <= maxRetries) {
        console.warn(`Gemini API transient error (503/UNAVAILABLE) on attempt ${attempt}. Retrying in ${delayMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        delayMs *= 2; // Exponential backoff
        continue;
      }
      throw error;
    }
  }
}

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// AI Chat stream proxy
app.post('/api/chat', async (req, res) => {
  const { messages, systemPrompt } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages array provided' });
  }

  try {
    const ai = getGeminiClient();
    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Format messages for @google/genai
    // The model expects contents to be role/parts array or string
    // @google/genai chats/generateContent contents format:
    // { role: 'user' | 'model', parts: [{ text: '...' }] }
    const contents = messages.map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const responseStream = await withRetry(() => 
      ai.models.generateContentStream({
        model: modelName,
        contents: contents,
        config: {
          systemInstruction: systemPrompt,
          temperature: 1.0,
        },
      })
    );

    for await (const chunk of responseStream) {
      if (chunk.text) {
        res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error: any) {
    console.error('Gemini Chat API Error:', error);
    // Write error to SSE stream and close
    res.write(`data: ${JSON.stringify({ error: error.message || 'Error occurred while contacting Gemini API' })}\n\n`);
    res.end();
  }
});

// Camera AI & OCR Receipt parsing
app.post('/api/ocr', async (req, res) => {
  const { imageBase64, mimeType } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ error: 'imageBase64 is required' });
  }

  try {
    const ai = getGeminiClient();

    const imagePart = {
      inlineData: {
        mimeType: mimeType || 'image/jpeg',
        data: imageBase64,
      },
    };

    const promptPart = {
      text: `Analyze this receipt image and extract the following financial details. Return the details strictly formatted as a JSON object adhering to this schema:
{
  "storeName": "Name of the merchant or store (string)",
  "date": "Date of transaction in YYYY-MM-DD format (string, or null if not found)",
  "totalAmount": "Total amount paid (number, integer, no decimals)",
  "vatAmount": "VAT or Tax amount paid (number, integer, 0 if not found)",
  "suggestedCategory": "Must be exactly one of: 'Food & Drink', 'Bills', 'Shopping', 'Entertainment', 'Transportation', 'Utilities', 'Others'",
  "items": [
    {
      "name": "Item name (string)",
      "price": "Price of item (number)"
    }
  ],
  "confidence": "High, Medium, or Low (string)"
}
Do not write any markdown code fences (like \`\`\`json) or extra text. Output ONLY the raw JSON string.`,
    };

    const modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

    const response = await withRetry(() => 
      ai.models.generateContent({
        model: modelName,
        contents: [imagePart, promptPart],
        config: {
          responseMimeType: 'application/json',
        },
      })
    );

    const textOutput = response.text || '{}';
    try {
      const parsedData = JSON.parse(textOutput.trim());
      res.json({ success: true, data: parsedData });
    } catch (parseErr) {
      console.error('Failed to parse Gemini output as JSON:', textOutput);
      res.json({ success: false, rawOutput: textOutput, error: 'Could not parse response schema' });
    }
  } catch (error: any) {
    console.error('Gemini OCR API Error:', error);
    res.status(500).json({ success: false, error: error.message || 'OCR parsing failed' });
  }
});

// -------------------------------------------------------------
// Vite and Static Serving Config
// -------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    // Configure Vite as dev middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('Vite development middleware mounted.');
  } else {
    // Serve static built files in production
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('Production static handler active.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nami Money Server running on http://localhost:${PORT}`);
  });
}

startServer();
