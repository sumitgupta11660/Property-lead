"use strict";

const crypto = require("node:crypto");
const { safeText } = require("../utils/input");

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString("hex") };
}
function verifyPassword(password, user) {
  const actual = Buffer.from(hashPassword(password, user.salt).hash, "hex");
  const expected = Buffer.from(user.hash, "hex");
  return (
    actual.length === expected.length &&
    crypto.timingSafeEqual(actual, expected)
  );
}
function createUser(input) {
  const email = safeText(input.email, 160).toLowerCase();
  const name = safeText(input.name, 100);
  const password = typeof input.password === "string" ? input.password : "";
  const role = input.role;
  if (
    !/^\S+@\S+\.\S+$/.test(email) ||
    !name ||
    password.length < 12 ||
    !["admin", "editor"].includes(role)
  ) {
    throw new Error(
      "Use a valid email, name, role, and password of at least 12 characters.",
    );
  }
  return {
    id: crypto.randomUUID(),
    email,
    name,
    role,
    ...hashPassword(password),
    createdAt: new Date().toISOString(),
  };
}
function publicUser(user) {
  return (
    user && { id: user.id, email: user.email, name: user.name, role: user.role }
  );
}

module.exports = { createUser, hashPassword, publicUser, verifyPassword };
