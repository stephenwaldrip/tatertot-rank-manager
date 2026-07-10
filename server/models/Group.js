const mongoose = require("mongoose");

// The full set of permissions a rank can hold.
const PERMISSIONS = [
  "make_announcements",
  "create_polls",
  "invite_users",
  "kick_members",
  "manage_ranks",
  "edit_settings",
];

const rankSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  // Higher level = more authority. A member can only manage ranks/users
  // whose level is strictly below their own.
  level: { type: Number, required: true },
  permissions: [{ type: String, enum: PERMISSIONS }],
  // Owner rank cannot be deleted or have its permissions stripped.
  locked: { type: Boolean, default: false },
});

const memberSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rankName: { type: String, required: true },
  joinedAt: { type: Date, default: Date.now },
});

const announcementSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  body: String,
  createdAt: { type: Date, default: Date.now },
});

const pollSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  question: String,
  options: [String],
  createdAt: { type: Date, default: Date.now },
});

const groupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ranks: [rankSchema],
    members: [memberSchema],
    announcements: [announcementSchema],
    polls: [pollSchema],
  },
  { timestamps: true }
);

// The 4 ranks every new group starts with.
function defaultRanks() {
  return [
    { name: "owner",      level: 100, locked: true, permissions: [...PERMISSIONS] },
    { name: "head admin", level: 75,  permissions: ["make_announcements", "create_polls", "invite_users", "kick_members", "manage_ranks"] },
    { name: "admin",      level: 50,  permissions: ["make_announcements", "create_polls", "invite_users", "kick_members"] },
    { name: "member",     level: 10,  permissions: [] },
  ];
}

// Convenience: find a member's rank object.
groupSchema.methods.rankOf = function (userId) {
  const member = this.members.find((m) => String(m.user) === String(userId));
  if (!member) return null;
  return this.ranks.find((r) => r.name === member.rankName) || null;
};

groupSchema.methods.hasPermission = function (userId, perm) {
  const rank = this.rankOf(userId);
  return !!rank && rank.permissions.includes(perm);
};

module.exports = mongoose.model("Group", groupSchema);
module.exports.PERMISSIONS = PERMISSIONS;
module.exports.defaultRanks = defaultRanks;
