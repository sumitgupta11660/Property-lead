"use strict";

function safeText(value, max = 300) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
module.exports = { safeText };
