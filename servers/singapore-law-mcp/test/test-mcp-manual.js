import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const serverPath = path.join(__dirname, "mock-server.js");
  const server = spawn("node", [serverPath]);

  let buffer = "";

  server.stdout.on("data", (data) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const message = JSON.parse(line);
        if (message.id === 1) {
          // Initialize done, send resource request
          const request = {
            jsonrpc: "2.0",
            id: 2,
            method: "resources/read",
            params: {
              uri: "sso://laws/2025"
            }
          };
          server.stdin.write(JSON.stringify(request) + "\n");
        } else if (message.id === 2) {
          handleResponse(message.result);
          server.kill();
        }
      } catch (e) {
        console.error("Parse error:", e, "Line:", line);
      }
    }
  });

  server.stderr.on("data", (data) => {
    console.error(`Server Log: ${data}`);
  });

  // Step 1: Initialize
  const initRequest = {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test-manual", version: "1.0.0" }
    }
  };

  server.stdin.write(JSON.stringify(initRequest) + "\n");
}

function handleResponse(result) {
  if (result.contents && result.contents[0]) {
    const laws = JSON.parse(result.contents[0].text);
    console.log(`\nSuccessfully retrieved ${laws.length} laws for 2025.`);
    
    const sample = laws.slice(0, 10);
    console.log("\nSample of 10 Documents:");
    console.table(sample.map((l) => ({
      ID: l.id,
      Title: l.title.length > 50 ? l.title.substring(0, 47) + "..." : l.title,
      Date: l.publishDate
    })));
  } else {
    console.log("No contents in response:", JSON.stringify(result));
  }
}

main().catch(console.error);
