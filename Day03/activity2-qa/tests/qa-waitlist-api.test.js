const test = require("node:test");
const assert = require("node:assert/strict");
const { app, migrateAndSeed, pool } = require("../../../server");
const { expireOverdueOffers } = require("../../../src/services/waitlistService");

let server;
let baseUrl;

// Tai khoan seed trong src/db/seed.js:
// user 1 -> patientId 1 (co appointment 1 o slot 2: doctor 1, today, 08:30-09:00, status='booked')
// user 2 -> staff (patientId = null)
// user 3 -> patientId 2 (co appointment 2 o slot 7: doctor 4, today, 15:00-15:30, status='confirmed')
// user 4 -> patientId 3
// user 5 -> patientId 4
// user 6 -> patientId 5
const USER_PATIENT_1 = 1;
const USER_STAFF = 2;
const USER_PATIENT_2 = 3;
const USER_PATIENT_3 = 4;
const USER_PATIENT_4 = 5;
const USER_PATIENT_5 = 6;

function authHeaders(userId) {
  return {
    "Content-Type": "application/json",
    "X-Demo-User-Id": String(userId),
  };
}

async function api(path, options = {}) {
  const start = performance.now();
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const elapsedMs = performance.now() - start;
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body, elapsedMs };
}

async function getDbDate(offsetDays = 0) {
  const result = await pool.query(
    "select to_char(current_date + ($1 * interval '1 day'), 'YYYY-MM-DD') as d",
    [offsetDays],
  );
  return result.rows[0].d;
}

