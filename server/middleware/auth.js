const jwt = require("jsonwebtoken");
const Group = require("../models/Group");

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// Verifies the bearer token and attaches req.userId.
function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

// Loads the group by :id, confirms the caller is a member, attaches req.group.
async function loadGroup(req, res, next) {
  const group = await Group.findById(req.params.id);
  if (!group) return res.status(404).json({ error: "Group not found" });
  const isMember = group.members.some((m) => String(m.user) === String(req.userId));
  if (!isMember) return res.status(403).json({ error: "Not a member of this group" });
  req.group = group;
  next();
}

// Gates a route behind a specific permission on the caller's rank.
function requirePermission(perm) {
  return (req, res, next) => {
    if (!req.group.hasPermission(req.userId, perm)) {
      return res.status(403).json({ error: `Requires permission: ${perm}` });
    }
    next();
  };
}

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, JWT_SECRET, { expiresIn: "7d" });
}

module.exports = { requireAuth, loadGroup, requirePermission, signToken, JWT_SECRET };
