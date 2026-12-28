import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { createServer as vite } from "vite";
import Ajv from "ajv/dist/2020.js";
import spec from "../api/story.openapi.json" with { type: "json" };
import { routes } from "../src/story/routes.ts";
import { online } from "../src/story/client.ts";
import { mountDevice } from "../src/story/device.ts";
import manifest from "../content/manifest.json" with { type: "json" };

test("OpenAPI uses the same five routes and methods as the client", () => {
  assert.deepEqual(
    Object.keys(spec.paths).sort(),
    Object.values(routes)
      .map((r) => r.path)
      .sort(),
  );
  for (const [op, r] of Object.entries(routes)) {
    assert.equal(spec.paths[r.path][r.method.toLowerCase()].operationId, op);
  }
});
test("desktop → Vite proxy → progress service over loopback HTTP", async (t) => {
  const version = manifest.contentVersion;
  const scope = {
    instanceId: "qa",
    playerId: "a",
    worldId: "solo",
    revision: 1,
    contentVersion: version,
  };
  const snapshot = {
    ...scope,
    devices: [],
    theme: "normal",
    mode: "solo",
    canSubmit: false,
  };
  const ajv = new Ajv({ strict: false });
  const validators = new Map();
  function check(schema, data) {
    const id = schema.$ref;
    if (!validators.has(id))
      validators.set(
        id,
        ajv.compile({ $ref: id, components: spec.components }),
      );
    const validate = validators.get(id);
    assert.ok(validate(data), id + " " + ajv.errorsText(validate.errors));
  }
  let loggedIn = false,
    result = "NE";
  const calls = [],
    errors = [];
  const service = createServer(async (req, res) => {
    try {
      const op = spec.paths[req.url][req.method.toLowerCase()];
      calls.push(op.operationId);
      let data;
      if (op.requestBody) {
        let text = "";
        for await (const part of req) text += part;
        data = JSON.parse(text);
        check(op.requestBody.content["application/json"].schema, data);
      }
      function send(value) {
        check(op.responses[200].content["application/json"].schema, value);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(value));
      }
      switch (op.operationId) {
        case "state":
          if (!loggedIn) {
            res.writeHead(204);
            return res.end();
          }
          if (req.headers["if-none-match"] === '"qa-1"') {
            res.writeHead(304);
            return res.end();
          }
          res.setHeader("ETag", '"qa-1"');
          return send(snapshot);
        case "create":
          loggedIn = true;
          snapshot.displayName = data.displayName;
          return send(snapshot);
        case "observe":
          snapshot.revision++;
          snapshot.devices = ["usb.xu"];
          snapshot.canSubmit = true;
          return send(snapshot);
        case "device":
          if (!snapshot.devices.length) {
            res.writeHead(403);
            return res.end();
          }
          return send({
            ...scope,
            revision: snapshot.revision,
            entries: [
              {
                id: "usb.xu.lock",
                parent: "usb.xu",
                kind: "locked",
                name: "回忆录",
              },
            ],
          });
        case "submit":
          if (result === "bad")
            return res.end('{"result":"CE","completion":101}');
          return send({ result, completion: 46 });
      }
    } catch (e) {
      errors.push(e);
      res.writeHead(500);
      res.end();
    }
  });
  service.listen(0, "127.0.0.1");
  await once(service, "listening");
  const old = process.env.STORY_API_TARGET;
  process.env.STORY_API_TARGET = "http://127.0.0.1:" + service.address().port;
  let server;
  t.after(async () => {
    await server?.close();
    service.close();
    if (old === undefined) delete process.env.STORY_API_TARGET;
    else process.env.STORY_API_TARGET = old;
    assert.deepEqual(errors, []);
  });
  server = await vite({
    mode: "online",
    logLevel: "error",
    server: { port: 0, host: "127.0.0.1", hmr: false },
    optimizeDeps: { noDiscovery: true },
  });
  await server.listen();
  const origin = server.resolvedUrls.local[0];
  const statuses = [];
  const client = online(version, async (path, options) => {
    assert.equal(options.credentials, "same-origin");
    const r = await fetch(new URL(path, origin), options);
    statuses.push(r.status);
    return r;
  });
  assert.equal(await client.state(), null);
  assert.equal(
    (await client.create("联调用户", "creation-1")).displayName,
    "联调用户",
  );
  await assert.rejects(client.device());
  assert.deepEqual(await client.state(), snapshot);
  assert.deepEqual(await client.state(), snapshot);
  assert.equal(statuses.at(-1), 304);
  const grant = await client.observe("case.room.note", "read-1");
  assert.equal(mountDevice(grant, await client.device())[1].kind, "locked");
  const answers = ["一", "二", "三", "四"];
  assert.equal((await client.submit(answers, "submit-1")).result, "NE");
  result = "bad";
  await assert.rejects(client.submit(answers, "submit-2"), /格式错误/);
  loggedIn = false;
  assert.equal(await client.state(), null);
  const n = calls.length;
  for (const path of [
    "api/story/v1/console/restore",
    "internal/story/v1/events",
    "api/story/v1/state",
  ]) {
    const r = await fetch(new URL(path, origin), { method: "POST" });
    assert.equal(r.ok, false);
  }
  assert.equal(calls.length, n);
});