test.before(async () => {
  await migrateAndSeed({ reset: true });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.beforeEach(async () => {
  delete process.env.WAITLIST_OFFER_MINUTES;
  await migrateAndSeed({ reset: true });
});

test.after(async () => {
  delete process.env.WAITLIST_OFFER_MINUTES;
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  await pool.end();
});

/*
 * QA-01: Luong dau-cuoi (E2E API): dang ky waitlist -> patient huy lich -> offer FIFO -> accept -> staff confirm
 * Muc tieu: Xac minh toan bo luong nghiep vu chinh tu US-01 den US-04 hoat dong xuyen suot qua HTTP.
 * BR/AC: BR-01, BR-02, BR-03, BR-05, BR-06, BR-08; AC-01.1, AC-02.1, AC-03.1, AC-04.1, AC-04.2, AC-04.3.
 * Preconditions/Test data:
 *   - Seed: PATIENT_1 giu appointment 1 (slot 2, doctor 1, today, 08:30-09:00, booked).
 *   - PATIENT_2 dang ky waitlist truoc PATIENT_3 cho doctor 1, today, 08:00-10:00.
 * Expected:
 *   - Dang ky waitlist tra 201, status='waiting'.
 *   - PATIENT_1 huy appointment 1 -> chi PATIENT_2 nhan 1 pending offer (han 30 phut), entry PATIENT_2='offered', PATIENT_3='waiting'.
 *   - PATIENT_2 accept -> 200, tao appointment status='booked', type='in_person', slot 2='booked', offer='accepted', entry='booked'.
 *   - PATIENT_2 confirm lich moi -> 403; STAFF confirm -> 200 status='confirmed'; huy lich roi confirm lai -> 409.
 */
test("QA-01 End-to-end flow: register waitlist -> patient cancel -> FIFO offer -> accept -> staff confirm", async () => {
  const today = await getDbDate(0);

  const reg1 = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  assert.equal(reg1.response.status, 201);
  assert.equal(reg1.body.data.status, "waiting");
  assert.equal(reg1.body.data.patientId, 2);

  const reg2 = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  assert.equal(reg2.response.status, 201);

  const cancelRes = await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  assert.equal(cancelRes.response.status, 200);
  assert.equal(cancelRes.body.data.status, "cancelled");

  const offersP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(offersP2.response.status, 200);
  assert.equal(offersP2.body.data.length, 1);
  const offer = offersP2.body.data[0];
  assert.equal(offer.entryId, reg1.body.data.id);
  assert.equal(offer.slotId, 2);
  assert.equal(offer.status, "pending");
  assert.equal(offer.slotStatus, "available");
  assert.equal(
    new Date(offer.expiresAt).getTime() - new Date(offer.offeredAt).getTime(),
    30 * 60 * 1000,
  );

  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP3.response.status, 200);
  assert.equal(offersP3.body.data.length, 0);

  const wlP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  const wlP3 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(wlP2.body.data[0].status, "offered");
  assert.equal(wlP3.body.data[0].status, "waiting");

  const acceptRes = await api(`/api/offers/${offer.id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(acceptRes.response.status, 200);
  assert.equal(acceptRes.body.data.status, "accepted");
  assert.equal(acceptRes.body.data.slotStatus, "booked");
  assert.ok(acceptRes.body.data.respondedAt);
  assert.ok(acceptRes.body.data.appointment);
  assert.equal(acceptRes.body.data.appointment.status, "booked");
  assert.equal(acceptRes.body.data.appointment.type, "in_person");
  assert.equal(acceptRes.body.data.appointment.slotId, 2);
  assert.equal(acceptRes.body.data.appointment.patientId, 2);

  const wlP2After = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(wlP2After.body.data[0].status, "booked");

  const offersP2After = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(offersP2After.body.data.length, 0);

  const newApptId = acceptRes.body.data.appointment.id;
  const patientConfirm = await api(`/api/appointments/${newApptId}/confirm`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: "{}",
  });
  assert.equal(patientConfirm.response.status, 403);

  const staffConfirm = await api(`/api/appointments/${newApptId}/confirm`, {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: "{}",
  });
  assert.equal(staffConfirm.response.status, 200);
  assert.equal(staffConfirm.body.data.status, "confirmed");

  await api(`/api/appointments/${newApptId}/cancel`, {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: "{}",
  });
  const confirmCancelled = await api(`/api/appointments/${newApptId}/confirm`, {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: "{}",
  });
  assert.equal(confirmCancelled.response.status, 409);
});

/*
 * QA-02: Bien khung gio BR-02, dong hang FIFO bang id ASC (BR-03), va khong co ung vien phu hop (AC-02.3)
 * Muc tieu: Kiem tra dieu kien from_time <= slot.start_time < to_time, cung ngay/bac si, thu tu id khi created_at bang nhau, va 0 offer khi khong khop.
 * BR/AC: BR-02, BR-03; AC-02.1, AC-02.3.
 * Preconditions/Test data:
 *   - Slot 2 la doctor 1, today, 08:30-09:00.
 *   - Scenario A: tao waitlist khong khop (khac ngay / khac bac si / toTime == 08:30) -> huy appointment 1.
 *   - Scenario B: chen 2 entry co cung created_at trong DB (fromTime=08:30 khop bien duoi), huy appointment 1.
 * Expected:
 *   - Scenario A: 0 offer duoc tao.
 *   - Scenario B: entry co id nho hon duoc moi.
 */
test("QA-02 Candidate matching boundary (BR-02), tie-break FIFO by id (BR-03), and zero-candidate cancel (AC-02.3)", async () => {
  const today = await getDbDate(0);
  const tomorrow = await getDbDate(1);

  // Khac bac si, khac ngay, va bien tren toTime == startTime (08:30)
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 2, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: tomorrow, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "07:00", toTime: "08:30" }),
  });

  const cancelA = await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  assert.equal(cancelA.response.status, 200);
  const offersCount = await pool.query("select count(*)::int as cnt from waitlist_offers");
  assert.equal(offersCount.rows[0].cnt, 0);

  // Reset va kiem tra dong hang created_at + bien duoi fromTime == startTime (08:30)
  await migrateAndSeed({ reset: true });
  const fixedTs = "2026-12-01T01:00:00.000Z";
  const ins = await pool.query(
    `insert into waitlist_entries (patient_id, doctor_id, date, from_time, to_time, status, created_at)
     values
       (3, 1, $1::date, '08:30'::time, '09:00'::time, 'waiting', $2::timestamptz),
       (2, 1, $1::date, '08:30'::time, '10:00'::time, 'waiting', $2::timestamptz)
     returning id, patient_id`,
    [today, fixedTs],
  );
  const smallerIdRow = ins.rows[0];

  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  const offersP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(offersP3.body.data.length, 1);
  assert.equal(offersP3.body.data[0].entryId, smallerIdRow.id);
  assert.equal(offersP2.body.data.length, 0);
});

/*
 * QA-03: Xem danh sach cho (patient/staff), bo loc staff, va khong lo du lieu benh nhan khac (NFR-04)
 * Muc tieu: Xac minh GET /api/my-waitlist, GET /api/waitlist (?doctorId, ?date), va kiem tra PII trong response cua patient.
 * BR/AC: Spec §5, NFR-04.
 * Preconditions/Test data: PATIENT_2 va PATIENT_3 dang ky waitlist cho cac bac si/ngay khac nhau; PATIENT_1 huy slot 2.
 * Expected:
 *   - GET /api/my-waitlist chi tra entry cua chinh benh nhan do, khong co patientName/patientPhone.
 *   - GET /api/waitlist (staff) tra tat ca entry kem patientName/patientPhone va loc dung theo doctorId, date, hoac ca hai.
 *   - GET /api/my-offers va POST /api/offers/:id/respond khong chua PII cua benh nhan da huy lich.
 */
test("QA-03 Waitlist listing, staff filters, and no cross-patient PII exposure (NFR-04)", async () => {
  const today = await getDbDate(0);
  const tomorrow = await getDbDate(1);

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 2, date: tomorrow, fromTime: "09:00", toTime: "11:00" }),
  });

  const myP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(myP2.response.status, 200);
  assert.equal(myP2.body.data.length, 1);
  assert.equal(myP2.body.data[0].patientId, 2);
  assert.equal(Object.prototype.hasOwnProperty.call(myP2.body.data[0], "patientName"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(myP2.body.data[0], "patientPhone"), false);

  const staffAll = await api("/api/waitlist", { headers: authHeaders(USER_STAFF) });
  assert.equal(staffAll.response.status, 200);
  assert.equal(staffAll.body.data.length, 2);
  assert.ok(staffAll.body.data.every((row) => row.patientName && row.patientPhone));

  const staffDoc1 = await api("/api/waitlist?doctorId=1", { headers: authHeaders(USER_STAFF) });
  assert.equal(staffDoc1.response.status, 200);
  assert.equal(staffDoc1.body.data.length, 1);
  assert.equal(staffDoc1.body.data[0].doctorId, 1);

  const staffTomorrow = await api(`/api/waitlist?date=${tomorrow}`, {
    headers: authHeaders(USER_STAFF),
  });
  assert.equal(staffTomorrow.response.status, 200);
  assert.equal(staffTomorrow.body.data.length, 1);
  assert.equal(staffTomorrow.body.data[0].date, tomorrow);

  const staffCombinedEmpty = await api(`/api/waitlist?doctorId=1&date=${tomorrow}`, {
    headers: authHeaders(USER_STAFF),
  });
  assert.equal(staffCombinedEmpty.response.status, 200);
  assert.equal(staffCombinedEmpty.body.data.length, 0);

  // Kiem tra PII khi nhan offer va respond (khong lo thong tin PATIENT_1 - nguoi huy slot 2)
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const offersP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(offersP2.body.data.length, 1);
  const rawOfferJson = JSON.stringify(offersP2.body.data[0]);
  assert.equal(rawOfferJson.includes("Nguyễn Minh An"), false);
  assert.equal(rawOfferJson.includes("0901 000 001"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(offersP2.body.data[0], "patientName"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(offersP2.body.data[0], "patientPhone"), false);

  const acceptRes = await api(`/api/offers/${offersP2.body.data[0].id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  const rawAcceptJson = JSON.stringify(acceptRes.body.data);
  assert.equal(rawAcceptJson.includes("Nguyễn Minh An"), false);
  assert.equal(rawAcceptJson.includes("0901 000 001"), false);
});

/*
 * QA-04: Tu choi loi moi (decline) -> tra entry ve waiting, moi nguoi ke tiep, khong moi lai cung slot
 * Muc tieu: Xac minh luong decline chuyen tiep offer cho ung vien tiep theo va ngan re-offer cung entry/slot.
 * BR/AC: BR-05, BR-08; AC-02.2, AC-03.2.
 * Preconditions/Test data: PATIENT_2 va PATIENT_3 cho slot 2. PATIENT_1 huy appointment 1.
 * Expected:
 *   - PATIENT_2 decline -> 200, offer 1='declined', appointmentId=null, entry 1 ve 'waiting'.
 *   - PATIENT_3 nhan offer 2 ('pending') cho slot 2.
 *   - PATIENT_3 cung decline -> khong moi lai PATIENT_2 cho slot 2 (0 pending offer).
 */
test("QA-04 Decline offer restores entry to waiting, invites next candidate, and never re-offers same slot", async () => {
  const today = await getDbDate(0);

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offersP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  const offer1Id = offersP2.body.data[0].id;

  const decline1 = await api(`/api/offers/${offer1Id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "decline" }),
  });
  assert.equal(decline1.response.status, 200);
  assert.equal(decline1.body.data.status, "declined");
  assert.equal(decline1.body.data.appointmentId, null);
  assert.ok(decline1.body.data.respondedAt);

  const wlP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(wlP2.body.data[0].status, "waiting");

  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP3.body.data.length, 1);
  assert.equal(offersP3.body.data[0].slotId, 2);

  const decline2 = await api(`/api/offers/${offersP3.body.data[0].id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ action: "decline" }),
  });
  assert.equal(decline2.response.status, 200);

  const offersP2After = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(offersP2After.body.data.length, 0);
});

/*
 * QA-05: Het han qua API respond (ep expires_at trong DB)
 * Muc tieu: Xac minh kiem tra han theo dong ho DB, GET /api/my-offers loai offer qua han, respond tra 409 nhung khong rollback trang thai 'expired', va moi nguoi ke tiep.
 * BR/AC: BR-06, BR-08; AC-03.3, AC-02.2; NFR-01, NFR-03.
 * Preconditions/Test data: PATIENT_2 va PATIENT_3 cho slot 2. Ep expires_at < now() trong PostgreSQL.
 * Expected:
 *   - GET /api/my-offers cua PATIENT_2 tra [].
 *   - accept (va decline tren offer 2 het han) deu tra 409; DB luu status='expired', responded_at=null, entry='waiting'.
 *   - Ung vien ke tiep duoc moi ngay.
 */
test("QA-05 Expired offer via respond: hidden from my-offers, returns 409, persists expired, and invites next", async () => {
  const today = await getDbDate(0);

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offer1 = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0];
  await pool.query("update waitlist_offers set expires_at = now() - interval '2 minutes' where id = $1", [
    offer1.id,
  ]);

  const activeP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(activeP2.response.status, 200);
  assert.equal(activeP2.body.data.length, 0);

  const acceptLate = await api(`/api/offers/${offer1.id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(acceptLate.response.status, 409);

  const dbOffer1 = await pool.query(
    "select status, responded_at, appointment_id from waitlist_offers where id = $1",
    [offer1.id],
  );
  assert.equal(dbOffer1.rows[0].status, "expired");
  assert.equal(dbOffer1.rows[0].responded_at, null);
  assert.equal(dbOffer1.rows[0].appointment_id, null);

  const wlP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(wlP2.body.data[0].status, "waiting");

  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP3.body.data.length, 1);
  const offer2 = offersP3.body.data[0];

  await pool.query("update waitlist_offers set expires_at = now() - interval '1 second' where id = $1", [
    offer2.id,
  ]);
  const declineLate = await api(`/api/offers/${offer2.id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ action: "decline" }),
  });
  assert.equal(declineLate.response.status, 409);
  const dbOffer2 = await pool.query("select status from waitlist_offers where id = $1", [offer2.id]);
  assert.equal(dbOffer2.rows[0].status, "expired");
});

