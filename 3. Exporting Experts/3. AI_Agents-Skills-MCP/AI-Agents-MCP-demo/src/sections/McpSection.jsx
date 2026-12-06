/**
 * McpSection Component
 * Educational + interactive section about the Model Context Protocol:
 *  - Learn: what MCP is, its components, and the JSON-RPC methods
 *  - Playground: connect to a mock MCP server, list tools/resources,
 *    call tools and read resources, with raw JSON-RPC logs.
 */

import { useState } from 'react';
import {
  MCP_INTRO,
  MCP_COMPONENTS,
  MCP_METHODS,
  MCP_REQUEST_TEMPLATE,
  MCP_RESPONSE_TEMPLATE
} from '../constants/mcpConstants';
import {
  mcpInitialize,
  mcpListTools,
  mcpCallTool,
  mcpListResources,
  mcpReadResource
} from '../services/mcpService';

const SUBTABS = [
  { id: 'learn', icon: '📚', label: 'Learn' },
  { id: 'playground', icon: '🧪', label: 'Playground' }
];

const panelStyle = {
  background: '#1e293b',
  border: '1px solid #334155',
  borderRadius: '8px',
  padding: '16px'
};

const labelStyle = {
  fontSize: '12px',
  color: '#94a3b8',
  fontWeight: '600',
  marginBottom: '6px',
  display: 'block'
};

const monoStyle = {
  background: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '8px',
  padding: '12px',
  fontSize: '12px',
  color: '#94a3b8',
  fontFamily: 'Consolas,monospace',
  whiteSpace: 'pre-wrap',
  overflowX: 'auto'
};

const EXAMPLE_ARGS = {
  echo: { text: 'Hello MCP!' },
  calculator: { expression: '3 * (4 + 2)' },
  random_number: { min: 1, max: 100 },
  get_time: { zone: 'UTC' },
  get_weather: { latitude: 40.4168, longitude: -3.7038 }
};

