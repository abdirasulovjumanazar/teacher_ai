-- pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Suhbatlar
CREATE TABLE IF NOT EXISTS chats (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL,
    topic_id    UUID,
    title       TEXT,
    language    VARCHAR(10),
    settings    JSONB,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Xabarlar
CREATE TABLE IF NOT EXISTS messages (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chat_id        UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    role           VARCHAR(20) NOT NULL CHECK (role IN ('system', 'user', 'assistant')),
    content        TEXT NOT NULL,
    tokens_input   INT,
    tokens_output  INT,
    model          VARCHAR(50),
    cost_usd       NUMERIC(10, 6),
    created_at     TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id);

-- Mavzular bo'yicha materiallar (RAG)
-- embedding: gemini-embedding-001 -> 768 dim (output_dimensionality=768)
CREATE TABLE IF NOT EXISTS topic_materials (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    topic_id    UUID NOT NULL,
    chunk_text  TEXT NOT NULL,
    embedding   vector(768),
    metadata    JSONB
);
CREATE INDEX IF NOT EXISTS idx_topic_materials_topic_id ON topic_materials(topic_id);
CREATE INDEX IF NOT EXISTS idx_topic_materials_embedding
    ON topic_materials USING ivfflat (embedding vector_cosine_ops)
    WITH (lists = 100);

-- Testlar
CREATE TABLE IF NOT EXISTS tests (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    topic_id      UUID NOT NULL,
    level         VARCHAR(20) CHECK (level IN ('beginner', 'intermediate', 'advanced')),
    questions     JSONB NOT NULL,
    generated_by  VARCHAR(20) DEFAULT 'ai' CHECK (generated_by IN ('ai', 'manual')),
    created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tests_topic_id ON tests(topic_id);

-- Test urinishlari
CREATE TABLE IF NOT EXISTS test_attempts (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id        UUID NOT NULL,
    test_id        UUID NOT NULL REFERENCES tests(id),
    answers        JSONB,
    ai_evaluation  JSONB,
    total_score    NUMERIC(5, 2),
    percentage     NUMERIC(5, 2),
    started_at     TIMESTAMPTZ,
    finished_at    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_test_attempts_user_id ON test_attempts(user_id);

-- LLM chaqiruv loglari
CREATE TABLE IF NOT EXISTS llm_logs (
    id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID,
    request_type  VARCHAR(50) CHECK (request_type IN ('chat', 'test_gen', 'evaluation', 'embedding', 'summarize')),
    model         VARCHAR(50),
    tokens_input  INT,
    tokens_output INT,
    cost_usd      NUMERIC(10, 6),
    duration_ms   INT,
    created_at    TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_llm_logs_user_id ON llm_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_llm_logs_created_at ON llm_logs(created_at);
