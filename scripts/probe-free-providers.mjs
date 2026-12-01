// One bounded request per verified free provider. Never print credentials or response bodies.
import { readFileSync } from "node:fs";
const key = readFileSync("/private/tmp/unreel-free-gemini-key", "utf8").trim();
const ai = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
  body: JSON.stringify({
    model: "gemini-3.6-flash",
    max_tokens: 1000,
    reasoning_effort: "minimal",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "Extract venue and city. Return JSON only." },
      {
        role: "user",
        content: "Meet at Q Specialty Coffee, 3490 California Street, San Francisco.",
      },
    ],
  }),
  signal: AbortSignal.timeout(45000),
  redirect: "error",
});
const json = await ai.json();
console.log(
  "Gemini free key:",
  ai.status,
  json.choices?.[0]?.message?.content
    ? "returned a venue response"
    : `error code ${json.error?.status || json.error?.code || "unknown"}`,
);
const fc = readFileSync("/private/tmp/unreel-free-firecrawl-key", "utf8").trim();
const page = await fetch("https://api.firecrawl.dev/v2/scrape", {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${fc}` },
  body: JSON.stringify({
    url: "https://www.instagram.com/p/DV7XFP-CXOu/",
    formats: ["markdown"],
    onlyMainContent: true,
    proxy: "basic",
    waitFor: 1500,
  }),
  signal: AbortSignal.timeout(22000),
  redirect: "error",
});
const parsed = await page.json();
console.log(
  "Firecrawl free key:",
  page.status,
  parsed.success ? "returned page data" : "request unavailable",
);
if (!ai.ok || !page.ok) process.exitCode = 1;
