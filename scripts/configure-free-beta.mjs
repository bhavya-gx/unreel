// Run only after verifying the provider plans. Input files are private, outside the repository.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const values = [
  ["GEMINI_API_KEY", readFileSync("/private/tmp/unreel-free-gemini-key", "utf8").trim(), true],
  [
    "FIRECRAWL_API_KEY",
    readFileSync("/private/tmp/unreel-free-firecrawl-key", "utf8").trim(),
    true,
  ],
  ["GEMINI_FREE_TIER_VERIFIED", "true", false],
  ["FIRECRAWL_FREE_TIER_VERIFIED", "true", false],
  ["ALLOW_PUBLIC_NOMINATIM", "true", false],
];
for (const [name, value, secret] of values) {
  if (!value || value.includes("[SENSITIVE]")) throw new Error(`Missing value for ${name}`);
  if (name === "GEMINI_API_KEY" && !/^(AIza[\w-]{30,}|AQ\.[\w-]{30,})$/.test(value))
    throw new Error("Invalid Gemini key format");
  if (name === "FIRECRAWL_API_KEY" && !/^fc-[\w-]{20,}$/.test(value))
    throw new Error("Invalid Firecrawl key format");
  execFileSync(
    "vercel",
    [
      "env",
      "add",
      name,
      "--environment",
      "production",
      "--force",
      "--yes",
      secret ? "--sensitive" : "--no-sensitive",
    ],
    { input: value, stdio: ["pipe", "pipe", "pipe"] },
  );
  console.log(`Configured ${name}; value hidden.`);
}
