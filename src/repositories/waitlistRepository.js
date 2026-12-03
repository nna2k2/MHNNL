const { query } = require("../db/pool");

async function saveWaitingEntry({ patientId, doctorId, date, startTime, endTime }) {
  // No-op update returns the winning row even when another insert commits concurrently.
  const [entry] = await query(
    `insert into waitlist_entries (patient_id, doctor_id, desired_date, start_time, end_time)
     values ($1, $2, $3, $4, $5)
     on conflict (patient_id, doctor_id, desired_date, start_time, end_time)
       where status = 'waiting'
     do update set status = excluded.status
     returning id, doctor_id as "doctorId", to_char(desired_date, 'YYYY-MM-DD') as date,
       left(start_time::text, 5) as "startTime",
       left(end_time::text, 5) as "endTime", status`,
    [patientId, doctorId, date, startTime, endTime],
  );
  return entry;
}

module.exports = { saveWaitingEntry };
