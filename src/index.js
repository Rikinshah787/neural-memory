import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';

import { rateLimiter } from './middleware/rateLimiter.js';
import { authMiddleware } from './middleware/auth.js';
import agentRoutes from './routes/agent.js';
import memoryRoutes from './routes/memory.js';
import tenantRoutes from './routes/tenant.js';
import mcpRoutes from './routes/mcp.js';
import openApiSpec from './openapi.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: '*', // Configure for your domain in production
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

// Rate limiting
app.use(rateLimiter);

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '2.0.0',
        features: ['multi-tenant', 'mcp', 'vector-search']
    });
});

// Public routes (no auth required)
app.use('/agent', agentRoutes);
app.use('/tenant', tenantRoutes);

// Protected routes (auth required)
app.use('/memory', memoryRoutes);
app.use('/mcp', mcpRoutes);

// Agent/Tenant info route
app.get('/info', authMiddleware, (req, res) => {
    const entity = req.agent || req.tenant;
    res.json({
        success: true,
        data: {
            id: entity.id,
            name: entity.name,
            type: req.tenant ? 'tenant' : 'agent',
            created_at: entity.created_at
        }
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        available_endpoints: [
            'GET  /health',
            'POST /agent/register',
            'POST /tenant/register',
            'POST /memory/save',
            'POST /memory/chat',
            'POST /memory/search',
            'GET  /memory/fetch',
            'GET  /mcp/tools',
            'POST /mcp/execute',
            'GET  /api-docs'
        ]
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════╗
║     🧠 Memory-as-a-Service API v2.0                  ║
╠══════════════════════════════════════════════════════╣
║  Server:     http://localhost:${PORT}                   ║
║  API Docs:   http://localhost:${PORT}/api-docs          ║
║  MCP Tools:  http://localhost:${PORT}/mcp/tools         ║
╠══════════════════════════════════════════════════════╣
║  Features:                                           ║
║  ✅ Multi-tenant (bring your own Supabase)           ║
║  ✅ MCP Protocol (Claude, Cursor compatible)         ║
║  ✅ Vector Search (semantic memory)                  ║
║  ✅ System Prompts (personality & procedures)        ║
╚══════════════════════════════════════════════════════╝
  `);
});

export default app;
