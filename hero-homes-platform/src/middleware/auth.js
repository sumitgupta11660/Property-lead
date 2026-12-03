"use strict";

function cookies(req) {
  return Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((part) => {
        const separator = part.indexOf("=");
        return separator < 0
          ? [part.trim(), ""]
          : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
      })
      .filter(([key]) => key),
  );
}
async function getUser(req, authService) {
  return authService.verify(cookies(req).hh_session);
}
function requireRole(user, roles) {
  if (!user)
    throw Object.assign(new Error("Sign in to continue."), { statusCode: 401 });
  if (!roles.includes(user.role))
    throw Object.assign(
      new Error("You do not have permission to perform this action."),
      { statusCode: 403 },
    );
}
module.exports = { cookies, getUser, requireRole };
