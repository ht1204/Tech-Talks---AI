import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root (one level up from server/)
dotenv.config({ path: join(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Anthropic client
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

// Health check endpoint
app.get('/health', (req, res) => {
  const hasApiKey = !!process.env.ANTHROPIC_API_KEY;
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    apiKeyConfigured: hasApiKey
  });
});

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { 
      messages, 
      system, 
      max_tokens = 2000 
    } = req.body;
    
    // Validate request
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ 
        error: {
          message: 'Messages array is required',
          type: 'invalid_request'
        }
      });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({
        error: {
          message: 'API key not configured. Please set ANTHROPIC_API_KEY in .env file',
          type: 'configuration_error'
        }
      });
    }
    
    console.log(`📨 Chat request received: ${messages.length} messages (model: ${DEFAULT_MODEL})`);
    
    // Call Anthropic API
    const message = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens,
      thinking: { type: 'between_tools' },
      system,
      messages
    });
    
    console.log('✅ API response received successfully');
    res.json(message);
    
  } catch (error) {
    console.error('❌ Anthropic API Error:', error.message);
    
    // Handle different error types
    let statusCode = 500;
    let errorResponse = {
      message: error.message,
      type: error.type || 'api_error'
    };

    if (error.status) {
      statusCode = error.status;
    }

    // Specific error handling
    if (error.message?.includes('api_key')) {
      errorResponse.message = 'Invalid API key. Please check your ANTHROPIC_API_KEY';
      errorResponse.type = 'authentication_error';
    }

    res.status(statusCode).json({ error: errorResponse });
  }
});

// ---------------------------------------------------------------------------
// Skills endpoint: invoke a configured skill with Claude (real mode)
// ---------------------------------------------------------------------------
app.post('/api/skills/invoke', async (req, res) => {
  try {
    const { skill, input, max_tokens = 2000 } = req.body;

    if (!skill || !input) {
      return res.status(400).json({ error: { message: 'skill and input are required', type: 'invalid_request' } });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: { message: 'API key not configured', type: 'configuration_error' } });
    }

    const system = [
      'You are an AI agent that uses a Skill to complete tasks.',
      '',
      '## Active skill',
      `name: ${skill.name}`,
      `description: ${skill.description}`,
      '',
      '## Skill instructions (follow these):',
      skill.instructions || '',
      '',
      'Follow the skill instructions exactly to handle the user input below. Reference the skill by name in your response.'
    ].join('\n');

    const message = await client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens,
      thinking: { type: 'between_tools' },
      system,
      messages: [{ role: 'user', content: input }]
    });

    res.json(message);
  } catch (error) {
    console.error('❌ Skill invocation error:', error.message);
    const statusCode = error.status || 500;
    res.status(statusCode).json({
      error: {
        message: error.message,
        type: error.type || 'api_error'
      }
    });
  }
});

// ---------------------------------------------------------------------------
// MCP mock server (JSON-RPC 2.0 over HTTP transport)
// ---------------------------------------------------------------------------

const MCP_SERVER_INFO = {
  name: 'demo-mcp-server',
  version: '1.0.0'
};

// Safely evaluate a simple arithmetic expression (digits, operators, parens)
const safeCalculate = (expression) => {
  if (typeof expression !== 'string' || !/^[\d+\-*/().\s]+$/.test(expression)) {
    throw new Error('Expression contains unsupported characters');
  }
  const result = new Function(`"use strict"; return (${expression});`)();
  if (typeof result !== 'number' || !Number.isFinite(result)) {
    throw new Error('Expression did not evaluate to a finite number');
  }
  return result;
};

const MCP_TOOLS = [
  {
    name: 'echo',
    description: 'Echoes back the provided text (mock).',
    inputSchema: {
      type: 'object',
      properties: { text: { type: 'string', description: 'Text to echo' } },
      required: ['text']
    }
  },
  {
    name: 'calculator',
    description: 'Evaluates a simple arithmetic expression (mock).',
    inputSchema: {
      type: 'object',
      properties: { expression: { type: 'string', description: 'e.g. 3 * (4 + 2)' } },
      required: ['expression']
    }
  },
  {
    name: 'random_number',
    description: 'Returns a random integer within a range (mock).',
    inputSchema: {
      type: 'object',
      properties: {
        min: { type: 'number', description: 'Minimum (inclusive)' },
        max: { type: 'number', description: 'Maximum (inclusive)' }
      },
      required: ['min', 'max']
    }
  },
  {
    name: 'get_time',
    description: 'Returns the current time in a timezone (real).',
    inputSchema: {
      type: 'object',
      properties: { zone: { type: 'string', description: 'IANA timezone, e.g. UTC' } }
    }
  },
  {
    name: 'get_weather',
    description: 'Fetches current weather from Open-Meteo (real API, no key).',
    inputSchema: {
      type: 'object',
      properties: {
        latitude: { type: 'number', description: 'Latitude' },
        longitude: { type: 'number', description: 'Longitude' }
      },
      required: ['latitude', 'longitude']
    }
  }
];

const MCP_RESOURCES = [
  {
    uri: 'mcp://demo/readme',
    name: 'Demo readme',
    description: 'A mock resource containing markdown about this demo.',
    mimeType: 'text/markdown'
  },
  {
    uri: 'mcp://demo/config',
    name: 'Server config',
    description: 'A real resource exposing non-secret server state.',
    mimeType: 'application/json'
  }
];

