import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const host = "127.0.0.1";
const port = Number(process.env.AGENT_CONTROL_PORT || 8789);
const gatewayUrl = new URL(process.env.OPENCLAW_HEALTH_URL || "http://127.0.0.1:18789/health");

if (!["127.0.0.1", "localhost", "::1"].includes(gatewayUrl.hostname)) {
  throw new Error("OPENCLAW_HEALTH_URL must target a loopback host.");
}
if (gatewayUrl.protocol !== "http:" && gatewayUrl.protocol !== "https:") {
  throw new Error("OPENCLAW_HEALTH_URL must use HTTP or HTTPS.");
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${host}:${port}`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.writeHead(405, { Allow: "GET" }).end("Method not allowed");
    return;
  }

  if (url.pathname === "/api/health") {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const upstream = await fetch(gatewayUrl, {
        headers: { Accept: "application/json" },
        redirect: "error",
        signal: controller.signal,
      });
      const body = await upstream.text();
      let data;
      try { data = JSON.parse(body); } catch { data = { message: "Gateway returned non-JSON data." }; }
      res.writeHead(upstream.ok ? 200 : 502, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({
        reachable: upstream.ok,
        httpStatus: upstream.status,
        checkedAt: new Date().toISOString(),
        gateway: data,
      }));
    } catch (error) {
      res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({
        reachable: false,
        checkedAt: new Date().toISOString(),
        error: error.name === "AbortError" ? "Health check timed out." : "Gateway is unavailable.",
      }));
    } finally {
      clearTimeout(timer);
    }
    return;
  }

  const requested = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  const file = path.resolve(root, "public", requested);
  const publicRoot = path.resolve(root, "public") + path.sep;
  if (!file.startsWith(publicRoot)) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const content = await readFile(file);
    const type = file.endsWith(".html") ? "text/html; charset=utf-8" :
      file.endsWith(".css") ? "text/css; charset=utf-8" :
      file.endsWith(".js") ? "text/javascript; charset=utf-8" : "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(content);
  } catch {
    res.writeHead(404).end("Not found");
  }
});

server.listen(port, host, () => {
  console.log(`Agent Control Center: http://${host}:${port}`);
  console.log(`Health source: ${gatewayUrl.origin}${gatewayUrl.pathname}`);
});
