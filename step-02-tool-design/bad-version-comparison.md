# Bad vs Good: Note Tool Design

This comparison explains why the well-designed notes toolset gets called correctly by Claude and ChatGPT, while the badly designed version fails.

## The two designs

| | **Good design** (step-02-tool-design) | **Bad design** (bad-design.ts) |
| --- | --- | --- |
| **Tools** | 4 dedicated tools: `list_notes`, `get_note`, `create_note`, `delete_note` | 1 tool: `manage_notes` |
| **Name** | Each tool has a clear, action-specific name | `manage_notes` — vague, could mean anything |
| **Description** | Each tool has a description that says what it does, what it returns, and what it doesn't do | No description — the model must guess |
| **Schema** | Tight Zod 4 schemas with `.describe()`, `.min()`, `.max()`, `.enum()` where appropriate | Loose `z.string()`, `z.any()` — accepts anything |
| **Annotations** | `readOnlyHint` on read tools, `destructiveHint` on delete | None — host assumes worst case |
| **Structured output** | `structuredContent` + text summary for machine + human | Bare `content` text only |
| **Error handling** | Clear `isError: true` messages with next-step guidance | No errors returned — whatever is sent is echoed back |

## Why the good design gets called correctly more often

### 1. Descriptions are prompts the model reads

Per the bootcamp's tool-design guidance: *"The description is the contract. It's the only thing Claude reads before deciding whether to call the tool."*

- **Good:** Each description says exactly what the tool does and when to use it:
  - `list_notes`: "List summaries of all notes. Optional 'limit' parameter caps the number returned (1-50). Use when the user wants to see what notes exist before calling get_note or delete_note."
  - `get_note`: "Fetch the full text of one note by its ID. Use when the user asks about a specific note's content, or wants to edit/delete it. Returns 'not found' if the ID has no note."
  - `create_note`: "Create a new note with a title and body text. The model should use this when the user says 'add a note', 'write this down', or requests new note content."
  - `delete_note`: "Permanently delete a note by its ID. This is a destructive operation — use with caution. ... Use when the user explicitly says 'delete this note', 'remove the note', or wants to clear old notes."

- **Bad:** `manage_notes` has no description at all. Claude must guess from the name alone what this tool does. The name "manage" is ambiguous — does it create? delete? list? update? Without a description, Claude may call it for any operation that *sounds* like management, including ones it shouldn't.

### 2. Tight schemas prevent bad calls before they happen

| Instead of | Use |
| --- | --- |
| `z.string()` for an ID | `z.string().regex(/^usr_[a-z0-9]{12}$/)` |
| `z.number()` for a limit | `z.number().int().min(1).max(100).default(20)` |
| `z.string()` for a choice | `z.enum(["open", "closed", "all"])` |
| optional with no hint | `.optional().describe("Defaults to the caller's workspace")` |

- **Good:** Each schema constrains inputs:
  - `list_notes`: `limit` is an int 1–50, default 20
  - `get_note`: `id` must be a UUID string
  - `create_note`: `title` 1–100 chars, `text` max 5000 chars
  - The model gets immediate validation errors for wrong types, values out of range, missing required fields

- **Bad:** `manage_notes` accepts `z.string()` for `action`, `id`, `data` — *any* string is valid. The model can send `action: "delete_all_users"` or `id: "not-a-real-uuid"` and it passes schema validation. The model has no guardrails.

### 3. Annotations tell the host about side effects

| Annotation | Meaning | Host behavior |
| --- | --- | --- |
| `readOnlyHint: true` | No side effects | May auto-approve, skip confirmation prompt |
| `destructiveHint: true` | Deletes/overwrites | Confirmation dialog before running |
| None (default) | Host assumes worst case | Always shows confirmation, even for reads |

- **Good:**
  - `list_notes` and `get_note` have `readOnlyHint: true` — the host may auto-attach these to conversations without asking for confirmation each time
  - `delete_note` has `destructiveHint: true` — the host shows a red confirmation dialog before deleting, protecting users from accidental data loss

- **Bad:** No annotations. The host assumes the worst case and always shows a confirmation prompt — even for read operations. This makes the read tools feel unnecessarily slow and friction-filled, and users may stop using them.

### 4. Clear names help clients search for the right tool

Many clients (claude.ai among them) load a connector's tools on demand and **search the tool list for words from the user's request**. A tool whose name and first words don't use the user's words may never be picked.

- **Good:** `list_notes` contains "list" and "notes" — if a user asks "show me my notes", the client searches for tools with those words and surfaces `list_notes`
- `get_note` contains "get" and "note" — if a user asks "what does note 5A3 say?", the client finds it
- `delete_note` contains "delete" — if a user asks "remove that note", the client finds it
- **Bad:** `manage_notes` — if a user asks "delete my note", the client searches for "delete" and may never surface `manage_notes` because the word "delete" isn't in the name or the (missing) description. Even if it does surface, the model doesn't know if "manage" means create, list, delete, or something else.

### 5. Structured output lets the model and UI both use the results

- **Good:** Each tool returns `structuredContent` alongside a text summary. The model gets typed data it can parse programmatically; the UI can display the text summary. Errors include `isError: true` with a message the model can act on.
- **Bad:** `manage_notes` returns bare text: `"Managed notes: action=..., id=..., data=..."`. The model has to parse this text with regex or string methods — fragile, error-prone, and the model may not bother. No `isError` means the model can't distinguish a real error from a successful echo of bad input.

## Summary

| Aspect | Good design | Bad design | Impact on tool selection |
| --- | --- | --- | --- |
| **Name** | Clear, action-specific (`list_notes`, `get_note`, etc.) | Vague (`manage_notes`) | Clients search by name/words; vague names get missed |
| **Description** | Full contract: what it does, returns, doesn't do | None | Model can't decide when to call it |
| **Schema** | Tight Zod constraints | Loose `z.any()` | Model sends bad inputs; no guardrails |
| **Annotations** | `readOnlyHint`/`destructiveHint` | None | Host always prompts; reads feel slow, writes feel risky |
| **Name + description match user speech** | Yes — e.g. "delete note" → `delete_note` | No — "manage" doesn't match user verbs | Model picks wrong tool or skips it entirely |
| **Structured output** | `structuredContent` + text summary | Bare text only | Model can't programmatically use results |
| **Error handling** | Clear `isError` messages with guidance | Echoes input back | Model can't recover from errors |

**Bottom line:** The good design gets called correctly more often because every aspect — name, description, schema, annotation, structured output — is engineered to help the model *pick the right tool* and *use it correctly*. The bad design leaves everything to guesswork, and the model will frequently pick the wrong tool, send wrong inputs, or skip the feature entirely.