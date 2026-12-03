"use strict";

const {
  DEFAULT_CONTENT,
  normalizeContent,
} = require("../models/content-model");

class ContentService {
  constructor(store) {
    this.store = store;
    this.cached = null;
    this.cacheExpiresAt = 0;
  }
  async get() {
    if (this.cached && Date.now() < this.cacheExpiresAt) return this.cached;
    this.cached = normalizeContent({
      ...DEFAULT_CONTENT,
      ...(await this.store.readContent(DEFAULT_CONTENT)),
    });
    this.cacheExpiresAt = Date.now() + 15_000;
    return this.cached;
  }
  async update(input) {
    const normalized = normalizeContent(input);
    await this.store.saveContent(normalized);
    this.cached = normalized;
    this.cacheExpiresAt = Date.now() + 15_000;
    return normalized;
  }
}

module.exports = { ContentService };
