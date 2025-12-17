# 🧠 Memora - Memory-as-a-Service for AI Agents

A **database-agnostic memory backend** for AI agents. Give ChatGPT, Claude, Cursor, Comet Browser, or any AI assistant persistent memory across sessions.

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Multi-Tenant** | Users bring their own Supabase database |
| **MCP Protocol** | Compatible with Claude, Cursor, and MCP clients |
| **Vector Search** | Semantic memory retrieval with OpenAI embeddings |
| **System Prompts** | Personality and procedures per user |
| **REST API** | Standard HTTP endpoints for any client |
| **Browser Extension** | Chrome/Edge extension included |

## 🏗️ Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   AI Agents     │────▶│  Memory API     │────▶│   Supabase      │
│  (ChatGPT,      │     │  (This Server)  │     │  (User's Own)   │
│   Claude, etc)  │     │                 │     │                 │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │
        │                       ▼
        │               ┌─────────────────┐
        └──────────────▶│  MCP Tools      │
                        │  save_memory    │
                        │  search_memory  │
                        │  get_context    │
                        └─────────────────┘
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
git clone https://github.com/YOUR_USERNAME/memory-api.git
cd memory-api
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
DB_TYPE=memory          # Use 'supabase' for production
OPENAI_API_KEY=sk-...   # For vector search (optional)
PORT=3000
```

### 3. Run the Server

```bash
npm run dev
```

### 4. Test It

```bash
# Register a tenant
curl -X POST http://localhost:3000/tenant/register \
  -H "Content-Type: application/json" \
  -d '{"name": "MyApp"}'

# Save a memory (use returned api_key)
curl -X POST http://localhost:3000/mcp/execute \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"tool": "save_memory", "arguments": {"content": "User likes dark mode"}}'
```

## 📖 API Reference

### Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/tenant/register` | Register with your Supabase | No |
| `POST` | `/agent/register` | Register a simple agent | No |
| `POST` | `/memory/save` | Store a memory | Yes |
| `POST` | `/memory/chat` | Get context for message | Yes |
| `POST` | `/memory/search` | Search memories | Yes |
| `GET` | `/memory/fetch` | List memories | Yes |
| `GET` | `/mcp/tools` | List MCP tools | Yes |
| `POST` | `/mcp/execute` | Execute MCP tool | Yes |

### MCP Tools

| Tool | Description |
|------|-------------|
| `save_memory` | Store a memory with type (preference, fact, context) |
| `search_memory` | Semantic search for relevant memories |
| `get_context` | Get full context (memories + prompts) for a message |
| `get_system_prompts` | Get personality and procedures |
| `list_memories` | List recent memories |

## 🔧 How It Works

### For AI Assistants (ChatGPT, Claude)

1. **User talks to AI**: "Remember I prefer dark mode"
2. **AI calls your API**: `POST /mcp/execute { tool: "save_memory", arguments: { content: "User prefers dark mode" } }`
3. **Memory stored**: In user's own Supabase database
4. **Later, AI asks**: `POST /mcp/execute { tool: "get_context", arguments: { message: "What do I prefer?" } }`
5. **Context returned**: Relevant memories sent back to AI

### For Developers

```javascript
// 1. Register your app
const { api_key } = await fetch('/tenant/register', {
  method: 'POST',
  body: JSON.stringify({ 
    name: 'MyApp',
    supabase_url: 'https://xxx.supabase.co',
    supabase_key: 'your-key'
  })
}).then(r => r.json());

// 2. Save memories
await fetch('/memory/save', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${api_key}` },
  body: JSON.stringify({ 
    content: 'User prefers dark mode',
    type: 'preference',
    user_id: 'user-123'
  })
});

// 3. Get context for chat
const { context } = await fetch('/memory/chat', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${api_key}` },
  body: JSON.stringify({ 
    message: 'What theme should I use?',
    user_id: 'user-123'
  })
}).then(r => r.json());

// Use context.prompt_suggestion with your LLM
```

## 🗄️ Database Schema

Run `schema.sql` in your Supabase SQL Editor:

```sql
-- Core tables
tenants      -- Your registered applications
memories     -- Stored memories with embeddings
system_prompts -- Personality & procedures
conversations  -- Chat history
```

## 🔌 Integrations

### ChatGPT Custom GPT

See [examples/chatgpt-custom-gpt.md](examples/chatgpt-custom-gpt.md)

### Claude/Cursor (MCP)

See [examples/mcp-setup.md](examples/mcp-setup.md)

### Browser Extension

See [examples/extension-setup.md](examples/extension-setup.md)

## 📁 Project Structure

```
memory-api/
├── src/
│   ├── index.js           # Express server
│   ├── db/
│   │   ├── adapters/      # Database adapters
│   │   │   ├── memory.js  # In-memory (testing)
│   │   │   └── supabase.js # Supabase adapter
│   │   └── index.js       # Adapter factory
│   ├── routes/
│   │   ├── agent.js       # Simple agent registration
│   │   ├── tenant.js      # Multi-tenant registration
│   │   ├── memory.js      # Memory CRUD + chat
│   │   └── mcp.js         # MCP protocol endpoints
│   ├── services/
│   │   ├── embeddings.js  # OpenAI embeddings
│   │   └── mcp.js         # MCP tool execution
│   └── middleware/
│       ├── auth.js        # API key validation
│       └── rateLimiter.js # Rate limiting
├── extension/             # Chrome extension
├── examples/              # Integration guides
├── schema.sql            # Database schema
└── package.json
```

## 🚢 Deployment

### Vercel

```bash
npm i -g vercel
vercel
```

### Docker

```bash
docker build -t memory-api .
docker run -p 3000:3000 --env-file .env memory-api
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for more options.

## 🔒 Security

- API keys are required for all protected endpoints
- Tenant Supabase credentials are encrypted (AES-256)
- Rate limiting prevents abuse
- CORS configured for browser access

## 📄 License

MIT License - feel free to use in your projects!

## 🤝 Contributing

Contributions welcome! Please read the contributing guidelines first.
