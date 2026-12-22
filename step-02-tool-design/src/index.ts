// import { createMcpHandler } from "agents/mcp/server";
// import { McpServer } from "@modelcontextprotocol/server";
// import { z } from "zod";

// const handler = createMcpHandler((req: Request) => {
//   const mcp = new McpServer({
//     name: "learn-mcp-step-02",
//     version: "1.0.0",
//   });

//   // List notes tool — returns summaries of all notes (read-only)
//   mcp.registerTool(
//     "list_notes",
//     {
//       title: "List Notes",
//       description: "List summaries of all notes. Optional 'limit' parameter caps the number returned (1-50). Use when the user wants to see what notes exist before calling get_note or delete_note.",
//       inputSchema: z.object({
//         limit: z.number().int().min(1).max(50).default(20).describe("Maximum number of notes to list"),
//       }),
//       annotations: { readOnlyHint: true },
//     },
//     async ({ limit }) => {
//       // In a real implementation, these would come from KV
//       // Here we simulate a KV read failure for demo purposes
//       return {
//         content: [
//           {
//             type: "text",
//             text: `Notes list (limit=${limit}): [demo entries — real data stored in Workers KV]`,
//           },
//         ],
//         structuredContent: { notes: [], count: 0 },
//       };
//     }
//   );

//   // Get note tool — fetch one note by ID (read-only)
//   mcp.registerTool(
//     "get_note",
//     {
//       title: "Get Note",
//       description: "Fetch the full text of one note by its ID. Use when the user asks about a specific note's content, or wants to edit/delete it. Returns 'not found' if the ID has no note.",
//       inputSchema: z.object({
//         id: z.string().uuid().describe("Unique identifier of the note to fetch, as a UUID string"),
//       }),
//       annotations: { readOnlyHint: true },
//     },
//     async ({ id }) => {
//       // In a real implementation, reads from KV
//       // Simulate note-not-found for demo: if ID starts with "missing-" return error
//       if (id.startsWith("missing-")) {
//         return {
//           content: [
//             {
//               type: "text",
//               text: `Note "${id}" not found. Use list_notes to see existing notes, or provide a valid note ID.`,
//             },
//           ],
//           structuredContent: null,
//           isError: true,
//         };
//       }
//       return {
//         content: [
//           {
//             type: "text",
//             text: `Note content for ID "${id}": [demo — real data stored in Workers KV]`,
//           },
//         ],
//         structuredContent: { note: { id, title: "Demo note", text: "Demo text" } },
//       };
//     }
//   );

//   // Create note tool — create a new note
//   mcp.registerTool(
//     "create_note",
//     {
//       title: "Create Note",
//       description: "Create a new note with a title and body text. The model should use this when the user says 'add a note', 'write this down', or requests new note content. Returns the new note's ID so the user can reference it later.",
//       inputSchema: z.object({
//         title: z.string().min(1).max(100).describe("Title of the note (1-100 characters)"),
//         text: z.string().max(5000).describe("Body text of the note (max 5000 characters)"),
//       }),
//     },
//     async ({ title, text }) => {
//       // In a real implementation, writes to KV
//       // Simulate a KV write failure for demo: if title contains "error"
//       if (title.includes("error")) {
//         return {
//           content: [
//             {
//               type: "text",
//               text: `Failed to create note: title contains invalid characters. Choose a different title without "error".`,
//             },
//           ],
//           structuredContent: null,
//           isError: true,
//         };
//       }
//       const newId = crypto.randomUUID();
//       return {
//         content: [
//           {
//             type: "text",
//             text: `Note created with ID "${newId}". Title: "${title}".`,
//           },
//         ],
//         structuredContent: { noteId: newId, title, preview: text.slice(0, 100) + (text.length > 100 ? "..." : "") },
//       };
//     }
//   );

//   // Delete note tool — destructive operation with annotation
//   mcp.registerTool(
//     "delete_note",
//     {
//       title: "Delete Note",
//       description: "Permanently delete a note by its ID. This is a destructive operation — use with caution. The host (Claude Desktop, claude.ai) will show a confirmation dialog because destructiveHint: true is set on this tool. Use when the user explicitly says 'delete this note', 'remove the note', or wants to clear old notes.",
//       inputSchema: z.object({
//         id: z.string().uuid().describe("Unique identifier of the note to delete, as a UUID string"),
//       }),
//       annotations: { destructiveHint: true, idempotentHint: false },
//     },
//     async ({ id }) => {
//       // In a real implementation, deletes from KV
//       return {
//         content: [
//           {
//             type: "text",
//             text: `Note "${id}" deleted.`,
//           },
//         ],
//         structuredContent: { noteId: id },
//       };
//     }
//   );

//   return mcp;
// });


import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

interface Note {
  id: string;
  title: string;
  text: string;
  createdAt: string;
}

function createServer() {
  const mcp = new McpServer({
    name: "learn-mcp-step-02",
    version: "1.0.0",
  });

  // 1. List notes
  mcp.registerTool(
    "list_notes",
    {
      title: "List Notes",
      description: "List summaries of saved notes.",
      inputSchema: {
        limit: z.number().int().min(1).max(50).default(20),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ limit }) => {
      const result = await env.NOTES.list({ limit });

      const notes = await Promise.all(
        result.keys.map(async (key) => {
          const note = await env.NOTES.get<Note>(key.name, "json");
          return note;
        })
      );

      const validNotes = notes.filter(
        (note): note is Note => note !== null
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(validNotes, null, 2),
          },
        ],
        structuredContent: {
          notes: validNotes,
          count: validNotes.length,
        },
      };
    }
  );

  // 2. Get one note
  mcp.registerTool(
    "get_note",
    {
      title: "Get Note",
      description: "Fetch a saved note using its UUID.",
      inputSchema: {
        id: z.string().uuid(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const note = await env.NOTES.get<Note>(id, "json");

      if (!note) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Note "${id}" not found.`,
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(note, null, 2),
          },
        ],
        structuredContent: { note },
      };
    }
  );

  // 3. Create a note
  mcp.registerTool(
    "create_note",
    {
      title: "Create Note",
      description: "Create and save a new note in Cloudflare KV.",
      inputSchema: {
        title: z.string().min(1).max(100),
        text: z.string().max(5000),
      },
    },
    async ({ title, text }) => {
      const id = crypto.randomUUID();

      const note: Note = {
        id,
        title,
        text,
        createdAt: new Date().toISOString(),
      };

      await env.NOTES.put(id, JSON.stringify(note));

      return {
        content: [
          {
            type: "text" as const,
            text: `Note created successfully. ID: ${id}`,
          },
        ],
        structuredContent: { note },
      };
    }
  );

  // 4. Delete a note
  mcp.registerTool(
    "delete_note",
    {
      title: "Delete Note",
      description: "Permanently delete a saved note using its UUID.",
      inputSchema: {
        id: z.string().uuid(),
      },
      annotations: {
        destructiveHint: true,
        idempotentHint: false,
      },
    },
    async ({ id }) => {
      const existing = await env.NOTES.get(id);

      if (!existing) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Note "${id}" not found. Nothing was deleted.`,
            },
          ],
          isError: true,
        };
      }

      await env.NOTES.delete(id);

      return {
        content: [
          {
            type: "text" as const,
            text: `Note "${id}" deleted successfully.`,
          },
        ],
        structuredContent: { noteId: id, deleted: true },
      };
    }
  );

  return mcp;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
