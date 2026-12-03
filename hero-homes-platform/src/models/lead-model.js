'use strict';

const { randomUUID } = require('node:crypto');
const { safeText } = require('../utils/input');

function createLead(input) {
  const name = safeText(input.name, 100);
  const phone = safeText(input.phone, 30);
  const intent = safeText(input.intent, 120);
  if (!name || !/^\+?[0-9 ()-]{8,20}$/.test(phone) || !intent) {
    throw new Error('Enter your name, a valid phone number, and what you are interested in.');
  }
  return {
    id: randomUUID(), name, phone,
    email: safeText(input.email, 160), intent,
    message: safeText(input.message, 1000),
    status: 'new', createdAt: new Date().toISOString(),
    source: safeText(input.source, 500),
  };
}

module.exports = { createLead };
