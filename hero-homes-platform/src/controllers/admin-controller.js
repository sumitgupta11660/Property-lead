"use strict";

const { requireRole, getUser } = require("../middleware/auth");

function createAdminController({
  authService,
  contentService,
  leadService,
  userService,
  uploadService,
}) {
  function user(req) {
    return getUser(req, authService);
  }
  return {
    async getLeads(req, res) {
      requireRole(await user(req), ["admin"]);
      return res.json(200, await leadService.list());
    },
    async updateLead(req, res, body, id) {
      requireRole(await user(req), ["admin"]);
      return res.json(200, await leadService.updateStatus(id, body.status));
    },
    async updateContent(req, res, body) {
      requireRole(await user(req), ["admin", "editor"]);
      return res.json(200, await contentService.update(body));
    },
    async uploadImage(req, res, body) {
      requireRole(await user(req), ["admin", "editor"]);
      return res.json(201, uploadService.saveDataUrl(body.data, body.alt));
    },
    async listUsers(req, res) {
      requireRole(await user(req), ["admin"]);
      return res.json(200, await userService.list());
    },
    async addUser(req, res, body) {
      requireRole(await user(req), ["admin"]);
      return res.json(201, await userService.add(body));
    },
    async removeUser(req, res, id) {
      const actor = await user(req);
      requireRole(actor, ["admin"]);
      await userService.remove(id, actor.id);
      return res.json(200, { ok: true });
    },
  };
}

module.exports = { createAdminController };
