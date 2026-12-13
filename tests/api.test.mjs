import test from "node:test";
import assert from "node:assert/strict";
import { calculate, examples, target } from "../lib/model.ts";
const base = (process.env.APP_URL || "http://localhost:3000") + "/api/";
const post = (path, data, cookie = "") =>
  fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(data),
  });
test("Margin, sales target, baseline and conversion cap", () => {
  const d = examples[0],
    r = calculate(d);
  assert.equal(r.after, 2970000);
  assert.equal(r.gain, 346500);
  assert.equal(r.needed, 14);
  assert.equal(target(d).leads, 500);
  assert.equal(calculate({ ...d, seo: 0, site: 0, team: 0 }).delta, 0);
  assert.equal(calculate({ ...d, sales: 300, team: 80 }).nextClose, 1);
  assert.equal(target({ ...d, sales: 0 }).cr, null);
});
test("Browser history, invalid funnel and isolated sessions", async () => {
  const r = await fetch(base + "items"),
    cookie = r.headers.get("set-cookie").split(";")[0];
  const data = { model: examples[0], sector: 0 };
  assert.equal((await post("items", data)).status, 403);
  assert.equal(
    (
      await post(
        "items",
        { ...data, model: { ...data.model, sales: 999 } },
        cookie,
      )
    ).status,
    400,
  );
  assert.deepEqual(
    (await (await post("items", data, cookie)).json())[0].model,
    data.model,
  );
  assert.deepEqual(await (await fetch(base + "items")).json(), []);
});
test("HTML checks and invalid URL rejection", async () => {
  for (const url of [
    "http://example.com",
    "https://localhost",
    "https://127.0.0.1",
  ])
    assert.equal((await post("audit", { url })).status, 422);
  const r = await (
    await post("audit", {
      html: '<html><head><meta name="robots" content="noindex"></head></html>',
    })
  ).json();
  assert.equal(r.results.length, 7);
  assert.equal(r.results[0].status, "issue");
});
