import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import HostStartModal from "./components/HostStartModal";
import UserAvatarMenu from "./components/UserAvatarMenu";

interface QuizCard {
  quiz_id: number;
  host_user_id: number;
  host_username: string;
  title: string;
  description: string | null;
  cover_image: string | null;
  question_count: number;
  created_at: string;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function HostDashboard() {
  const [quizzes, setQuizzes] = useState<QuizCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [selectedQuizForHost, setSelectedQuizForHost] = useState<QuizCard | null>(null);
  const { currentUser, sessionLoading } = useContext(UsersContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate, sessionLoading]);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    const ac = new AbortController();
    fetch(`${API_URL}/quizzes`, { credentials: "include", signal: ac.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load quizzes (${res.status})`);
        return res.json() as Promise<QuizCard[]>;
      })
      .then((data) => {
        setQuizzes(data);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to fetch quizzes:", err);
        }
      })
      .finally(() => {
        setLoading(false);
      });

    return () => ac.abort();
  }, [currentUser]);

  async function handleCreateQuiz() {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/quizzes`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled Quiz" }),
      });
      if (!res.ok) throw new Error(`Failed to create quiz (${res.status})`);
      const created = (await res.json()) as QuizCard;
      navigate(`/create-quiz?quizId=${created.quiz_id}`);
    } catch (err) {
      console.error("Create quiz error:", err);
    } finally {
      setCreating(false);
    }
  }

  async function handleHostLive(quiz: { quiz_id: number }) {
    if (creating) return;
    setCreating(true);
    try {
      const res = await fetch(`${API_URL}/game-sessions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz_id: quiz.quiz_id }),
      });
      if (!res.ok) throw new Error(`Failed to start game session (${res.status})`);
      const data = (await res.json()) as { session: { session_id: number } };
      setSelectedQuizForHost(null);
      navigate(`/host-room?quizId=${quiz.quiz_id}&sessionId=${data.session.session_id}`);
    } catch (err) {
      console.error("Host live error:", err);
    } finally {
      setCreating(false);
    }
  }

  let listContent = null;
  if (loading) {
    listContent = <p className="text-sm text-gray-500">Loading quizzes...</p>;
  } else if (quizzes.length === 0) {
    listContent = <p className="text-sm text-gray-500">No quizzes yet.</p>;
  } else {
    listContent = (
      <div className="space-y-3">
        {quizzes.map((quiz) => {
          let questionLabel = `${quiz.question_count} Questions`;
          if (quiz.question_count === 1) {
            questionLabel = "1 Question";
          }

          let coverNode = <span className="text-sm font-bold text-gray-400">WordQuest</span>;
          if (quiz.cover_image) {
            coverNode = <img src={quiz.cover_image} alt={quiz.title} className="w-full h-full object-cover" />;
          }

          let subtitle = "WordQuest quiz";
          if (quiz.description) {
            subtitle = quiz.description;
          }

          return (
            <div key={quiz.quiz_id} className="bg-white rounded-md shadow-xs border border-gray-200 flex overflow-hidden">
              <div className="w-44 h-28 bg-gray-200 relative shrink-0 flex items-center justify-center overflow-hidden">
                {coverNode}
                <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[11px] font-semibold px-2 py-0.5 rounded">{questionLabel}</span>
              </div>

              <div className="flex-1 p-3.5 flex flex-col justify-between min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-gray-900 truncate">{quiz.title}</h2>
                    {/* <p className="text-xs text-gray-500 mt-0.5">{quiz.host_username}</p> */}
                  </div>
                  {/* <button type="button" aria-label="Quiz options" className="text-gray-400 hover:text-gray-700 px-1"><i className="fa-solid fa-ellipsis-vertical" /></button> */}
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500 truncate">{subtitle}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    {/* <span className="text-xs text-gray-400">{quiz.created_at}</span> */}
                    <button type="button" onClick={() => setSelectedQuizForHost(quiz)} className="px-4 py-1 rounded bg-[#26890c] hover:bg-[#1f700a] text-white text-xs font-semibold">Play</button>
                    <Link to={`/create-quiz?quizId=${quiz.quiz_id}`} className="px-4 py-1 rounded bg-[#1368ce] hover:bg-[#0f54a8] text-white text-xs font-semibold">Edit</Link>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (sessionLoading || !currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f2f4f7] flex flex-col">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">WordQuest</p>
        <div className="flex items-center gap-4">
          <button type="button" onClick={handleCreateQuiz} disabled={creating} className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] disabled:opacity-50 text-white text-sm font-semibold">Create</button>
          <UserAvatarMenu />
        </div>
      </nav>

      <div className="flex flex-1 min-h-0">
        <aside className="w-56 bg-white border-r border-gray-200 p-4 shrink-0" />
        <main className="flex-1 p-6 max-w-5xl">{listContent}</main>
      </div>

      <HostStartModal
        quiz={selectedQuizForHost}
        onClose={() => setSelectedQuizForHost(null)}
        onHostLive={(quiz) => void handleHostLive(quiz)}
      />
    </div>
  );
}
