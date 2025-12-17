import { createClient } from '@supabase/supabase-js';
import { DatabaseAdapter } from '../interface.js';

/**
 * Supabase Database Adapter
 * Implements the DatabaseAdapter interface for Supabase/PostgreSQL
 */
export class SupabaseAdapter extends DatabaseAdapter {
    constructor() {
        super();

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables');
        }

        this.client = createClient(supabaseUrl, supabaseKey);
    }

    async createAgent(name, apiKey) {
        const { data, error } = await this.client
            .from('agents')
            .insert({ name, api_key: apiKey })
            .select()
            .single();

        if (error) throw new Error(`Failed to create agent: ${error.message}`);
        return data;
    }

    async getAgentByApiKey(apiKey) {
        const { data, error } = await this.client
            .from('agents')
            .select('id, name, created_at')
            .eq('api_key', apiKey)
            .single();

        if (error) return null;
        return data;
    }

    async storeMemory(agentId, content, metadata = {}) {
        const { data, error } = await this.client
            .from('memories')
            .insert({
                agent_id: agentId,
                content,
                metadata
            })
            .select()
            .single();

        if (error) throw new Error(`Failed to store memory: ${error.message}`);
        return data;
    }

    async fetchMemories(agentId, limit = 10, offset = 0) {
        const { data, error } = await this.client
            .from('memories')
            .select('id, content, metadata, created_at, updated_at')
            .eq('agent_id', agentId)
            .order('created_at', { ascending: false })
            .range(offset, offset + limit - 1);

        if (error) throw new Error(`Failed to fetch memories: ${error.message}`);
        return data || [];
    }

    async searchMemories(agentId, query, topK = 5) {
        // Basic text search using PostgreSQL ILIKE
        // For semantic search, you'd use pgvector embeddings
        const { data, error } = await this.client
            .from('memories')
            .select('id, content, metadata, created_at')
            .eq('agent_id', agentId)
            .ilike('content', `%${query}%`)
            .limit(topK);

        if (error) throw new Error(`Failed to search memories: ${error.message}`);
        return data || [];
    }

    async deleteMemory(agentId, memoryId) {
        const { error } = await this.client
            .from('memories')
            .delete()
            .eq('agent_id', agentId)
            .eq('id', memoryId);

        if (error) throw new Error(`Failed to delete memory: ${error.message}`);
        return true;
    }

    async deleteAllMemories(agentId) {
        const { data, error } = await this.client
            .from('memories')
            .delete()
            .eq('agent_id', agentId)
            .select('id');

        if (error) throw new Error(`Failed to delete memories: ${error.message}`);
        return data?.length || 0;
    }
}
