/**
 * Background Service Worker
 * Handles API communication and memory management
 */

const DEFAULT_API_URL = 'http://localhost:3000';

// Get settings from storage
async function getSettings() {
    const result = await chrome.storage.sync.get(['apiUrl', 'apiKey']);
    return {
        apiUrl: result.apiUrl || DEFAULT_API_URL,
        apiKey: result.apiKey || ''
    };
}

// Make API request
async function apiRequest(endpoint, method = 'GET', body = null) {
    const { apiUrl, apiKey } = await getSettings();

    if (!apiKey) {
        throw new Error('API key not configured');
    }

    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${apiUrl}${endpoint}`, options);
    return response.json();
}

// Memory operations
const memoryAPI = {
    async store(content, metadata = {}) {
        return apiRequest('/memory/store', 'POST', { content, metadata });
    },

    async fetch(limit = 10, offset = 0) {
        return apiRequest(`/memory/fetch?limit=${limit}&offset=${offset}`);
    },

    async search(query, top_k = 5) {
        return apiRequest('/memory/search', 'POST', { query, top_k });
    },

    async delete(id) {
        return apiRequest(`/memory/delete/${id}`, 'DELETE');
    },

    async clear() {
        return apiRequest('/memory/clear', 'DELETE');
    }
};

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    const handleRequest = async () => {
        try {
            switch (request.action) {
                case 'storeMemory':
                    return await memoryAPI.store(request.content, request.metadata);

                case 'fetchMemories':
                    return await memoryAPI.fetch(request.limit, request.offset);

                case 'searchMemories':
                    return await memoryAPI.search(request.query, request.top_k);

                case 'deleteMemory':
                    return await memoryAPI.delete(request.id);

                case 'clearMemories':
                    return await memoryAPI.clear();

                case 'getSettings':
                    return await getSettings();

                case 'testConnection':
                    const settings = await getSettings();
                    const response = await fetch(`${settings.apiUrl}/health`);
                    return response.json();

                default:
                    throw new Error(`Unknown action: ${request.action}`);
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    };

    handleRequest().then(sendResponse);
    return true; // Keep channel open for async response
});

// Extension installed/updated
chrome.runtime.onInstalled.addListener(() => {
    console.log('AI Memory Extension installed');
});
