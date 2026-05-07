import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  { name: "sso-mock-server", version: "1.0.0" },
  { capabilities: { resources: {} } }
);

const mockLaws = [
  { id: "15-2025_20250415", title: "Appropiation Act 2025", year: "2025", actNumber: "Act 15 of 2025", publishDate: "20250415" },
  { id: "18-2025_20251126", title: "CareShield Life and Long-Term Care (Amendment) Act 2025", year: "2025", actNumber: "Act 18 of 2025", publishDate: "20251126" },
  { id: "16-2025_20251119", title: "Civil Aviation Authority of Singapore (Amendment) Act 2025", year: "2025", actNumber: "Act 16 of 2025", publishDate: "20251119" },
  { id: "4-2025_20250212", title: "Communicable Diseases Agency Act 2025", year: "2025", actNumber: "Act 4 of 2025", publishDate: "20250212" },
  { id: "13-2025_20250415", title: "Competition (Amendment) Act 2025", year: "2025", actNumber: "Act 13 of 2025", publishDate: "20250415" },
  { id: "9-2025_20250305", title: "Constitution of the Republic of Singapore (Amendment) Act 2025", year: "2025", actNumber: "Act 9 of 2025", publishDate: "20250305" },
  { id: "24-2025_20251203", title: "Corporate and Accounting Laws (Amendment) Act 2025", year: "2025", actNumber: "Act 24 of 2025", publishDate: "20251203" },
  { id: "21-2025_20251203", title: "Criminal Law (Miscellaneous Amendments) Act 2025", year: "2025", actNumber: "Act 21 of 2025", publishDate: "20251203" },
  { id: "6-2025_20250217", title: "Customs (Amendment) Act 2025", year: "2025", actNumber: "Act 6 of 2025", publishDate: "20250217" },
  { id: "20-2025_20260105", title: "Electronic Conveyancing and Other Matters Act 2025", year: "2025", actNumber: "Act 20 of 2025", publishDate: "20260105" }
];

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [{ uri: "sso://laws/2025", name: "Laws 2025", mimeType: "application/json" }]
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri === "sso://laws/2025") {
    return {
      contents: [{
        uri: request.params.uri,
        mimeType: "application/json",
        text: JSON.stringify(mockLaws, null, 2)
      }]
    };
  }
  throw new Error("Not found");
});

async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

run().catch(console.error);
