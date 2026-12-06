/**
 * MCP Service
 * A minimal MCP client over HTTP transport.
 * Sends JSON-RPC 2.0 requests to the backend's mock MCP server (/api/mcp).
 */

const MCP_ENDPOINT = import.meta.env.VITE_MCP_URL || 'http://localhost:3001/api/mcp';

let requestId = 0;

/**
 * Sends a JSON-RPC request and returns the result (or throws on error).
 * @param {string} method - MCP method (initialize, tools/list, tools/call, ...)
 * @param {object} params - Method parameters
 * @returns {Promise<any>} The JSON-RPC `result`
 */
export const mcpRequest = async (method, params = {}) => {
  const payload = {
    jsonrpc: '2.0',
    id: ++requestId,
    method,
    params
  };

  const response = await fetch(MCP_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json();

  if (data.error) {
    throw new Error(`${data.error.message || 'MCP error'} (code ${data.error.code ?? 'n/a'})`);
  }

  return data.result;
};

export const mcpInitialize = () => mcpRequest('initialize');
export const mcpListTools = () => mcpRequest('tools/list');
export const mcpCallTool = (name, args) => mcpRequest('tools/call', { name, arguments: args });
export const mcpListResources = () => mcpRequest('resources/list');
export const mcpReadResource = (uri) => mcpRequest('resources/read', { uri });
