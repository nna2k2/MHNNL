const express = require("express");
const { createDemoAuth } = require("../../src/middleware/demoAuth");
const { requireRole } = require("../../src/middleware/requireRole");
const { httpError } = require("../../src/errors");

const fixtureUsers = new Map([
  ["1", Object.freeze({ id: 1, role: "staff" })],
  ["2", Object.freeze({ id: 2, role: "patient" })],
]);

function authenticateFixture(header) {
  const user = fixtureUsers.get(header);
  if (!user) throw httpError(401, "Tài khoản demo không hợp lệ");
  return user;
}

function readFixture() {
  return ["workshop-only-fixture"];
}

// Never mounted by server.js. Synthetic identities are not production auth.
function createWorkshopApp({ read = readFixture } = {}) {
  const app = express();
  app.get(
    "/workshop/t10a/staff-read",
    createDemoAuth(authenticateFixture),
    requireRole("staff"),
    async (_req, res, next) => {
      try {
        res.set("Cache-Control", "no-store").json({ data: await read() });
      } catch (error) {
        next(error);
      }
    }
  );
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.statusCode === 401) return res.status(401).json({ error: "Tài khoản demo không hợp lệ" });
    return res.status(500).json({ error: "Lỗi máy chủ" });
  });
  return app;
}

module.exports = { createWorkshopApp };
