import { useContext } from "react";
import { Link } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import HeroRockets from "./components/HeroRockets";
import UserAvatarMenu from "./components/UserAvatarMenu";

export default function Home() {
  const { currentUser } = useContext(UsersContext);

  let authActions = (
    <>
      <Link to="/signup" className="px-4 py-1.5 rounded-md bg-[#26890c] hover:bg-[#1f700a] text-white text-sm font-semibold">Sign up</Link>
      <Link to="/login" className="text-sm font-medium text-gray-800 hover:underline">Log in</Link>
    </>
  );

  let hostCta = <Link to="/signup" className="px-6 py-3 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-bold shadow-sm">Host a Quiz</Link>;

  if (currentUser) {
    authActions = (
      <>
        <Link to="/host-dashboard" className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-semibold">Dashboard</Link>
        <UserAvatarMenu />
      </>
    );
    hostCta = <Link to="/host-dashboard" className="px-6 py-3 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-bold shadow-sm">Go to Dashboard</Link>;
  }

  return (
    <div className="min-h-screen bg-[#f2f4f7] flex flex-col">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">WordQuest</p>
        <div className="flex items-center gap-4">
          <Link to="/player-room" className="text-sm font-medium text-gray-800 hover:underline">Play</Link>
          {authActions}
        </div>
      </nav>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#e6f7fb] via-[#f1fbfd] to-[#d9f3f9] border-b-8 border-[#0b6891]">
        <div className="max-w-6xl mx-auto px-6 py-16 md:py-20 grid grid-cols-1 md:grid-cols-2 items-center gap-10">
          <div className="space-y-6">
            <span className="inline-block px-3 py-1 rounded-full bg-white/90 text-[#1368ce] text-xs font-bold tracking-wide uppercase shadow-xs">Live Vocabulary Quiz</span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">Blast Off Into WordQuest</h1>
            <p className="text-base md:text-lg text-gray-700 max-w-lg">Create interactive synonym quizzes as a host, launch a live game room in seconds, and challenge players to race to the top.</p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/player-room" className="px-6 py-3 rounded-md bg-[#26890c] hover:bg-[#1f700a] text-white text-sm font-bold shadow-sm">Join Game</Link>
              {hostCta}
            </div>
          </div>

          <div className="flex items-center justify-center">
            <HeroRockets />
          </div>
        </div>
      </section>
    </div>
  );
}
