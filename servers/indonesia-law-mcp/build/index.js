import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, ReadResourceRequestSchema, ListResourceTemplatesRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { JdihnScraper } from "./scraper.js";
const scraper = new JdihnScraper();
const server = new Server({
    name: "indonesia-law-mcp-server",
    version: "1.0.0",
}, {
    capabilities: {
        resources: {},
        tools: {},
    },
});
/**
 * Handler for listing resource templates.
 */
server.setRequestHandler(ListResourceTemplatesRequestSchema, async () => {
    return {
        resourceTemplates: [
            {
                uriTemplate: "indonesia-law://search/{keyword}",
                name: "Search Indonesian laws",
                description: "List of Indonesian law documents matching a keyword",
                parameters: {
                    keyword: {
                        description: "Keyword to search (e.g. perdagangan)",
                        type: "string",
                    },
                },
            },
            {
                uriTemplate: "indonesia-law://law/{id}",
                name: "Indonesian law detail",
                description: "Detail of a specific Indonesian law document or policy",
                parameters: {
                    id: {
                        description: "The unique ID of the document from JDIHN",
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
    console.error(`[Server] Reading resource: ${uri}`);
    const searchMatch = uri.match(/^indonesia-law:\/\/search\/(.+)$/);
    if (searchMatch) {
        const keyword = decodeURIComponent(searchMatch[1]);
        const laws = await scraper.searchLaws(keyword);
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
    const detailMatch = uri.match(/^indonesia-law:\/\/law\/(.+)$/);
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
                name: "search_laws",
                description: "Search Indonesian law documents by keyword on JDIHN",
                inputSchema: {
                    type: "object",
                    properties: {
                        keyword: {
                            type: "string",
                            description: "Search keyword (e.g. perdagangan, digital, ikn)",
                        },
                    },
                    required: ["keyword"],
                },
            },
            {
                name: "get_law_detail",
                description: "Get detail of an Indonesian law document including PDF and source links",
                inputSchema: {
                    type: "object",
                    properties: {
                        id: {
                            type: "string",
                            description: "The unique ID of the document from JDIHN",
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
        case "search_laws": {
            const keyword = String(args?.keyword);
            const laws = await scraper.searchLaws(keyword);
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
    console.error("Indonesia Law MCP Server (JDIHN) running on stdio");
}
run().catch((error) => {
    console.error("Fatal error in main():", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map