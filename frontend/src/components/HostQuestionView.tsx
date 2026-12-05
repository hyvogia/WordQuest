import { useEffect, useRef, useState } from "react";
import { QUIZ_OPTION_THEMES, QuizOptionShape } from "./QuizOptionShape";
import type { QuizOptionKey } from "./QuizOptionShape";

export interface HostQuestionData {
  question_id: number;
  quiz_id: number;
  prompt_word: string;
  question_order: number;
  time_limit_sec: number;
  base_points: number;
  image_data: string | null;
}

export interface HostOptionData {
  option_id: number;
  question_id: number;
  option_key: QuizOptionKey;
  option_text: string;
  is_correct: number;
}

export interface HostRankedPlayer {
  session_player_id: number;
  nickname: string;
  total_score: number;
  current_streak?: number;
}

interface HostQuestionViewProps {
  formattedPin: string;
  playerCount: number;
  players: HostRankedPlayer[];
  questionIndex: number;
  totalQuestions: number;
  questionPhase: "QUESTION" | "RESULTS" | "SCOREBOARD";
  questionStartedAt: string | null;
  question: HostQuestionData;
  options: HostOptionData[];
  answerCount: number;
  optionCounts: Record<QuizOptionKey, number>;
  advancing?: boolean;
  onEndQuestion: () => void;
  onNext: () => void;
}

function computeSecondsLeft(startedAt: string | null, timeLimitSec: number): number {
  if (!startedAt) return timeLimitSec;
  const parsed = Date.parse(startedAt);
  if (Number.isNaN(parsed)) return timeLimitSec;
  const elapsedSec = Math.floor((Date.now() - parsed) / 1000);
  return Math.max(0, timeLimitSec - elapsedSec);
}

