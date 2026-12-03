"use strict";

const path = require("node:path");
const { getConfig } = require("./config/env");
const { createApp } = require("./app");

const rootDir = path.resolve(__dirname, "..");
const config = getConfig(rootDir);
let server;
createApp(config)
  .then((application) => {
    server = application;
    server.listen(config.port, '0.0.0.0', () => {
      console.log(`Hero Homes platform is listening on http://localhost:${config.port}`);
    });
  })
  .catch((error) => {
    console.error('Unable to start the application:', error.message);
    process.exitCode = 1;
  });

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!server) return process.exit(0);
    server.close(() => process.exit(0));
  });
}
