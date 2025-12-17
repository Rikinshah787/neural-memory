/**
 * MCP (Model Context Protocol) Server
 * Exposes memory tools for Claude, Cursor, and other MCP-compatible assistants
 * 
 * MCP Tools:
 * - save_memory: Store a memory
 * - search_memory: Semantic search for memories
 * - get_context: Get full context for chat
 * - get_system_prompts: Get system prompts
 */

import { getDatabase } from '../db/index.js';
import { generateEmbedding } from './embeddings.js';

/**
 * MCP Tool Definitions
 * These define the tools available to MCP-compatible clients
 */
export const MCP_TOOLS = [
    {
        name: 'save_memory',
        description: 'Store a memory or fact about the user for future reference',
        inputSchema: {
            type: 'object',
            properties: {
                content: {
                    type: 'string',
                    description: 'The memory content to store'
                },
                type: {
                    type: 'string',
                    enum: ['preference', 'fact', 'context', 'conversation'],
                    description: 'Type of memory'
                },
                user_id: {
                    type: 'string',
                    description: 'Optional user identifier'
                }
            },
            required: ['content']
        }
    },
    {
        name: 'search_memory',
        description: 'Search for relevant memories using semantic similarity',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Search query'
                },
                top_k: {
                    type: 'number',
                    description: 'Number of results to return',
                    default: 5
                },
                user_id: {
                    type: 'string',
                    description: 'Optional user identifier to filter by'
                }
            },
            required: ['query']
        }
    },
    {
        name: 'get_context',
        description: 'Get full context including memories and system prompts for a message',
        inputSchema: {
            type: 'object',
            properties: {
                message: {
                    type: 'string',
                    description: 'The user message to get context for'
                },
                user_id: {
                    type: 'string',
                    description: 'Optional user identifier'
                },
                top_k: {
                    type: 'number',
                    description: 'Number of memories to include',
                    default: 5
                }
            },
            required: ['message']
        }
    },
    {
        name: 'get_system_prompts',
        description: 'Get system prompts (personality and procedures) for a user',
        inputSchema: {
            type: 'object',
            properties: {
                user_id: {
                    type: 'string',
                    description: 'Optional user identifier'
                }
            }
        }
    },
    {
        name: 'list_memories',
        description: 'List recent memories',
        inputSchema: {
            type: 'object',
            properties: {
                limit: {
                    type: 'number',
                    description: 'Max memories to return',
                    default: 10
                },
                user_id: {
                    type: 'string',
                    description: 'Optional user identifier'
                },
                type: {
                    type: 'string',
                    description: 'Filter by memory type'
                }
            }
        }
    }
];

/**
 * Execute an MCP tool
 * @param {string} toolName - Name of the tool to execute
 * @param {object} args - Tool arguments
 * @param {string} tenantId - Tenant/Agent ID
 * @param {string} embeddingModel - Model to use for embeddings
 * @returns {Promise<object>} - Tool result
 */
export async function executeMcpTool(toolName, args, tenantId, embeddingModel = 'text-embedding-3-small') {
    const db = await getDatabase();

    switch (toolName) {
        case 'save_memory': {
            const { content, type = 'general', user_id } = args;

            let embedding = null;
            try {
                embedding = await generateEmbedding(content, embeddingModel);
            } catch (e) {
                console.log('Embedding skipped:', e.message);
            }

            const memory = await db.storeMemory(tenantId, content, {
                type,
                user_id,
                embedding
            });

            return {
                success: true,
                message: `Memory saved: "${content.substring(0, 50)}..."`,
                id: memory.id
            };
        }

        case 'search_memory': {
            const { query, top_k = 5, user_id } = args;

            let memories = [];
            try {
                const queryEmbedding = await generateEmbedding(query, embeddingModel);
                memories = await db.searchMemoriesByVector(tenantId, queryEmbedding, user_id, top_k);
            } catch (e) {
                memories = await db.searchMemories(tenantId, query, top_k);
            }

            return {
                success: true,
                count: memories.length,
                memories: memories.map(m => ({
                    content: m.content,
                    type: m.type,
                    similarity: m.similarity
                }))
            };
        }

        case 'get_context': {
            const { message, user_id, top_k = 5 } = args;

            // Get memories
            let memories = [];
            try {
                const queryEmbedding = await generateEmbedding(message, embeddingModel);
                memories = await db.searchMemoriesByVector(tenantId, queryEmbedding, user_id, top_k);
            } catch (e) {
                memories = await db.searchMemories(tenantId, message, top_k);
            }

            // Get system prompts
            const systemPrompts = await db.getSystemPrompts(tenantId, user_id);

            return {
                success: true,
                context: {
                    memories: memories.map(m => m.content),
                    system_prompts: systemPrompts.map(p => ({ name: p.name, content: p.content })),
                    formatted: formatContext(memories, systemPrompts, message)
                }
            };
        }

        case 'get_system_prompts': {
            const { user_id } = args;
            const prompts = await db.getSystemPrompts(tenantId, user_id);

            return {
                success: true,
                prompts: prompts.map(p => ({
                    name: p.name,
                    type: p.type,
                    content: p.content
                }))
            };
        }

        case 'list_memories': {
            const { limit = 10, user_id, type } = args;
            const memories = await db.fetchMemories(tenantId, limit, 0, user_id, type);

            return {
                success: true,
                count: memories.length,
                memories: memories.map(m => ({
                    id: m.id,
                    content: m.content,
                    type: m.type,
                    created_at: m.created_at
                }))
            };
        }

        default:
            return { success: false, error: `Unknown tool: ${toolName}` };
    }
}

// Format context for LLM
function formatContext(memories, systemPrompts, message) {
    let formatted = '';

    if (systemPrompts.length > 0) {
        formatted += 'SYSTEM INSTRUCTIONS:\n';
        systemPrompts.forEach(p => {
            formatted += `[${p.name}] ${p.content}\n`;
        });
        formatted += '\n';
    }

    if (memories.length > 0) {
        formatted += 'RELEVANT MEMORIES:\n';
        memories.forEach((m, i) => {
            formatted += `${i + 1}. ${m.content}\n`;
        });
        formatted += '\n';
    }

    formatted += `USER MESSAGE: ${message}`;
    return formatted;
}

export default { MCP_TOOLS, executeMcpTool };
