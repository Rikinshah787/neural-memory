-- Memory-as-a-Service Schema (Multi-Tenant)
-- Run this in your Supabase SQL Editor

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";  -- For semantic search

-- Tenants table (users who bring their own Supabase)
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  api_key TEXT UNIQUE NOT NULL,
  -- Encrypted Supabase credentials (user's own database)
  supabase_url_encrypted TEXT,
  supabase_key_encrypted TEXT,
  -- Config
  memory_table TEXT DEFAULT 'memories',
  embedding_model TEXT DEFAULT 'text-embedding-3-small',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Memories table (standard schema for all tenants)
CREATE TABLE IF NOT EXISTS memories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT,  -- End-user ID (tenant's customer)
  type TEXT DEFAULT 'general',  -- 'preference', 'fact', 'conversation', etc.
  key TEXT,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  embedding VECTOR(1536),  -- For semantic search
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System prompts table (personality & procedures per tenant/user)
CREATE TABLE IF NOT EXISTS system_prompts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT,  -- NULL = tenant-wide, specific = user-specific
  name TEXT NOT NULL,
  type TEXT CHECK (type IN ('personality', 'procedure', 'context')),
  content TEXT NOT NULL,
  priority INTEGER DEFAULT 0,  -- Higher = included first
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Conversation history
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id TEXT,
  session_id TEXT,
  role TEXT CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_memories_tenant_id ON memories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_memories_user_id ON memories(user_id);
CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(type);
CREATE INDEX IF NOT EXISTS idx_memories_embedding ON memories USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
CREATE INDEX IF NOT EXISTS idx_system_prompts_tenant ON system_prompts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_conversations_session ON conversations(session_id);

-- Function for vector similarity search
CREATE OR REPLACE FUNCTION match_memories(
  query_embedding VECTOR(1536),
  match_tenant_id UUID,
  match_user_id TEXT DEFAULT NULL,
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  metadata JSONB,
  type TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.content,
    m.metadata,
    m.type,
    1 - (m.embedding <=> query_embedding) AS similarity
  FROM memories m
  WHERE m.tenant_id = match_tenant_id
    AND (match_user_id IS NULL OR m.user_id = match_user_id)
    AND m.embedding IS NOT NULL
    AND 1 - (m.embedding <=> query_embedding) > match_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- RLS policies
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- Service role access
CREATE POLICY "Service role access" ON tenants FOR ALL USING (true);
CREATE POLICY "Service role access" ON memories FOR ALL USING (true);
CREATE POLICY "Service role access" ON system_prompts FOR ALL USING (true);
CREATE POLICY "Service role access" ON conversations FOR ALL USING (true);
