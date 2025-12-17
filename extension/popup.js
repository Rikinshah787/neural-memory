/**
 * Extension Popup Script
 * Handles UI interactions and API communication
 */

const $ = (id) => document.getElementById(id);

// Elements
const statusEl = $('status');
const apiUrlEl = $('apiUrl');
const apiKeyEl = $('apiKey');
const saveBtn = $('saveBtn');
const memoriesSection = $('memories');
const addMemorySection = $('addMemory');
const memoryListEl = $('memoryList');
const refreshBtn = $('refreshBtn');
const clearBtn = $('clearBtn');
const newMemoryEl = $('newMemory');
const addBtn = $('addBtn');

// Load saved settings
async function loadSettings() {
    const result = await chrome.storage.sync.get(['apiUrl', 'apiKey']);

    if (result.apiUrl) {
        apiUrlEl.value = result.apiUrl;
    }

    if (result.apiKey) {
        apiKeyEl.value = result.apiKey;
        await testConnection();
    }
}

// Save settings
async function saveSettings() {
    const apiUrl = apiUrlEl.value.trim() || 'http://localhost:3000';
    const apiKey = apiKeyEl.value.trim();

    if (!apiKey) {
        alert('API Key is required');
        return;
    }

    await chrome.storage.sync.set({ apiUrl, apiKey });
    await testConnection();
}

// Test connection
async function testConnection() {
    try {
        const response = await chrome.runtime.sendMessage({ action: 'testConnection' });

        if (response && response.status === 'ok') {
            setConnected(true);
            showMemorySections();
            await loadMemories();
        } else {
            setConnected(false);
        }
    } catch (error) {
        console.error('Connection test failed:', error);
        setConnected(false);
    }
}

// Update connection status
function setConnected(connected) {
    statusEl.textContent = connected ? 'Connected' : 'Disconnected';
    statusEl.classList.toggle('connected', connected);
}

// Show memory sections when connected
function showMemorySections() {
    memoriesSection.classList.remove('hidden');
    addMemorySection.classList.remove('hidden');
}

// Load memories
async function loadMemories() {
    try {
        const response = await chrome.runtime.sendMessage({
            action: 'fetchMemories',
            limit: 10
        });

        if (response.success && response.data) {
            renderMemories(response.data);
        } else {
            memoryListEl.innerHTML = '<p class="empty">No memories yet</p>';
        }
    } catch (error) {
        console.error('Failed to load memories:', error);
    }
}

// Render memories
function renderMemories(memories) {
    if (!memories.length) {
        memoryListEl.innerHTML = '<p class="empty">No memories yet</p>';
        return;
    }

    memoryListEl.innerHTML = memories.map(m => `
    <div class="memory-item" data-id="${m.id}">
      <div class="content">${escapeHtml(m.content.substring(0, 100))}${m.content.length > 100 ? '...' : ''}</div>
      <div class="meta">${new Date(m.created_at).toLocaleString()}</div>
    </div>
  `).join('');
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Add memory
async function addMemory() {
    const content = newMemoryEl.value.trim();

    if (!content) {
        alert('Please enter a memory');
        return;
    }

    try {
        const response = await chrome.runtime.sendMessage({
            action: 'storeMemory',
            content,
            metadata: { source: 'extension' }
        });

        if (response.success) {
            newMemoryEl.value = '';
            await loadMemories();
        } else {
            alert('Failed to store memory: ' + (response.error || 'Unknown error'));
        }
    } catch (error) {
        alert('Failed to store memory: ' + error.message);
    }
}

// Clear all memories
async function clearMemories() {
    if (!confirm('Are you sure you want to delete all memories?')) {
        return;
    }

    try {
        const response = await chrome.runtime.sendMessage({ action: 'clearMemories' });

        if (response.success) {
            await loadMemories();
        } else {
            alert('Failed to clear memories: ' + (response.error || 'Unknown error'));
        }
    } catch (error) {
        alert('Failed to clear memories: ' + error.message);
    }
}

// Event listeners
saveBtn.addEventListener('click', saveSettings);
refreshBtn.addEventListener('click', loadMemories);
clearBtn.addEventListener('click', clearMemories);
addBtn.addEventListener('click', addMemory);

// Initialize
loadSettings();
