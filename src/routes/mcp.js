import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { MCP_TOOLS, executeMcpTool } from '../services/mcp.js';

const router = Router();

// All MCP routes require authentication
router.use(authMiddleware);

/**
 * GET /mcp/tools
 * List available MCP tools
 */
router.get('/tools', (req, res) => {
    res.json({
        success: true,
        tools: MCP_TOOLS
    });
});

/**
 * POST /mcp/execute
 * Execute an MCP tool
 */
router.post('/execute', async (req, res) => {
    try {
        const { tool, arguments: args } = req.body;

        if (!tool) {
            return res.status(400).json({
                success: false,
                error: 'Tool name is required'
            });
        }

        const validTool = MCP_TOOLS.find(t => t.name === tool);
        if (!validTool) {
            return res.status(400).json({
                success: false,
                error: `Unknown tool: ${tool}`,
                available_tools: MCP_TOOLS.map(t => t.name)
            });
        }

        const tenantId = req.agent?.id || req.tenant?.id;
        const embeddingModel = req.tenant?.embedding_model || 'text-embedding-3-small';

        const result = await executeMcpTool(tool, args || {}, tenantId, embeddingModel);

        res.json(result);

    } catch (error) {
        console.error('MCP execution error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /mcp/batch
 * Execute multiple MCP tools in sequence
 */
router.post('/batch', async (req, res) => {
    try {
        const { calls } = req.body;

        if (!Array.isArray(calls)) {
            return res.status(400).json({
                success: false,
                error: 'calls must be an array of {tool, arguments}'
            });
        }

        const tenantId = req.agent?.id || req.tenant?.id;
        const embeddingModel = req.tenant?.embedding_model || 'text-embedding-3-small';

        const results = [];
        for (const call of calls) {
            const result = await executeMcpTool(call.tool, call.arguments || {}, tenantId, embeddingModel);
            results.push({ tool: call.tool, result });
        }

        res.json({
            success: true,
            results
        });

    } catch (error) {
        console.error('MCP batch error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /mcp/schema
 * Get OpenAPI-compatible schema for MCP tools
 */
router.get('/schema', (req, res) => {
    const schema = {
        openapi: '3.0.0',
        info: {
            title: 'Memory MCP API',
            version: '1.0.0',
            description: 'MCP tools for AI agent memory management'
        },
        paths: {
            '/mcp/execute': {
                post: {
                    summary: 'Execute MCP tool',
                    requestBody: {
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        tool: { type: 'string', enum: MCP_TOOLS.map(t => t.name) },
                                        arguments: { type: 'object' }
                                    },
                                    required: ['tool']
                                }
                            }
                        }
                    }
                }
            }
        },
        components: {
            schemas: {
                Tools: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            name: { type: 'string' },
                            description: { type: 'string' },
                            inputSchema: { type: 'object' }
                        }
                    }
                }
            }
        }
    };

    res.json(schema);
});

export default router;
