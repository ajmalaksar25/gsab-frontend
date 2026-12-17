// Client-safe demo constants (the sheet is public-read; its id is not a secret).
export const DEMO_SHEET_ID = "1BMBNi1bfavrJEeYt_86yuxE-ImBC5-UXyCG-8OqF65g";
export const DEMO_SHEET_URL = `https://docs.google.com/spreadsheets/d/${DEMO_SHEET_ID}/edit`;
export const ROLES = ["admin", "member", "viewer"];
export const STATUSES = ["active", "invited", "suspended"];

export const SEED_ROWS = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com", role: "admin", status: "active" },
  { id: 2, name: "Grace Hopper", email: "grace@example.com", role: "member", status: "active" },
  { id: 3, name: "Alan Turing", email: "alan@example.com", role: "member", status: "invited" },
  { id: 4, name: "Katherine Johnson", email: "katherine@example.com", role: "viewer", status: "active" },
];
