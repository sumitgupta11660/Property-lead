"use strict";

const http = require("node:http");
const { JsonStore } = require("./utils/json-store");
const { PostgresStore } = require("./utils/postgres-store");
const {
  send,
  serveStatic,
  securityHeaders,
  applyCors,
  assertSameOrigin,
} = require("./utils/http");
const { getPaths } = require("./config/paths");
const { DEFAULT_CONTENT } = require("./models/content-model");
const { ContentService } = require("./services/content-service");
const { LeadService } = require("./services/lead-service");
const { UserService } = require("./services/user-service");
const { AuthService } = require("./services/auth-service");
const { UploadService } = require("./services/upload-service");
const { RateLimiter } = require("./middleware/rate-limit");
const { createPublicController } = require("./controllers/public-controller");
const { createAuthController } = require("./controllers/auth-controller");
const { createAdminController } = require("./controllers/admin-controller");
const { createApiRouter } = require("./routes/api-router");

async function createApp(config) {
  const paths = getPaths(config.rootDir);
  const store = config.databaseUrl
    ? new PostgresStore(config)
    : new JsonStore(paths);
  await store.initialize(DEFAULT_CONTENT);
  const userService = new UserService(store);
  await userService.seedAdmin(config.adminEmail, config.adminPassword);
  const contentService = new ContentService(store);
  const leadService = new LeadService(store);
  const authService = new AuthService(userService, config);
  const uploadService = new UploadService(
    paths.uploadDir,
    config.uploadLimitBytes,
  );
  const limiter = new RateLimiter();
  const publicController = createPublicController({
    contentService,
    leadService,
  });
  const authController = createAuthController({ authService, limiter });
  const adminController = createAdminController({
    authService,
    contentService,
    leadService,
    userService,
    uploadService,
  });
  const routeApi = createApiRouter({
    publicController,
    authController,
    adminController,
    limiter,
    bodyLimitBytes: config.bodyLimitBytes,
  });

  const server = http.createServer(async (req, res) => {
    securityHeaders(res);
    res.json = (status, payload, headers) =>
      send(res, status, payload, headers);
    try {
      const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      let pathname = url.pathname;
      if (pathname === "/admin") pathname = "/admin.html";
      if (pathname.startsWith("/api/")) {
        if (!applyCors(req, res, config.allowedOrigins)) {
          send(res, 403, { error: 'Origin is not allowed.' });
          return;
        }
        if (req.method === 'OPTIONS') {
          res.writeHead(204, { 'cache-control': 'no-store' });
          res.end();
          return;
        }
        if (!["GET", "HEAD"].includes(req.method)) assertSameOrigin(req, config.allowedOrigins);
        await routeApi(req, res, pathname);
        return;
      }
      if (!["GET", "HEAD"].includes(req.method))
        return send(res, 405, "Method not allowed.");
      serveStatic(req, res, pathname, paths);
    } catch (error) {
      if (!res.headersSent)
        send(res, error.statusCode || 500, {
          error: error.statusCode ? error.message : "Server error.",
        });
      if (!error.statusCode) console.error("Request error:", error);
    }
  });

  server.on("close", () => {
    limiter.close();
    if (typeof store.close === "function") void store.close();
  });
  return server;
}

module.exports = { createApp };
