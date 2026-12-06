import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["dist/index.js"],
  cwd: process.cwd(),
});

const client = new Client({ name: "smoke-test", version: "0.0.0" });
await client.connect(transport);

const init = client.getServerVersion();
console.log("initialize:", JSON.stringify(init));

const tools = await client.listTools();
console.log("tools:", tools.tools.map((t) => t.name).join(", "));

const resources = await client.listResources();
console.log("resources:", resources.resources.map((r) => r.uri).join(", "));

async function call(name, args) {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content.map((c) => c.text ?? JSON.stringify(c)).join(" | ");
  console.log(`${name}(${JSON.stringify(args)}) => ${text}`);
}

await call("echo", { text: "hello mcp" });
await call("calculator", { expression: "3 * (4 + 2)" });
await call("random_number", { min: 1, max: 10 });
await call("get_time", { zone: "UTC" });
await call("get_weather", { latitude: 40.4168, longitude: -3.7038 });
await call("translate", { text: "Hello world", source_language: "en", target_language: "es" });
await call("translate", {
  text: "Hello everyone, this is an mcp server demo",
  source_language: "en",
  target_language: "ru",
});

for (const uri of ["demo://readme", "demo://status"]) {
  const res = await client.readResource({ uri });
  console.log(`read ${uri}:`);
  for (const c of res.contents) {
    console.log(`  [${c.mimeType ?? "?"}] ${c.text.slice(0, 120)}...`);
  }
}

await client.close();
console.log("SMOKE TEST OK");
