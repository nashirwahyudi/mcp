# Singapore Statutes Online (SSO) MCP Server

A Model Context Protocol (MCP) server that provides programmatic access to legal law documents from the [Singapore Statutes Online](https://sso.agc.gov.sg/) (SSO) website.

## Features

- **Resource Access**: List laws by year, get specific law metadata, and retrieve PDF content.
- **Automated Tools**: Download law PDFs directly to your local system.
- **TypeScript Implementation**: Built with the official MCP SDK for robustness and type safety.

## Requirements

- **Node.js**: v18.0.0 or higher (Required for MCP SDK and modern fetch support).
- **npm**: v8.0.0 or higher.

## Installation

1. Navigate to the server directory:
   ```bash
   cd sso-mcp-server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the project:
   ```bash
   npm run build
   ```

## Usage

### Connecting to an MCP Client
To use this server with an MCP-enabled client (like Claude Desktop), add the following to your configuration:

```json
{
  "mcpServers": {
    "sso-server": {
      "command": "node",
      "args": ["/absolute/path/to/sso-mcp-server/build/index.js"]
    }
  }
}
```

### Available Resources

| URI Pattern | Description |
| :--- | :--- |
| `sso://years` | Lists available years for browsing Acts Supplements. |
| `sso://laws/{year}` | Lists all laws published in a specific year (e.g., `sso://laws/2025`). |
| `sso://law/{id}` | Gets detailed metadata for a law (e.g., `sso://law/15-2025_20250415`). |
| `sso://law/{id}/pdf` | Returns the raw PDF content encoded as base64. |

### Available Tools

#### `download_law_pdf`
Downloads a law PDF to a local `downloads/` folder.
- **Arguments**:
  - `pdfUrl` (string): The full URL of the PDF on the SSO website.
  - `fileName` (string): The desired filename (e.g., `Act_15_2025.pdf`).

## Development

- **Run in dev mode**: `npm run dev`
- **Rebuild**: `npm run build`
- **Test manually**: `node test-mcp-manual.js` (Requires a running build)

## Project Structure

- `index.ts`: The main server logic and MCP handler definitions.
- `test-mcp-manual.js`: A script to verify server connectivity without a full MCP client.
- `build/`: The compiled JavaScript files ready for production use.

## Technical Notes
- The server uses a custom User-Agent to ensure reliable access to SSO public resources.
- Responses are cached in-memory during a single session to reduce external requests.
- All law IDs follow the format `[ActNo]-[Year]_[PublishDate]` (e.g., `15-2025_20250415`).

## License
ISC
