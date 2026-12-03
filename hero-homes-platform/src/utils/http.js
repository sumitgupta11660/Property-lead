"use strict";

const fs = require("node:fs");
const path = require("node:path");

function send(res, statusCode, payload, headers = {}) {
  const isString = typeof payload === "string";
  res.writeHead(statusCode, {
    "content-type": isString
      ? "text/plain; charset=utf-8"
      : "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...headers,
  });
  res.end(isString ? payload : JSON.stringify(payload));
}
async function readJsonBody(req, maxBytes) {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxBytes)
      throw Object.assign(new Error("Request body is too large."), {
        statusCode: 413,
      });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("Request body must be valid JSON."), {
      statusCode: 400,
    });
  }
}
function serveStatic(req, res, pathname, paths) {
  let target;
  try {
    const decoded = decodeURIComponent(pathname);
    if (decoded === "/uploads" || decoded.startsWith("/uploads/"))
      target = path.resolve(
        paths.uploadDir,
        `.${decoded.slice("/uploads".length)}`,
      );
    else
      target = path.resolve(
        paths.publicDir,
        decoded === "/" ? "index.html" : `.${decoded}`,
      );
  } catch {
    return send(res, 400, "Invalid path.");
  }
  const baseDir = pathname.startsWith("/uploads")
    ? paths.uploadDir
    : paths.publicDir;
  const relative = path.relative(baseDir, target);
  if (relative.startsWith("..") || path.isAbsolute(relative))
    return send(res, 403, "Forbidden.");
  const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
  };
  fs.stat(target, (statError, stat) => {
    if (statError || !stat.isFile()) return send(res, 404, "Not found.");
    res.writeHead(200, {
      "content-type":
        types[path.extname(target).toLowerCase()] || "application/octet-stream",
      "cache-control": pathname.endsWith(".html")
        ? "no-cache"
        : "public, max-age=86400, stale-while-revalidate=604800",
      "content-length": stat.size,
    });
    if (req.method === "HEAD") return res.end();
    const stream = fs.createReadStream(target);
    stream.on("error", () => {
      if (!res.headersSent) send(res, 500, "Unable to read file.");
      else res.destroy();
    });
    stream.pipe(res);
  });
}
function assertSameOrigin(req, allowedOrigins = []) {
  const origin = req.headers.origin;
  if (req.headers["sec-fetch-site"] === "cross-site" && !allowedOrigins.includes(origin))
    throw Object.assign(new Error("Cross-site request rejected."), {
      statusCode: 403,
    });
  if (origin) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw Object.assign(new Error("Invalid request origin."), {
        statusCode: 403,
      });
    }
    if (parsed.host !== req.headers.host && !allowedOrigins.includes(parsed.origin))
      throw Object.assign(new Error("Cross-origin request rejected."), {
        statusCode: 403,
      });
  }
}
function applyCors(req, res, allowedOrigins) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (!allowedOrigins.includes(origin)) return false;
  res.setHeader('access-control-allow-origin', origin);
  res.setHeader('access-control-allow-credentials', 'true');
  res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('access-control-allow-headers', 'Content-Type');
  res.setHeader('vary', 'Origin');
  return true;
}
function securityHeaders(res) {
  res.setHeader("x-content-type-options", "nosniff");
  res.setHeader("referrer-policy", "strict-origin-when-cross-origin");
  res.setHeader("x-frame-options", "DENY");
  res.setHeader(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader(
    "content-security-policy",
    "default-src 'self'; img-src 'self' https://images.unsplash.com data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://wa.me",
  );
}

module.exports = {
  applyCors,
  assertSameOrigin,
  readJsonBody,
  securityHeaders,
  send,
  serveStatic,
};
