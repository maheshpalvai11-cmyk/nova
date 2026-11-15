import 'dotenv/config';
import { z } from 'zod';
const envSchema = z.object({
    PORT: z.coerce.number().int().positive().default(3001),
    CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
    SUPABASE_URL: z.string().default(''),
    SUPABASE_ANON_KEY: z.string().default(''),
    GEMINI_API_KEY: z.string().min(1).optional(),
    GEMINI_MODEL: z.string().default('gemini-3.1-flash-lite'),
});
const rawEnv = {
    PORT: process.env.PORT,
    CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
    SUPABASE_URL: process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENAI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
};
const parsed = envSchema.safeParse(rawEnv);
if (!parsed.success) {
    console.warn(`[WARN] Server environment parsing warning: ${z.prettifyError(parsed.error)}`);
}
export const env = parsed.success
    ? parsed.data
    : {
        PORT: 3001,
        CLIENT_ORIGIN: 'http://localhost:5173',
        SUPABASE_URL: rawEnv.SUPABASE_URL,
        SUPABASE_ANON_KEY: rawEnv.SUPABASE_ANON_KEY,
        GEMINI_API_KEY: rawEnv.GEMINI_API_KEY,
        GEMINI_MODEL: rawEnv.GEMINI_MODEL || 'gemini-3.1-flash-lite',
    };
