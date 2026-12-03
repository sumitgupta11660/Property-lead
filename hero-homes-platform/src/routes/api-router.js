"use strict";

const { readJsonBody, send } = require("../utils/http");
const { clientKey } = require("../middleware/rate-limit");

function createApiRouter({
  publicController,
  authController,
  adminController,
  limiter,
  bodyLimitBytes,
}) {
  const routes = [
    ["GET", /^\/api\/health$/, (_req, res) => res.json(200, { ok: true })],
    [
      "GET",
      /^\/api\/content$/,
      (req, res) => publicController.getContent(req, res),
    ],
    ["GET", /^\/api\/me$/, (req, res) => authController.me(req, res)],
    [
      "POST",
      /^\/api\/leads$/,
      async (req, res) => {
        if (!limiter.allow(clientKey(req, "lead"), 10))
          throw Object.assign(
            new Error("Please wait a moment before sending another enquiry."),
            { statusCode: 429 },
          );
        return publicController.createLead(
          req,
          res,
          await readJsonBody(req, bodyLimitBytes),
        );
      },
    ],
    [
      "POST",
      /^\/api\/login$/,
      async (req, res) =>
        authController.login(req, res, await readJsonBody(req, bodyLimitBytes)),
    ],
    ["POST", /^\/api\/logout$/, (req, res) => authController.logout(req, res)],
    [
      "GET",
      /^\/api\/admin\/leads$/,
      (req, res) => adminController.getLeads(req, res),
    ],
    [
      "PATCH",
      /^\/api\/admin\/leads\/([^/]+)$/,
      async (req, res, match) =>
        adminController.updateLead(
          req,
          res,
          await readJsonBody(req, bodyLimitBytes),
          decodeURIComponent(match[1]),
        ),
    ],
    [
      "PUT",
      /^\/api\/admin\/content$/,
      async (req, res) =>
        adminController.updateContent(
          req,
          res,
          await readJsonBody(req, bodyLimitBytes),
        ),
    ],
    [
      "POST",
      /^\/api\/admin\/upload$/,
      async (req, res) =>
        adminController.uploadImage(
          req,
          res,
          await readJsonBody(req, bodyLimitBytes),
        ),
    ],
    [
      "GET",
      /^\/api\/admin\/users$/,
      (req, res) => adminController.listUsers(req, res),
    ],
    [
      "POST",
      /^\/api\/admin\/users$/,
      async (req, res) =>
        adminController.addUser(
          req,
          res,
          await readJsonBody(req, bodyLimitBytes),
        ),
    ],
    [
      "DELETE",
      /^\/api\/admin\/users\/([^/]+)$/,
      (req, res, match) =>
        adminController.removeUser(req, res, decodeURIComponent(match[1])),
    ],
  ];
  return async function routeApi(req, res, pathname) {
    if (!pathname.startsWith("/api/")) return false;
    const route = routes.find(
      ([method, pattern]) => method === req.method && pattern.test(pathname),
    );
    if (!route) {
      send(res, 404, { error: "API endpoint not found." });
      return true;
    }
    try {
      const match = pathname.match(route[1]);
      await route[2](req, res, match);
    } catch (error) {
      send(res, error.statusCode || 500, {
        error: error.statusCode ? error.message : "Server error.",
      });
      if (!error.statusCode) console.error("API error:", error);
    }
    return true;
  };
}

module.exports = { createApiRouter };