const weatherCodeToText = (code) => {
  const map = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
    55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow', 95: 'Thunderstorm'
  };
  return map[code] || `Weather code ${code}`;
};

const handleToolCall = async (name, args) => {
  switch (name) {
    case 'echo':
      return { content: [{ type: 'text', text: String(args?.text ?? '') }], isError: false };

    case 'calculator':
      try {
        const result = safeCalculate(args?.expression);
        return { content: [{ type: 'text', text: `${args.expression} = ${result}` }], isError: false };
      } catch (err) {
        return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
      }

    case 'random_number': {
      const min = Number(args?.min);
      const max = Number(args?.max);
      if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
        return { content: [{ type: 'text', text: 'Error: min and max must be numbers with min <= max' }], isError: true };
      }
      const value = Math.floor(Math.random() * (max - min + 1)) + min;
      return { content: [{ type: 'text', text: `Random number between ${min} and ${max}: ${value}` }], isError: false };
    }

    case 'get_time': {
      const zone = args?.zone || 'UTC';
      try {
        const time = new Intl.DateTimeFormat('en-US', {
          timeZone: zone,
          dateStyle: 'full',
          timeStyle: 'long'
        }).format(new Date());
        return { content: [{ type: 'text', text: `Current time (${zone}): ${time}` }], isError: false };
      } catch {
        return { content: [{ type: 'text', text: `Error: invalid timezone "${zone}"` }], isError: true };
      }
    }

    case 'get_weather': {
      const { latitude, longitude } = args || {};
      if (typeof latitude !== 'number' || typeof longitude !== 'number') {
        return { content: [{ type: 'text', text: 'Error: latitude and longitude are required numbers' }], isError: true };
      }
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Open-Meteo responded ${response.status}`);
        const data = await response.json();
        const cw = data.current_weather;
        const text = `Current weather at (${latitude}, ${longitude}): ${cw.temperature}${cw.temperature_unit || '°C'}, ${cw.windspeed} km/h wind, ${weatherCodeToText(cw.weathercode)}.`;
        return { content: [{ type: 'text', text }], isError: false };
      } catch (err) {
        return { content: [{ type: 'text', text: `Weather lookup failed: ${err.message}` }], isError: true };
      }
    }

    default:
      return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  }
};

const readResource = (uri) => {
  if (uri === 'mcp://demo/readme') {
    const text = [
      '# Demo MCP Server',
      '',
      'This is a mock MCP resource. It demonstrates how an MCP server',
      'exposes read-only data that a host can fetch by URI.',
      '',
      'Resources are great for: config files, schemas, knowledge bases, logs...'
    ].join('\n');
    return { uri, mimeType: 'text/markdown', text };
  }

  if (uri === 'mcp://demo/config') {
    const text = JSON.stringify({
      name: MCP_SERVER_INFO.name,
      version: MCP_SERVER_INFO.version,
      port: PORT,
      node: process.version,
      platform: process.platform,
      uptimeSeconds: Math.round(process.uptime())
    }, null, 2);
    return { uri, mimeType: 'application/json', text };
  }

  throw new Error(`Resource not found: ${uri}`);
};

app.post('/api/mcp', async (req, res) => {
  const { jsonrpc, id, method, params } = req.body || {};

  if (jsonrpc !== '2.0') {
    return res.status(400).json({
      jsonrpc: '2.0',
      id: id ?? null,
      error: { code: -32600, message: 'Invalid Request: jsonrpc must be "2.0"' }
    });
  }

  try {
    let result;

    switch (method) {
      case 'initialize':
        result = {
          protocolVersion: '2024-11-05',
          capabilities: { tools: {}, resources: {} },
          serverInfo: MCP_SERVER_INFO
        };
        break;

      case 'tools/list':
        result = { tools: MCP_TOOLS };
        break;

      case 'tools/call':
        if (!params || !params.name) {
          throw Object.assign(new Error('Missing tool name'), { code: -32602 });
        }
        result = await handleToolCall(params.name, params.arguments);
        break;

      case 'resources/list':
        result = { resources: MCP_RESOURCES };
        break;

      case 'resources/read':
        if (!params || !params.uri) {
          throw Object.assign(new Error('Missing resource uri'), { code: -32602 });
        }
        result = { contents: [readResource(params.uri)] };
        break;

      default:
        return res.status(404).json({
          jsonrpc: '2.0',
          id: id ?? null,
          error: { code: -32601, message: `Method not found: ${method}` }
        });
    }

    res.json({ jsonrpc: '2.0', id: id ?? null, result });
  } catch (error) {
    res.status(500).json({
      jsonrpc: '2.0',
      id: id ?? null,
      error: { code: error.code || -32603, message: error.message }
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Dev Agent Proxy Server Started');
  console.log('================================');
  console.log(`📡 Server:      http://localhost:${PORT}`);
  console.log(`💚 Health:      http://localhost:${PORT}/health`);
  console.log(`🤖 Chat API:    http://localhost:${PORT}/api/chat`);
  console.log(`🧩 Skills API:  http://localhost:${PORT}/api/skills/invoke`);
  console.log(`🔌 MCP API:     http://localhost:${PORT}/api/mcp`);
  console.log(`🔑 API Key:     ${process.env.ANTHROPIC_API_KEY ? '✅ Configured' : '❌ Missing'}`);
  console.log('================================\n');
  
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('⚠️  WARNING: ANTHROPIC_API_KEY not found in environment');
    console.warn('⚠️  Create a .env file with: ANTHROPIC_API_KEY=your-key-here\n');
  }
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  process.exit(0);
});