export default function HostQuestionView({
  formattedPin,
  playerCount,
  players,
  questionIndex,
  totalQuestions,
  questionPhase,
  questionStartedAt,
  question,
  options,
  answerCount,
  optionCounts,
  advancing = false,
  onEndQuestion,
  onNext,
}: HostQuestionViewProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    computeSecondsLeft(questionStartedAt, question.time_limit_sec)
  );
  const autoEndedRef = useRef<number | null>(null);
  const allAnswered = questionPhase === "QUESTION" && playerCount > 0 && answerCount >= playerCount;

  useEffect(() => {
    autoEndedRef.current = null;
  }, [question.question_id, questionPhase]);

  useEffect(() => {
    if (questionPhase !== "QUESTION") return;
    if (allAnswered) {
      setSecondsLeft(0);
      if (autoEndedRef.current !== question.question_id) {
        autoEndedRef.current = question.question_id;
        onEndQuestion();
      }
      return;
    }

    setSecondsLeft(computeSecondsLeft(questionStartedAt, question.time_limit_sec));
    const timer = window.setInterval(() => {
      const next = computeSecondsLeft(questionStartedAt, question.time_limit_sec);
      setSecondsLeft(next);
      if (next <= 0 && autoEndedRef.current !== question.question_id) {
        autoEndedRef.current = question.question_id;
        onEndQuestion();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [allAnswered, onEndQuestion, question.question_id, question.time_limit_sec, questionPhase, questionStartedAt]);

  let promptDisplay = "Question";
  if (question.prompt_word.trim().length > 0) {
    promptDisplay = question.prompt_word;
  }

  let bodyContent = null;

  if (questionPhase === "SCOREBOARD") {
    let nextLabel = "Next";
    if (questionIndex + 1 >= totalQuestions) {
      nextLabel = "Finish";
    }

    bodyContent = (
      <main className="flex-1 flex flex-col px-4 sm:px-6 py-6 gap-6 max-w-4xl w-full mx-auto">
        <div className="relative flex items-center justify-center">
          <div className="bg-white rounded-md shadow-lg px-10 py-3 text-center"><h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Scoreboard</h2></div>
          <button type="button" onClick={onNext} disabled={advancing} className="absolute right-0 px-5 py-2 rounded bg-white hover:bg-gray-100 disabled:opacity-50 text-gray-900 text-sm font-bold shadow flex items-center gap-1.5"><span>{nextLabel}</span><i className="fa-solid fa-chevron-right text-xs" /></button>
        </div>

        <div className="flex-1 flex flex-col justify-start space-y-2.5">
          {players.map((player, idx) => {
            let rowBg = "bg-[#46178f]/90 text-white";
            if (idx === 0) {
              rowBg = "bg-white text-gray-900";
            }
            let streakNode = null;
            if ((player.current_streak ?? 0) > 1) {
              streakNode = <span className="ml-2 px-2 py-0.5 rounded-full bg-orange-500 text-white text-xs font-bold">{player.current_streak} streak</span>;
            }
            return (
              <div key={player.session_player_id} className={`${rowBg} rounded-md shadow-md px-5 py-3.5 flex items-center justify-between`}>
                <div className="flex items-center gap-3">
                  <span className="w-7 text-center font-extrabold">{idx + 1}</span>
                  <span className="text-lg font-bold">{player.nickname}</span>
                  {streakNode}
                </div>
                <span className="text-lg font-extrabold">{player.total_score}</span>
              </div>
            );
          })}
          {players.length === 0 && <p className="text-sm font-semibold text-white/80 text-center py-8">No players in this session.</p>}
        </div>
      </main>
    );
  } else if (questionPhase === "RESULTS") {
    const maxCount = Math.max(1, optionCounts.A, optionCounts.B, optionCounts.C, optionCounts.D);

    bodyContent = (
      <main className="flex-1 flex flex-col justify-between px-4 sm:px-6 py-4 gap-4">
        <div className="relative w-full flex items-center justify-center">
          <div className="w-full max-w-3xl bg-white rounded-md shadow-lg px-8 py-4 text-center"><h2 className="text-xl sm:text-3xl font-extrabold text-gray-900">{promptDisplay}</h2></div>
          <button type="button" onClick={onNext} disabled={advancing} className="hidden sm:inline-flex items-center gap-1.5 absolute right-0 top-0 px-4 py-2 rounded bg-white hover:bg-gray-100 disabled:opacity-50 text-gray-900 text-xs font-extrabold shadow"><span>Next</span><i className="fa-solid fa-chevron-right text-[11px]" /></button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-end pb-2">
          <div className="flex items-end justify-center gap-3 sm:gap-5 h-48">
            {QUIZ_OPTION_THEMES.map((theme) => {
              const matched = options.find((opt) => opt.option_key === theme.key);
              const isCorrect = matched?.is_correct === 1;
              const count = optionCounts[theme.key] ?? 0;
              let barHeightPx = 4;
              if (count > 0) {
                barHeightPx = Math.max(24, Math.round((count / maxCount) * 144));
              }

              let checkMark = null;
              if (isCorrect) {
                checkMark = <i className="fa-solid fa-check text-xs ml-1" />;
              }

              return (
                <div key={theme.key} className="flex flex-col items-center justify-end w-20 sm:w-24">
                  <div className={`${theme.bgClass} w-full rounded-t transition-all`} style={{ height: `${barHeightPx}px` }} />
                  <div className={`${theme.bgClass} w-full py-1 px-2 rounded-b text-white text-xs font-extrabold flex items-center justify-center gap-1 shadow`}><QuizOptionShape optionKey={theme.key} className="w-3 h-3" /><span>{count}</span>{checkMark}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sm:hidden flex justify-end"><button type="button" onClick={onNext} disabled={advancing} className="px-4 py-2 rounded bg-white text-gray-900 text-xs font-extrabold shadow">Next</button></div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
          {QUIZ_OPTION_THEMES.map((theme) => {
            const matched = options.find((opt) => opt.option_key === theme.key);
            const isCorrect = matched?.is_correct === 1;
            let optionText = `Option ${theme.key}`;
            if (matched && matched.option_text.trim().length > 0) {
              optionText = matched.option_text;
            }
            let dimClass = "opacity-45";
            let resultIcon = <i className="fa-solid fa-xmark text-xl ml-auto shrink-0" />;
            if (isCorrect) {
              dimClass = "opacity-100";
              resultIcon = <i className="fa-solid fa-check text-xl ml-auto shrink-0" />;
            }

            return (
              <div key={theme.key} className={`${theme.bgClass} ${dimClass} rounded-md shadow-md px-5 py-5 flex items-center gap-4 text-white`}>
                <QuizOptionShape optionKey={theme.key} className="w-6 h-6 shrink-0" />
                <span className="text-lg sm:text-xl font-bold leading-snug">{optionText}</span>
                {resultIcon}
              </div>
            );
          })}
        </div>
      </main>
    );
  } else {
    let imageNode = <div className="w-full max-w-lg h-56 rounded-lg bg-black/30 border border-white/15 flex items-center justify-center text-white/70 text-sm font-semibold">WordQuest Question {questionIndex + 1} of {totalQuestions}</div>;
    if (question.image_data) {
      imageNode = <img src={question.image_data} alt={promptDisplay} className="max-h-72 rounded-md shadow-xl object-contain" />;
    }

    bodyContent = (
      <main className="flex-1 flex flex-col justify-between px-4 sm:px-6 py-4 gap-4">
        <div className="relative w-full flex items-center justify-center">
          <div className="w-full max-w-3xl bg-white rounded-md shadow-lg px-8 py-4 text-center"><h2 className="text-xl sm:text-3xl font-extrabold text-gray-900">{promptDisplay}</h2></div>
          <button type="button" onClick={onEndQuestion} disabled={advancing} className="hidden sm:inline-flex items-center gap-1.5 absolute right-0 top-0 px-3.5 py-2 rounded bg-black/75 hover:bg-black disabled:opacity-50 text-white text-xs font-bold border border-white/20"><span>End question</span><i className="fa-solid fa-forward-step text-[11px]" /></button>
        </div>

        <div className="flex-1 flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
          <div className="w-20 h-20 rounded-full bg-[#46178f] text-white text-3xl font-extrabold flex items-center justify-center shadow-lg shrink-0">{secondsLeft}</div>
          <div className="flex-1 flex items-center justify-center min-w-0">{imageNode}</div>
          <div className="flex flex-col items-center shrink-0">
            <div className="w-16 h-16 rounded-full bg-[#46178f] text-white text-2xl font-extrabold flex items-center justify-center shadow-lg">{answerCount}</div>
            <span className="mt-1.5 px-2.5 py-0.5 rounded bg-[#46178f] text-white text-xs font-bold shadow">Answers</span>
          </div>
        </div>

        <div className="sm:hidden flex justify-end"><button type="button" onClick={onEndQuestion} disabled={advancing} className="px-4 py-2 rounded bg-black/75 hover:bg-black disabled:opacity-50 text-white text-xs font-bold border border-white/20">End question</button></div>

        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
          {QUIZ_OPTION_THEMES.map((theme) => {
            const matched = options.find((opt) => opt.option_key === theme.key);
            let optionText = `Option ${theme.key}`;
            if (matched && matched.option_text.trim().length > 0) {
              optionText = matched.option_text;
            }

            return (
              <div key={theme.key} className={`${theme.bgClass} rounded-md shadow-md px-5 py-5 flex items-center gap-4 text-white`}>
                <QuizOptionShape optionKey={theme.key} className="w-6 h-6 shrink-0" />
                <span className="text-lg sm:text-xl font-bold leading-snug">{optionText}</span>
              </div>
            );
          })}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-black/35 flex flex-col">
      <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
        <span className="text-xs sm:text-sm font-bold">Join PIN: {formattedPin}</span>
        <span className="text-base font-extrabold tracking-tight">WordQuest <span className="text-xs font-semibold text-white/75 ml-2">{questionIndex + 1} / {totalQuestions}</span></span>
        <div className="flex items-center gap-1.5 text-sm font-semibold"><i className="fa-regular fa-user" /><span>{playerCount}</span></div>
      </header>

      {bodyContent}
    </div>
  );
}
