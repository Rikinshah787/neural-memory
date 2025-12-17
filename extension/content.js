/**
 * Content Script
 * Injects memory functionality into web pages
 * Detects AI assistants and provides memory context
 */

// Expose memory API to the page
window.aiMemory = {
    /**
     * Store a memory
     * @param {string} content - Memory content
     * @param {object} metadata - Optional metadata
     */
    async store(content, metadata = {}) {
        return chrome.runtime.sendMessage({
            action: 'storeMemory',
            content,
            metadata: {
                ...metadata,
                source: window.location.hostname,
                timestamp: new Date().toISOString()
            }
        });
    },

    /**
     * Fetch recent memories
     * @param {number} limit - Max memories to fetch
     */
    async fetch(limit = 10) {
        return chrome.runtime.sendMessage({
            action: 'fetchMemories',
            limit
        });
    },

    /**
     * Search memories
     * @param {string} query - Search query
     * @param {number} topK - Number of results
     */
    async search(query, topK = 5) {
        return chrome.runtime.sendMessage({
            action: 'searchMemories',
            query,
            top_k: topK
        });
    },

    /**
     * Delete a memory
     * @param {string} id - Memory ID
     */
    async delete(id) {
        return chrome.runtime.sendMessage({
            action: 'deleteMemory',
            id
        });
    }
};

// Notify that memory API is available
window.dispatchEvent(new CustomEvent('aiMemoryReady'));

console.log('🧠 AI Memory Extension loaded');
