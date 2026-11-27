const http = require("http");
const fs = require("fs");
const path = require("path");

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}
loadEnv();

const PORT = process.env.PORT || 3000;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const PUBLIC = path.join(__dirname, "public");

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (req.method === "POST" && req.url === "/api/chat") {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 1_000_000) req.destroy();
    });
    req.on("end", async () => {
      try {
        const { message, history = [] } = JSON.parse(body || "{}");
        if (!message || typeof message !== "string" || message.length > 8000) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "Message is empty or too long." }));
        }
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          res.writeHead(503, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "Gemini API key is not configured yet. Add it to the .env file on the server." }));
        }

        const contents = [
          ...history.slice(-12).map(item => ({
            role: item.role === "model" ? "model" : "user",
            parts: [{ text: String(item.text || "").slice(0, 8000) }]
          })),
          { role: "user", parts: [{ text: message }] }
        ];

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const apiResponse = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents })
        });
        const data = await apiResponse.json();
        if (!apiResponse.ok) {
          const detail = data?.error?.message || "Gemini API request failed.";
          res.writeHead(apiResponse.status, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: detail }));
        }
        const answer = (data.candidates?.[0]?.content?.parts || [])
          .map(part => part.text || "").join("").trim();
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ answer: answer || "I couldn't generate a response. Please try again." }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Something went wrong. Please try again." }));
      }
    });
    return;
  }

  const requested = req.url === "/" ? "/index.html" : decodeURIComponent(req.url.split("?")[0]);
  const filePath = path.normalize(path.join(PUBLIC, requested));
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403); return res.end("Forbidden");
  }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    const ext = path.extname(filePath);
    const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
    res.writeHead(200, { "Content-Type": types[ext] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => console.log(`AI YYY running on http://localhost:${PORT}`));
