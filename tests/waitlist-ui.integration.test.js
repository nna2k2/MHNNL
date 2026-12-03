const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { app, pool, migrateAndSeed } = require("../server");

let server;
let base;

before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

async function snapshot() {
  return (await pool.query(`select
    (select jsonb_agg(a order by id) from appointments a) as appointments,
    (select jsonb_agg(s order by id) from slots s) as slots`)).rows;
}

for (const hasAppointment of [true, false]) {
  test(`patient form submits with ${hasAppointment ? "an existing appointment" : "no appointment"}`, async (t) => {
    const user = (await pool.query("select id, patient_id from users where role = 'patient' order by id limit 1")).rows[0];
    if (!hasAppointment) await pool.query("delete from appointments where patient_id = $1", [user.patient_id]);
    const baseline = await snapshot();
    assert.equal(baseline[0].appointments.some((item) => item.patient_id === user.patient_id), hasAppointment);
    const doctor = (await pool.query("select id from doctors order by id limit 1")).rows[0];
    const fields = Object.fromEntries(Object.entries({ waitlistDoctor: doctor.id, waitlistDate: hasAppointment ? "2032-03-01" : "2032-03-02", waitlistStart: "08:00", waitlistEnd: "09:00", waitlistFeedback: "" }).map(([id, value]) => [id, { value: String(value), textContent: "" }]));
    const transport = globalThis.fetch;
    const html = await (await transport(base)).text();
    assert.match(html, /id="waitlistForm"/);
    for (const id of Object.keys(fields)) assert.ok(html.includes(`id="${id}"`));
    t.mock.method(globalThis, "fetch", (path, options) => transport(new URL(path, base), options));
    const previous = globalThis.document;
    globalThis.document = { getElementById: (id) => fields[id] };
    t.after(() => { globalThis.document = previous; });
    const { state } = await import("../public/js/state.js");
    const { enrollWaitlist } = await import("../public/js/views/patient.js");
    state.user = { id: user.id, role: "patient" };
    let prevented = false;
    await enrollWaitlist({ preventDefault() { prevented = true; } });
    assert.equal(prevented, true);
    assert.equal(fields.waitlistFeedback.textContent, "Đã ghi danh chờ khám. Chưa đặt lịch.");
    const { rows } = await pool.query("select patient_id, doctor_id, desired_date::text as date, start_time::text, end_time::text, status from waitlist_entries where desired_date = $1", [fields.waitlistDate.value]);
    assert.deepEqual(rows, [{ patient_id: user.patient_id, doctor_id: doctor.id, date: fields.waitlistDate.value, start_time: "08:00:00", end_time: "09:00:00", status: "waiting" }]);
    assert.deepEqual(await snapshot(), baseline);
  });
}
