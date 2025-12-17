# ChatGPT Custom GPT Integration

This guide shows how to integrate the Memory API with a ChatGPT Custom GPT so it can remember things across conversations.

## Step 1: Create a Custom GPT

1. Go to [chat.openai.com](https://chat.openai.com)
2. Click **Explore GPTs** → **Create**
3. Name your GPT (e.g., "Memory Assistant")

## Step 2: Add Actions

1. In the GPT Builder, go to **Configure** → **Actions**
2. Click **Create new action**
3. Paste the OpenAPI schema below:

```yaml
openapi: 3.0.0
info:
  title: Memory API
  version: 1.0.0
  description: Store and retrieve persistent memories
servers:
  - url: https://your-api-url.vercel.app
paths:
  /memory/store:
    post:
      operationId: storeMemory
      summary: Store a memory
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - content
              properties:
                content:
                  type: string
                  description: The memory to store
                metadata:
                  type: object
                  description: Optional metadata
      responses:
        '201':
          description: Memory stored
  /memory/fetch:
    get:
      operationId: fetchMemories
      summary: Fetch recent memories
      parameters:
        - name: limit
          in: query
          schema:
            type: integer
            default: 10
      responses:
        '200':
          description: Memories retrieved
  /memory/search:
    post:
      operationId: searchMemories
      summary: Search memories
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - query
              properties:
                query:
                  type: string
                top_k:
                  type: integer
                  default: 5
      responses:
        '200':
          description: Search results
```

## Step 3: Add Authentication

1. Click **Authentication**
2. Select **API Key**
3. Auth Type: **Bearer**
4. Enter your API key from `/agent/register`

## Step 4: Configure Instructions

Add these instructions to your GPT:

```
You have access to a memory system. Use it to:

1. STORE important user preferences, facts, and context
   - When user shares personal info, store it
   - Store preferences like "prefers dark mode"
   - Store important dates, names, etc.

2. FETCH memories at the start of conversations
   - Call fetchMemories to get context
   - Use this to personalize responses

3. SEARCH memories when relevant
   - Search for specific topics when user asks
   - Use context for better responses

Always acknowledge when you store something new.
```

## Step 5: Test Your GPT

Try these prompts:
- "Remember that my favorite color is blue"
- "What do you know about me?"
- "Search for my preferences"

## Example Conversation

**User:** Remember that I'm learning Python and prefer VS Code

**GPT:** I've stored that you're learning Python and prefer VS Code as your editor. I'll remember this for our future conversations!

**User:** What do you know about me?

**GPT:** *fetches memories* I know that you're learning Python and prefer VS Code as your code editor.

## Deployment URLs

Deploy your API to get a public URL:

| Platform | URL Format |
|----------|------------|
| Vercel | `https://memory-api.vercel.app` |
| Railway | `https://memory-api.up.railway.app` |
| Render | `https://memory-api.onrender.com` |

Update the `servers` URL in your OpenAPI schema accordingly.
