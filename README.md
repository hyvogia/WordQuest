# WordQuest

An English synomnym quiz app running on React Express.

## Installation

Install Node.js 22.12+ and npm, then open this repository in VS Code.

Build and start the backend from the repository root:

```powershell
cd backend
npm install
npm run build
npm run dev
```

In a second terminal, build and start the frontend from the repository root:

```powershell
cd frontend
npm install
npm run build
npm run dev
```

Open the URL printed by Vite (usually http://localhost:5173). The backend runs at http://localhost:3001/api/v1; check http://localhost:3001/health to confirm it is running. No database or environment file is required for local development.

To debug the frontend, open browser developer tools (F12) and set breakpoints in the Sources tab. To debug the backend, run its commands above in a VS Code JavaScript Debug Terminal and set breakpoints in `backend/dist/**/*.js`. The development commands watch for changes; run `npm run build` again to refresh production output.

- **Username:** Andrew
- **Password:** andrew123

## Usage

https://youtu.be/AYnBPW47X6A

## Contributing

Pull requests are welcome. For major changes, please open an issue first
to discuss what you would like to change.

Please make sure to update tests as appropriate.
