import { useContext, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import QuizSummaryModal from "./components/QuizSummaryModal";

interface QuizSummaryData {
  quiz_id: number;
  title: string;
  description: string | null;
  cover_image: string | null;
}

interface DbQuestionOption {
  option_id: number;
  question_id: number;
  option_key: "A" | "B" | "C" | "D";
  option_text: string;
  is_correct: number;
}

interface AnswerOption {
  id: string;
  label: string;
  placeholder: string;
  colorClass: string;
  shape: "triangle" | "diamond" | "circle" | "square";
  text: string;
  isCorrect: boolean;
}

interface QuizQuestion {
  question_id: number;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
const DEFAULT_QUIZ_ID = 1;
const TIME_OPTIONS = [10, 20, 30, 60];

const createDefaultAnswers = (): AnswerOption[] => [
  { id: "A", label: "Answer 1", placeholder: "Add answer 1", colorClass: "bg-[#e21b3c]", shape: "triangle", text: "", isCorrect: false },
  { id: "B", label: "Answer 2", placeholder: "Add answer 2", colorClass: "bg-[#1368ce]", shape: "diamond", text: "", isCorrect: false },
  { id: "C", label: "Answer 3", placeholder: "Add answer 3 (optional)", colorClass: "bg-[#d89e00]", shape: "circle", text: "", isCorrect: false },
  { id: "D", label: "Answer 4", placeholder: "Add answer 4 (optional)", colorClass: "bg-[#26890c]", shape: "square", text: "", isCorrect: false },
];

function mergeDbOptionsWithDefaults(rows: DbQuestionOption[]): AnswerOption[] {
  const defaults = createDefaultAnswers();
  return defaults.map((def) => {
    const match = rows.find((row) => row.option_key === def.id);
    if (!match) {
      return def;
    } else {
      return {
        ...def,
        text: match.option_text,
        isCorrect: match.is_correct === 1,
      };
    }
  });
}

function ShapeIcon({ shape }: { shape: AnswerOption["shape"] }) {
  if (shape === "triangle") {
    return <span className="w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-14 border-b-white" aria-hidden="true" />;
  } else if (shape === "diamond") {
    return <span className="w-3.5 h-3.5 bg-white rotate-45 block" aria-hidden="true" />;
  } else if (shape === "circle") {
    return <span className="w-4 h-4 rounded-full bg-white block" aria-hidden="true" />;
  } else {
    return <span className="w-3.5 h-3.5 bg-white block" aria-hidden="true" />;
  }
}

export default function CreateQuiz() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [quizCoverImage, setQuizCoverImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [answersByQuestionId, setAnswersByQuestionId] = useState<Record<number, AnswerOption[]>>({});
  const [searchParams] = useSearchParams();
  const { currentUser, sessionLoading } = useContext(UsersContext);
  const navigate = useNavigate();

  const rawQuizId = Number(searchParams.get("quizId"));
  let quizId = DEFAULT_QUIZ_ID;
  if (Number.isInteger(rawQuizId) && rawQuizId > 0) {
    quizId = rawQuizId;
  }

  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate, sessionLoading]);

  async function fetchQuestions(signal?: AbortSignal) {
    const [questionsRes, optionsRes] = await Promise.all([
      fetch(`${API_URL}/questions?quiz_id=${quizId}`, { credentials: "include", signal }),
      fetch(`${API_URL}/question-options?quiz_id=${quizId}`, { credentials: "include", signal }),
    ]);
    if (questionsRes.status === 403 || questionsRes.status === 404 || optionsRes.status === 403 || optionsRes.status === 404) {
      navigate("/host-dashboard", { replace: true });
      return;
    }
    if (!questionsRes.ok) throw new Error(`Failed to load questions (${questionsRes.status})`);
    if (!optionsRes.ok) throw new Error(`Failed to load question options (${optionsRes.status})`);

    const data = (await questionsRes.json()) as QuizQuestion[];
    const optionRows = (await optionsRes.json()) as DbQuestionOption[];

    const grouped: Record<number, DbQuestionOption[]> = {};
    for (const row of optionRows) {
      if (!grouped[row.question_id]) {
        grouped[row.question_id] = [];
      }
      grouped[row.question_id].push(row);
    }

    const mappedAnswers: Record<number, AnswerOption[]> = {};
    for (const question of data) {
      let rowsForQuestion: DbQuestionOption[] = [];
      if (grouped[question.question_id]) {
        rowsForQuestion = grouped[question.question_id];
      }
      mappedAnswers[question.question_id] = mergeDbOptionsWithDefaults(rowsForQuestion);
    }

    setQuestions(data);
    setAnswersByQuestionId(mappedAnswers);
    setActiveIndex((prev) => {
      if (data.length === 0) {
        return 0;
      } else {
        return Math.min(prev, data.length - 1);
      }
    });
  }

  async function fetchQuizSummary(signal?: AbortSignal) {
    const res = await fetch(`${API_URL}/quizzes/${quizId}`, { credentials: "include", signal });
    if (res.status === 403 || res.status === 404) {
      navigate("/host-dashboard", { replace: true });
      return;
    }
    if (!res.ok) throw new Error(`Failed to load quiz (${res.status})`);
    const quiz = (await res.json()) as QuizSummaryData;
    if (quiz.title === "Untitled Quiz") {
      setQuizTitle("");
    } else {
      setQuizTitle(quiz.title);
    }
    if (quiz.description) {
      setQuizDescription(quiz.description);
    } else {
      setQuizDescription("");
    }
    setQuizCoverImage(quiz.cover_image);
  }

  useEffect(() => {
    if (!currentUser) return;
    const ac = new AbortController();
    Promise.all([fetchQuestions(ac.signal), fetchQuizSummary(ac.signal)]).catch((err) => {
      if ((err as Error).name !== "AbortError") {
        console.error("Failed to fetch quiz data:", err);
      }
    });
    return () => ac.abort();
  }, [currentUser, quizId]);

  async function handleAddQuestion() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`${API_URL}/questions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quiz_id: quizId, prompt_word: "" }),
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
      await saveAllQuestionsAndOptions();
      const res = await fetch(`${API_URL}/questions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quiz_id: source.quiz_id,
          prompt_word: source.prompt_word,
          question_order: source.question_order + 1,
          time_limit_sec: source.time_limit_sec,
          base_points: source.base_points,
          image_data: source.image_data,
        }),
      });
      if (!res.ok) throw new Error(`Failed to duplicate question (${res.status})`);
      const created = (await res.json()) as QuizQuestion;
      let sourceAnswers = createDefaultAnswers();
      if (answersByQuestionId[source.question_id]) {
        sourceAnswers = answersByQuestionId[source.question_id];
      }
      await saveQuestionOptions(created.question_id, sourceAnswers);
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
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Failed to delete question (${res.status})`);
      setQuestions((prev) => prev.filter((_, idx) => idx !== index));
      setAnswersByQuestionId((prev) => {
        const next = { ...prev };
        delete next[target.question_id];
        return next;
      });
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

  function updateActiveQuestion(updater: (question: QuizQuestion) => QuizQuestion) {
    setQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx === activeIndex) {
          return updater(q);
        } else {
          return q;
        }
      })
    );
  }

  function handlePromptChange(promptWord: string) {
    updateActiveQuestion((q) => ({ ...q, prompt_word: promptWord }));
  }

  function handleCycleTimeLimit() {
    updateActiveQuestion((q) => {
      const currentPos = TIME_OPTIONS.indexOf(q.time_limit_sec);
      let nextPos = 0;
      if (currentPos !== -1) {
        nextPos = (currentPos + 1) % TIME_OPTIONS.length;
      }
      return { ...q, time_limit_sec: TIME_OPTIONS[nextPos] };
    });
  }

  async function saveQuestionRow(question: QuizQuestion): Promise<QuizQuestion> {
    const res = await fetch(`${API_URL}/questions/${question.question_id}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt_word: question.prompt_word,
        question_order: question.question_order,
        time_limit_sec: question.time_limit_sec,
        base_points: question.base_points,
        image_data: question.image_data,
      }),
    });
    if (!res.ok) throw new Error(`Failed to save question (${res.status})`);
    const updated = (await res.json()) as QuizQuestion;
    setQuestions((prev) =>
      prev.map((q) => (q.question_id === updated.question_id ? updated : q))
    );
    return updated;
  }

  async function persistQuestion(question: QuizQuestion) {
    setBusy(true);
    try {
      await saveQuestionRow(question);
    } catch (err) {
      console.error("Save question error:", err);
    } finally {
      setBusy(false);
    }
  }

  async function saveQuestionOptions(questionId: number, answers: AnswerOption[]): Promise<AnswerOption[]> {
    const res = await fetch(`${API_URL}/question-options/question/${questionId}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        options: answers.map((a) => ({
          option_key: a.id,
          option_text: a.text,
          is_correct: a.isCorrect,
        })),
      }),
    });
    if (!res.ok) throw new Error(`Failed to save question options (${res.status})`);
    const savedRows = (await res.json()) as DbQuestionOption[];
    return mergeDbOptionsWithDefaults(savedRows);
  }

  async function saveAllQuestionsAndOptions(): Promise<void> {
    const savedEntries = await Promise.all(
      questions.map(async (question) => {
        const currentAnswers = answersByQuestionId[question.question_id] ?? createDefaultAnswers();
        const [, savedAnswers] = await Promise.all([
          saveQuestionRow(question),
          saveQuestionOptions(question.question_id, currentAnswers),
        ]);
        return [question.question_id, savedAnswers] as const;
      })
    );

    setAnswersByQuestionId((prev) => ({
      ...prev,
      ...Object.fromEntries(savedEntries),
    }));
  }

  async function handleSaveAllQuestions(): Promise<boolean> {
    if (busy || questions.length === 0) return false;
    setBusy(true);
    try {
      await saveAllQuestionsAndOptions();
      return true;
    } catch (err) {
      console.error("Save questions error:", err);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function handleOpenSummaryModal() {
    setShowSummaryModal(true);
  }

  async function saveQuizSummary(): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    try {
      let normalizedDescription: string | null = null;
      if (quizDescription.trim().length > 0) {
        normalizedDescription = quizDescription.trim();
      }

      const res = await fetch(`${API_URL}/quizzes/${quizId}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: quizTitle.trim(),
          description: normalizedDescription,
          cover_image: quizCoverImage,
        }),
      });
      if (!res.ok) throw new Error(`Failed to save quiz summary (${res.status})`);
      const updated = (await res.json()) as QuizSummaryData;
      setQuizTitle(updated.title);
      if (updated.description) {
        setQuizDescription(updated.description);
      } else {
        setQuizDescription("");
      }
      setQuizCoverImage(updated.cover_image);
      return true;
    } catch (err) {
      console.error("Save quiz summary error:", err);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleSummaryDone() {
    if (quizTitle.trim().length === 0) return;
    const questionsSaved = await handleSaveAllQuestions();
    if (!questionsSaved) return;
    const quizSaved = await saveQuizSummary();
    if (quizSaved) {
      setShowSummaryModal(false);
      navigate("/host-dashboard");
    }
  }

  function fileUploadHandler(file: File) {
    if (busy) return;
    const active = questions[activeIndex];
    if (!active) return;
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const updatedQuestion: QuizQuestion = { ...active, image_data: reader.result };
      updateActiveQuestion(() => updatedQuestion);
      void persistQuestion(updatedQuestion);
    };
    reader.readAsDataURL(file);
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      fileUploadHandler(file);
    }
    e.target.value = "";
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      fileUploadHandler(file);
    }
  }

  function handleRemoveImage() {
    if (busy) return;
    const active = questions[activeIndex];
    if (!active) return;
    const updatedQuestion: QuizQuestion = { ...active, image_data: null };
    updateActiveQuestion(() => updatedQuestion);
    void persistQuestion(updatedQuestion);
  }

  const activeQuestion = questions[activeIndex];
  let promptWord = "";
  let timeLimitSec = 20;
  let imageData: string | null = null;
  let activeAnswers = createDefaultAnswers();
  if (activeQuestion) {
    promptWord = activeQuestion.prompt_word;
    timeLimitSec = activeQuestion.time_limit_sec;
    imageData = activeQuestion.image_data;
    if (answersByQuestionId[activeQuestion.question_id]) {
      activeAnswers = answersByQuestionId[activeQuestion.question_id];
    }
  }

  let imageContent = (
    <>
      <div />
      <div className="flex flex-col items-center text-center">
        <i className="fa-regular fa-image text-4xl text-gray-400 mb-3" />
        <p className="text-sm text-gray-600">Drag and drop image from your computer</p>
      </div>
    </>
  );
  let removeImageButton = null;
  if (imageData) {
    imageContent = <img src={imageData} alt="Question upload preview" className="max-h-48 rounded object-contain" />;
    removeImageButton = <button type="button" onClick={handleRemoveImage} disabled={!activeQuestion || busy} className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 text-xs font-semibold text-red-600 shadow-xs">Remove</button>;
  }

  function updateActiveAnswers(updater: (answers: AnswerOption[]) => AnswerOption[]) {
    if (!activeQuestion) return;
    const qId = activeQuestion.question_id;
    setAnswersByQuestionId((prev) => {
      let current = createDefaultAnswers();
      if (prev[qId]) {
        current = prev[qId];
      }
      return { ...prev, [qId]: updater(current) };
    });
  }

  function handleAnswerTextChange(answerId: string, text: string) {
    updateActiveAnswers((answers) =>
      answers.map((a) => {
        if (a.id === answerId) {
          return { ...a, text };
        } else {
          return a;
        }
      })
    );
  }

  function toggleCorrectAnswer(answerId: string) {
    updateActiveAnswers((answers) =>
      answers.map((a) => {
        if (a.id === answerId) {
          return { ...a, isCorrect: !a.isCorrect };
        } else {
          return { ...a, isCorrect: false };
        }
      })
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
          <Link to="/host-dashboard" className="px-4 py-1.5 rounded-md bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-sm font-semibold">Exit</Link>
          <button type="button" onClick={handleOpenSummaryModal} disabled={busy || questions.length === 0} className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] disabled:opacity-50 text-white text-sm font-semibold">Save</button>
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

        <main className="flex-1 p-6 flex flex-col justify-between gap-6">
          <div className="w-full bg-white rounded-md shadow-sm border border-gray-200 px-6 py-5">
            <input type="text" value={promptWord} onChange={(e) => handlePromptChange(e.target.value)} disabled={!activeQuestion} placeholder="Click to start typing your question" className="w-full text-center text-2xl font-medium text-gray-800 placeholder-gray-500 focus:outline-none disabled:opacity-50" />
          </div>

          <div className="flex flex-col lg:flex-row items-center justify-center gap-16">
            <div className="flex flex-col items-center">
              <span className="text-xs font-semibold text-gray-600 mb-2">Time limit</span>
              <button type="button" onClick={handleCycleTimeLimit} disabled={!activeQuestion} title="Click to change time limit" className="w-14 h-14 rounded-full bg-white border border-gray-200 shadow-sm hover:border-gray-300 disabled:opacity-50 flex flex-col items-center justify-center leading-tight">
                <span className="text-base font-bold text-gray-800">{timeLimitSec}</span>
                <span className="text-[11px] text-gray-600">sec</span>
              </button>
              <span className="text-[11px] text-gray-500 mt-1.5">(Click to increment)</span>
            </div>

            <div onDragOver={(e) => e.preventDefault()} onDrop={handleDrop} className="w-full max-w-md h-72 border-2 border-dashed border-gray-300 rounded-md bg-white/40 flex flex-col items-center justify-between p-5">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileInputChange} className="hidden" />
              {imageContent}
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={!activeQuestion || busy} className="px-3 py-1.5 rounded bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 text-xs font-semibold text-gray-700 shadow-xs">Import image</button>
                {removeImageButton}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeAnswers.map((answer) => {
              let checkBtnClass = "border-gray-300 text-transparent hover:border-gray-400";
              if (answer.isCorrect) {
                checkBtnClass = "bg-[#26890c] border-[#26890c] text-white";
              }

              return (
                <div key={answer.id} className="bg-white rounded-md shadow-sm border border-gray-200 p-2 flex items-center gap-3">
                  <div className={`w-10 h-14 rounded ${answer.colorClass} flex items-center justify-center shrink-0`}>
                    <ShapeIcon shape={answer.shape} />
                  </div>
                  <input type="text" value={answer.text} onChange={(e) => handleAnswerTextChange(answer.id, e.target.value)} disabled={!activeQuestion} placeholder={answer.placeholder} className="flex-1 text-base text-gray-800 placeholder-gray-500 focus:outline-none disabled:opacity-50" />
                  <button type="button" onClick={() => toggleCorrectAnswer(answer.id)} disabled={!activeQuestion} aria-label={`Mark ${answer.label} as correct`} className={`w-7 h-7 rounded-full border-2 flex items-center justify-center mr-2 transition ${checkBtnClass}`}>
                    <i className="fa-solid fa-check text-xs" />
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      </div>

      <QuizSummaryModal isOpen={showSummaryModal} busy={busy} title={quizTitle} description={quizDescription} coverImage={quizCoverImage} onTitleChange={setQuizTitle} onDescriptionChange={setQuizDescription} onCoverImageChange={setQuizCoverImage} onCancel={() => setShowSummaryModal(false)} onDone={handleSummaryDone} />
    </div>
  );
}
