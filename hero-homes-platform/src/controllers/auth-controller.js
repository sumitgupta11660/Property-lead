"use strict";

const { getUser } = require("../middleware/auth");
const { clientKey } = require("../middleware/rate-limit");

function createAuthController({ authService, limiter }) {
  return {
    async me(req, res) {
      return res.json(200, { user: await getUser(req, authService) });
    },
    async login(req, res, body) {
      if (!limiter.allow(clientKey(req, "login"), 8))
        throw Object.assign(
          new Error("Too many attempts. Try again in a minute."),
          { statusCode: 429 },
        );
      const email =
        typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body.password === "string" ? body.password : "";
      const user = await authService.authenticate(email, password);
      if (!user)
        throw Object.assign(new Error("Email or password is incorrect."), {
          statusCode: 401,
        });
      return res.json(
        200,
        { user },
        { "set-cookie": authService.cookie(authService.sign(user)) },
      );
    },
    logout(_req, res) {
      return res.json(
        200,
        { ok: true },
        { "set-cookie": authService.clearCookie() },
      );
    },
  };
}

module.exports = { createAuthController };
