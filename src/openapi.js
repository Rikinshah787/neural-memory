/**
 * OpenAPI 3.0 Specification for Memory API
 * This enables integration with ChatGPT Custom GPTs and other AI tools
 */

const openApiSpec = {
    openapi: '3.0.0',
    info: {
        title: 'Memory API for AI Agents',
        version: '1.0.0',
        description: 'A database-agnostic REST API for persistent AI agent memory. Enables ChatGPT, Comet Browser, and other AI agents to store and retrieve memories across sessions.'
    },
    servers: [
        {
            url: 'http://localhost:3000',
            description: 'Local development'
        }
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                description: 'API key obtained from /agent/register'
            }
        },
        schemas: {
            Memory: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    content: { type: 'string' },
                    metadata: { type: 'object' },
                    created_at: { type: 'string', format: 'date-time' },
                    updated_at: { type: 'string', format: 'date-time' }
                }
            },
            Agent: {
                type: 'object',
                properties: {
                    id: { type: 'string', format: 'uuid' },
                    name: { type: 'string' },
                    api_key: { type: 'string' },
                    created_at: { type: 'string', format: 'date-time' }
                }
            },
            Error: {
                type: 'object',
                properties: {
                    success: { type: 'boolean', example: false },
                    error: { type: 'string' }
                }
            }
        }
    },
    paths: {
        '/health': {
            get: {
                summary: 'Health check',
                description: 'Check if the API is running',
                responses: {
                    200: {
                        description: 'API is healthy',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        status: { type: 'string', example: 'ok' },
                                        timestamp: { type: 'string', format: 'date-time' },
                                        version: { type: 'string', example: '1.0.0' }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        '/agent/register': {
            post: {
                summary: 'Register a new agent',
                description: 'Create a new agent and receive an API key for authentication',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name'],
                                properties: {
                                    name: {
                                        type: 'string',
                                        description: 'Name of the AI agent',
                                        example: 'ChatGPT-Memory-Bot'
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: {
                        description: 'Agent created successfully',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        data: { $ref: '#/components/schemas/Agent' }
                                    }
                                }
                            }
                        }
                    },
                    400: {
                        description: 'Invalid request',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/Error' }
                            }
                        }
                    }
                }
            }
        },
        '/memory/store': {
            post: {
                summary: 'Store a memory',
                description: 'Store a new memory entry for the authenticated agent',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['content'],
                                properties: {
                                    content: {
                                        type: 'string',
                                        description: 'The memory content to store',
                                        example: 'User prefers dark mode and likes sci-fi books'
                                    },
                                    metadata: {
                                        type: 'object',
                                        description: 'Optional metadata',
                                        example: { source: 'conversation', topic: 'preferences' }
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: {
                        description: 'Memory stored successfully',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        data: { $ref: '#/components/schemas/Memory' }
                                    }
                                }
                            }
                        }
                    },
                    401: {
                        description: 'Unauthorized',
                        content: {
                            'application/json': {
                                schema: { $ref: '#/components/schemas/Error' }
                            }
                        }
                    }
                }
            }
        },
        '/memory/fetch': {
            get: {
                summary: 'Fetch memories',
                description: 'Retrieve memories for the authenticated agent',
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: 'limit',
                        in: 'query',
                        description: 'Maximum number of memories to return (max 100)',
                        schema: { type: 'integer', default: 10 }
                    },
                    {
                        name: 'offset',
                        in: 'query',
                        description: 'Offset for pagination',
                        schema: { type: 'integer', default: 0 }
                    }
                ],
                responses: {
                    200: {
                        description: 'Memories retrieved successfully',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        data: {
                                            type: 'array',
                                            items: { $ref: '#/components/schemas/Memory' }
                                        },
                                        pagination: {
                                            type: 'object',
                                            properties: {
                                                limit: { type: 'integer' },
                                                offset: { type: 'integer' },
                                                count: { type: 'integer' }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        '/memory/search': {
            post: {
                summary: 'Search memories',
                description: 'Search memories by content',
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['query'],
                                properties: {
                                    query: {
                                        type: 'string',
                                        description: 'Search query',
                                        example: 'favorite books'
                                    },
                                    top_k: {
                                        type: 'integer',
                                        description: 'Number of results to return',
                                        default: 5
                                    }
                                }
                            }
                        }
                    }
                },
                responses: {
                    200: {
                        description: 'Search results',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        data: {
                                            type: 'array',
                                            items: { $ref: '#/components/schemas/Memory' }
                                        },
                                        query: { type: 'string' }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        '/memory/delete/{id}': {
            delete: {
                summary: 'Delete a memory',
                description: 'Delete a specific memory by ID',
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        description: 'Memory ID to delete',
                        schema: { type: 'string', format: 'uuid' }
                    }
                ],
                responses: {
                    200: {
                        description: 'Memory deleted successfully',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        message: { type: 'string', example: 'Memory deleted successfully' }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        '/memory/clear': {
            delete: {
                summary: 'Clear all memories',
                description: 'Delete all memories for the authenticated agent',
                security: [{ bearerAuth: [] }],
                responses: {
                    200: {
                        description: 'All memories deleted',
                        content: {
                            'application/json': {
                                schema: {
                                    type: 'object',
                                    properties: {
                                        success: { type: 'boolean', example: true },
                                        message: { type: 'string', example: 'Deleted 5 memories' }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
};

export default openApiSpec;
