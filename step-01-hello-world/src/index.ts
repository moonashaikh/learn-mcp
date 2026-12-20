
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { z } from "zod";

function createMcpServer() {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "1.0.0",
  });

  // Greet tool
  server.registerTool(
    "greet",
    {
      title: "Greet",
      description: "Return a friendly greeting",
      inputSchema: {
        name: z.string().describe("The name to greet"),
      },
    },
    async ({ name }) => ({
      content: [
        { type: "text", text: `Hello, ${name}!` },
      ],
    })
  );

  // Get time tool
  server.registerTool(
    "get_time",
    {
      title: "Get Time",
      description: "Return the current time",
      inputSchema: {
        timezone: z.string().optional(),
      },
    },
    async ({ timezone }) => {
      const now = new Date();
      let timeStr: string;

      try {
        timeStr = timezone
          ? now.toLocaleString("en-US", {
              timeZone: timezone,
              timeZoneName: "short",
            })
          : now.toISOString() + " UTC";
      } catch {
        timeStr = now.toISOString() + " UTC";
      }

      return {
        content: [
          { type: "text", text: timeStr },
        ],
      };
    }
  );

  return server;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const server = createMcpServer();

    const transport =
      new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
      });

    await server.connect(transport);

    return transport.handleRequest(request);
  },
};

