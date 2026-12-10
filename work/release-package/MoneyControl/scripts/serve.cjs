"use strict";
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json; charset=utf-8" };
function createServer() {
  return http.createServer(async (request, response) => {
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "DENY");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src https://open.er-api.com; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    if (!["GET", "HEAD"].includes(request.method)) { response.writeHead(405); response.end(); return; }
    try {
      const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const file = path.resolve(root, "." + (name === "/" ? "/index.html" : name));
      const relative = path.relative(root, file);
      if (relative.startsWith("..") || path.isAbsolute(relative) || relative.split(/[\\/]/).some((part) => part.startsWith(".")) || !["index.html", "assets", "css", "js"].includes(relative.split(path.sep)[0])) {
        response.writeHead(404); response.end("Not found"); return;
      }
      const content = await fs.readFile(file);
      response.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
      response.writeHead(200); response.end(request.method === "HEAD" ? undefined : content);
    } catch (_) { response.writeHead(404); response.end("Not found"); }
  });
}
module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  createServer().listen(port, "127.0.0.1", () => console.log(`MoneyControl: http://127.0.0.1:${port}`));
}
