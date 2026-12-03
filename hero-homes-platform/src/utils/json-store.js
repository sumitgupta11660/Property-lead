"use strict";

const fs = require("node:fs");
const path = require("node:path");

class JsonStore {
  constructor(paths) {
    this.paths = paths;
  }
  initialize(defaultContent) {
    fs.mkdirSync(this.paths.dataDir, { recursive: true });
    fs.mkdirSync(this.paths.uploadDir, { recursive: true });
    if (!fs.existsSync(this.paths.contentFile))
      this.write(this.paths.contentFile, defaultContent);
    if (!fs.existsSync(this.paths.leadsFile))
      this.write(this.paths.leadsFile, []);
    if (!fs.existsSync(this.paths.usersFile))
      this.write(this.paths.usersFile, []);
  }
  read(file, fallback) {
    try {
      return JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (error) {
      if (error.code === "ENOENT") return structuredClone(fallback);
      throw error;
    }
  }
  write(file, value) {
    const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(temp, JSON.stringify(value, null, 2), { mode: 0o600 });
    fs.renameSync(temp, file);
  }
  readContent(defaultContent) {
    return { ...defaultContent, ...this.read(this.paths.contentFile, {}) };
  }
  saveContent(value) {
    this.write(this.paths.contentFile, value);
  }
  readLeads() {
    return this.read(this.paths.leadsFile, []);
  }
  createLead(lead) {
    const all = this.readLeads();
    all.unshift(lead);
    this.write(this.paths.leadsFile, all.slice(0, 10000));
    return lead;
  }
  updateLead(id, status) {
    const all = this.readLeads();
    const lead = all.find((item) => item.id === id);
    if (!lead) return null;
    lead.status = status;
    this.write(this.paths.leadsFile, all);
    return lead;
  }
  readUsers() {
    return this.read(this.paths.usersFile, []);
  }
  countUsers() {
    return this.readUsers().length;
  }
  findUserByEmail(email) {
    return this.readUsers().find((user) => user.email === email.toLowerCase()) || null;
  }
  findUserById(id) {
    return this.readUsers().find((user) => user.id === id) || null;
  }
  createUser(user) {
    const all = this.readUsers();
    if (all.some((item) => item.email === user.email)) return false;
    all.push(user);
    this.write(this.paths.usersFile, all);
    return true;
  }
  deleteUser(id) {
    const all = this.readUsers();
    const next = all.filter((user) => user.id !== id);
    if (next.length === all.length) return false;
    this.write(this.paths.usersFile, next);
    return true;
  }
}

module.exports = { JsonStore };
