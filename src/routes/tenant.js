import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/index.js';
import { registrationLimiter } from '../middleware/rateLimiter.js';
import crypto from 'crypto';

const router = Router();

// Encryption helpers for storing tenant's Supabase credentials
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-32-char-key-change-me!!';
const IV_LENGTH = 16;

function encrypt(text) {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32)), iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
    const parts = text.split(':');
    const iv = Buffer.from(parts.shift(), 'hex');
    const encrypted = Buffer.from(parts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY.padEnd(32).slice(0, 32)), iv);
    let decrypted = decipher.update(encrypted);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
}

/**
 * POST /tenant/register
 * Register a new tenant with their own Supabase credentials
 */
router.post('/register', registrationLimiter, async (req, res) => {
    try {
        const { name, email, supabase_url, supabase_key } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                error: 'Tenant name is required'
            });
        }

        // Generate unique API key for this tenant
        const apiKey = `mcp_${uuidv4().replace(/-/g, '')}`;

        // Encrypt Supabase credentials if provided
        const encryptedUrl = supabase_url ? encrypt(supabase_url) : null;
        const encryptedKey = supabase_key ? encrypt(supabase_key) : null;

        const db = await getDatabase();
        const tenant = await db.createTenant({
            name,
            email,
            api_key: apiKey,
            supabase_url_encrypted: encryptedUrl,
            supabase_key_encrypted: encryptedKey
        });

        res.status(201).json({
            success: true,
            data: {
                id: tenant.id,
                name: tenant.name,
                api_key: apiKey,
                has_supabase: !!supabase_url,
                message: 'Store this API key securely! Use it to access the Memory API.'
            }
        });

    } catch (error) {
        console.error('Tenant registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to register tenant'
        });
    }
});

/**
 * PUT /tenant/config
 * Update tenant's Supabase configuration
 */
router.put('/config', async (req, res) => {
    try {
        if (!req.tenant) {
            return res.status(401).json({ success: false, error: 'Authentication required' });
        }

        const { supabase_url, supabase_key, embedding_model } = req.body;

        const updates = {};
        if (supabase_url) updates.supabase_url_encrypted = encrypt(supabase_url);
        if (supabase_key) updates.supabase_key_encrypted = encrypt(supabase_key);
        if (embedding_model) updates.embedding_model = embedding_model;

        const db = await getDatabase();
        await db.updateTenant(req.tenant.id, updates);

        res.json({
            success: true,
            message: 'Configuration updated'
        });

    } catch (error) {
        console.error('Config update error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update configuration'
        });
    }
});

/**
 * GET /tenant/info
 * Get tenant information
 */
router.get('/info', async (req, res) => {
    if (!req.tenant) {
        return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    res.json({
        success: true,
        data: {
            id: req.tenant.id,
            name: req.tenant.name,
            has_supabase: !!req.tenant.supabase_url_encrypted,
            embedding_model: req.tenant.embedding_model,
            created_at: req.tenant.created_at
        }
    });
});

export default router;
export { encrypt, decrypt };
