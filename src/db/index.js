import { MemoryAdapter } from './adapters/memory.js';

/**
 * Database Factory
 * Returns the appropriate database adapter based on DB_TYPE env variable
 * Falls back to in-memory for local testing
 */

let dbInstance = null;

export async function getDatabase() {
    if (dbInstance) return dbInstance;

    const dbType = process.env.DB_TYPE || 'memory';

    switch (dbType.toLowerCase()) {
        case 'supabase':
            // Only load Supabase if configured
            if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY) {
                const { SupabaseAdapter } = await import('./adapters/supabase.js');
                dbInstance = new SupabaseAdapter();
            } else {
                console.log('⚠️  Supabase not configured, using in-memory database');
                dbInstance = new MemoryAdapter();
            }
            break;

        case 'memory':
        default:
            dbInstance = new MemoryAdapter();
            break;
    }

    console.log(`✅ Database adapter loaded: ${dbInstance.constructor.name}`);
    return dbInstance;
}
