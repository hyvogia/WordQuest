# WordQuest

A Kahoot-style quiz built on React, Express, and PostgreSQL (Sequelize).

## Local Setup

### Prerequisites
- **Node.js 24+** and **npm** (the backend runs `src/app.ts` directly with Node's built-in TypeScript support)
- **PostgreSQL** running locally (or a hosted PostgreSQL/Supabase connection)

### 1. Backend (`http://localhost:3000`)

Create `backend/.env` (gitignored):

```env
PORT=3000
FRONTEND_URL=http://localhost:5173
SESSION_SECRET=replace-with-a-random-secret

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD="your-postgres-password"
DB_NAME=wordquest-db
DB_POOL_LIMIT=10
DB_SSL=false
```

*(Wrap `DB_PASSWORD` in double quotes if it starts with `#`. Use `DB_SSL=true` when connecting to a hosted database like Supabase.)*

Install dependencies and start the server from inside `backend/` so `dotenv` loads `backend/.env`:

```sh
cd backend
npm install
npm start
```

On first boot, `initDatabase()` creates missing tables, seeds sample quizzes/users when `users` is empty, and listens on `http://localhost:3000`. Run `npm run typecheck` inside `backend/` to verify TypeScript types.

### 2. Frontend (`http://localhost:5173`)

In a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (`http://localhost:5173`). By default it connects to `http://localhost:3000`.

- *(Optional)* To test `http://localhost:5173` against a remote backend without running `backend/` locally, create `frontend/.env.local` (gitignored) with:
  ```env
  VITE_API_URL=/api
  VITE_PROXY_TARGET=https://<your-backend-domain>
  ```
  and restart `npm run dev`.
- Run `npm run build` in `frontend/` to typecheck and build for production.

## Testing Multiplayer Locally

- **Sample Host Account:**
  - **Username:** `andrew4821@gmail.com`
  - **Password:** `andrew123`
- Open `http://localhost:5173` in one window to log in as a host, pick or create a quiz, and launch a game room to get the 6-digit PIN.
- Open `http://localhost:5173/player-room` in another window/tab (or incognito session) to enter a nickname and join with the PIN.

## Usage

https://youtu.be/AYnBPW47X6A

## Contributing

Pull requests are welcome. For major changes, please open an issue first
to discuss what you would like to change.

Please make sure to update tests as appropriate.
