const express = require("express");
const User = require("../models/User");
const Group = require("../models/Group");
const { defaultRanks } = require("../models/Group");
const { requireAuth, loadGroup, requirePermission } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

// Shape a group for the client, resolving member emails.
async function serialize(group) {
  await group.populate("members.user", "email displayName");
  return {
    id: group._id,
    name: group.name,
    owner: group.owner,
    ranks: group.ranks.map((r) => ({
      id: r._id, name: r.name, level: r.level,
      permissions: r.permissions, locked: r.locked,
    })),
    members: group.members.map((m) => ({
      userId: m.user._id,
      email: m.user.email,
      displayName: m.user.displayName || m.user.email,
      rankName: m.rankName,
    })),
    announcements: group.announcements,
    polls: group.polls,
  };
}

// POST /groups — create a group; creator becomes owner automatically.
router.post("/", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Group name required" });

  const group = new Group({
    name,
    owner: req.userId,
    ranks: defaultRanks(),
    members: [{ user: req.userId, rankName: "owner" }],
  });
  await group.save();
  res.status(201).json(await serialize(group));
});

// GET /groups — groups the caller belongs to.
router.get("/", async (req, res) => {
  const groups = await Group.find({ "members.user": req.userId });
  res.json(await Promise.all(groups.map(serialize)));
});

// GET /groups/:id
router.get("/:id", loadGroup, async (req, res) => {
  res.json(await serialize(req.group));
});

// POST /groups/:id/invite — add a user by email+password; joins as member.
// Creates the user account if the email isn't registered yet.
router.post("/:id/invite", loadGroup, requirePermission("invite_users"), async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password required" });

  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = new User({ email });
    await user.setPassword(password);
    await user.save();
  }

  const already = req.group.members.some((m) => String(m.user) === String(user._id));
  if (already) return res.status(409).json({ error: "User already in group" });

  req.group.members.push({ user: user._id, rankName: "member" });
  await req.group.save();
  res.status(201).json(await serialize(req.group));
});

// PATCH /groups/:id/members/:userId — change a member's rank.
router.patch("/:id/members/:userId", loadGroup, requirePermission("manage_ranks"), async (req, res) => {
  const { rankName } = req.body;
  const targetRank = req.group.ranks.find((r) => r.name === rankName);
  if (!targetRank) return res.status(400).json({ error: "Unknown rank" });

  const member = req.group.members.find((m) => String(m.user) === req.params.userId);
  if (!member) return res.status(404).json({ error: "Member not found" });

  // Hierarchy guard: you can't assign a rank at or above your own level,
  // and you can't re-rank someone who outranks you.
  const myRank = req.group.rankOf(req.userId);
  const theirRank = req.group.ranks.find((r) => r.name === member.rankName);
  if (targetRank.level >= myRank.level || (theirRank && theirRank.level >= myRank.level)) {
    return res.status(403).json({ error: "Cannot assign a rank at or above your own level" });
  }

  member.rankName = rankName;
  await req.group.save();
  res.json(await serialize(req.group));
});

// POST /groups/:id/ranks — create a new rank.
router.post("/:id/ranks", loadGroup, requirePermission("manage_ranks"), async (req, res) => {
  const { name, level, permissions } = req.body;
  if (!name) return res.status(400).json({ error: "Rank name required" });
  if (req.group.ranks.some((r) => r.name === name)) {
    return res.status(409).json({ error: "Rank name already exists" });
  }
  req.group.ranks.push({ name, level: level ?? 30, permissions: permissions || [], locked: false });
  await req.group.save();
  res.status(201).json(await serialize(req.group));
});

// PATCH /groups/:id/ranks/:rankId — rename or change permissions.
router.patch("/:id/ranks/:rankId", loadGroup, requirePermission("manage_ranks"), async (req, res) => {
  const rank = req.group.ranks.id(req.params.rankId);
  if (!rank) return res.status(404).json({ error: "Rank not found" });
  if (rank.locked) return res.status(403).json({ error: "The owner rank cannot be modified" });

  const { name, permissions, level } = req.body;
  if (name !== undefined) {
    // Keep members in sync if the rank is renamed.
    const oldName = rank.name;
    rank.name = name;
    req.group.members.forEach((m) => { if (m.rankName === oldName) m.rankName = name; });
  }
  if (permissions !== undefined) rank.permissions = permissions;
  if (level !== undefined) rank.level = level;

  await req.group.save();
  res.json(await serialize(req.group));
});

// DELETE /groups/:id/ranks/:rankId — remove a rank; its members drop to member.
router.delete("/:id/ranks/:rankId", loadGroup, requirePermission("manage_ranks"), async (req, res) => {
  const rank = req.group.ranks.id(req.params.rankId);
  if (!rank) return res.status(404).json({ error: "Rank not found" });
  if (rank.locked) return res.status(403).json({ error: "The owner rank cannot be deleted" });

  const removedName = rank.name;
  rank.deleteOne();
  req.group.members.forEach((m) => { if (m.rankName === removedName) m.rankName = "member"; });
  await req.group.save();
  res.json(await serialize(req.group));
});

// POST /groups/:id/announcements — permission-gated action.
router.post("/:id/announcements", loadGroup, requirePermission("make_announcements"), async (req, res) => {
  req.group.announcements.push({ author: req.userId, body: req.body.body });
  await req.group.save();
  res.status(201).json(await serialize(req.group));
});

// POST /groups/:id/polls — permission-gated action.
router.post("/:id/polls", loadGroup, requirePermission("create_polls"), async (req, res) => {
  const { question, options } = req.body;
  req.group.polls.push({ author: req.userId, question, options: options || [] });
  await req.group.save();
  res.status(201).json(await serialize(req.group));
});

module.exports = router;
