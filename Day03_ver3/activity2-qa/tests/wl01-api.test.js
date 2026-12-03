const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

assert.equal(process.env.WL01_QA_SYNTHETIC, "1", "Use a fresh, isolated synthetic database");
const database = new URL(process.env.DATABASE_URL);
assert.equal(database.hostname, "127.0.0.1");
assert.equal(database.pathname, "/medbook_qa_wl01");
const { app, pool, migrateAndSeed, waitForDatabase } = require("../../../server");
let server;
let base;
let patient;
let staff;
let input;

before(async () => {
  await waitForDatabase();
  const { rows } = await pool.query("select to_regclass('public.users') as existing");
  assert.equal(rows[0].existing, null, "QA database must be fresh");
  await migrateAndSeed();
  const accounts = (await pool.query("select id, role, patient_id from users order by id")).rows;
  patient = accounts.find((user) => user.role === "patient");
  staff = accounts.find((user) => user.role === "staff");
  const [doctor] = (await pool.query("select id from doctors order by id limit 1")).rows;
  input = { doctorId: doctor.id, date: "2032-04-01", startTime: "08:00", endTime: "09:00" };
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

async function post(user, body = input) {
  const headers = { "content-type": "application/json" };
  if (user) headers["X-Demo-User-Id"] = String(user.id);
  const response = await fetch(`${base}/api/waitlist`, { method: "POST", headers, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

async function snapshot() {
  return (await pool.query(`select
    (select jsonb_agg(a order by id) from appointments a) as appointments,
    (select jsonb_agg(s order by id) from slots s) as slots`)).rows;
}

async function entries() {
  return (await pool.query("select * from waitlist_entries order by id")).rows;
}

for (const hasAppointment of [true, false]) {
  test(`QA-0${hasAppointment ? 1 : 2} enroll patient ${hasAppointment ? "with" : "without"} appointment`, async () => {
    if (!hasAppointment) await pool.query("delete from appointments where patient_id = $1", [patient.patient_id]);
    const before = await snapshot();
    assert.equal((before[0].appointments || []).some((item) => item.patient_id === patient.patient_id), hasAppointment);
    const data = { ...input, date: hasAppointment ? input.date : "2032-04-02" };
    const result = await post(patient, data);
    assert.equal(result.status, 200);
    const { id } = result.body.data;
    assert.ok(Number.isInteger(id));
    assert.deepEqual(result.body, { data: { id, ...data, status: "waiting" } });
    const stored = (await pool.query("select patient_id, doctor_id, desired_date::text as date, start_time::text, end_time::text, status from waitlist_entries where id = $1", [id])).rows;
    assert.deepEqual(stored, [{ patient_id: patient.patient_id, doctor_id: data.doctorId, date: data.date, start_time: "08:00:00", end_time: "09:00:00", status: "waiting" }]);
    assert.deepEqual(await snapshot(), before);
  });
}

for (const [id, label, code, actor, change] of [
  [3, "missing date", 400, () => patient, { date: undefined }],
  [4, "end before start", 400, () => patient, { endTime: "07:30" }],
  [5, "absent doctor", 404, () => patient, { doctorId: 2147483647 }],
  [7, "no demo identity", 401, () => null, {}],
  [8, "staff role", 403, () => staff, {}],
]) {
  test(`QA-0${id} ${label}`, async () => {
    const before = await entries();
    const result = await post(actor(), { ...input, date: "2032-04-04", ...change });
    assert.equal(result.status, code);
    assert.equal(typeof result.body.error, "string");
    assert.deepEqual(await entries(), before);
  });
}

test("QA-06 repeat the same enrollment", async () => {
  const data = { ...input, date: "2032-04-03" };
  const before = await snapshot();
  const count = (await entries()).length;
  const first = await post(patient, data);
  const second = await post(patient, data);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.ok(Number.isInteger(first.body.data.id));
  assert.deepEqual(second.body, first.body);
  assert.equal((await entries()).length, count + 1);
  assert.deepEqual(await snapshot(), before);
});
