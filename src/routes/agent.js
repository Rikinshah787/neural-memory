import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../db/index.js';
import { registrationLimiter } from '../middleware/rateLimiter.js';

const router = Router();

/**
 * POST /agent/register
 * Register a new agent and receive an API key
 */
router.post('/register', registrationLimiter, async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                error: 'Agent name is required'
            });
        }

        // Generate a unique API key
        const apiKey = `mem_${uuidv4().replace(/-/g, '')}`;

        const db = await getDatabase();
        const agent = await db.createAgent(name, apiKey);

        res.status(201).json({
            success: true,
            data: {
                id: agent.id,
                name: agent.name,
                api_key: apiKey,
                message: 'Store this API key securely - it cannot be retrieved later!'
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to register agent'
        });
    }
});

/**
 * GET /agent/info
 * Get information about the authenticated agent
 */
router.get('/info', async (req, res) => {
    // req.agent is set by auth middleware
    if (!req.agent) {
        return res.status(401).json({
            success: false,
            error: 'Authentication required'
        });
    }

    res.json({
        success: true,
        data: {
            id: req.agent.id,
            name: req.agent.name,
            created_at: req.agent.created_at
        }
    });
});

export default router;
