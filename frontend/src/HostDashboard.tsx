import { Link } from "react-router-dom";

export default function HostDashboard() {
  return (
    <div className="min-h-screen bg-[#f2f4f7]">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">
          WordQuest
        </p>
        <div className="flex items-center gap-4">
          <Link
            to="/create-quiz"
            className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-semibold"
          >
            Create
          </Link>
          <i
            className="fa-solid fa-circle-user text-3xl text-[#26890c]"
            aria-label="User avatar"
          />
        </div>
      </nav>
    </div>
  )
}
