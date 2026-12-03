const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { createWorkshopApp } = require("./02-t10a-workshop");

const fixture = ["synthetic-test-row"];
const cases = [
  { name: "staff reads fixture", id: "1", status: 200, expectedReads: 1 },
  { name: "patient is denied before reading", id: "2", status: 403, expectedReads: 0 },
  { name: "unauthenticated request is denied before reading", status: 401, expectedReads: 0 },
];

for (const { name, id, status, expectedReads } of cases) {
  test(name, async (t) => {
    let reads = 0;
    const app = createWorkshopApp({ read: async () => { reads += 1; return fixture; } });
    const server = app.listen(0, "127.0.0.1");
    t.after(() => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeIdleConnections?.();
    }));
    await once(server, "listening");

    const headers = id === undefined ? {} : { "X-Demo-User-Id": id };
    const url = `http://127.0.0.1:${server.address().port}/workshop/t10a/staff-read`;
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });
    const body = await response.json();
    assert.equal(response.status, status);
    assert.equal(reads, expectedReads);
    if (expectedReads) {
      assert.deepEqual(body.data, fixture);
    } else {
      assert.equal(Object.hasOwn(body, "data"), false);
    }
  });
}
