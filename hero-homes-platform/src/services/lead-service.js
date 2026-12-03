"use strict";

const { createLead } = require("../models/lead-model");

class LeadService {
  constructor(store) {
    this.store = store;
  }
  async create(input) {
    const lead = createLead(input);
    return this.store.createLead(lead);
  }
  list() {
    return this.store.readLeads();
  }
  async updateStatus(id, status) {
    if (!["new", "contacted", "qualified", "closed"].includes(status))
      throw Object.assign(new Error("Invalid enquiry status."), {
        statusCode: 400,
      });
    const lead = await this.store.updateLead(id, status);
    if (!lead)
      throw Object.assign(new Error("Enquiry not found."), { statusCode: 404 });
    return lead;
  }
}

module.exports = { LeadService };
