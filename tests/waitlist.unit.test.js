const assert = require("node:assert/strict");
const { after, mock, test } = require("node:test");
const db = require("../src/db/pool");

const query = mock.method(db, "query", async () => {
  throw new Error("Unexpected database call");
});
const { enroll } = require("../src/services/waitlistService");
after(() => mock.restoreAll());

const input = { patientId: 7, doctorId: 2, date: "2032-02-29", startTime: "08:00", endTime: "09:00" };
const waiting = { id: 42, doctorId: 2, date: input.date, startTime: input.startTime, endTime: input.endTime, status: "waiting" };

function simulateDatabase(implementation) {
  query.mock.resetCalls();
  query.mock.mockImplementation(implementation);
}

test("valid enrollment returns a waiting entry and preserves local date and times", async () => {
  simulateDatabase(async (_sql, params) => {
    assert.deepEqual(params, [input.patientId, input.doctorId, input.date, input.startTime, input.endTime]);
    return [waiting];
  });
  assert.deepEqual(await enroll(input), waiting);
  assert.equal(query.mock.callCount(), 1);
});

for (const [scenario, changes] of [
  ["missing doctor", { doctorId: undefined }],
  ["noninteger doctor", { doctorId: 2.5 }],
  ["nonpositive doctor", { doctorId: 0 }],
  ["doctor outside database integer range", { doctorId: 2147483648 }],
  ["impossible calendar date", { date: "2031-02-29" }],
  ["invalid time", { startTime: "24:00" }],
  ["missing end time", { endTime: undefined }],
  ["equal start and end", { endTime: "08:00" }],
  ["end before start", { endTime: "07:59" }],
]) {
  test(`${scenario} returns 400 without touching storage`, async () => {
    simulateDatabase(async () => { throw new Error("Invalid input reached storage"); });
    await assert.rejects(enroll({ ...input, ...changes }), { statusCode: 400 });
    assert.equal(query.mock.callCount(), 0);
  });
}

test("well-formed but absent doctor returns 404", async () => {
  simulateDatabase(async () => {
    throw Object.assign(new Error("Doctor does not exist"), {
      code: "23503", constraint: "waitlist_entries_doctor_fk",
    });
  });
  await assert.rejects(enroll(input), { statusCode: 404 });
});

test("repeated enrollment returns the existing waiting entry from storage", async () => {
  simulateDatabase(async () => [waiting]);
  const first = await enroll(input);
  const repeated = await enroll(input);
  assert.deepEqual(repeated, first);
  assert.equal(repeated.id, 42);
});

test("unrelated storage error is not reported as missing doctor", async () => {
  const failure = Object.assign(new Error("Patient does not exist"), {
    code: "23503", constraint: "waitlist_entries_patient_id_fkey",
  });
  simulateDatabase(async () => { throw failure; });
  await assert.rejects(enroll(input), (error) => error === failure);
});