/*
 * QA-06: Het han qua tac vu sweep expireOverdueOffers() va cau hinh WAITLIST_OFFER_MINUTES
 * Muc tieu: Xac minh bien moi truong WAITLIST_OFFER_MINUTES thay doi TTL offer va sweep xu ly dung, idempotent.
 * BR/AC: BR-06, BR-08; AC-02.2; NFR-07; Spec §6.
 * Preconditions/Test data: Dat WAITLIST_OFFER_MINUTES="10", co 2 ung vien cho slot 2. Ep expires_at qua han roi goi sweep.
 * Expected:
 *   - TTL = 10 phut.
 *   - Sweep lan 1: expiredCount=1, reofferedCount=1; offer 1='expired', entry 1='waiting', PATIENT_3 nhan offer moi.
 *   - Sweep lan 2: expiredCount=0, reofferedCount=0.
 */
test("QA-06 Expiry sweep expireOverdueOffers and WAITLIST_OFFER_MINUTES configuration", async () => {
  process.env.WAITLIST_OFFER_MINUTES = "10";
  const today = await getDbDate(0);

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offer1 = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0];
  assert.equal(
    new Date(offer1.expiresAt).getTime() - new Date(offer1.offeredAt).getTime(),
    10 * 60 * 1000,
  );

  await pool.query("update waitlist_offers set expires_at = now() - interval '1 minute' where id = $1", [
    offer1.id,
  ]);
  process.env.WAITLIST_OFFER_MINUTES = "30";

  const sweep1 = await expireOverdueOffers();
  assert.equal(sweep1.expiredCount, 1);
  assert.equal(sweep1.reofferedCount, 1);

  const row1 = await pool.query("select status from waitlist_offers where id = $1", [offer1.id]);
  assert.equal(row1.rows[0].status, "expired");

  const wlP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(wlP2.body.data[0].status, "waiting");

  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP3.body.data.length, 1);
  assert.equal(offersP3.body.data[0].slotId, 2);

  const sweep2 = await expireOverdueOffers();
  assert.equal(sweep2.expiredCount, 0);
  assert.equal(sweep2.reofferedCount, 0);
});

/*
 * QA-07: Slot bi dat truc tiep truoc khi benh nhan accept offer (BR-07, AC-03.4)
 * Muc tieu: Xac minh khong giu slot khi moi; neu nguoi khac dat thang slot, accept tra 409, offer='failed', khong tao lich thu hai.
 * BR/AC: BR-07; AC-03.4.
 * Preconditions/Test data: PATIENT_2 nhan offer slot 2; PATIENT_4 dat slot 2 qua POST /api/appointments; sau do PATIENT_2 accept.
 * Expected:
 *   - Dat truc tiep thanh cong (201).
 *   - PATIENT_2 accept -> 409, offer='failed', appointment_id=null, entry='waiting', chi co 1 lich hoat dong tren slot 2.
 */
