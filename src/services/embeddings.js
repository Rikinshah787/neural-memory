/**
 * Embeddings Service
 * Generates vector embeddings for semantic search
 */

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

/**
 * Generate embedding using OpenAI or fallback
 * @param {string} text - Text to embed
 * @param {string} model - Model to use (default: text-embedding-3-small)
 * @returns {Promise<number[]>} - Embedding vector
 */
export async function generateEmbedding(text, model = 'text-embedding-3-small') {
    if (!OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY not configured - vector search disabled');
    }

    try {
        const response = await fetch('https://api.openai.com/v1/embeddings', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENAI_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                input: text,
                model: model
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Embedding API error');
        }

        const data = await response.json();
        return data.data[0].embedding;

    } catch (error) {
        console.error('Embedding generation failed:', error.message);
        throw error;
    }
}

/**
 * Batch generate embeddings
 * @param {string[]} texts - Array of texts to embed
 * @param {string} model - Model to use
 * @returns {Promise<number[][]>} - Array of embedding vectors
 */
export async function generateEmbeddings(texts, model = 'text-embedding-3-small') {
    if (!OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY not configured');
    }

    const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            input: texts,
            model: model
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Embedding API error');
    }

    const data = await response.json();
    return data.data.map(d => d.embedding);
}
