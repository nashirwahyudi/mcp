import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { ReadResourceRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import path from "path";
import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
async function main() {
    const transport = new StdioClientTransport({
        command: "node",
        args: [path.join(__dirname, "build/index.js")],
    });
    const client = new Client({ name: "test-client", version: "1.0.0" }, { capabilities: {} });
    await client.connect(transport);
    console.log("Connected to SSO MCP Server");
    // Fetch laws for 2025
    const response = await client.request({
        method: "resources/read",
        params: { uri: "sso://laws/2025" },
    }, ReadResourceRequestSchema);
    if (response && response.contents && response.contents[0]) {
        const laws = JSON.parse(response.contents[0].text);
        console.log(`Retrieved ${laws.length} laws for 2025.`);
        // Take sample of 10
        const sample = laws.slice(0, 10);
        console.log("\nSample of 10 Documents:");
        console.table(sample.map((l) => ({
            ID: l.id,
            Title: l.title.length > 50 ? l.title.substring(0, 47) + "..." : l.title,
            Date: l.publishDate
        })));
    }
    await transport.close();
}
main().catch(console.error);
//# sourceMappingURL=test-mcp.js.map