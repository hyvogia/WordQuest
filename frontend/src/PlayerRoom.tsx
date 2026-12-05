import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PlayerLogin from "./components/PlayerLogin";
import PlayerPin from "./components/PlayerPin";
import PlayerLobby from "./components/PlayerLobby";
import PlayerQuestionView from "./components/PlayerQuestionView";
import type { PlayerAnswerResult } from "./components/PlayerQuestionView";
import type { QuizOptionKey } from "./components/QuizOptionShape";
import neonJoiBg from "./assets/pexels-neon-joi-685205478-18780883.jpg";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

interface JoinedPlayer {
  session_player_id: number;
  session_id: number;
  nickname: string;
  total_score: number;
  current_streak: number;
}

interface PlayerLiveState {
  status: "LOBBY" | "IN_PROGRESS" | "FINISHED";
  current_question_index: number;
  question_phase: "QUESTION" | "RESULTS" | "SCOREBOARD";
  total_questions: number;
  current_question_id: number | null;
  rank: number;
  answerResult: PlayerAnswerResult | null;
}

export default function PlayerRoom() {
  const [nickname, setNickname] = useState("");
  const [joinedPlayer, setJoinedPlayer] = useState<JoinedPlayer | null>(null);
  const [liveState, setLiveState] = useState<PlayerLiveState>({
    status: "LOBBY",
    current_question_index: 0,
    question_phase: "QUESTION",
    total_questions: 0,
    current_question_id: null,
    rank: 1,
    answerResult: null,
  });
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const [submittingAnswer, setSubmittingAnswer] = useState(false);

  const joinedSessionId = joinedPlayer?.session_id;
  const joinedPlayerId = joinedPlayer?.session_player_id;

  useEffect(() => {
    if (!joinedSessionId || !joinedPlayerId) return;

    let mounted = true;

    async function pollState() {
      try {
        const res = await fetch(`${API_URL}/game-sessions/public/${joinedSessionId}/player/${joinedPlayerId}`);
        if (!res.ok || !mounted) return;
        const data = (await res.json()) as {
          session: {
            status: "LOBBY" | "IN_PROGRESS" | "FINISHED";
            current_question_index: number;
            question_phase: "QUESTION" | "RESULTS" | "SCOREBOARD";
            total_questions: number;
            current_question_id: number | null;
          };
          player: JoinedPlayer;
          rank: number;
          answer: PlayerAnswerResult | null;
        };

        setJoinedPlayer(data.player);
        setLiveState((prev) => {
          if (prev.current_question_id !== data.session.current_question_id) {
            setAnswerError("");
          }
          return {
            status: data.session.status,
            current_question_index: data.session.current_question_index,
            question_phase: data.session.question_phase,
            total_questions: data.session.total_questions,
            current_question_id: data.session.current_question_id,
            rank: data.rank,
            answerResult: data.answer,
          };
        });
      } catch (err) {
        console.error("Poll player session state error:", err);
      }
    }

    void pollState();
    const intervalId = window.setInterval(() => {
      void pollState();
    }, 1000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [joinedPlayerId, joinedSessionId]);

  async function handleJoinPin(pin: string) {
    if (joining) return;
    setJoining(true);
    setJoinError("");
    try {
      const res = await fetch(`${API_URL}/game-sessions/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname, game_pin: pin }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = (data && typeof data.error === "string" && data.error) || "Failed to join game room.";
        setJoinError(message);
        return;
      }

      const payload = data as { player: JoinedPlayer };
      setJoinedPlayer(payload.player);
    } catch (err) {
      console.error("Join game session error:", err);
      setJoinError("Failed to connect to server.");
    } finally {
      setJoining(false);
    }
  }

  async function handleSelectOption(optionKey: QuizOptionKey) {
    if (!joinedPlayer || !liveState.current_question_id || submittingAnswer || liveState.answerResult) {
      return;
    }

    setSubmittingAnswer(true);
    setAnswerError("");
    try {
      const res = await fetch(`${API_URL}/game-sessions/public/${joinedPlayer.session_id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_player_id: joinedPlayer.session_player_id,
          question_id: liveState.current_question_id,
          option_key: optionKey,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = (data && typeof data.error === "string" && data.error) || "Failed to submit answer.";
        setAnswerError(message);
        return;
      }

      const payload = data as {
        answer: PlayerAnswerResult;
        player: JoinedPlayer;
        rank: number;
        question_phase?: "QUESTION" | "RESULTS" | "SCOREBOARD";
      };
      setJoinedPlayer(payload.player);
      setLiveState((prev) => ({
        ...prev,
        question_phase: payload.question_phase ?? prev.question_phase,
        rank: payload.rank,
        answerResult: payload.answer,
      }));
    } catch (err) {
      console.error("Submit answer error:", err);
      setAnswerError("Failed to connect to server.");
    } finally {
      setSubmittingAnswer(false);
    }
  }

  function handleResetNickname() {
    setNickname("");
    setJoinError("");
  }

  let content = <PlayerLogin onJoin={setNickname} />;
  if (joinedPlayer) {
    let displayedScore = joinedPlayer.total_score;
    if (liveState.question_phase === "QUESTION" && liveState.answerResult) {
      displayedScore = Math.max(0, joinedPlayer.total_score - liveState.answerResult.points_awarded);
    }

    if (liveState.status === "IN_PROGRESS" && liveState.current_question_id) {
      content = <PlayerQuestionView questionNumber={liveState.current_question_index + 1} questionPhase={liveState.question_phase} nickname={joinedPlayer.nickname} score={displayedScore} streak={joinedPlayer.current_streak} rank={liveState.rank} answerResult={liveState.answerResult} submitting={submittingAnswer} error={answerError} onSelectOption={(key) => void handleSelectOption(key)} />;
    } else if (liveState.status === "FINISHED") {
      content = (
        <div className="min-h-screen bg-black/30 flex flex-col justify-between text-white">
          <div />
          <div className="px-4 text-center">
            <h1 className="text-4xl font-extrabold text-white">Game Over!</h1>
            <p className="text-lg font-semibold text-white/90 mt-2">Final Rank: #{liveState.rank} — {joinedPlayer.total_score} pts</p>
            <Link to="/" className="inline-block mt-6 px-6 py-2.5 rounded bg-white text-gray-900 text-sm font-bold shadow">Back to Home</Link>
          </div>
          <footer className="w-full bg-black/45 px-6 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-bold text-white leading-tight">{joinedPlayer.nickname}</p>
              <p className="text-xs font-semibold text-white/80 leading-tight">{joinedPlayer.total_score}</p>
            </div>
            <div />
          </footer>
        </div>
      );
    } else {
      content = <PlayerLobby nickname={joinedPlayer.nickname} score={joinedPlayer.total_score} />;
    }
  } else if (nickname) {
    content = <PlayerPin onJoin={handleJoinPin} onChangeNickname={handleResetNickname} serverError={joinError} submitting={joining} />;
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${neonJoiBg})` }}>
      {content}
    </div>
  );
}
