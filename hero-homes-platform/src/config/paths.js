'use strict';

const path = require('node:path');

function getPaths(rootDir) {
  const dataDir = path.join(rootDir, 'data');
  const uploadDir = path.join(rootDir, 'uploads');
  return Object.freeze({
    rootDir,
    publicDir: path.join(rootDir, 'src', 'frontend', 'public'),
    dataDir,
    uploadDir,
    contentFile: path.join(dataDir, 'content.json'),
    leadsFile: path.join(dataDir, 'leads.json'),
    usersFile: path.join(dataDir, 'users.json'),
  });
}

module.exports = { getPaths };
