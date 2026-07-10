# Rank Manager

A full-stack MERN app for managing ranks and permissions in companies and chat groups. The person who creates a group becomes owner automatically, invites users by email + password (they join as `member`), and manages a customizable rank hierarchy where each rank grants specific permissions like making announcements or creating polls.

## What it does

- Create a group → creator is auto-assigned the `owner` rank
- Four starting ranks: `owner`, `head admin`, `admin`, `member`
- Invite users by email + password; new users join as `member`
- Rename ranks, add/delete custom ranks, toggle permissions per rank
- Change any member's rank (with hierarchy enforcement)
- Permission-gated actions: announcements and polls
- `owner` rank is locked so it can't be deleted or stripped of power

## Permissions

`make_announcements`, `create_polls`, `invite_users`, `kick_members`, `manage_ranks`, `edit_settings`

## Rank hierarchy

Every rank has a numeric `level` (owner 100, head admin 75, admin 50, member 10). You can only assign a rank below your own level, and you can't re-rank someone who outranks you. New custom ranks default to level 30.

## Project layout

```
server/   Express + MongoDB API (JWT auth, permission middleware)
client/   React + Vite frontend
```

## Running it

You need Node 18+ and a MongoDB instance (local `mongod` or a free Atlas cluster).

### Backend

```bash
cd server
npm install
cp .env.example .env        # set MONGO_URI and a real JWT_SECRET
npm run dev                 # starts on :4000
```

### Frontend

```bash
cd client
npm install
cp .env.example .env        # VITE_API_URL defaults to http://localhost:4000
npm run dev                 # starts on :5173
```

Open http://localhost:5173, register an account, create a group, and you're the owner.

## API summary

| Method | Route | Permission | Purpose |
|--------|-------|-----------|---------|
| POST | /auth/register | — | Create account |
| POST | /auth/login | — | Get a token |
| POST | /groups | — | Create group (creator = owner) |
| GET | /groups | — | List your groups |
| GET | /groups/:id | member | Group detail |
| POST | /groups/:id/invite | invite_users | Add user by email+password |
| PATCH | /groups/:id/members/:userId | manage_ranks | Change member's rank |
| POST | /groups/:id/ranks | manage_ranks | Create rank |
| PATCH | /groups/:id/ranks/:rankId | manage_ranks | Rename / edit perms |
| DELETE | /groups/:id/ranks/:rankId | manage_ranks | Delete rank |
| POST | /groups/:id/announcements | make_announcements | Post announcement |
| POST | /groups/:id/polls | create_polls | Create poll |

## Tests

```bash
cd server
node logic.test.js     # permission + hierarchy logic, no DB required
```

`e2e.test.js` runs the full HTTP flow against an in-memory MongoDB (needs network access to download the Mongo binary, or point it at a real instance).

## Notes for production

- Kick-member and poll-voting endpoints are scoped out — the model supports them, the routes are easy to add following the same pattern.
- The `owner` rank is locked; consider adding an explicit "transfer ownership" endpoint before shipping.
- Passwords set during invite are temporary — a real deployment would email an invite link and let the user set their own password rather than the inviter choosing it.
