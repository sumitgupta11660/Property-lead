"use strict";

const { createUser, publicUser } = require("../models/user-model");

class UserService {
  constructor(store) {
    this.store = store;
  }
  async seedAdmin(email, password) {
    if (
      (await this.store.countUsers()) === 0 &&
      email &&
      password &&
      password.length >= 12 &&
      /^\S+@\S+\.\S+$/.test(email)
    ) {
      const admin = createUser({
        email,
        name: "Site administrator",
        password,
        role: "admin",
      });
      await this.store.createUser(admin);
    }
  }
  findByEmail(email) {
    return this.store.findUserByEmail(email);
  }
  findById(id) {
    return this.store.findUserById(id);
  }
  async list() {
    return (await this.store.readUsers()).map((user) => ({
      ...publicUser(user),
      createdAt: user.createdAt,
    }));
  }
  async add(input) {
    const normalized = createUser(input);
    if (!(await this.store.createUser(normalized)))
      throw Object.assign(new Error("That email already has access."), {
        statusCode: 409,
      });
    return publicUser(normalized);
  }
  async remove(id, actorId) {
    if (id === actorId)
      throw Object.assign(new Error("You cannot remove your own access."), {
        statusCode: 400,
      });
    const users = await this.store.readUsers();
    const target = users.find((user) => user.id === id);
    if (!target)
      throw Object.assign(new Error("Team member not found."), {
        statusCode: 404,
      });
    if (
      target.role === "admin" &&
      users.filter((user) => user.role === "admin").length <= 1
    )
      throw Object.assign(
        new Error("At least one admin account must remain."),
        { statusCode: 400 },
      );
    if (!(await this.store.deleteUser(id)))
      throw Object.assign(new Error("Team member not found."), {
        statusCode: 404,
      });
  }
}

module.exports = { UserService };
