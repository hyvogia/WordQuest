export type QuizOptionKey = "A" | "B" | "C" | "D";

export interface OptionTheme {
  key: QuizOptionKey;
  bgClass: string;
  hoverClass: string;
  label: string;
}

export const QUIZ_OPTION_THEMES: OptionTheme[] = [
  { key: "A", bgClass: "bg-[#e21b3c]", hoverClass: "hover:bg-[#c81734]", label: "Triangle" },
  { key: "B", bgClass: "bg-[#1368ce]", hoverClass: "hover:bg-[#0f58b0]", label: "Diamond" },
  { key: "C", bgClass: "bg-[#d89e00]", hoverClass: "hover:bg-[#bd8a00]", label: "Circle" },
  { key: "D", bgClass: "bg-[#26890c]", hoverClass: "hover:bg-[#1f700a]", label: "Square" },
];

export function QuizOptionShape({ optionKey, className = "w-6 h-6" }: { optionKey: QuizOptionKey; className?: string }) {
  if (optionKey === "A") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <polygon points="50,12 90,85 10,85" fill="#ffffff" />
      </svg>
    );
  }
  if (optionKey === "B") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <polygon points="50,8 92,50 50,92 8,50" fill="#ffffff" />
      </svg>
    );
  }
  if (optionKey === "C") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <circle cx="50" cy="50" r="38" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect x="14" y="14" width="72" height="72" fill="#ffffff" />
    </svg>
  );
}
