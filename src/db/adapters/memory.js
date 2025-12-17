import { DatabaseAdapter } from '../interface.js';

/**
 * In-Memory Database Adapter (Updated for Multi-Tenant + MCP)
 * For local testing without Supabase
 */
export class MemoryAdapter extends DatabaseAdapter {
    constructor() {
        super();
        this.tenants = new Map();
        this.agents = new Map();
        this.memories = new Map();
        this.systemPrompts = new Map();
        this.conversations = new Map();
        console.log('📝 Using in-memory database (for testing)');
    }

    // Tenant operations
    async createTenant(data) {
        const id = crypto.randomUUID();
        const tenant = {
            id,
            ...data,
            created_at: new Date().toISOString()
        };
        this.tenants.set(data.api_key, tenant);
        return tenant;
    }

    async getTenantByApiKey(apiKey) {
        return this.tenants.get(apiKey) || null;
    }

    async updateTenant(tenantId, updates) {
        for (const [key, tenant] of this.tenants) {
            if (tenant.id === tenantId) {
                Object.assign(tenant, updates, { updated_at: new Date().toISOString() });
                return tenant;
            }
        }
        return null;
    }

    // Agent operations (backward compatibility)
    async createAgent(name, apiKey) {
        const id = crypto.randomUUID();
        const agent = {
            id,
            api_key: apiKey,
            name,
            created_at: new Date().toISOString()
        };
        this.agents.set(apiKey, agent);
        return agent;
    }

    async getAgentByApiKey(apiKey) {
        // Check tenants first, then agents
        const tenant = this.tenants.get(apiKey);
        if (tenant) return tenant;
        return this.agents.get(apiKey) || null;
    }

    // Memory operations
    async storeMemory(ownerId, content, metadata = {}) {
        const id = crypto.randomUUID();
        const memory = {
            id,
            owner_id: ownerId,
            content,
            type: metadata.type || 'general',
            user_id: metadata.user_id,
            key: metadata.key,
            metadata: metadata,
            embedding: metadata.embedding,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        if (!this.memories.has(ownerId)) {
            this.memories.set(ownerId, []);
        }
        this.memories.get(ownerId).unshift(memory);
        return memory;
    }

    async fetchMemories(ownerId, limit = 10, offset = 0, userId = null, type = null) {
        let memories = this.memories.get(ownerId) || [];

        if (userId) {
            memories = memories.filter(m => m.user_id === userId);
        }
        if (type) {
            memories = memories.filter(m => m.type === type);
        }

        return memories.slice(offset, offset + limit);
    }

    async searchMemories(ownerId, query, topK = 5) {
        const memories = this.memories.get(ownerId) || [];
        const queryLower = query.toLowerCase();
        return memories
            .filter(m => m.content.toLowerCase().includes(queryLower))
            .slice(0, topK);
    }

    async searchMemoriesByVector(ownerId, queryEmbedding, userId = null, topK = 5, type = null) {
        // In-memory: simulate vector search with cosine similarity
        let memories = this.memories.get(ownerId) || [];

        if (userId) {
            memories = memories.filter(m => m.user_id === userId);
        }
        if (type) {
            memories = memories.filter(m => m.type === type);
        }

        // Filter only memories with embeddings
        memories = memories.filter(m => m.embedding);

        // Calculate cosine similarity
        const withSimilarity = memories.map(m => ({
            ...m,
            similarity: cosineSimilarity(queryEmbedding, m.embedding)
        }));

        // Sort by similarity and return top K
        return withSimilarity
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, topK);
    }

    async deleteMemory(ownerId, memoryId) {
        const memories = this.memories.get(ownerId) || [];
        const index = memories.findIndex(m => m.id === memoryId);
        if (index > -1) {
            memories.splice(index, 1);
        }
        return true;
    }

    async deleteAllMemories(ownerId) {
        const count = (this.memories.get(ownerId) || []).length;
        this.memories.set(ownerId, []);
        return count;
    }

    // System prompts
    async getSystemPrompts(ownerId, userId = null) {
        const prompts = this.systemPrompts.get(ownerId) || [];
        return prompts.filter(p =>
            p.active && (p.user_id === null || p.user_id === userId)
        ).sort((a, b) => b.priority - a.priority);
    }

    async createSystemPrompt(ownerId, data) {
        const id = crypto.randomUUID();
        const prompt = {
            id,
            owner_id: ownerId,
            ...data,
            created_at: new Date().toISOString()
        };

        if (!this.systemPrompts.has(ownerId)) {
            this.systemPrompts.set(ownerId, []);
        }
        this.systemPrompts.get(ownerId).push(prompt);
        return prompt;
    }

    // Conversations
    async addConversation(ownerId, sessionId, role, content, userId = null) {
        const id = crypto.randomUUID();
        const message = {
            id,
            owner_id: ownerId,
            session_id: sessionId,
            user_id: userId,
            role,
            content,
            created_at: new Date().toISOString()
        };

        const key = `${ownerId}:${sessionId}`;
        if (!this.conversations.has(key)) {
            this.conversations.set(key, []);
        }
        this.conversations.get(key).push(message);
        return message;
    }

    async getConversation(ownerId, sessionId, limit = 50) {
        const key = `${ownerId}:${sessionId}`;
        const messages = this.conversations.get(key) || [];
        return messages.slice(-limit);
    }
}

// Cosine similarity helper
function cosineSimilarity(a, b) {
    if (!a || !b || a.length !== b.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
        dotProduct += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
