// Tests the pure logic in the Group model (permissions, hierarchy, default
// ranks, rank lookup) without needing a running MongoDB. These are the parts
// most likely to contain bugs; the route wiring around them is thin.
const GroupModel = require("./models/Group");
const { PERMISSIONS, defaultRanks } = GroupModel;

const results = [];
const check = (name, cond) => results.push([cond ? "PASS" : "FAIL", name]);

// Build a plain object that behaves like a group doc for the methods we test.
function fakeGroup(members, ranks = defaultRanks()) {
  return {
    ranks,
    members,
    rankOf: GroupModel.prototype.rankOf,
    hasPermission: GroupModel.prototype.hasPermission,
  };
}

// 1. default ranks shape
const dr = defaultRanks();
check("4 default ranks", dr.length === 4);
check("owner locked + all perms", dr[0].name === "owner" && dr[0].locked && dr[0].permissions.length === PERMISSIONS.length);
check("levels descend", dr[0].level > dr[1].level && dr[1].level > dr[2].level && dr[2].level > dr[3].level);
check("member has no perms", dr[3].name === "member" && dr[3].permissions.length === 0);

// 2. rankOf resolves a member's rank object
const g = fakeGroup([
  { user: "u1", rankName: "owner" },
  { user: "u2", rankName: "admin" },
  { user: "u3", rankName: "member" },
]);
check("rankOf owner", g.rankOf("u1").name === "owner");
check("rankOf admin", g.rankOf("u2").level === 50);
check("rankOf unknown user -> null", g.rankOf("nope") === null);

// 3. hasPermission reflects the rank's permission list
check("owner can manage_ranks", g.hasPermission("u1", "manage_ranks") === true);
check("admin can announce", g.hasPermission("u2", "make_announcements") === true);
check("admin cannot edit_settings", g.hasPermission("u2", "edit_settings") === false);
check("member cannot announce", g.hasPermission("u3", "make_announcements") === false);
check("non-member has no perms", g.hasPermission("ghost", "make_announcements") === false);

// 4. hierarchy math used by the promote route
function canAssign(myRank, targetRank, theirRank) {
  return !(targetRank.level >= myRank.level || (theirRank && theirRank.level >= myRank.level));
}
const owner = dr[0], headAdmin = dr[1], admin = dr[2], member = dr[3];
check("owner can promote member->admin", canAssign(owner, admin, member) === true);
check("admin cannot promote to head admin", canAssign(admin, headAdmin, member) === false);
check("admin cannot re-rank another admin", canAssign(admin, member, admin) === false);
check("head admin can promote member->admin", canAssign(headAdmin, admin, member) === true);

console.log("\n=== Logic test results ===");
results.forEach(([s, n]) => console.log(`${s}  ${n}`));
const failed = results.filter(([s]) => s === "FAIL").length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
