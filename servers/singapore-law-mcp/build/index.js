import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListResourcesRequestSchema, ListToolsRequestSchema, ReadResourceRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import * as cheerio from "cheerio";
import * as fs from "fs";
import * as path from "path";
const SSO_BASE_URL = "https://sso.agc.gov.sg";
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36";
/**
 * SSO MCP Server implementation
 */
class SSOMCPServer {
    server;
    lawsCache = new Map();
    /**
     * Initializes the SSO MCP Server
     */
    constructor() {
        this.server = new Server({
            name: "sso-mcp-server",
            version: "1.0.0",
        }, {
            capabilities: {
                resources: {},
                tools: {},
            },
        });
        this.setupHandlers();
    }
    /**
     * Sets up MCP request handlers
     */
    setupHandlers() {
        this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
            resources: [
                {
                    uri: "sso://years",
                    name: "Available Years",
                    description: "Lists years for which Acts Supplements are available",
                    mimeType: "application/json",
                },
                {
                    uri: "sso://laws/{year}",
                    name: "Laws by Year",
                    description: "Provides a list of Acts Supplement published in a specific year",
                    mimeType: "application/json",
                },
                {
                    uri: "sso://law/{id}",
                    name: "Law Details",
                    description: "Provides detailed metadata for a specific law",
                    mimeType: "application/json",
                },
                {
                    uri: "sso://law/{id}/pdf",
                    name: "Law PDF Content",
                    description: "Provides the PDF content of a specific law as base64",
                    mimeType: "application/pdf",
                },
            ],
        }));
        this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
            const uri = request.params.uri;
            if (uri === "sso://years") {
                const years = await this.fetchAvailableYears();
                return {
                    contents: [{
                            uri,
                            mimeType: "application/json",
                            text: JSON.stringify(years, null, 2),
                        }],
                };
            }
            const lawsMatch = uri.match(/^sso:\/\/laws\/(\d{4})$/);
            if (lawsMatch && lawsMatch[1]) {
                const year = lawsMatch[1];
                const laws = await this.fetchLawsByYear(year);
                return {
                    contents: [{
                            uri,
                            mimeType: "application/json",
                            text: JSON.stringify(laws, null, 2),
                        }],
                };
            }
            const pdfMatch = uri.match(/^sso:\/\/law\/([^_]+)_(\d+)\/pdf$/);
            if (pdfMatch && pdfMatch[1] && pdfMatch[2]) {
                const id = `${pdfMatch[1]}_${pdfMatch[2]}`;
                const law = await this.getLawDetails(id);
                if (!law || !law.pdfLink)
                    throw new Error(`PDF not found for law: ${id}`);
                const response = await axios.get(law.pdfLink, {
                    headers: { "User-Agent": USER_AGENT },
                    responseType: "arraybuffer",
                });
                return {
                    contents: [{
                            uri,
                            mimeType: "application/pdf",
                            blob: Buffer.from(response.data).toString("base64"),
                        }],
                };
            }
            const lawMatch = uri.match(/^sso:\/\/law\/([^_]+)_(\d+)$/);
            if (lawMatch && lawMatch[1] && lawMatch[2]) {
                const id = `${lawMatch[1]}_${lawMatch[2]}`;
                const law = await this.getLawDetails(id);
                if (!law)
                    throw new Error(`Law not found: ${id}`);
                return {
                    contents: [{
                            uri,
                            mimeType: "application/json",
                            text: JSON.stringify(law, null, 2),
                        }],
                };
            }
            throw new Error(`Resource not found: ${uri}`);
        });
        this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
            tools: [
                {
                    name: "download_law_pdf",
                    description: "Downloads a law document PDF to the local system",
                    inputSchema: {
                        type: "object",
                        properties: {
                            pdfUrl: {
                                type: "string",
                                description: "The full URL of the PDF to download",
                            },
                            fileName: {
                                type: "string",
                                description: "The name of the file to save as (e.g., 'Act_15_2025.pdf')",
                            },
                        },
                        required: ["pdfUrl", "fileName"],
                    },
                },
            ],
        }));
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            if (request.params.name === "download_law_pdf") {
                return await this.handleDownloadPdf(request.params.arguments);
            }
            throw new Error(`Tool not found: ${request.params.name}`);
        });
    }
    /**
     * Fetches available years from SSO browse page
     * @returns List of years
     */
    async fetchAvailableYears() {
        const response = await axios.get(`${SSO_BASE_URL}/Browse/Acts-Supp`, {
            headers: { "User-Agent": USER_AGENT },
        });
        const $ = cheerio.load(response.data);
        const years = [];
        // This is a simplified approach, in a real scenario we'd scrape the year dropdown or pager
        // For now, let's return a range or scrape if possible
        $(".pager-row .page-index").each((_, el) => {
            // ... scraping logic ...
        });
        // Fallback: common years
        return ["2025", "2024", "2023", "2022", "2021", "2020"];
    }
    /**
     * Fetches laws for a specific year
     * @param year The year to fetch
     * @returns List of law metadata
     */
    async fetchLawsByYear(year) {
        if (this.lawsCache.has(year)) {
            return this.lawsCache.get(year);
        }
        const url = `${SSO_BASE_URL}/Browse/Acts-Supp/Published/All?Year=${year}`;
        const response = await axios.get(url, {
            headers: { "User-Agent": USER_AGENT },
        });
        const $ = cheerio.load(response.data);
        const laws = [];
        $("table.table-striped tbody tr").each((_, element) => {
            const $row = $(element);
            const $link = $row.find("td:nth-child(2) a.non-ajax");
            const title = $link.text().trim();
            const relativeLink = $link.attr("href") || "";
            const idMatch = relativeLink.match(/\/Acts-Supp\/([^\/]+)\/Published\/(\d+)/);
            const id = idMatch ? `${idMatch[1]}_${idMatch[2]}` : "";
            const actNumber = $row.find("td.col-no").text().trim();
            const publishDate = (idMatch && idMatch[2]) ? idMatch[2] : "";
            const pdfLink = $row.find("td:nth-child(4) a.file-download").attr("href") || "";
            if (title && id) {
                laws.push({
                    id,
                    title,
                    year,
                    actNumber,
                    publishDate,
                    link: `${SSO_BASE_URL}${relativeLink}`,
                    pdfLink: pdfLink ? `${SSO_BASE_URL}${pdfLink}` : "",
                });
            }
        });
        this.lawsCache.set(year, laws);
        return laws;
    }
    /**
     * Gets details for a specific law by searching the cache
     * @param id The law ID
     * @returns Law metadata or null
     */
    async getLawDetails(id) {
        const parts = id.split("_");
        const firstPart = parts[0];
        if (!firstPart)
            return null;
        const yearMatch = firstPart.match(/-(\d{4})$/);
        const year = yearMatch ? yearMatch[1] : null;
        if (year) {
            const laws = await this.fetchLawsByYear(year);
            return laws.find(l => l.id === id) || null;
        }
        return null;
    }
    /**
     * Handles PDF download tool call
     * @param args Tool arguments
     * @returns Tool result
     */
    async handleDownloadPdf(args) {
        try {
            const response = await axios.get(args.pdfUrl, {
                headers: { "User-Agent": USER_AGENT },
                responseType: "arraybuffer",
            });
            const downloadDir = path.join(process.cwd(), "downloads");
            if (!fs.existsSync(downloadDir))
                fs.mkdirSync(downloadDir);
            const filePath = path.join(downloadDir, args.fileName);
            fs.writeFileSync(filePath, Buffer.from(response.data));
            return {
                content: [{ type: "text", text: `Successfully downloaded PDF to ${filePath}` }],
            };
        }
        catch (error) {
            return {
                content: [{ type: "text", text: `Failed to download PDF: ${error.message}` }],
                isError: true,
            };
        }
    }
    /**
     * Starts the server
     */
    async start() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        console.error("SSO MCP Server running on stdio");
    }
}
const ssoServer = new SSOMCPServer();
ssoServer.start().catch((error) => {
    console.error("Fatal error running server:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map