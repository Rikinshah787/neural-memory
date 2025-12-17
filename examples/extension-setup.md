# Extension Setup Guide

## Installing the AI Memory Extension

### Step 1: Load the Extension

1. Open Chrome/Edge browser
2. Go to `chrome://extensions` or `edge://extensions`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `extension` folder from this project

### Step 2: Configure the Extension

1. Click the extension icon in your browser toolbar
2. Enter your **API URL** (default: `http://localhost:3000`)
3. Enter your **API Key** (get one from `/agent/register`)
4. Click **Save & Connect**

### Step 3: Get Your API Key

```bash
# Register a new agent
curl -X POST http://localhost:3000/agent/register \
  -H "Content-Type: application/json" \
  -d '{"name": "My Browser Assistant"}'
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "name": "My Browser Assistant",
    "api_key": "mem_xxxxxxxxxxxxxxxx"
  }
}
```

Copy the `api_key` and paste it into the extension settings.

### Step 4: Test the Connection

The extension status should show **Connected** (green).

## Using the Extension

### Store a Memory

1. Click the extension icon
2. Type a memory in the text area
3. Click **Store Memory**

### View Memories

Recent memories appear in the extension popup. Click **Refresh** to update.

### Clear All Memories

Click **Clear All** to delete all stored memories.

## For AI Assistants (Comet Browser)

The extension injects `window.aiMemory` into all web pages:

```javascript
// Store a memory
await window.aiMemory.store("User prefers dark mode");

// Fetch recent memories
const memories = await window.aiMemory.fetch(10);

// Search memories
const results = await window.aiMemory.search("preferences");
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Disconnected" status | Check API URL and key |
| "Failed to store" | Ensure API server is running |
| Extension not loading | Enable Developer mode |
| CORS errors | Check API server CORS config |
