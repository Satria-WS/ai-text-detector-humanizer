import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { env } from '@/config/env';

const globalForGemini = globalThis as unknown as {
  genAI?: GoogleGenAI;
};

export const genAI =
  globalForGemini.genAI ??
  new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY,
  });

if (env.NODE_ENV !== 'production') {
  globalForGemini.genAI = genAI;
}