test("QA-07 Direct booking before offer accept yields 409 and marks offer failed (AC-03.4)", async () => {
  const today = await getDbDate(0);

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offerId = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0].id;

  const directBook = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ slotId: 2, type: "online" }),
  });
  assert.equal(directBook.response.status, 201);

  const acceptRes = await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(acceptRes.response.status, 409);

  const dbOffer = await pool.query("select status, appointment_id from waitlist_offers where id = $1", [
    offerId,
  ]);
  assert.equal(dbOffer.rows[0].status, "failed");
  assert.equal(dbOffer.rows[0].appointment_id, null);

  const wlP2 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  assert.equal(wlP2.body.data[0].status, "waiting");

  const activeAppts = await pool.query(
    "select count(*)::int as cnt from appointments where slot_id = 2 and status in ('booked', 'confirmed')",
  );
  assert.equal(activeAppts.rows[0].cnt, 1);
});

/*
 * QA-08: Kiem tra trung gio (BR-04, AC-02.5, AC-03.6) va bien lien ke khong trung
 * Muc tieu:
 *   - Phan A: Ung vien co lich hoat dong giao nhau bi bo qua khi chon ung vien; lich lien ke (08:00-08:30 vs 08:30-09:00) KHONG bi coi la trung.
 *   - Phan B: Ung vien phat sinh lich trung gio sau khi nhan offer -> accept tra 409, offer='failed', moi nguoi ke tiep.
 * BR/AC: BR-04; AC-02.5, AC-03.6.
 * Preconditions/Test data: Tao slot bo sung o bac si 2 de dat lich trung/lien ke cho ung vien.
 * Expected:
 *   - Phan A: ung vien 1 (08:45-09:15) bi bo qua; ung vien 2 (co lich lien ke 08:00-08:30) van duoc moi.
 *   - Phan B: accept khi da co lich trung -> 409, offer 1='failed', entry 1='waiting', PATIENT_3 nhan offer moi.
 */
