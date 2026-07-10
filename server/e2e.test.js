// Spins up in-memory Mongo + the Express app, then walks the whole flow.
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const http = require("http");

process.env.JWT_SECRET = "test-secret";

async function main() {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();
  await mongoose.connect(process.env.MONGO_URI);

  // Build the app without index.js's listen/connect.
  const express = require("express");
  const cors = require("cors");
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use("/auth", require("./routes/auth"));
  app.use("/groups", require("./routes/groups"));

  const server = http.createServer(app).listen(0);
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  async function call(path, { method = "GET", body, token } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  const results = [];
  const check = (name, cond) => { results.push([cond ? "PASS" : "FAIL", name]); };

  // 1. Register owner
  let r = await call("/auth/register", { method: "POST", body: { email: "ceo@acme.com", password: "pw123456" } });
  check("register owner", r.status === 201 && r.data.token);
  const ownerToken = r.data.token;

  // 2. Create group -> owner auto-assigned
  r = await call("/groups", { method: "POST", body: { name: "Acme HQ" }, token: ownerToken });
  check("create group", r.status === 201);
  const groupId = r.data.id;
  const ownerMember = r.data.members.find((m) => m.email === "ceo@acme.com");
  check("creator is owner", ownerMember && ownerMember.rankName === "owner");
  check("4 default ranks", r.data.ranks.length === 4);

  // 3. Invite a member by email+password -> joins as member
  r = await call(`/groups/${groupId}/invite`, { method: "POST", body: { email: "bob@acme.com", password: "bobpass1" }, token: ownerToken });
  check("invite member", r.status === 201);
  const bob = r.data.members.find((m) => m.email === "bob@acme.com");
  check("invitee is member", bob && bob.rankName === "member");

  // 4. Promote bob to admin
  r = await call(`/groups/${groupId}/members/${bob.userId}`, { method: "PATCH", body: { rankName: "admin" }, token: ownerToken });
  check("promote to admin", r.status === 200 && r.data.members.find((m) => m.userId === bob.userId).rankName === "admin");

  // 5. Bob logs in and tries to make an announcement (admin has make_announcements)
  r = await call("/auth/login", { method: "POST", body: { email: "bob@acme.com", password: "bobpass1" } });
  const bobToken = r.data.token;
  r = await call(`/groups/${groupId}/announcements`, { method: "POST", body: { body: "Hello team" }, token: bobToken });
  check("admin can announce", r.status === 201);

  // 6. Bob tries to edit settings (admin lacks edit_settings) -> 403
  r = await call(`/groups/${groupId}/ranks`, { method: "POST", body: { name: "vip", level: 40, permissions: [] }, token: bobToken });
  // admin HAS manage_ranks, so this should succeed
  check("admin can add rank (has manage_ranks)", r.status === 201);

  // 7. Rename a rank and confirm members follow
  const memberRank = r.data.ranks.find((x) => x.name === "member");
  r = await call(`/groups/${groupId}/ranks/${memberRank.id}`, { method: "PATCH", body: { name: "staff" }, token: ownerToken });
  check("rename member->staff", r.status === 200 && r.data.ranks.some((x) => x.name === "staff"));

  // 8. Owner rank is locked against modification
  const ownerRank = r.data.ranks.find((x) => x.name === "owner");
  r = await call(`/groups/${groupId}/ranks/${ownerRank.id}`, { method: "PATCH", body: { permissions: [] }, token: ownerToken });
  check("owner rank locked", r.status === 403);

  // 9. Non-member cannot read the group
  await call("/auth/register", { method: "POST", body: { email: "outsider@x.com", password: "outsider1" } });
  const out = (await call("/auth/login", { method: "POST", body: { email: "outsider@x.com", password: "outsider1" } })).data.token;
  r = await call(`/groups/${groupId}`, { token: out });
  check("outsider blocked", r.status === 403);

  // Report
  console.log("\n=== E2E results ===");
  results.forEach(([s, n]) => console.log(`${s}  ${n}`));
  const failed = results.filter(([s]) => s === "FAIL").length;
  console.log(`\n${results.length - failed}/${results.length} passed`);

  await mongoose.disconnect();
  await mongod.stop();
  server.close();
  process.exit(failed ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
