import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function GroupList({ onOpen }) {
  const [groups, setGroups] = useState([]);
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      setGroups(await api.listGroups());
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  async function create() {
    if (!name.trim()) return;
    setErr("");
    try {
      const g = await api.createGroup(name.trim());
      setName("");
      onOpen(g.id);
    } catch (e) {
      setErr(e.message);
    }
  }

  return (
    <div className="rm-page">
      <div className="rm-container">
        <div className="rm-card">
          <h1 className="rm-h1">Create a group</h1>
          <p className="rm-sub">You'll be set as owner automatically. This can be changed later.</p>
          <div className="rm-inline">
            <input className="rm-input" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Acme HQ" onKeyDown={(e) => e.key === "Enter" && create()} />
            <button className="rm-btn rm-btn-primary" onClick={create}>Create</button>
          </div>
          {err && <div className="rm-error">{err}</div>}
        </div>

        <div className="rm-card">
          <div className="rm-card-title">Your groups</div>
          {loading ? (
            <p className="rm-sub">Loading…</p>
          ) : groups.length === 0 ? (
            <p className="rm-sub">No groups yet. Create one above.</p>
          ) : (
            groups.map((g) => (
              <button key={g.id} className="rm-group-row" onClick={() => onOpen(g.id)}>
                <span className="rm-group-name">{g.name}</span>
                <span className="rm-group-meta">
                  {g.members.length} member{g.members.length !== 1 ? "s" : ""}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