test("QA-08 Overlapping appointments: skip on offer (with adjacent non-overlap) and fail on accept", async () => {
  const today = await getDbDate(0);

  // Phan A: PATIENT_2 co lich trung 08:45-09:15; PATIENT_3 co lich lien ke 08:00-08:30 (khong trung 08:30-09:00)
  const overlapSlot = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 2, date: today, startTime: "08:45", endTime: "09:15" }),
  });
  await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ slotId: overlapSlot.body.data.id, type: "in_person" }),
  });

  const adjSlot = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 2, date: today, startTime: "08:00", endTime: "08:30" }),
  });
  await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ slotId: adjSlot.body.data.id, type: "online" }),
  });

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offersP2 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  const offersP3 = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP2.body.data.length, 0);
  assert.equal(offersP3.body.data.length, 1);

  // Phan B: Reset, PATIENT_2 nhan offer truoc roi moi dat lich trung gio -> accept bi 409, chuyen moi PATIENT_3
  await migrateAndSeed({ reset: true });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  const offerP2 = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0];

  const conflictSlot = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 2, date: today, startTime: "08:30", endTime: "09:00" }),
  });
  await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ slotId: conflictSlot.body.data.id, type: "in_person" }),
  });

  const acceptConflict = await api(`/api/offers/${offerP2.id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(acceptConflict.response.status, 409);

  const dbOffer = await pool.query("select status from waitlist_offers where id = $1", [offerP2.id]);
  assert.equal(dbOffer.rows[0].status, "failed");

  const offersP3Next = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) });
  assert.equal(offersP3Next.body.data.length, 1);
  assert.equal(offersP3Next.body.data[0].slotId, 2);
});

/*
 * QA-09: Phan quyen (RBAC), xac thuc header va quyen so huu offer
 * Muc tieu: Kiem tra chan 401 khi thieu/sai auth, 403 khi sai role hoac tac dong offer cua benh nhan khac.
 * BR/AC: AC-01.4, AC-03.5; Spec §5; NFR-04.
 * Preconditions/Test data: PATIENT_2 nhan 1 pending offer cho slot 2.
 * Expected:
 *   - Thieu/sai X-Demo-User-Id -> 401.
 *   - Staff goi 4 endpoint patient -> 403; Patient goi GET /api/waitlist -> 403.
 *   - PATIENT_3 respond vao offer cua PATIENT_2 (ca khi pending lan sau khi da het han/accepted) -> 403.
 */
test("QA-09 Authorization: 401 unauthenticated, 403 RBAC patient/staff, and 403 other patient offer", async () => {
  const today = await getDbDate(0);

  // 401 unauthenticated
  assert.equal((await api("/api/my-waitlist")).response.status, 401);
  assert.equal(
    (await api("/api/my-offers", { headers: { "X-Demo-User-Id": "not-a-num" } })).response.status,
    401,
  );
  assert.equal(
    (await api("/api/waitlist", { headers: authHeaders(9999) })).response.status,
    401,
  );

  // 403 RBAC
  assert.equal(
    (
      await api("/api/waitlist", {
        method: "POST",
        headers: authHeaders(USER_STAFF),
        body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
      })
    ).response.status,
    403,
  );
  assert.equal((await api("/api/my-waitlist", { headers: authHeaders(USER_STAFF) })).response.status, 403);
  assert.equal((await api("/api/my-offers", { headers: authHeaders(USER_STAFF) })).response.status, 403);
  assert.equal(
    (
      await api("/api/offers/1/respond", {
        method: "POST",
        headers: authHeaders(USER_STAFF),
        body: JSON.stringify({ action: "accept" }),
      })
    ).response.status,
    403,
  );
  assert.equal((await api("/api/waitlist", { headers: authHeaders(USER_PATIENT_1) })).response.status, 403);

  // Tao offer cho PATIENT_2
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const offerId = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0].id;

  // PATIENT_3 khong duoc respond offer cua PATIENT_2
  const wrongOwner = await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(wrongOwner.response.status, 403);

  // Ngay ca sau khi offer da accept, PATIENT_3 van bi chan 403 (khong lo trang thai 409)
  await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  const wrongOwnerAfter = await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ action: "decline" }),
  });
  assert.equal(wrongOwnerAfter.response.status, 403);
});

/*
 * QA-10: Validation dau vao & trang thai loi (400, 404, 409)
 * Muc tieu: Kiem tra thieu truong, ngay/gio sai, id khong phai so/am/0, doctor khong ton tai, action sai, offer khong ton tai/khong con pending.
 * BR/AC: AC-01.2, AC-01.3, AC-03.5; Spec §5.
 * Preconditions/Test data: Du lieu seed + 1 offer cua PATIENT_2.
 * Expected:
 *   - POST /api/waitlist: thieu truong, ngay sai (2026-02-29, 2026-13-01, 10-12-2026), gio sai (25:00, 09:60, 9:00), fromTime >= toTime, doctorId ("abc", 0, -1, 1.5) -> 400; doctorId=9999 -> 404.
 *   - GET /api/waitlist: doctorId=abc, doctorId=0, date=2026-02-30 -> 400.
 *   - POST /api/offers/:id/respond: thieu action / action sai ("reject", "ACCEPT", 123) -> 400; :id=9999 hoac :id="abc" -> 404; respond lai offer da accept/decline -> 409.
 */
test("QA-10 Input validation: missing fields, invalid dates/times, non-numeric IDs, bad actions, 404 & 409 states", async () => {
  const today = await getDbDate(0);

  const invalidWaitlistPayloads = [
    {},
    { date: today, fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, date: today, toTime: "10:00" },
    { doctorId: 1, date: today, fromTime: "09:00" },
    { doctorId: "abc", date: today, fromTime: "09:00", toTime: "10:00" },
    { doctorId: 0, date: today, fromTime: "09:00", toTime: "10:00" },
    { doctorId: -1, date: today, fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1.5, date: today, fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, date: "2026-02-29", fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, date: "2026-13-01", fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, date: "10-12-2026", fromTime: "09:00", toTime: "10:00" },
    { doctorId: 1, date: today, fromTime: "25:00", toTime: "26:00" },
    { doctorId: 1, date: today, fromTime: "09:60", toTime: "10:00" },
    { doctorId: 1, date: today, fromTime: "9:00", toTime: "10:00" },
    { doctorId: 1, date: today, fromTime: "10:00", toTime: "10:00" },
    { doctorId: 1, date: today, fromTime: "11:00", toTime: "09:00" },
  ];

  for (const payload of invalidWaitlistPayloads) {
    const res = await api("/api/waitlist", {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify(payload),
    });
    assert.equal(res.response.status, 400, `Expected 400 for payload ${JSON.stringify(payload)}`);
    assert.ok(res.body.error);
  }

  const missingDoctor = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 9999, date: today, fromTime: "09:00", toTime: "10:00" }),
  });
  assert.equal(missingDoctor.response.status, 404);

  // Staff query validation
  assert.equal((await api("/api/waitlist?doctorId=abc", { headers: authHeaders(USER_STAFF) })).response.status, 400);
  assert.equal((await api("/api/waitlist?doctorId=0", { headers: authHeaders(USER_STAFF) })).response.status, 400);
  assert.equal((await api("/api/waitlist?date=2026-02-30", { headers: authHeaders(USER_STAFF) })).response.status, 400);

  // Tao offer de test /api/offers/:id/respond validation
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const offerId = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0].id;

  for (const badBody of [{}, { action: "" }, { action: "reject" }, { action: "ACCEPT" }, { action: 123 }]) {
    const res = await api(`/api/offers/${offerId}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify(badBody),
    });
    assert.equal(res.response.status, 400, `Expected 400 for body ${JSON.stringify(badBody)}`);
  }

  for (const missingOfferId of ["9999", "abc", "0", "-5"]) {
    const res = await api(`/api/offers/${missingOfferId}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    });
    assert.equal(res.response.status, 404, `Expected 404 for offerId=${missingOfferId}`);
  }

  // Accept lan 1 -> 200, respond lan 2 -> 409 (khong con pending)
  assert.equal(
    (
      await api(`/api/offers/${offerId}/respond`, {
        method: "POST",
        headers: authHeaders(USER_PATIENT_2),
        body: JSON.stringify({ action: "accept" }),
      })
    ).response.status,
    200,
  );
  const respondNonPending = await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "decline" }),
  });
  assert.equal(respondNonPending.response.status, 409);
});

/*
 * QA-11: Kiem tra bien so nguyen vuot nguong INT32 (overflow) cho doctorId va offerId
 * Muc tieu: Xac minh he thong khong tra loi 500 PostgreSQL raw error khi client gui ID nguyen duong > 2147483647.
 * BR/AC: AC-01.2, AC-01.3, AC-03.5; Spec §5 (ma loi chi cho phep 400/404).
 * Preconditions/Test data: doctorId=9999999999 (POST & GET), offerId=9999999999 (POST).
 * Expected: Tra ve loi client hop le (400 hoac 404), TUYET DOI KHONG tra 500.
 */
test("QA-11 Boundary validation: oversized integer ID (> INT32 max) should not return HTTP 500", async (t) => {
  const today = await getDbDate(0);

  const postOversizedDoctor = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({
      doctorId: 9999999999,
      date: today,
      fromTime: "09:00",
      toTime: "10:00",
    }),
  });

  const getOversizedDoctor = await api("/api/waitlist?doctorId=9999999999", {
    headers: authHeaders(USER_STAFF),
  });

  const respondOversizedOffer = await api("/api/offers/9999999999/respond", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });

  t.diagnostic(
    `INT32 overflow statuses: POST /api/waitlist=${postOversizedDoctor.response.status}, GET /api/waitlist=${getOversizedDoctor.response.status}, POST /api/offers/:id/respond=${respondOversizedOffer.response.status}`,
  );

  assert.ok(
    [400, 404].includes(postOversizedDoctor.response.status),
    `Expected 400 or 404 for oversized doctorId, got ${postOversizedDoctor.response.status}: ${JSON.stringify(postOversizedDoctor.body)}`,
  );
  assert.ok(
    [400, 404].includes(getOversizedDoctor.response.status),
    `Expected 400 or 404 for oversized query doctorId, got ${getOversizedDoctor.response.status}: ${JSON.stringify(getOversizedDoctor.body)}`,
  );
  assert.ok(
    [400, 404].includes(respondOversizedOffer.response.status),
    `Expected 400 or 404 for oversized offerId, got ${respondOversizedOffer.response.status}: ${JSON.stringify(respondOversizedOffer.body)}`,
  );
});

/*
 * QA-12: Staff huy lich khong kich hoat waitlist (BR-01, AC-02.4)
 * Muc tieu: Xac minh khi staff huy ca lich 'booked' va 'confirmed' du co waitlist phu hop, khong tao bat ky offer nao.
 * BR/AC: BR-01; AC-02.4.
 * Preconditions/Test data: PATIENT_3 va PATIENT_4 dang ky waitlist khop slot 2 (booked) va slot 7 (confirmed). STAFF huy ca 2 lich.
 * Expected:
 *   - Ca 2 lenh huy tra 200 (status='cancelled').
 *   - 0 offer duoc tao trong waitlist_offers; tat ca entry giu nguyen 'waiting'.
 */
test("QA-12 Staff cancelling booked or confirmed appointment does NOT trigger waitlist offer (BR-01)", async () => {
  const today = await getDbDate(0);

  // Slot 2: doctor 1, today, 08:30-09:00 (appointment 1 booked)
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  // Slot 7: doctor 4, today, 15:00-15:30 (appointment 2 confirmed)
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ doctorId: 4, date: today, fromTime: "14:00", toTime: "16:00" }),
  });

  const c1 = await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: "{}",
  });
  const c2 = await api("/api/appointments/2/cancel", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: "{}",
  });
  assert.equal(c1.response.status, 200);
  assert.equal(c2.response.status, 200);

  const offerCnt = await pool.query("select count(*)::int as cnt from waitlist_offers");
  assert.equal(offerCnt.rows[0].cnt, 0);

  const wlP3 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_3) });
  const wlP4 = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_4) });
  assert.equal(wlP3.body.data[0].status, "waiting");
  assert.equal(wlP4.body.data[0].status, "waiting");
});

/*
 * QA-13: Race conditions - hai accept / direct-book song song (NFR-02, BR-04, BR-07)
 * Muc tieu: Xac minh an toan dong thoi khi:
 *   (a) accept offer song song voi dat truc tiep cung slot;
 *   (b) hai request accept song song tren cung 1 offerId;
 *   (c) cung benh nhan accept song song 2 offer khac slot nhung trung khung gio.
 * BR/AC: BR-04, BR-07; NFR-01, NFR-02.
 * Preconditions/Test data: Moi kich ban dung du lieu sach va goi Promise.all.
 * Expected:
 *   - (a) Dung 1 thanh cong (200/201) va 1 409; chi 1 lich hoat dong tren slot 2.
 *   - (b) Dung [200, 409]; chi 1 lich hoat dong tren slot 2.
 *   - (c) Dung [200, 409]; chi 1 lich hoat dong cua benh nhan trong khung gio do.
 */
test("QA-13 Concurrency: parallel accept vs direct-book, double accept same offer, and parallel overlapping accepts", async () => {
  const today = await getDbDate(0);

  // (a) accept vs direct-book
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const offerA = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0].id;

  const [resAccept, resDirect] = await Promise.all([
    api(`/api/offers/${offerA}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    }),
    api("/api/appointments", {
      method: "POST",
      headers: authHeaders(USER_PATIENT_4),
      body: JSON.stringify({ slotId: 2, type: "online" }),
    }),
  ]);
  const statusesA = [resAccept.response.status, resDirect.response.status].sort();
  assert.ok(
    (statusesA[0] === 200 && statusesA[1] === 409) || (statusesA[0] === 201 && statusesA[1] === 409),
    `Expected [200/201, 409], got ${statusesA.join(",")}`,
  );
  const cntA = await pool.query(
    "select count(*)::int as cnt from appointments where slot_id = 2 and status in ('booked', 'confirmed')",
  );
  assert.equal(cntA.rows[0].cnt, 1);

  // (b) double accept on same offerId
  await migrateAndSeed({ reset: true });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const offerB = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data[0].id;

  const [b1, b2] = await Promise.all([
    api(`/api/offers/${offerB}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    }),
    api(`/api/offers/${offerB}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    }),
  ]);
  assert.deepEqual([b1.response.status, b2.response.status].sort(), [200, 409]);

  // (c) cung 1 benh nhan accept song song 2 offer trung gio
  await migrateAndSeed({ reset: true });
  const extraSlot = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 2, date: today, startTime: "08:30", endTime: "09:00" }),
  });
  const extraAppt = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ slotId: extraSlot.body.data.id, type: "in_person" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 2, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  await api(`/api/appointments/${extraAppt.body.data.id}/cancel`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: "{}",
  });

  const twoOffers = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  assert.equal(twoOffers.length, 2);

  const [c1, c2] = await Promise.all([
    api(`/api/offers/${twoOffers[0].id}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    }),
    api(`/api/offers/${twoOffers[1].id}/respond`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_2),
      body: JSON.stringify({ action: "accept" }),
    }),
  ]);
  assert.deepEqual([c1.response.status, c2.response.status].sort(), [200, 409]);
});

/*
 * QA-14: Race condition - huy lich song song (cung lich hen va 2 lich hen khac nhau cung khop waitlist)
 * Muc tieu: Xac minh khong sinh duplicate offer hay deadlock khi huy song song.
 * BR/AC: BR-05; NFR-01, NFR-02.
 * Preconditions/Test data:
 *   - (a) 2 request huy song song tren cung appointment 1 khi co ung vien waiting.
 *   - (b) 2 benh nhan huy song song 2 slot khac nhau cua cung bac si 1 (08:30-09:00 va 09:00-09:30) khi co 2 ung vien waiting.
 * Expected:
 *   - (a) [200, 409] va dung 1 pending offer cho slot 2.
 *   - (b) Ca 2 deu 200; moi ung vien nhan toi da 1 offer khac nhau (khong deadlock, khong bo sot hay double-offer cung entry).
 */
test("QA-14 Concurrency: parallel cancel on same appointment and parallel cancels sharing waitlist", async () => {
  const today = await getDbDate(0);

  // (a) Huy song song cung appointment 1
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  const [cancel1, cancel2] = await Promise.all([
    api("/api/appointments/1/cancel", {
      method: "POST",
      headers: authHeaders(USER_PATIENT_1),
      body: "{}",
    }),
    api("/api/appointments/1/cancel", {
      method: "POST",
      headers: authHeaders(USER_PATIENT_1),
      body: "{}",
    }),
  ]);
  assert.deepEqual([cancel1.response.status, cancel2.response.status].sort(), [200, 409]);

  const offerCnt = await pool.query(
    "select count(*)::int as cnt from waitlist_offers where slot_id = 2 and status = 'pending'",
  );
  assert.equal(offerCnt.rows[0].cnt, 1);

  // (b) Huy song song 2 lich hen khac nhau cua cung bac si 1, khop chung waitlist 2 nguoi
  await migrateAndSeed({ reset: true });
  const slotB = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 1, date: today, startTime: "09:00", endTime: "09:30" }),
  });
  const apptB = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ slotId: slotB.body.data.id, type: "in_person" }),
  });

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  const [pCancelA, pCancelB] = await Promise.all([
    api("/api/appointments/1/cancel", {
      method: "POST",
      headers: authHeaders(USER_PATIENT_1),
      body: "{}",
    }),
    api(`/api/appointments/${apptB.body.data.id}/cancel`, {
      method: "POST",
      headers: authHeaders(USER_PATIENT_4),
      body: "{}",
    }),
  ]);
  assert.equal(pCancelA.response.status, 200);
  assert.equal(pCancelB.response.status, 200);

  const offersAfter = await pool.query("select entry_id, slot_id, status from waitlist_offers order by id");
  assert.equal(offersAfter.rows.length, 2);
  const distinctEntries = new Set(offersAfter.rows.map((r) => r.entry_id));
  const distinctSlots = new Set(offersAfter.rows.map((r) => r.slot_id));
  assert.equal(distinctEntries.size, 2);
  assert.equal(distinctSlots.size, 2);
});

/*
 * QA-15 [CHARACTERIZATION / OBSERVED BEHAVIOR - Chưa có spec]: Kiem chung thuc nghiem LR-01
 * Muc tieu: Ghi nhan hanh vi thuc te khi benh nhan vua huy lich (PATIENT_1) da co entry waiting khop chinh slot vua huy.
 * BR/AC: Chua co quy dinh trong spec (LR-01 / OQ-07); KHONG tinh Pass/Fail theo spec.
 * Preconditions/Test data:
 *   - PATIENT_1 dang giu appointment 1 (slot 2: doctor 1, today, 08:30-09:00).
 *   - PATIENT_1 dang ky waitlist khop slot 2 truoc, sau do PATIENT_2 cung dang ky waitlist khop slot 2.
 *   - PATIENT_1 huy appointment 1.
 * Expected (Observed behavior recording):
 *   - Ghi nhan xem PATIENT_1 co duoc moi lai chinh slot 2 vua huy hay khong va tac dong len PATIENT_2.
 */
test("QA-15 [CHARACTERIZATION - LR-01] Observed behavior: cancelling patient with matching waitlist entry", async (t) => {
  const today = await getDbDate(0);

  const eSelf = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  assert.equal(eSelf.response.status, 201);

  const eOther = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  assert.equal(eOther.response.status, 201);

  const cancelRes = await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  assert.equal(cancelRes.response.status, 200);

  const offersSelf = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_1) })).body.data;
  const offersOther = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data;

  t.diagnostic(
    `LR-01 OBSERVED: selfOffers=${offersSelf.length} (slotId=${offersSelf[0]?.slotId}, status=${offersSelf[0]?.status}), patient2Offers=${offersOther.length}`,
  );
  // Ghi nhan thuc te khach quan: he thong hien tai moi lai chinh PATIENT_1 va khong moi PATIENT_2
  assert.ok(offersSelf.length === 1 || offersOther.length === 1);
});

/*
 * QA-16: Kiem chung thuc nghiem LR-02 (Slot o qua khu)
 * Muc tieu: Kiem tra he thong khong phat hanh loi moi cho slot da qua (date < current_date) khi benh nhan huy lich.
 * BR/AC: Tinh dung dan mien nghiep vu (Correctness) & LR-02 trong review-report.md (slot hoat dong phai >= current_date).
 * Preconditions/Test data:
 *   - Tao slot qua khu (yesterday, 08:30-09:00) cho doctor 1, PATIENT_1 dat lich tren slot do.
 *   - PATIENT_2 dang ky waitlist cho ngay yesterday (neu API cho phep) roi PATIENT_1 huy lich.
 * Expected:
 *   - Slot qua khu KHONG duoc phat hanh waitlist offer (offersP2.length === 0).
 *   - Luu y: Neu thuc te tao offer (theo LR-02 da ghi trong review-report), test nay giu FAIL de bao defect trung thuc.
 */
test("QA-16 [LR-02] Past slot cancellation should NOT trigger waitlist offer", async (t) => {
  const yesterday = await getDbDate(-1);

  const pastSlot = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 1, date: yesterday, startTime: "08:30", endTime: "09:00" }),
  });
  assert.equal(pastSlot.response.status, 201);

  const pastAppt = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: JSON.stringify({ slotId: pastSlot.body.data.id, type: "in_person" }),
  });
  assert.equal(pastAppt.response.status, 201);

  const regPastWaitlist = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: yesterday, fromTime: "08:00", toTime: "10:00" }),
  });
  t.diagnostic(`LR-02 POST /api/waitlist (past date=${yesterday}) status=${regPastWaitlist.response.status}`);

  const cancelPast = await api(`/api/appointments/${pastAppt.body.data.id}/cancel`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  assert.equal(cancelPast.response.status, 200);

  const offersP2 = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  t.diagnostic(`LR-02 offers created for past slot: count=${offersP2.length}`);
  assert.equal(
    offersP2.length,
    0,
    `Defect LR-02: He thong da tao ${offersP2.length} pending offer cho slot qua khu (${yesterday})`,
  );
});

/*
 * QA-17: Kiem chung thuc nghiem LR-03 (Offer pending ton dong sau khi slot bi dat truc tiep)
 * Muc tieu: Kiem chung hanh vi da chap nhan theo thiet ke LR-03 va tac dong phu khi co slot khac trong cung khung gio duoc huy.
 * BR/AC: BR-07, AC-03.4, LR-03 trong review-report.md.
 * Preconditions/Test data:
 *   - PATIENT_2 va PATIENT_3 cung cho doctor 1, today, 08:00-10:00.
 *   - PATIENT_1 huy slot 2 (08:30-09:00) -> PATIENT_2 nhan Offer 1 (entry='offered').
 *   - PATIENT_4 dat truc tiep slot 2 -> slot 2='booked'.
 *   - Sau do mot slot khac trong cung khung gio (slot moi 09:00-09:30 cua PATIENT_5) bi huy.
 * Expected:
 *   - Theo LR-03: Offer 1 van 'pending' trong GET /api/my-offers voi slotStatus='booked' cho toi khi accept (409 -> 'failed') hoac het han.
 *   - Ghi nhan tac dong phu: do entry cua PATIENT_2 dang 'offered' tren slot 2 da mat, slot moi 09:00-09:30 bi chuyen cho PATIENT_3 thay vi PATIENT_2.
 */
test("QA-17 [LR-03] Stale pending offer persists after direct booking and blocks entry until resolved", async (t) => {
  const today = await getDbDate(0);

  const slotExtra = await api("/api/slots", {
    method: "POST",
    headers: authHeaders(USER_STAFF),
    body: JSON.stringify({ doctorId: 1, date: today, startTime: "09:00", endTime: "09:30" }),
  });
  const apptExtra = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_5),
    body: JSON.stringify({ slotId: slotExtra.body.data.id, type: "in_person" }),
  });

  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_3),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });

  // PATIENT_1 huy slot 2 -> PATIENT_2 nhan Offer 1
  await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });

  // PATIENT_4 dat truc tiep slot 2
  const directBook = await api("/api/appointments", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_4),
    body: JSON.stringify({ slotId: 2, type: "online" }),
  });
  assert.equal(directBook.response.status, 201);

  // Kiem tra trang thai Offer 1 & Entry 1 ngay sau khi slot 2 bi dat truc tiep
  const offersP2 = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  assert.equal(offersP2.length, 1);
  assert.equal(offersP2[0].status, "pending");
  assert.equal(offersP2[0].slotStatus, "booked");

  const wlP2 = (await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  assert.equal(wlP2[0].status, "offered");

  // PATIENT_5 huy slot 09:00-09:30 -> quan sat xem ai nhan offer moi
  await api(`/api/appointments/${apptExtra.body.data.id}/cancel`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_5),
    body: "{}",
  });

  const offersP2AfterSlotExtra = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  const offersP3AfterSlotExtra = (await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_3) })).body.data;
  t.diagnostic(
    `LR-03 OBSERVED SIDE-EFFECT: PATIENT_2 offers=${offersP2AfterSlotExtra.length} (only slot ${offersP2AfterSlotExtra[0]?.slotId}), PATIENT_3 got slot=${offersP3AfterSlotExtra[0]?.slotId}`,
  );
  assert.equal(offersP2AfterSlotExtra.length, 1);
  assert.equal(offersP3AfterSlotExtra.length, 1);
  assert.equal(offersP3AfterSlotExtra[0].slotId, slotExtra.body.data.id);

  // Khi PATIENT_2 bam accept vao Offer 1 -> 409, Offer 1 thanh failed, Entry 1 quay ve waiting
  const lateAccept = await api(`/api/offers/${offersP2[0].id}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });
  assert.equal(lateAccept.response.status, 409);

  const wlP2Final = (await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) })).body.data;
  assert.equal(wlP2Final[0].status, "waiting");
});

