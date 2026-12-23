import { test, after, before } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { createApp } from "../server/app.js";
import { createStore } from "../server/store.js";

// The Twilio phone relay calls HarborVoice with VOICE_TOOLS_TOKEN. That token
// must open the two voice tools and nothing else.
const store = createStore(":memory:");
let server: Server;
let url = "";
const toolsToken = "voice-tools-fixture-token-0123456789";
before(async () => {
  process.env.OPERATOR_TOKEN = "operator-fixture-token";
  process.env.VOICE_TOOLS_TOKEN = toolsToken;
  server = createApp(store).listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.on("listening", resolve));
  const address = server.address();
  url = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}/api`;
});
after(async () => {
  delete process.env.VOICE_TOOLS_TOKEN;
  await new Promise<void>((resolve, reject) =>
    server.close((e) => (e ? reject(e) : resolve())),
  );
  store.close();
});
const call = (method: string, path: string, token: string, body?: unknown) =>
  fetch(url + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

test("the tools token can look up a shipment and request a review", async () => {
  const lookup = await call("POST", "/tools/lookup", toolsToken, {
    reference: "HV-2048",
  });
  assert.equal(lookup.status, 200);
  assert.equal((await lookup.json()).found, true);
  const review = await call("POST", "/escalations", toolsToken, {
    shipmentId: "HV-2048",
    reason: "Caller disputes the customs hold on the phone.",
  });
  assert.equal(review.status, 200);
});

test("the tools token opens nothing else", async () => {
  assert.equal((await call("GET", "/state", toolsToken)).status, 401);
  assert.equal(
    (await call("POST", "/escalations/review", toolsToken, {})).status,
    401,
  );
  assert.equal((await call("GET", "/tools/lookup", toolsToken)).status, 401);
  assert.equal(
    (
      await call("POST", "/tools/lookup", "wrong-token", {
        reference: "HV-2048",
      })
    ).status,
    401,
  );
});

test("the operator token still works for the tools", async () => {
  const r = await call("POST", "/tools/lookup", "operator-fixture-token", {
    reference: "HV-2049",
  });
  assert.equal(r.status, 200);
});
