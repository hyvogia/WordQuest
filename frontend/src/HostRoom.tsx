import { useContext, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import neonJoiBg from "./assets/pexels-neon-joi-685205478-18780883.jpg";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

interface GameSessionData {
  session_id: number;
  quiz_id: number;
  host_user_id: number;
  game_pin: string;
  status: "LOBBY" | "IN_PROGRESS" | "FINISHED";
}

interface SessionPlayer {
  session_player_id: number;
  session_id: number;
  nickname: string;
  total_score: number;
}

export default function HostRoom() {
  const [session, setSession] = useState<GameSessionData | null>(null);
  const [players, setPlayers] = useState<SessionPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const createdQuizRef = useRef<number | null>(null);
  const { currentUser, sessionLoading } = useContext(UsersContext);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawSessionId = Number(searchParams.get("sessionId"));
  const rawQuizId = Number(searchParams.get("quizId"));

  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate, sessionLoading]);

  useEffect(() => {
    if (!currentUser) return;

    const ac = new AbortController();

    async function initRoom() {
      try {
        if (Number.isInteger(rawSessionId) && rawSessionId > 0) {
          const res = await fetch(`${API_URL}/game-sessions/${rawSessionId}`, {
            credentials: "include",
            signal: ac.signal,
          });
          if (res.status === 403 || res.status === 404) {
            navigate("/host-dashboard", { replace: true });
            return;
          }
          if (!res.ok) throw new Error(`Failed to load game session (${res.status})`);
          const data = (await res.json()) as { session: GameSessionData; players: SessionPlayer[] };
          setSession(data.session);
          setPlayers(data.players);
        } else if (Number.isInteger(rawQuizId) && rawQuizId > 0) {
          if (createdQuizRef.current === rawQuizId) return;
          createdQuizRef.current = rawQuizId;

          const res = await fetch(`${API_URL}/game-sessions`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quiz_id: rawQuizId }),
            signal: ac.signal,
          });
          if (res.status === 403 || res.status === 404) {
            navigate("/host-dashboard", { replace: true });
            return;
          }
          if (!res.ok) throw new Error(`Failed to create game session (${res.status})`);
          const data = (await res.json()) as { session: GameSessionData; players: SessionPlayer[] };
          setSession(data.session);
          setPlayers(data.players);
          navigate(`/host-room?quizId=${rawQuizId}&sessionId=${data.session.session_id}`, { replace: true });
        } else {
          navigate("/host-dashboard", { replace: true });
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Host room init error:", err);
        }
      } finally {
        setLoading(false);
      }
    }

    void initRoom();
    return () => ac.abort();
  }, [currentUser, navigate, rawQuizId, rawSessionId]);

  useEffect(() => {
    if (!currentUser || !session) return;

    const sessionId = session.session_id;
    const intervalId = window.setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/game-sessions/${sessionId}`, {
          credentials: "include",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { session: GameSessionData; players: SessionPlayer[] };
        setSession(data.session);
        setPlayers(data.players);
      } catch (err) {
        console.error("Poll session players error:", err);
      }
    }, 1500);

    return () => window.clearInterval(intervalId);
  }, [currentUser, session?.session_id]);

  async function handleStartQuiz() {
    if (!session || starting || session.status !== "LOBBY") return;
    setStarting(true);
    try {
      const res = await fetch(`${API_URL}/game-sessions/${session.session_id}/start`, {
        method: "PUT",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to start game session (${res.status})`);
      const data = (await res.json()) as { session: GameSessionData; players: SessionPlayer[] };
      setSession(data.session);
      setPlayers(data.players);
    } catch (err) {
      console.error("Start game session error:", err);
    } finally {
      setStarting(false);
    }
  }

  if (sessionLoading || !currentUser) {
    return null;
  }

  let formattedPin = "--- ---";
  if (session && session.game_pin.length === 6) {
    formattedPin = `${session.game_pin.slice(0, 3)} ${session.game_pin.slice(3)}`;
  }

  let playersContent = (
    <p className="text-sm font-semibold text-white/90">Waiting for players to join...</p>
  );
  if (loading) {
    playersContent = <p className="text-sm font-semibold text-white/90">Starting game room...</p>;
  } else if (players.length > 0) {
    playersContent = (
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        {players.map((player) => (
          <div
            key={player.session_player_id}
            className="bg-[#46178f] text-white font-bold text-lg px-6 py-3 rounded shadow-md"
          >
            {player.nickname}
          </div>
        ))}
      </div>
    );
  }

  let startLabel = "Start";
  if (starting || (session && session.status === "IN_PROGRESS")) {
    startLabel = "Starting...";
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${neonJoiBg})` }}>
      <div className="min-h-screen bg-black/35 flex flex-col">
        <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
          <div className="w-16" />
          <span className="text-lg font-extrabold tracking-tight">WordQuest</span>
          <div className="w-16 flex items-center justify-end gap-1.5 text-sm font-semibold">
            <i className="fa-regular fa-user" />
            <span>{players.length}</span>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center px-6 pt-8 pb-10">
          <div className="bg-white rounded-md shadow-lg px-6 py-4 flex items-center gap-6">
            <div className="border-r-2 border-gray-200 pr-6 text-left">
              <p className="text-xs font-medium text-gray-600">Join at WordQuest</p>
              <p className="text-sm font-bold text-gray-900">Enter PIN to play</p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-700">Game PIN:</p>
              <p className="text-4xl sm:text-5xl font-black tracking-wider text-gray-900 leading-none mt-1">
                {formattedPin}
              </p>
            </div>
          </div>

          <div className="w-full max-w-5xl mt-10 flex items-center justify-between">
            <div className="w-28" />
            <h1 className="text-4xl font-extrabold tracking-tight text-white">WordQuest</h1>
            <div className="w-28 flex justify-end">
              <button
                type="button"
                onClick={handleStartQuiz}
                disabled={!session || starting || session.status !== "LOBBY"}
                className="px-7 py-2.5 rounded bg-white hover:bg-gray-100 disabled:opacity-60 text-gray-900 text-sm font-bold shadow-md"
              >
                {startLabel}
              </button>
            </div>
          </div>

          <section
            aria-label="Joined players"
            className="w-full max-w-4xl mt-8 bg-black/35 border border-white/15 rounded-xl p-6 min-h-48 flex items-center justify-center"
          >
            {playersContent}
          </section>
        </main>
      </div>
    </div>
  );
}
