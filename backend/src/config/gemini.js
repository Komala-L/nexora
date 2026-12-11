import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY?.trim();

export const aiClient = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_EMBED_MODEL = "gemini-embedding-001";

export const isGeminiConfigured = () => Boolean(aiClient);