/**
 * MCP-Server-demo — entry point
 *
 * Bootstraps the MCP server and attaches it to the stdio transport.
 * stdio is what local AI agents (Claude Code, opencode, ...) use to talk to MCP servers.
 *
 * IMPORTANT: never write to stdout here — stdout is reserved for JSON-RPC
 * protocol messages. Use console.error for logging instead.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools, registerResources } from "./tools.js";

const server = new McpServer({
  name: "mcp-server-demo",
  version: "1.0.0",
  description: "Demo MCP server with mock and real tools for AI agents",
});

registerTools(server);
registerResources(server);

const transport = new StdioServerTransport();

await server.connect(transport);

console.error("MCP-Server-demo is running over stdio");
