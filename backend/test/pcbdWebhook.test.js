const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const http = require("node:http");
const test = require("node:test");
const express = require("express");
const pcbdRoutes = require("../routes/pcbdRoutes");

const secret = "test-webhook-secret";

async function withServer(run) {
  const app = express();
  app.use("/pcbd", pcbdRoutes);
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await run(`http://127.0.0.1:${port}/pcbd/webhook`);
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
}

function sign(body) {
  return `sha256=${crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("hex")}`;
}

test("accepts a correctly signed Photo Card BD test event", async () => {
  process.env.PCBD_WEBHOOK_SECRET = secret;
  process.env.FRONTEND_URL = "https://priyobangladesh.com";
  const body = JSON.stringify({ event: "test" });

  await withServer(async (url) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pcbd-event": "test",
        "x-pcbd-signature": sign(body),
      },
      body,
    });

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      ok: true,
      id: 0,
      url: "https://priyobangladesh.com",
    });
  });
});

test("rejects a request with an invalid signature", async () => {
  process.env.PCBD_WEBHOOK_SECRET = secret;
  const body = JSON.stringify({ event: "test" });

  await withServer(async (url) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pcbd-signature": "sha256=invalid",
      },
      body,
    });

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
      ok: false,
      message: "bad signature",
    });
  });
});

test("rejects an event header that does not match the signed body", async () => {
  process.env.PCBD_WEBHOOK_SECRET = secret;
  const body = JSON.stringify({ event: "test" });

  await withServer(async (url) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-pcbd-event": "news",
        "x-pcbd-signature": sign(body),
      },
      body,
    });

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
      ok: false,
      message: "event header mismatch",
    });
  });
});
