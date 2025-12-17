import { Router } from 'express';
import { getDatabase } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { generateEmbedding } from '../services/embeddings.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /memory/save
 * Save a memory with optional embedding for vector search
 */
router.post('/save', async (req, res) => {
    try {
        const { user_id, content, type = 'general', key, metadata = {} } = req.body;

        if (!content) {
            return res.status(400).json({
                success: false,
                error: 'Content is required'
            });
        }

        // Generate embedding for vector search
        let embedding = null;
        try {
            embedding = await generateEmbedding(content, req.tenant?.embedding_model);
        } catch (e) {
            console.log('Embedding generation skipped:', e.message);
        }

        const db = await getDatabase();
        const memory = await db.storeMemory(req.agent?.id || req.tenant?.id, content, {
            ...metadata,
            user_id,
            type,
            key,
            embedding
        });

        res.status(201).json({
            success: true,
            data: memory
        });

    } catch (error) {
        console.error('Save memory error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to save memory'
        });
    }
});

/**
 * POST /memory/chat
 * Get a response with memory context (main endpoint for AI integration)
 */
router.post('/chat', async (req, res) => {
    try {
        const { user_id, message, top_k = 5, include_system_prompts = true } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                error: 'Message is required'
            });
        }

        const db = await getDatabase();
        const tenantId = req.agent?.id || req.tenant?.id;

        // 1. Search for relevant memories
        let memories = [];
        try {
            const queryEmbedding = await generateEmbedding(message, req.tenant?.embedding_model);
            memories = await db.searchMemoriesByVector(tenantId, queryEmbedding, user_id, top_k);
        } catch (e) {
            // Fallback to text search
            memories = await db.searchMemories(tenantId, message, top_k);
        }

        // 2. Get system prompts
        let systemPrompts = [];
        if (include_system_prompts) {
            systemPrompts = await db.getSystemPrompts(tenantId, user_id);
        }

        // 3. Build context
        const context = {
            memories: memories.map(m => ({
                content: m.content,
                type: m.type,
                relevance: m.similarity || null
            })),
            system_prompts: systemPrompts.map(p => ({
                name: p.name,
                type: p.type,
                content: p.content
            })),
            user_message: message
        };

        // 4. Return context for LLM (the client calls their own LLM)
        res.json({
            success: true,
            data: {
                context,
                prompt_suggestion: buildPrompt(context),
                memory_count: memories.length,
                system_prompt_count: systemPrompts.length
            }
        });

    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to build chat context'
        });
    }
});

/**
 * POST /memory/search
 * Semantic search for memories
 */
router.post('/search', async (req, res) => {
    try {
        const { user_id, query, top_k = 5, type } = req.body;

        if (!query) {
            return res.status(400).json({
                success: false,
                error: 'Query is required'
            });
        }

        const db = await getDatabase();
        const tenantId = req.agent?.id || req.tenant?.id;

        let memories = [];
        try {
            const queryEmbedding = await generateEmbedding(query, req.tenant?.embedding_model);
            memories = await db.searchMemoriesByVector(tenantId, queryEmbedding, user_id, top_k, type);
        } catch (e) {
            // Fallback to text search
            memories = await db.searchMemories(tenantId, query, top_k);
        }

        res.json({
            success: true,
            data: memories,
            query
        });

    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to search memories'
        });
    }
});

/**
 * GET /memory/fetch
 * Fetch recent memories
 */
router.get('/fetch', async (req, res) => {
    try {
        const { user_id, limit = 10, offset = 0, type } = req.query;

        const db = await getDatabase();
        const tenantId = req.agent?.id || req.tenant?.id;
        const memories = await db.fetchMemories(tenantId, parseInt(limit), parseInt(offset), user_id, type);

        res.json({
            success: true,
            data: memories,
            pagination: { limit: parseInt(limit), offset: parseInt(offset), count: memories.length }
        });

    } catch (error) {
        console.error('Fetch error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch memories'
        });
    }
});

/**
 * DELETE /memory/:id
 * Delete a specific memory
 */
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const db = await getDatabase();
        await db.deleteMemory(req.agent?.id || req.tenant?.id, id);

        res.json({ success: true, message: 'Memory deleted' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ success: false, error: 'Failed to delete memory' });
    }
});

// Helper to build suggested prompt
function buildPrompt(context) {
    let prompt = '';

    // System prompts
    if (context.system_prompts.length > 0) {
        prompt += '## System Instructions\n';
        context.system_prompts.forEach(p => {
            prompt += `### ${p.name}\n${p.content}\n\n`;
        });
    }

    // Memories
    if (context.memories.length > 0) {
        prompt += '## Relevant Context from Memory\n';
        context.memories.forEach((m, i) => {
            prompt += `${i + 1}. ${m.content}\n`;
        });
        prompt += '\n';
    }

    // User message
    prompt += `## User Message\n${context.user_message}`;

    return prompt;
}

export default router;
