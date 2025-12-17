# MCP Setup for Claude & Cursor

This guide shows how to connect Claude Desktop or Cursor to the Memory API using MCP (Model Context Protocol).

## Quick Setup

### 1. Get Your API Key

```bash
curl -X POST http://localhost:3000/tenant/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Claude-Memory"}'
```

Save the returned `api_key`.

### 2. Configure Claude Desktop

Add to your Claude Desktop config (`~/.config/claude/config.json` or `%APPDATA%\Claude\config.json`):

```json
{
  "mcpServers": {
    "memory": {
      "command": "curl",
      "args": [
        "-X", "POST",
        "http://localhost:3000/mcp/execute",
        "-H", "Authorization: Bearer YOUR_API_KEY",
        "-H", "Content-Type: application/json",
        "-d"
      ]
    }
  }
}
```

### 3. Or Use the HTTP MCP Endpoint

The API exposes MCP-compatible tools at:

- `GET /mcp/tools` - List available tools
- `POST /mcp/execute` - Execute a tool

## Available MCP Tools

### save_memory

Store a memory for later retrieval.

```json
{
  "tool": "save_memory",
  "arguments": {
    "content": "User prefers dark mode",
    "type": "preference",
    "user_id": "optional-user-id"
  }
}
```

### search_memory

Find relevant memories using semantic search.

```json
{
  "tool": "search_memory",
  "arguments": {
    "query": "What does the user prefer?",
    "top_k": 5
  }
}
```

### get_context

Get full context (memories + system prompts) for a message.

```json
{
  "tool": "get_context",
  "arguments": {
    "message": "What do you know about me?",
    "user_id": "optional-user-id"
  }
}
```

Returns:
```json
{
  "context": {
    "memories": ["User prefers dark mode", "User likes Python"],
    "system_prompts": [...],
    "formatted": "RELEVANT MEMORIES:\n1. User prefers dark mode\n..."
  }
}
```

### get_system_prompts

Get personality and procedures.

```json
{
  "tool": "get_system_prompts",
  "arguments": {
    "user_id": "optional-user-id"
  }
}
```

### list_memories

List recent memories.

```json
{
  "tool": "list_memories",
  "arguments": {
    "limit": 10,
    "type": "preference"
  }
}
```

## Example Flow

1. **User says**: "Remember that I'm a Python developer"

2. **Claude calls**:
```json
POST /mcp/execute
{
  "tool": "save_memory",
  "arguments": {
    "content": "User is a Python developer",
    "type": "fact"
  }
}
```

3. **Later, user asks**: "What programming language should you use for examples?"

4. **Claude calls**:
```json
POST /mcp/execute
{
  "tool": "get_context",
  "arguments": {
    "message": "What programming language should you use for examples?"
  }
}
```

5. **API returns** context with "User is a Python developer"

6. **Claude responds**: "I'll use Python for examples since you're a Python developer!"

## Cursor IDE Setup

For Cursor, add to your workspace settings:

```json
{
  "mcp.servers": {
    "memory-api": {
      "url": "http://localhost:3000/mcp",
      "apiKey": "YOUR_API_KEY"
    }
  }
}
```

## Batch Operations

Execute multiple tools at once:

```bash
curl -X POST http://localhost:3000/mcp/batch \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "calls": [
      {"tool": "save_memory", "arguments": {"content": "Fact 1"}},
      {"tool": "save_memory", "arguments": {"content": "Fact 2"}},
      {"tool": "list_memories", "arguments": {"limit": 5}}
    ]
  }'
```
