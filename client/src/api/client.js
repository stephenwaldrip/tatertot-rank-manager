const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

let token = localStorage.getItem("token") || null;

export function setToken(t) {
  token = t;
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}

export function getToken() {
  return token;
}

async function request(path, { method = "GET", body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (email, password, displayName) =>
    request("/auth/register", { method: "POST", body: { email, password, displayName } }),
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: { email, password } }),

  listGroups: () => request("/groups"),
  createGroup: (name) => request("/groups", { method: "POST", body: { name } }),
  getGroup: (id) => request(`/groups/${id}`),

  invite: (id, email, password) =>
    request(`/groups/${id}/invite`, { method: "POST", body: { email, password } }),
  setMemberRank: (id, userId, rankName) =>
    request(`/groups/${id}/members/${userId}`, { method: "PATCH", body: { rankName } }),

  addRank: (id, name, level, permissions) =>
    request(`/groups/${id}/ranks`, { method: "POST", body: { name, level, permissions } }),
  updateRank: (id, rankId, patch) =>
    request(`/groups/${id}/ranks/${rankId}`, { method: "PATCH", body: patch }),
  deleteRank: (id, rankId) =>
    request(`/groups/${id}/ranks/${rankId}`, { method: "DELETE" }),

  announce: (id, body) =>
    request(`/groups/${id}/announcements`, { method: "POST", body: { body } }),
  createPoll: (id, question, options) =>
    request(`/groups/${id}/polls`, { method: "POST", body: { question, options } }),
};
