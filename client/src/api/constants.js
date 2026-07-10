export const PERMISSIONS = [
  { id: "make_announcements", label: "Make announcements" },
  { id: "create_polls", label: "Create polls" },
  { id: "invite_users", label: "Invite users" },
  { id: "kick_members", label: "Kick members" },
  { id: "manage_ranks", label: "Manage ranks" },
  { id: "edit_settings", label: "Edit settings" },
];

export const RANK_COLOR = {
  owner: { bg: "#EEEDFE", fg: "#26215C" },
  "head admin": { bg: "#E6F1FB", fg: "#042C53" },
  admin: { bg: "#E1F5EE", fg: "#04342C" },
  member: { bg: "#F1EFE8", fg: "#2C2C2A" },
};

export const rankColor = (name) =>
  RANK_COLOR[name?.toLowerCase()] || { bg: "#FAEEDA", fg: "#412402" };

export const initials = (email) => (email || "?").slice(0, 2).toUpperCase();
