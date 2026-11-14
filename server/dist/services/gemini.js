import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';
let client;
// Initialize Gemini client
function getClient() {
    if (!env.GEMINI_API_KEY) {
        throw new HttpError(503, 'AI features are unavailable until GEMINI_API_KEY is configured.');
    }
    client ??= new GoogleGenAI({
        apiKey: env.GEMINI_API_KEY,
        httpOptions: { timeout: 60_000 },
    });
    return client;
}
// Log useful Gemini API error details
function logGeminiError(error) {
    if (error instanceof Error) {
        const apiError = error;
        console.error('Gemini request failed:', {
            name: apiError.name,
            status: apiError.status,
            code: apiError.code,
            message: apiError.message,
        });
    }
    else {
        console.error('Gemini request failed: Unknown error');
    }
}
// Generate structured JSON response
export async function generateJson(prompt, validate) {
    const ai = getClient();
    let response;
    try {
        response = await ai.models.generateContent({
            model: env.GEMINI_MODEL,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
            },
        });
    }
    catch (error) {
        logGeminiError(error);
        throw new HttpError(502, 'The AI service could not complete this request. Please try again.');
    }
    const text = response.text;
    if (!text) {
        throw new HttpError(502, 'The AI service returned an empty response.');
    }
    let decoded;
    try {
        const cleaned = text
            .trim()
            .replace(/^```(?:json)?\s*\n?/i, '')
            .replace(/\n?```\s*$/i, '')
            .trim();
        decoded = JSON.parse(cleaned);
    }
    catch {
        throw new HttpError(502, 'The AI service returned an invalid response. Please try again.');
    }
    try {
        return validate(decoded);
    }
    catch {
        throw new HttpError(502, 'The AI service returned content in an unexpected format.');
    }
}
// Generate normal text response
export async function generateText(prompt) {
    const ai = getClient();
    let response;
    try {
        response = await ai.models.generateContent({
            model: env.GEMINI_MODEL,
            contents: prompt,
        });
    }
    catch (error) {
        logGeminiError(error);
        throw new HttpError(502, 'The AI service could not complete this request. Please try again.');
    }
    if (!response.text?.trim()) {
        throw new HttpError(502, 'The AI service returned an empty response.');
    }
    return response.text.trim();
}
