import { getDatabase } from '../db/index.js';

/**
 * Authentication Middleware
 * Validates API key from Authorization header
 */
export async function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                error: 'Missing Authorization header'
            });
        }

        // Support both "Bearer <key>" and just "<key>"
        const apiKey = authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : authHeader;

        if (!apiKey) {
            return res.status(401).json({
                success: false,
                error: 'Invalid API key format'
            });
        }

        const db = await getDatabase();
        const agent = await db.getAgentByApiKey(apiKey);

        if (!agent) {
            return res.status(401).json({
                success: false,
                error: 'Invalid API key'
            });
        }

        // Attach agent info to request
        req.agent = agent;
        next();

    } catch (error) {
        console.error('Auth error:', error);
        return res.status(500).json({
            success: false,
            error: 'Authentication failed'
        });
    }
}
