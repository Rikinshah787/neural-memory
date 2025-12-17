/**
 * Database Adapter Interface
 * All database adapters must implement these methods
 */

export class DatabaseAdapter {
  /**
   * Create a new agent
   * @param {string} name - Agent name
   * @param {string} apiKey - Generated API key
   * @returns {Promise<{id: string, api_key: string, name: string}>}
   */
  async createAgent(name, apiKey) {
    throw new Error('Not implemented');
  }

  /**
   * Get agent by API key
   * @param {string} apiKey - API key to lookup
   * @returns {Promise<{id: string, name: string} | null>}
   */
  async getAgentByApiKey(apiKey) {
    throw new Error('Not implemented');
  }

  /**
   * Store a memory
   * @param {string} agentId - Agent UUID
   * @param {string} content - Memory content
   * @param {object} metadata - Optional metadata
   * @returns {Promise<{id: string, content: string, metadata: object}>}
   */
  async storeMemory(agentId, content, metadata = {}) {
    throw new Error('Not implemented');
  }

  /**
   * Fetch memories for an agent
   * @param {string} agentId - Agent UUID
   * @param {number} limit - Max number of memories
   * @param {number} offset - Pagination offset
   * @returns {Promise<Array<{id: string, content: string, metadata: object, created_at: string}>>}
   */
  async fetchMemories(agentId, limit = 10, offset = 0) {
    throw new Error('Not implemented');
  }

  /**
   * Search memories by content
   * @param {string} agentId - Agent UUID
   * @param {string} query - Search query
   * @param {number} topK - Number of results
   * @returns {Promise<Array<{id: string, content: string, metadata: object, score?: number}>>}
   */
  async searchMemories(agentId, query, topK = 5) {
    throw new Error('Not implemented');
  }

  /**
   * Delete a memory by ID
   * @param {string} agentId - Agent UUID
   * @param {string} memoryId - Memory UUID
   * @returns {Promise<boolean>}
   */
  async deleteMemory(agentId, memoryId) {
    throw new Error('Not implemented');
  }

  /**
   * Delete all memories for an agent
   * @param {string} agentId - Agent UUID
   * @returns {Promise<number>} - Number of deleted memories
   */
  async deleteAllMemories(agentId) {
    throw new Error('Not implemented');
  }
}
