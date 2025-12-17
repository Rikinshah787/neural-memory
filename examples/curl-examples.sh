#!/bin/bash

# Memory API - cURL Examples
# Replace YOUR_API_KEY with your actual API key

API_URL="http://localhost:3000"

# =====================================================
# 1. Register a new agent (get API key)
# =====================================================
echo "=== Register Agent ==="
curl -X POST "$API_URL/agent/register" \
  -H "Content-Type: application/json" \
  -d '{"name": "My AI Agent"}'

# =====================================================
# 2. Health check
# =====================================================
echo "\n\n=== Health Check ==="
curl "$API_URL/health"

# =====================================================
# 3. Store a memory
# =====================================================
echo "\n\n=== Store Memory ==="
curl -X POST "$API_URL/memory/store" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "content": "User prefers dark mode and likes sci-fi movies",
    "metadata": {"source": "conversation", "topic": "preferences"}
  }'

# =====================================================
# 4. Fetch memories
# =====================================================
echo "\n\n=== Fetch Memories ==="
curl "$API_URL/memory/fetch?limit=10&offset=0" \
  -H "Authorization: Bearer YOUR_API_KEY"

# =====================================================
# 5. Search memories
# =====================================================
echo "\n\n=== Search Memories ==="
curl -X POST "$API_URL/memory/search" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "query": "preferences",
    "top_k": 5
  }'

# =====================================================
# 6. Delete a specific memory
# =====================================================
echo "\n\n=== Delete Memory ==="
curl -X DELETE "$API_URL/memory/delete/MEMORY_ID_HERE" \
  -H "Authorization: Bearer YOUR_API_KEY"

# =====================================================
# 7. Clear all memories
# =====================================================
echo "\n\n=== Clear All Memories ==="
curl -X DELETE "$API_URL/memory/clear" \
  -H "Authorization: Bearer YOUR_API_KEY"
