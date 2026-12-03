const { httpError } = require("../errors");
const { saveWaitingEntry } = require("../repositories/waitlistRepository");

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validTime(value) {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

async function enroll({ patientId, doctorId, date, startTime, endTime }) {
  if (!Number.isInteger(doctorId) || doctorId < 1 || doctorId > 2147483647 ||
      !validDate(date) || !validTime(startTime) || !validTime(endTime) || startTime >= endTime) {
    throw httpError(400, "Bác sĩ hoặc khung giờ mong muốn không hợp lệ");
  }

  try {
    return await saveWaitingEntry({ patientId, doctorId, date, startTime, endTime });
  } catch (error) {
    if (error.code === "23503" && error.constraint === "waitlist_entries_doctor_fk") {
      throw httpError(404, "Không tìm thấy bác sĩ");
    }
    throw error;
  }
}

module.exports = { enroll };
