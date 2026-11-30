# Product Backlog

WordQuest as a Kahoot demake built around three core features:
- Live PIN-based multiplayer rooms with a host lobby and player join flow
- Timed, synchronized multiple-choice synonym questions with real-time feedback and answer breakdowns
- Speed-based scoring and live leaderboards ending in a final podium

## Player Stories

- [ ] As a host, I want to start a live synonym quiz room with a shareable game PIN and see players join a lobby, so that I can run a multiplayer session.
- [ ] As a player, I want to join a live game room using a game PIN and nickname, so that I can quickly enter and play with others.
- [ ] As a host, I want to control the start of the game, advance through questions, and restart or end the session, so that I can pace the live quiz.
- [ ] As a player, I want to answer synchronized, timed multiple-choice synonym questions and see instant feedback and answer breakdowns, so that everyone competes fairly in real time.
- [ ] As a player, I want to earn points based on accuracy and response speed and view live leaderboards and a final podium, so that I can track my standing against other players.

## Developer Stories

- [ ] As a developer, I want a real-time WebSocket room and state manager on the backend that handles game PINs, lobbies, and synchronized game phases, so that host and player clients stay in sync.
- [ ] As a developer, I want server-side question timers, answer grading, and speed-based scoring logic, so that results are accurate and secure against client tampering.
- [ ] As a developer, I want distinct host and player UI flows in the React frontend driven by live server events, so that each participant sees the appropriate view for every phase of the quiz.
- [ ] As a developer, I want backend support for managing synonym question sets and recording multiplayer session results, so that quizzes can be hosted, replayed, and persisted.
- [ ] As a developer, I want disconnect handling and updated project documentation for running multiplayer sessions locally, so that live games are resilient and easy to test.
