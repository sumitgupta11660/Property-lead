"use strict";

const { safeText } = require("../utils/input");

function createPublicController({ contentService, leadService }) {
  return {
    async getContent(_req, res) {
      return res.json(200, await contentService.get(), {
        "cache-control": "public, max-age=15, s-maxage=30, stale-while-revalidate=120",
        "cdn-cache-control": "max-age=30, stale-while-revalidate=120",
      });
    },
    async createLead(req, res, body) {
      if (safeText(body.website, 200)) return res.json(200, { ok: true });
      const lead = await leadService.create({
        ...body,
        source: safeText(body.source, 500),
      });
      return res.json(201, {
        ok: true,
        id: lead.id,
        message: "Thanks — your enquiry has been received.",
      });
    },
  };
}

module.exports = { createPublicController };
