const express = require("express");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { enroll } = require("../services/waitlistService");

const router = express.Router();

router.post("/waitlist", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    const { doctorId, date, startTime, endTime } = req.body || {};
    const entry = await enroll({ patientId: req.user.patientId, doctorId, date, startTime, endTime });
    res.json({ data: entry });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
