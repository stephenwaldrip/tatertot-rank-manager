import { useState } from "react";
import { getToken, setToken } from "./api/client";
import Auth from "./components/Auth";
import GroupList from "./components/GroupList";
import GroupView from "./components/GroupView";

export default function App() {
  const [authed, setAuthed] = useState(!!getToken());
  const [openGroupId, setOpenGroupId] = useState(null);

  function logout() {
    setToken(null);
    setAuthed(false);
    setOpenGroupId(null);
  }

  if (!authed) return <Auth onAuthed={() => setAuthed(true)} />;

  return (
    <>
      <div className="rm-topbar">
        <span className="rm-brand">Rank Manager</span>
        <button className="rm-link" onClick={logout}>Sign out</button>
      </div>
      {openGroupId
        ? <GroupView groupId={openGroupId} onBack={() => setOpenGroupId(null)} />
        : <GroupList onOpen={setOpenGroupId} />}
    </>
  );
}
