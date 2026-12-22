// Badly designed notes tool — for comparison only
// Vague name, loose schema, no description, no annotations

import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const handler = createMcpHandler((req: Request) => {
  const mcp = new McpServer({
    name: "learn-mcp-step-02-bad",
    version: "1.0.0",
  });

  // Bad: one tool that does everything — vague name, loose schema, no description
  mcp.registerTool(
    "manage_notes", // Vague name: doesn't say read vs write vs list
    {
      title: "Manage Notes", // No description at all
      inputSchema: z.object({ // Loose schema: accepts anything
        action: z.string(), // Any string is fine
        id: z.string(), // Any string is fine
        data: z.any(), // Anything at all
      }),
    },
    async ({ action, id, data }) => {
      // Bad: returns whatever was sent, no validation, no structure
      return {
        content: [
          {
            type: "text",
            text: `Managed notes: action="${action}", id="${id}", data=${JSON.stringify(data)}`,
          },
        ],
        structuredContent: null,
      };
    }
  );

  return mcp;
});