/**
 * MCP Constants
 * Educational content about the Model Context Protocol (MCP).
 */

export const MCP_INTRO = [
  {
    icon: '🔌',
    title: 'What is MCP?',
    text: 'MCP (Model Context Protocol) is an open standard that lets AI applications connect to external tools, data and services through a single, consistent interface — like a "USB-C port" for AI.'
  },
  {
    icon: '🔀',
    title: 'How it works',
    text: 'An MCP Host runs an AI app. It connects to MCP Servers through a Client. Servers expose capabilities (tools, resources, prompts). The host discovers and calls them over JSON-RPC 2.0.'
  },
  {
    icon: '🛰️',
    title: 'Why it matters',
    text: 'Instead of building a custom integration for every service, you implement one MCP server per service. Any MCP-compatible host can then use it — no glue code per connection.'
  }
];

export const MCP_COMPONENTS = [
  { icon: '🖥️', name: 'Host', text: 'The AI application (e.g. Claude Desktop, or this demo) that wants to use external capabilities.' },
  { icon: '🧭', name: 'Client', text: 'Lives inside the host. Maintains the 1:1 connection with a server and speaks JSON-RPC.' },
  { icon: '🛠️', name: 'Server', text: 'Exposes capabilities: Tools, Resources and Prompts. Lightweight programs you write once.' },
  { icon: '🔧', name: 'Tools', text: 'Actions the model can call (with arguments) to do work, e.g. get_time(zone).' },
  { icon: '📄', name: 'Resources', text: 'Read-only data the model can fetch by URI, e.g. a config file or database schema.' },
  { icon: '💬', name: 'Prompts', text: 'Reusable prompt templates the user can trigger (optional in this demo).' },
  { icon: '📡', name: 'Transport', text: 'How messages travel: stdio (local) or HTTP/SSE (remote). This demo uses HTTP.' }
];

export const MCP_METHODS = [
  { method: 'initialize', purpose: 'Handshake: exchange protocol version and capabilities.', direction: 'Host → Server' },
  { method: 'tools/list', purpose: 'Discover what tools the server offers (name + JSON schema).', direction: 'Host → Server' },
  { method: 'tools/call', purpose: 'Invoke a tool with arguments; returns a result/error.', direction: 'Host → Server' },
  { method: 'resources/list', purpose: 'Discover readable resources by URI.', direction: 'Host → Server' },
  { method: 'resources/read', purpose: 'Fetch the content of a resource by URI.', direction: 'Host → Server' }
];

export const MCP_REQUEST_TEMPLATE = {
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/list',
  params: {}
};

export const MCP_RESPONSE_TEMPLATE = {
  jsonrpc: '2.0',
  id: 1,
  result: {
    tools: [
      { name: 'get_time', description: 'Get the current server time' }
    ]
  }
};
