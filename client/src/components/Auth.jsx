import { useState } from "react";
import { api, setToken } from "../api/client";

export default function Auth({ onAuthed }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setErr("");
    setBusy(true);
    try {
      const fn = mode === "login" ? api.login : api.register;
      const { token, user } = await fn(email, password);
      setToken(token);
      onAuthed(user);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rm-center">
      <div className="rm-card rm-auth">
        <h1 className="rm-h1">{mode === "login" ? "Sign in" : "Create account"}</h1>
        <p className="rm-sub">Rank Manager</p>

        <label className="rm-label">Email</label>
        <input className="rm-input" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@acme.com" />

        <label className="rm-label">Password</label>
        <input className="rm-input" type="password" value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />

        {err && <div className="rm-error">{err}</div>}

        <button className="rm-btn rm-btn-primary" onClick={submit} disabled={busy}>
          {busy ? "…" : mode === "login" ? "Sign in" : "Create account"}
        </button>

        <button className="rm-link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          {mode === "login" ? "Need an account? Register" : "Have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