/*
 * QA-18: Kiem tra thoi gian phan hoi API tren du lieu seed (NFR-06 < 500ms)
 * Muc tieu: Do latency thuc te cua 5 API moi + API huy lich kich hoat offer tren PostgreSQL cuc bo.
 * BR/AC: NFR-06 (< 500 ms tren du lieu seed).
 * Preconditions/Test data: Du lieu seed sach.
 * Expected: Tat ca request trong luong chuan deu co elapsedMs < 500.
 */
test("QA-18 Performance check (NFR-06): waitlist & offer endpoints respond under 500ms on seed data", async (t) => {
  const today = await getDbDate(0);

  const rPost = await api("/api/waitlist", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ doctorId: 1, date: today, fromTime: "08:00", toTime: "10:00" }),
  });
  const rMyWl = await api("/api/my-waitlist", { headers: authHeaders(USER_PATIENT_2) });
  const rStaffWl = await api("/api/waitlist", { headers: authHeaders(USER_STAFF) });
  const rCancel = await api("/api/appointments/1/cancel", {
    method: "POST",
    headers: authHeaders(USER_PATIENT_1),
    body: "{}",
  });
  const rMyOffers = await api("/api/my-offers", { headers: authHeaders(USER_PATIENT_2) });
  const offerId = rMyOffers.body.data[0].id;
  const rRespond = await api(`/api/offers/${offerId}/respond`, {
    method: "POST",
    headers: authHeaders(USER_PATIENT_2),
    body: JSON.stringify({ action: "accept" }),
  });

  const timings = [
    ["POST /api/waitlist", rPost.elapsedMs],
    ["GET /api/my-waitlist", rMyWl.elapsedMs],
    ["GET /api/waitlist", rStaffWl.elapsedMs],
    ["POST /api/appointments/:id/cancel", rCancel.elapsedMs],
    ["GET /api/my-offers", rMyOffers.elapsedMs],
    ["POST /api/offers/:id/respond", rRespond.elapsedMs],
  ];

  t.diagnostic(`NFR-06 timings (ms): ${timings.map(([k, v]) => `${k}=${v.toFixed(1)}`).join(", ")}`);
  for (const [name, ms] of timings) {
    assert.ok(ms < 500, `${name} took ${ms.toFixed(1)}ms (>= 500ms)`);
  }
});