const LearnTab = () => {
  return (
    <div>
      <div style={{ display: 'grid', gap: '12px', marginBottom: '24px' }}>
        {MCP_INTRO.map((item) => (
          <div key={item.title} style={panelStyle}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '28px' }}>{item.icon}</span>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '16px', color: '#34d399' }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', lineHeight: '1.6' }}>
                  {item.text}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ color: '#5eead4', margin: '0 0 12px', fontSize: '16px' }}>
        🏗️ Architecture: the components
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: '12px', marginBottom: '24px' }}>
        {MCP_COMPONENTS.map((c) => (
          <div key={c.name} style={panelStyle}>
            <div style={{ fontSize: '20px' }}>{c.icon}</div>
            <div style={{ color: '#34d399', fontWeight: '600', fontSize: '14px', margin: '6px 0' }}>
              {c.name}
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: '#cbd5e1', lineHeight: '1.5' }}>
              {c.text}
            </p>
          </div>
        ))}
      </div>

      <h3 style={{ color: '#5eead4', margin: '0 0 12px', fontSize: '16px' }}>
        📡 The protocol: JSON-RPC 2.0 methods
      </h3>
      <div style={{ display: 'grid', gap: '8px', marginBottom: '24px' }}>
        {MCP_METHODS.map((m) => (
          <div key={m.method} style={{ ...panelStyle, padding: '12px 16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <code style={{ color: '#10b981', fontSize: '13px', minWidth: '130px' }}>{m.method}</code>
            <span style={{ flex: 1, fontSize: '13px', color: '#cbd5e1' }}>{m.purpose}</span>
            <span style={{ fontSize: '11px', color: '#64748b', whiteSpace: 'nowrap' }}>{m.direction}</span>
          </div>
        ))}
      </div>

      <h3 style={{ color: '#5eead4', margin: '0 0 12px', fontSize: '16px' }}>
        📨 Request / Response shape
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        <div>
          <label style={labelStyle}>Request</label>
          <pre style={monoStyle}>{JSON.stringify(MCP_REQUEST_TEMPLATE, null, 2)}</pre>
        </div>
        <div>
          <label style={labelStyle}>Response</label>
          <pre style={monoStyle}>{JSON.stringify(MCP_RESPONSE_TEMPLATE, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
};

const PlaygroundTab = () => {
  const [connected, setConnected] = useState(false);
  const [serverInfo, setServerInfo] = useState(null);
  const [tools, setTools] = useState([]);
  const [resources, setResources] = useState([]);
  const [selectedTool, setSelectedTool] = useState(null);
  const [argsText, setArgsText] = useState('{}');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);
  const [error, setError] = useState('');

  const addLog = (type, data) => {
    setLog((prev) => [...prev, { type, data, ts: new Date().toLocaleTimeString() }]);
  };

  const connect = async () => {
    setBusy(true);
    setError('');
    try {
      const init = await mcpInitialize();
      setServerInfo(init);
      addLog('request', { method: 'initialize' });
      addLog('response', init);

      const toolList = await mcpListTools();
      setTools(toolList.tools || []);
      addLog('request', { method: 'tools/list' });
      addLog('response', toolList);

      const resourceList = await mcpListResources();
      setResources(resourceList.resources || []);
      addLog('request', { method: 'resources/list' });
      addLog('response', resourceList);

      setConnected(true);
    } catch (err) {
      setError(err.message || 'Failed to connect. Is the backend running?');
    } finally {
      setBusy(false);
    }
  };

  const selectTool = (tool) => {
    setSelectedTool(tool);
    setArgsText(JSON.stringify(EXAMPLE_ARGS[tool.name] || {}, null, 2));
  };

  const callTool = async () => {
    if (!selectedTool || busy) return;
    setBusy(true);
    setError('');
    try {
      let args;
      try {
        args = JSON.parse(argsText);
      } catch {
        setError('Invalid JSON arguments. Please check your input.');
        setBusy(false);
        return;
      }

      const result = await mcpCallTool(selectedTool.name, args);
      addLog('request', { method: 'tools/call', name: selectedTool.name, arguments: args });
      addLog('response', result);
    } catch (err) {
      setError(err.message || 'Tool call failed');
    } finally {
      setBusy(false);
    }
  };

  const readResource = async (uri) => {
    setBusy(true);
    setError('');
    try {
      const result = await mcpReadResource(uri);
      addLog('request', { method: 'resources/read', uri });
      addLog('response', result);
    } catch (err) {
      setError(err.message || 'Resource read failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {!connected && (
        <div style={{ ...panelStyle, textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔌</div>
          <p style={{ color: '#cbd5e1', fontSize: '14px', marginBottom: '20px' }}>
            Connect to the demo MCP server to discover its tools and resources.
          </p>
          <button
            onClick={connect}
            disabled={busy}
            style={{
              padding: '12px 32px',
              background: '#059669',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '600',
              cursor: 'pointer',
              opacity: busy ? 0.5 : 1
            }}
          >
            {busy ? '⏳ Connecting...' : 'Connect (initialize)'}
          </button>
          {error && <p style={{ color: '#f87171', fontSize: '13px', marginTop: '12px' }}>{error}</p>}
        </div>
      )}

      {connected && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: '16px' }}>
            <div style={panelStyle}>
              <div style={{ fontSize: '13px', color: '#34d399', fontWeight: '600', marginBottom: '6px' }}>
                🖥️ Connected server
              </div>
              <pre style={{ ...monoStyle, margin: 0 }}>
                {JSON.stringify(serverInfo, null, 2)}
              </pre>
            </div>

            <div style={panelStyle}>
              <div style={{ fontSize: '13px', color: '#34d399', fontWeight: '600', marginBottom: '8px' }}>
                🔧 Tools ({tools.length})
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                {tools.map((tool) => (
                  <button
                    key={tool.name}
                    onClick={() => selectTool(tool)}
                    style={{
                      textAlign: 'left',
                      padding: '10px 12px',
                      background: selectedTool?.name === tool.name ? '#0f172a' : '#1e293b',
                      border: '1px solid ' + (selectedTool?.name === tool.name ? '#10b981' : '#334155'),
                      borderRadius: '8px',
                      cursor: 'pointer',
                      color: '#e2e8f0'
                    }}
                  >
                    <div style={{ fontFamily: 'Consolas,monospace', fontSize: '13px', color: '#10b981' }}>
                      {tool.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                      {tool.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div style={panelStyle}>
              <div style={{ fontSize: '13px', color: '#34d399', fontWeight: '600', marginBottom: '8px' }}>
                📄 Resources ({resources.length})
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                {resources.map((res) => (
                  <div key={res.uri} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontFamily: 'Consolas,monospace', fontSize: '12px', color: '#5eead4', wordBreak: 'break-all' }}>
                        {res.uri}
                      </div>
                      <div style={{ fontSize: '12px', color: '#94a3b8' }}>{res.description}</div>
                    </div>
                    <button
                      onClick={() => readResource(res.uri)}
                      disabled={busy}
                      style={{
                        padding: '6px 12px',
                        background: '#1e293b',
                        border: '1px solid #334155',
                        borderRadius: '6px',
                        color: '#34d399',
                        cursor: 'pointer',
                        fontSize: '12px',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      Read
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
            {selectedTool && (
              <div style={panelStyle}>
                <div style={{ fontSize: '13px', color: '#34d399', fontWeight: '600', marginBottom: '8px' }}>
                  Call tool: {selectedTool.name}
                </div>
                <label style={labelStyle}>Input schema</label>
                <pre style={monoStyle}>{JSON.stringify(selectedTool.inputSchema || {}, null, 2)}</pre>
                <label style={labelStyle}>Arguments (JSON)</label>
                <textarea
                  style={{ ...monoStyle, width: '100%', minHeight: '80px', color: '#e2e8f0' }}
                  value={argsText}
                  onChange={(e) => setArgsText(e.target.value)}
                />
                <button
                  onClick={callTool}
                  disabled={busy}
                  style={{
                    marginTop: '10px',
                    padding: '10px 20px',
                    background: '#059669',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    opacity: busy ? 0.5 : 1
                  }}
                >
                  {busy ? '⏳ Calling...' : 'Call tool'}
                </button>
                {error && <p style={{ color: '#f87171', fontSize: '13px', margin: '8px 0 0' }}>{error}</p>}
              </div>
            )}

            <div style={panelStyle}>
              <div style={{ fontSize: '13px', color: '#34d399', fontWeight: '600', marginBottom: '8px' }}>
                📨 JSON-RPC log
              </div>
              <div style={{ ...monoStyle, maxHeight: '360px', overflowY: 'auto' }}>
                {log.length === 0 ? (
                  <span style={{ color: '#64748b' }}>No messages yet.</span>
                ) : (
                  log.map((entry, i) => (
                    <div key={i} style={{ marginBottom: '8px' }}>
                      <div style={{ color: '#5eead4', fontSize: '11px' }}>
                        [{entry.ts}] {entry.type === 'request' ? '→ request' : '← response'}
                      </div>
                      <div style={{ color: '#94a3b8' }}>
                        {JSON.stringify(entry.data, null, 2)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const McpSection = () => {
  const [subTab, setSubTab] = useState('learn');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <div style={{
        background: 'linear-gradient(to right,#0891b2,#0d9488,#059669)',
        padding: '16px'
      }}>
        <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>
          🔌 Model Context Protocol (MCP)
        </h2>
        <p style={{ margin: '4px 0 0', fontSize: '13px', opacity: 0.9 }}>
          Learn how MCP works and interact with a demo MCP server over JSON-RPC.
        </p>
      </div>

      <div style={{
        display: 'flex',
        gap: '4px',
        padding: '8px 16px',
        background: '#1e293b',
        borderBottom: '1px solid #334155'
      }}>
        {SUBTABS.map((tab) => {
          const isActive = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                background: isActive ? '#0f172a' : 'none',
                border: '1px solid ' + (isActive ? '#10b981' : 'transparent'),
                borderRadius: '8px',
                color: isActive ? '#34d399' : '#94a3b8',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              <span>{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
          {subTab === 'learn' && <LearnTab />}
          {subTab === 'playground' && <PlaygroundTab />}
        </div>
      </div>
    </div>
  );
};

export default McpSection;
