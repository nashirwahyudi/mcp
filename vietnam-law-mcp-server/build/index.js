import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, ListResourcesRequestSchema, ReadResourceRequestSchema, ListResourceTemplatesRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { VietnamLawScraper } from "./scraper.js";
const scraper = new VietnamLawScraper();
const server = new Server({
    name: "vietnam-law-mcp-server",
    version: "1.0.0",
}, {
    capabilities: {
        resources: {},
        tools: {},
    },
});
/**
 * Handler for listing resources.
 */
server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
        resources: [
            {
                uri: "vietnam-law://laws/recent",
                name: "Recently issued law documents",
                mimeType: "application/json",
                description: "A list of the most recently issued law documents from Vietnam portal",
            },
        ],
    };
});
/**
 * Handler for resource templates.
 */
server.setRequestHandler(ListResourceTemplatesRequestSchema, async () => {
    return {
        resourceTemplates: [
            {
                uriTemplate: "vietnam-law://laws/year/{year}",
                name: "Law documents by year",
                description: "List of law documents or policies issued in a specific year",
                parameters: {
                    year: {
                        description: "Year of issuance (e.g. 2024)",
                        type: "string",
                    },
                },
            },
            {
                uriTemplate: "vietnam-law://law/{id}",
                name: "Law document detail",
                description: "Detail of a specific law document or policy",
                parameters: {
                    id: {
                        description: "The unique ItemID of the document",
                        type: "string",
                    },
                },
            },
        ],
    };
});
/**
 * Handler for reading resources.
 */
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    const uri = request.params.uri;
    if (uri === "vietnam-law://laws/recent") {
        const laws = await scraper.listLawsByYear(new Date().getFullYear().toString());
        return {
            contents: [
                {
                    uri,
                    mimeType: "application/json",
                    text: JSON.stringify(laws, null, 2),
                },
            ],
        };
    }
    const yearMatch = uri.match(/^vietnam-law:\/\/laws\/year\/(\d{4})$/);
    if (yearMatch) {
        const year = yearMatch[1];
        const laws = await scraper.listLawsByYear(year);
        return {
            contents: [
                {
                    uri,
                    mimeType: "application/json",
                    text: JSON.stringify(laws, null, 2),
                },
            ],
        };
    }
    const detailMatch = uri.match(/^vietnam-law:\/\/law\/(.+)$/);
    if (detailMatch) {
        const id = detailMatch[1];
        const detail = await scraper.getLawDetail(id);
        return {
            contents: [
                {
                    uri,
                    mimeType: "application/json",
                    text: JSON.stringify(detail, null, 2),
                },
            ],
        };
    }
    throw new Error(`Resource not found: ${uri}`);
});
/**
 * Handler for listing tools.
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "list_laws_by_year",
                description: "List Vietnamese law documents by year",
                inputSchema: {
                    type: "object",
                    properties: {
                        year: {
                            type: "string",
                            description: "Year (e.g. 2024)",
                        },
                    },
                    required: ["year"],
                },
            },
            {
                name: "get_law_detail",
                description: "Get detail of a Vietnamese law document including original file links",
                inputSchema: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            description: "The unique ItemID of the document",
                        },
                    },
                    required: ["id"],
                },
            },
        ],
    };
});
/**
 * Handler for calling tools.
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    switch (name) {
        case "list_laws_by_year": {
            const year = String(args?.year);
            const laws = await scraper.listLawsByYear(year);
            return {
                content: [{ type: "text", text: JSON.stringify(laws, null, 2) }],
            };
        }
        case "get_law_detail": {
            const id = String(args?.id);
            const detail = await scraper.getLawDetail(id);
            return {
                content: [{ type: "text", text: JSON.stringify(detail, null, 2) }],
            };
        }
        default:
            throw new Error(`Unknown tool: ${name}`);
    }
});
/**
 * Start the server.
 */
async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Vietnam Law MCP Server running on stdio");
}
run().catch((error) => {
    console.error("Fatal error in main():", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map