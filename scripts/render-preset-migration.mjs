import { readFile, writeFile } from "node:fs/promises";
const path = "supabase/migrations/20261204000000_curated_fifty.sql";
const marker = "-- Curated data below is generated from data/presets.json; see data/README.md.";
const presets = JSON.parse(await readFile("data/presets.json", "utf8"));
const quote = (value) =>
  value == null
    ? "NULL"
    : typeof value === "number" || typeof value === "boolean"
      ? String(value)
      : "'" + value.replaceAll("'", "''") + "'";
const columns = [
  "id",
  "cat",
  "emoji",
  "name",
  "lat",
  "lon",
  "addr",
  "consensus",
  "note",
  "verdict",
  "featured",
  "source_url",
  "source_creator",
  "official_url",
  "checked_on",
  "coordinate_source_url",
  "coordinate_precision",
];
if (presets.length !== 50 || new Set(presets.map((p) => p.id)).size !== 50)
  throw new Error("Expected 50 unique presets");
const values = presets
  .map((p) => "(" + columns.map((k) => quote(p[k])).join(", ") + ")")
  .join(",\n");
const sql = `${marker}\nINSERT INTO public.places (${columns.join(", ")}) VALUES\n${values}\nON CONFLICT (id) DO UPDATE SET\n${columns
  .filter((c) => c !== "id")
  .map((c) => `  ${c} = excluded.${c}`)
  .join(",\n")},\n  rating = NULL, reviews = NULL, price = NULL, "when" = NULL;\n`;
const prefix = (await readFile(path, "utf8")).split(marker)[0];
await writeFile(path, prefix + sql);
console.log("Rendered 50 curated presets");
