import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';
export function createUserClient(accessToken) {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
        throw new Error('Supabase environment variables (SUPABASE_URL, SUPABASE_ANON_KEY) are missing on the server. Please add them in your environment variables.');
    }
    return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
        auth: {
            autoRefreshToken: false,
            detectSessionInUrl: false,
            persistSession: false,
        },
        global: {
            headers: { Authorization: `Bearer ${accessToken}` },
        },
    });
}
