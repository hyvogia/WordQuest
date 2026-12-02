import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f2f4f7]">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">
          WordQuest
        </p>
        {/* <i
          className="fa-solid fa-circle-user text-3xl text-[#26890c]"
          aria-label="User avatar"
        /> */}
        <div className="flex items-center gap-4">
          <Link to="/player-room" className="text-sm font-medium text-gray-800 hover:underline">Play</Link>
          <button
            type="button"
            className="px-4 py-1.5 rounded-md bg-[#26890c] hover:bg-[#1f700a] text-white text-sm font-semibold"
          >
            Sign up
          </button>
          <Link
            to="/host-dashboard"
            className="text-sm font-medium text-gray-800 hover:underline"
          >
            Log in
          </Link>
        </div>
      </nav>
    </div>
  );
}
