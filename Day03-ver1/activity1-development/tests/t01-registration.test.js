const test = require("node:test");
const assert = require("node:assert/strict");

const src = "../../../src/";

test("T01: normal registration returns and records the patient's waiting entry only", async (t) => {
  const entries = [];
  const query = t.mock.fn(async (sql, params) => {
    if (/^select 1 from doctors\b/i.test(sql.trim())) {
      return params[0] === 7 ? [{ exists: 1 }] : [];
    }
    if (/^insert into waitlist_entries\b/i.test(sql.trim())) {
      const [patientId, doctorId, date, fromTime, toTime] = params;
      const status = sql.match(/'(waiting|offered|booked|cancelled)'/i)?.[1];
      const entry = {
        id: 1, patientId, doctorId, date,
        fromTime: fromTime.slice(0, 5), toTime: toTime.slice(0, 5), status,
      };
      entries.push(entry);
      return [{ id: entry.id }];
    }
    if (/^select\b[\s\S]*\bfrom waitlist_entries\b/i.test(sql.trim())) {
      return entries.filter((entry) => entry.id === params[0]);
    }
    assert.fail("Registration attempted an operation outside the waitlist fixture");
  });
  const { Pool } = require("pg");
  t.mock.method(Pool.prototype, "query", async (sql, params) => ({ rows: await query(sql, params) }));
  t.mock.method(Pool.prototype, "connect", () => assert.fail("Unexpected database connection"));
  const { registerWaitlist } = require(`${src}services/waitlistService`);

  // Service receives patient ID from the caller; no auth or DB is started.
  const request = { patientId: 3, doctorId: 7, date: "2026-12-10", fromTime: "09:00", toTime: "11:00" };
  const expected = { id: 1, ...request, status: "waiting" };

  assert.deepEqual(await registerWaitlist(request), expected);
  assert.deepEqual(entries, [expected]);
});
