import { useContext } from "react";
import { Link } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import UserAvatarMenu from "./components/UserAvatarMenu";

export default function Home() {
  const { currentUser } = useContext(UsersContext);

  let authActions = (
    <>
      <Link to="/signup" className="px-4 py-1.5 rounded-md bg-[#26890c] hover:bg-[#1f700a] text-white text-sm font-semibold">Sign up</Link>
      <Link to="/login" className="text-sm font-medium text-gray-800 hover:underline">Log in</Link>
    </>
  );

  if (currentUser) {
    authActions = (
      <>
        <Link to="/host-dashboard" className="px-4 py-1.5 rounded-md bg-[#1368ce] hover:bg-[#0f54a8] text-white text-sm font-semibold">Dashboard</Link>
        <UserAvatarMenu />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f4f7]">
      <nav className="w-full h-14 bg-white border-b border-gray-200 px-6 flex items-center justify-between">
        <p className="text-xl font-bold tracking-tight text-black">WordQuest</p>
        <div className="flex items-center gap-4">
          <Link to="/player-room" className="text-sm font-medium text-gray-800 hover:underline">Play</Link>
          {authActions}
        </div>
      </nav>
    </div>
  );
}
