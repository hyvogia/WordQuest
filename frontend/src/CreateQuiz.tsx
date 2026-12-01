import { Link } from "react-router-dom";

export default function CreateQuiz() {
  return (
    <div className="min-h-screen bg-[#f2f4f7]">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">
          WordQuest
        </p>
        <div className="flex items-center gap-4">
          <Link
            to="/host-dashboard"
            className="px-4 py-1.5 rounded-md bg-white hover:bg-gray-50 border border-gray-300 text-gray-800 text-sm font-semibold"
          >
            Exit
          </Link>
          <button
            type="button"
            className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-semibold"
          >
            Save
          </button>
        </div>
      </nav>
    </div>
  );
}
