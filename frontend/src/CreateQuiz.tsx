import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

interface QuizQuestion {
  question_id: number;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const DEFAULT_QUIZ_ID = 1;

export default function CreateQuiz() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [busy, setBusy] = useState(false);

  async function fetchQuestions(signal?: AbortSignal) {
    const res = await fetch(
      `${API_URL}/questions?quiz_id=${DEFAULT_QUIZ_ID}`,
      { signal }
    );
    if (!res.ok) throw new Error(`Failed to load questions (${res.status})`);
    const data = (await res.json()) as QuizQuestion[];
    setQuestions(data);
    setActiveIndex((prev) => {
      if (data.length === 0) {
        return 0;
      } else {
        return Math.min(prev, data.length - 1);
      }
    });
  }

  useEffect(() => {
    const ac = new AbortController();
    fetchQuestions(ac.signal).catch((err) => {
      if ((err as Error).name !== "AbortError") {
        console.error("Failed to fetch questions:", err);
      }
    });
    return () => ac.abort();
  }, []);

  async function handleAddQuestion() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz_id: DEFAULT_QUIZ_ID, prompt_word: "" }),
      });
      if (!res.ok) throw new Error(`Failed to create question (${res.status})`);
      const created = (await res.json()) as QuizQuestion;
      setQuestions((prev) => [...prev, created]);
      setActiveIndex(questions.length);
    } catch (err) {
      console.error("Add question error:", err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDuplicateQuestion(index: number) {
    if (busy) return;
    const source = questions[index];
    if (!source) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quiz_id: source.quiz_id,
          prompt_word: source.prompt_word,
          question_order: source.question_order + 1,
          time_limit_sec: source.time_limit_sec,
          base_points: source.base_points,
        }),
      });
      if (!res.ok) throw new Error(`Failed to duplicate question (${res.status})`);
      await fetchQuestions();
      setActiveIndex(index + 1);
    } catch (err) {
      console.error("Duplicate question error:", err);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteQuestion(index: number) {
    if (busy || questions.length <= 1) return;
    const target = questions[index];
    if (!target) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/questions/${target.question_id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`Failed to delete question (${res.status})`);
      setQuestions((prev) => prev.filter((_, idx) => idx !== index));
      setActiveIndex((prev) => {
        if (prev > index) {
          return prev - 1;
        } else {
          return Math.min(prev, questions.length - 2);
        }
      });
    } catch (err) {
      console.error("Delete question error:", err);
    } finally {
      setBusy(false);
    }
  }

  function handlePromptChange(promptWord: string) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx === activeIndex) {
          return { ...q, prompt_word: promptWord };
        } else {
          return q;
        }
      })
    );
  }

  async function handleSaveQuestion() {
    if (busy) return;
    const active = questions[activeIndex];
    if (!active) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/questions/${active.question_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt_word: active.prompt_word,
          question_order: active.question_order,
          time_limit_sec: active.time_limit_sec,
          base_points: active.base_points,
        }),
      });
      if (!res.ok) throw new Error(`Failed to save question (${res.status})`);
      const updated = (await res.json()) as QuizQuestion;
      setQuestions((prev) =>
        prev.map((q) => {
          if (q.question_id === updated.question_id) {
            return updated;
          } else {
            return q;
          }
        })
      );
    } catch (err) {
      console.error("Save question error:", err);
    } finally {
      setBusy(false);
    }
  }

  const activeQuestion = questions[activeIndex];
  let promptWord = "";
  if (activeQuestion) {
    promptWord = activeQuestion.prompt_word;
  }

  return (
    <div className="min-h-screen bg-[#f2f4f7] flex flex-col">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">WordQuest</p>
        <div className="flex items-center gap-4">
          <Link to="/host-dashboard" className="px-4 py-1.5 rounded-md bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-sm font-semibold">Exit</Link>
          <button type="button" onClick={handleSaveQuestion} disabled={busy || questions.length === 0} className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] disabled:opacity-50 text-white text-sm font-semibold">Save</button>
        </div>
      </nav>

      <div className="flex flex-1 min-h-0">
        <aside className="w-48 bg-white border-r border-gray-200 p-3 flex flex-col justify-between shrink-0">
          <div className="space-y-3 overflow-y-auto">
            {questions.map((question, idx) => {
              let slideBorderClass = "border-gray-200 hover:border-gray-300";
              if (idx === activeIndex) {
                slideBorderClass = "border-[#1368ce] shadow-sm";
              }

              return (
                <div key={question.question_id} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 px-1">
                    <span>{idx + 1}</span>
                    <span>Quiz</span>
                  </div>
                  <div className="flex items-end gap-1.5">
                    <div className="flex flex-col gap-2 text-gray-400 pb-1">
                      <button type="button" onClick={() => handleDuplicateQuestion(idx)} disabled={busy} title="Duplicate question" className="hover:text-gray-700 disabled:opacity-30 text-xs"><i className="fa-regular fa-clone" /></button>
                      <button type="button" onClick={() => handleDeleteQuestion(idx)} disabled={busy || questions.length <= 1} title="Delete question" className="hover:text-red-600 disabled:opacity-30 text-xs"><i className="fa-regular fa-trash-can" /></button>
                    </div>
                    <button type="button" onClick={() => setActiveIndex(idx)} aria-label={`Select question ${idx + 1}`} className={`flex-1 h-20 rounded-md bg-white border-2 transition ${slideBorderClass}`} />
                  </div>
                </div>
              );
            })}

            <div className="pt-2 space-y-2">
              <button type="button" onClick={handleAddQuestion} disabled={busy} className="w-full py-2 rounded bg-[#1368ce] hover:bg-[#0f54a8] disabled:opacity-50 text-white text-sm font-semibold shadow-sm">Add question</button>
            </div>
          </div>
        </aside>

        <main className="flex-1 p-6">
          <div className="w-full bg-white rounded-md shadow-sm border border-gray-200 px-6 py-5">
            <input type="text" value={promptWord} onChange={(e) => handlePromptChange(e.target.value)} disabled={!activeQuestion} placeholder="Click to start typing your question" className="w-full text-center text-2xl font-medium text-gray-800 placeholder-gray-500 focus:outline-none disabled:opacity-50" />
          </div>
        </main>
      </div>
    </div>
  );
}
