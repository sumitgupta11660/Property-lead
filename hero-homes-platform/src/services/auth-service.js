"use strict";

const crypto = require("node:crypto");
const { publicUser, verifyPassword } = require("../models/user-model");

class AuthService {
  constructor(userService, config) {
    this.users = userService;
    this.config = config;
    this.secret =
      config.sessionSecret || crypto.randomBytes(32).toString("hex");
  }
  async authenticate(email, password) {
    const user = await this.users.findByEmail(email);
    if (!user || !verifyPassword(password, user)) return null;
    return publicUser(user);
  }
  sign(user) {
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.id,
        exp: Date.now() + this.config.sessionDurationMs,
      }),
    ).toString("base64url");
    const signature = crypto
      .createHmac("sha256", this.secret)
      .update(payload)
      .digest("base64url");
    return `${payload}.${signature}`;
  }
  async verify(token) {
    if (typeof token !== "string") return null;
    const [payload, provided, extra] = token.split(".");
    if (!payload || !provided || extra) return null;
    const expected = crypto
      .createHmac("sha256", this.secret)
      .update(payload)
      .digest();
    let actual;
    try {
      actual = Buffer.from(provided, "base64url");
    } catch {
      return null;
    }
    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    )
      return null;
    try {
      const claims = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8"),
      );
      if (
        !claims.sub ||
        !Number.isFinite(claims.exp) ||
        claims.exp <= Date.now()
      )
        return null;
      return publicUser(await this.users.findById(claims.sub));
    } catch {
      return null;
    }
  }
  cookie(token) {
    return `hh_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${this.config.sessionDurationMs / 1000}${this.config.nodeEnv === "production" ? "; Secure" : ""}`;
  }
  clearCookie() {
    return "hh_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0";
  }
}

module.exports = { AuthService };
