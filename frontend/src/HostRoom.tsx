import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import HostQuestionView from "./components/HostQuestionView";
import type { HostOptionData, HostQuestionData } from "./components/HostQuestionView";
import type { QuizOptionKey } from "./components/QuizOptionShape";
import neonJoiBg from "./assets/pexels-neon-joi-685205478-18780883.jpg";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

interface GameSessionData {
  session_id: number;
  quiz_id: number;
  host_user_id: number;
  game_pin: string;
  status: "LOBBY" | "IN_PROGRESS" | "FINISHED";
  current_question_index: number;
  question_phase: "QUESTION" | "RESULTS" | "SCOREBOARD";
  question_started_at: string | null;
}

interface SessionPlayer {
  session_player_id: number;
  session_id: number;
  nickname: string;
  total_score: number;
  current_streak: number;
}

interface HostSessionPayload {
  session: GameSessionData;
  players: SessionPlayer[];
  currentQuestion: HostQuestionData | null;
  options: HostOptionData[];
  totalQuestions: number;
  answerCount: number;
  optionCounts: Record<QuizOptionKey, number>;
}

export default function HostRoom() {
  const [payload, setPayload] = useState<HostSessionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
          const res = await fetch(`${API_URL}/game-sessions/${rawSessionId}`, { credentials: "include", signal: ac.signal });
          if (res.status === 403 || res.status === 404) {
            navigate("/host-dashboard", { replace: true });
            return;
          }
          if (!res.ok) throw new Error(`Failed to load game session (${res.status})`);
          const data = (await res.json()) as HostSessionPayload;
          setPayload(data);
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
          const data = (await res.json()) as HostSessionPayload;
          setPayload(data);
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

  const activeSessionId = payload?.session.session_id;
  const activeStatus = payload?.session.status;

  useEffect(() => {
    if (!currentUser || !activeSessionId || activeStatus === "FINISHED") return;

    const intervalId = window.setInterval(async () => {
      try {
        const res = await fetch(`${API_URL}/game-sessions/${activeSessionId}`, { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as HostSessionPayload;
        setPayload(data);
      } catch (err) {
        console.error("Poll session error:", err);
      }
    }, 1200);

    return () => window.clearInterval(intervalId);
  }, [activeSessionId, activeStatus, currentUser]);

  async function handleStartQuiz() {
    if (!payload || busy || payload.session.status !== "LOBBY") return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/game-sessions/${payload.session.session_id}/start`, {
        method: "PUT",
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = (data && typeof data.error === "string" && data.error) || "Failed to start quiz.";
        setError(message);
        return;
      }
      setPayload(data as HostSessionPayload);
    } catch (err) {
      console.error("Start game session error:", err);
      setError("Failed to start quiz.");
    } finally {
      setBusy(false);
    }
  }

  const handleEndQuestion = useCallback(async () => {
    if (!activeSessionId) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/game-sessions/${activeSessionId}/end-question`, {
        method: "PUT",
        credentials: "include",
      });
      if (!res.ok) return;
      const data = (await res.json()) as HostSessionPayload;
      setPayload(data);
    } catch (err) {
      console.error("End question error:", err);
    } finally {
      setBusy(false);
    }
  }, [activeSessionId]);

  async function handleNext() {
    if (!payload || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/game-sessions/${payload.session.session_id}/next`, {
        method: "PUT",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to advance (${res.status})`);
      const data = (await res.json()) as HostSessionPayload;
      setPayload(data);
    } catch (err) {
      console.error("Next step error:", err);
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading || !currentUser) {
    return null;
  }

  const session = payload?.session ?? null;
  const players = payload?.players ?? [];

  let formattedPin = "--- ---";
  if (session && session.game_pin.length === 6) {
    formattedPin = `${session.game_pin.slice(0, 3)} ${session.game_pin.slice(3)}`;
  }

  let roomContent = null;

  if (session && session.status === "IN_PROGRESS" && payload?.currentQuestion) {
    roomContent = <HostQuestionView formattedPin={formattedPin} playerCount={players.length} players={players} questionIndex={session.current_question_index} totalQuestions={payload.totalQuestions} questionPhase={session.question_phase} questionStartedAt={session.question_started_at} question={payload.currentQuestion} options={payload.options} answerCount={payload.answerCount} optionCounts={payload.optionCounts} advancing={busy} onEndQuestion={() => void handleEndQuestion()} onNext={() => void handleNext()} />;
  } else if (session && session.status === "FINISHED") {
    const sortedPlayers = [...players].sort((a, b) => b.total_score - a.total_score);
    roomContent = (
      <div className="min-h-screen bg-black/35 flex flex-col">
        <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
          <div className="w-24" />
          <span className="text-lg font-extrabold tracking-tight">WordQuest</span>
          <div className="w-24 flex justify-end"><Link to="/host-dashboard" className="text-xs font-bold text-white/90 hover:underline">Dashboard</Link></div>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-6 py-10">
          <div className="w-full max-w-xl bg-white rounded-xl shadow-xl p-8 text-center">
            <h1 className="text-3xl font-extrabold text-gray-900">Quiz Finished!</h1>
            <p className="text-sm text-gray-600 mt-1">Final Ranking</p>

            <div className="mt-6 space-y-2 text-left">
              {sortedPlayers.map((player, idx) => (
                <div key={player.session_player_id} className="flex items-center justify-between px-4 py-3 rounded-md bg-gray-100">
                  <span className="font-bold text-gray-900">#{idx + 1} {player.nickname}</span>
                  <span className="font-extrabold text-[#46178f]">{player.total_score} pts</span>
                </div>
              ))}
              {sortedPlayers.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No players joined this session.</p>}
            </div>

            <Link to="/host-dashboard" className="inline-block mt-6 px-6 py-2.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-bold">Back to Dashboard</Link>
          </div>
        </main>
      </div>
    );
  } else {
    let playersContent = <p className="text-sm font-semibold text-white/90">Waiting for players to join...</p>;
    if (loading) {
      playersContent = <p className="text-sm font-semibold text-white/90">Starting game room...</p>;
    } else if (players.length > 0) {
      playersContent = (
        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          {players.map((player) => (
            <div key={player.session_player_id} className="bg-[#46178f] text-white font-bold text-lg px-6 py-3 rounded shadow-md">{player.nickname}</div>
          ))}
        </div>
      );
    }

    let startLabel = "Start";
    if (busy) {
      startLabel = "Starting...";
    }

    let errorNode = null;
    if (error) {
      errorNode = <p className="mt-4 px-4 py-2 rounded bg-red-600/90 text-white text-xs font-bold">{error}</p>;
    }

    roomContent = (
      <div className="min-h-screen bg-black/35 flex flex-col">
        <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
          <div className="w-16" />
          <span className="text-lg font-extrabold tracking-tight">WordQuest</span>
          <div className="w-16 flex items-center justify-end gap-1.5 text-sm font-semibold"><i className="fa-regular fa-user" /><span>{players.length}</span></div>
        </header>

        <main className="flex-1 flex flex-col items-center px-6 pt-8 pb-10">
          <div className="bg-white rounded-md shadow-lg px-6 py-4 flex items-center gap-6">
            <div className="border-r-2 border-gray-200 pr-6 text-left">
              <p className="text-xs font-medium text-gray-600">Join at WordQuest</p>
              <p className="text-sm font-bold text-gray-900">Enter PIN to play</p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-700">Game PIN:</p>
              <p className="text-4xl sm:text-5xl font-black tracking-wider text-gray-900 leading-none mt-1">{formattedPin}</p>
            </div>
          </div>

          <div className="w-full max-w-5xl mt-10 flex items-center justify-between">
            <div className="w-28" />
            <h1 className="text-4xl font-extrabold tracking-tight text-white">WordQuest</h1>
            <div className="w-28 flex justify-end"><button type="button" onClick={handleStartQuiz} disabled={!session || busy} className="px-7 py-2.5 rounded bg-white hover:bg-gray-100 disabled:opacity-60 text-gray-900 text-sm font-bold shadow-md">{startLabel}</button></div>
          </div>

          {errorNode}

          <section aria-label="Joined players" className="w-full max-w-4xl mt-8 bg-black/35 border border-white/15 rounded-xl p-6 min-h-48 flex items-center justify-center">{playersContent}</section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${neonJoiBg})` }}>
      {roomContent}
    </div>
  );
}
