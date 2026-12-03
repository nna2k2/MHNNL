const test = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { Pool } = require("pg");

test("T01 valid HTTP registration uses authenticated patient and writes only a waiting entry", async (t) => {
  const entries = [];
  t.mock.method(Pool.prototype, "connect", () => assert.fail("Database connection forbidden"));
  t.mock.method(Pool.prototype, "query", async (sql, params) => {
    const statement = sql.trim();
    if (/^select .* from users where id = \$1$/i.test(statement)) {
      assert.deepEqual(params, [4]);
      return { rows: [{ id: 4, role: "patient", patientId: 3 }] };
    }
    if (/^select 1 from doctors\b/i.test(statement)) {
      assert.deepEqual(params, [7]);
      return { rows: [{ exists: 1 }] };
    }
    if (/^insert into waitlist_entries\b/i.test(statement)) {
      const [patientId, doctorId, date, fromTime, toTime] = params;
      const status = statement.match(/'(waiting|offered|booked|cancelled)'/i)?.[1];
      entries.push({ id: 1, patientId, doctorId, date, fromTime: fromTime.slice(0, 5), toTime: toTime.slice(0, 5), status });
      return { rows: [{ id: 1 }] };
    }
    if (/^select\b[\s\S]*\bfrom waitlist_entries\b/i.test(statement)) {
      return { rows: entries.filter((entry) => entry.id === params[0]) };
    }
    assert.fail("Unexpected operation outside registration fixture");
  });

  const { app } = require("../../../server");
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const request = { doctorId: 7, date: "2026-12-10", fromTime: "09:00", toTime: "11:00" };
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/waitlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Demo-User-Id": "4" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(response.status, 201);
    const expected = { id: 1, patientId: 3, ...request, status: "waiting" };
    assert.deepEqual((await response.json()).data, expected);
    assert.deepEqual(entries, [expected]);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
