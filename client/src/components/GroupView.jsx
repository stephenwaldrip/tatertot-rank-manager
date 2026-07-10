import { useEffect, useState } from "react";
import { api } from "../api/client";
import { PERMISSIONS, rankColor, initials } from "../api/constants";

export default function GroupView({ groupId, onBack }) {
  const [group, setGroup] = useState(null);
  const [tab, setTab] = useState("members");
  const [err, setErr] = useState("");

  // invite form
  const [invEmail, setInvEmail] = useState("");
  const [invPass, setInvPass] = useState("");

  async function refresh() {
    try {
      setGroup(await api.getGroup(groupId));
    } catch (e) {
      setErr(e.message);
    }
  }
  useEffect(() => { refresh(); }, [groupId]);

  // Wrap a mutating call so errors surface and state refreshes.
  async function run(promise) {
    setErr("");
    try {
      const updated = await promise;
      setGroup(updated);
    } catch (e) {
      setErr(e.message);
    }
  }

  if (!group) {
    return (
      <div className="rm-page"><div className="rm-container">
        <p className="rm-sub">Loading…</p>
      </div></div>
    );
  }

  return (
    <div className="rm-page">
      <div className="rm-container">
        <div className="rm-header">
          <div>
            <div className="rm-group-title">{group.name}</div>
            <div className="rm-group-meta">
              {group.members.length} member{group.members.length !== 1 ? "s" : ""} · {group.ranks.length} ranks
            </div>
          </div>
          <button className="rm-btn" onClick={onBack}>← Groups</button>
        </div>

        {err && <div className="rm-error">{err}</div>}

        <div className="rm-tabs">
          <button className={`rm-tab ${tab === "members" ? "active" : ""}`} onClick={() => setTab("members")}>Members</button>
          <button className={`rm-tab ${tab === "ranks" ? "active" : ""}`} onClick={() => setTab("ranks")}>Ranks</button>
        </div>

        {tab === "members" ? (
          <>
            <div className="rm-card">
              <div className="rm-card-title">Invite a member</div>
              <div className="rm-inline">
                <input className="rm-input" value={invEmail} onChange={(e) => setInvEmail(e.target.value)} placeholder="new@acme.com" />
                <input className="rm-input" value={invPass} onChange={(e) => setInvPass(e.target.value)} placeholder="temp password" />
              </div>
              <button className="rm-btn rm-btn-primary rm-full" onClick={() => {
                if (!invEmail || !invPass) return;
                run(api.invite(group.id, invEmail, invPass).then((g) => { setInvEmail(""); setInvPass(""); return g; }));
              }}>Invite — joins as member</button>
            </div>

            <div className="rm-card">
              {group.members.map((m) => {
                const c = rankColor(m.rankName);
                return (
                  <div key={m.userId} className="rm-row">
                    <span className="rm-avatar" style={{ background: c.bg, color: c.fg }}>{initials(m.email)}</span>
                    <span className="rm-row-email">{m.email}</span>
                    <select className="rm-select" value={m.rankName}
                      onChange={(e) => run(api.setMemberRank(group.id, m.userId, e.target.value))}>
                      {group.ranks.map((r) => <option key={r.id} value={r.name}>{r.name}</option>)}
                    </select>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            {group.ranks.map((rank) => {
              const c = rankColor(rank.name);
              return (
                <div key={rank.id} className="rm-card">
                  <div className="rm-rank-head">
                    <span className="rm-badge" style={{ background: c.bg, color: c.fg }}>{rank.name}</span>
                    <input className="rm-input rm-rank-name" defaultValue={rank.name}
                      disabled={rank.locked}
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== rank.name) run(api.updateRank(group.id, rank.id, { name: v }));
                      }} />
                    {rank.locked
                      ? <span className="rm-lock">🔒 locked</span>
                      : <button className="rm-icon-btn" onClick={() => run(api.deleteRank(group.id, rank.id))}>Delete</button>}
                  </div>
                  <div className="rm-perms">
                    {PERMISSIONS.map((p) => {
                      const on = rank.permissions.includes(p.id);
                      return (
                        <button key={p.id}
                          className={`rm-perm ${on ? "on" : ""}`}
                          disabled={rank.locked}
                          onClick={() => {
                            const next = on
                              ? rank.permissions.filter((x) => x !== p.id)
                              : [...rank.permissions, p.id];
                            run(api.updateRank(group.id, rank.id, { permissions: next }));
                          }}>
                          {on ? "✓ " : ""}{p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <button className="rm-btn rm-btn-primary rm-full" onClick={() =>
              run(api.addRank(group.id, "new rank", 30, []))
            }>+ Add rank</button>
          </>
        )}
      </div>
    </div>
  );
}
