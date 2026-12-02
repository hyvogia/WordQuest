import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import neonJoiBg from "./assets/pexels-neon-joi-685205478-18780883.jpg";

interface SessionPlayer {
  id: number;
  nickname: string;
}

function generateSixDigitPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export default function HostRoom() {
  const [pin] = useState<string>(() => generateSixDigitPin());
  const [players] = useState<SessionPlayer[]>([]);
  const [started, setStarted] = useState(false);
  const { currentUser, sessionLoading } = useContext(UsersContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (!sessionLoading && !currentUser) {
      navigate("/login", { replace: true });
    }
  }, [currentUser, navigate, sessionLoading]);

  const formattedPin = `${pin.slice(0, 3)} ${pin.slice(3)}`;

  function handleStartQuiz() {
    setStarted(true);
  }

  let playersContent = (
    <p className="text-sm font-semibold text-white/90">Waiting for players to join...</p>
  );
  if (players.length > 0) {
    playersContent = (
      <div className="flex flex-wrap items-center justify-center gap-3 w-full">
        {players.map((player) => (
          <div
            key={player.id}
            className="bg-[#46178f] text-white font-bold text-lg px-6 py-3 rounded shadow-md"
          >
            {player.nickname}
          </div>
        ))}
      </div>
    );
  }

  let startLabel = "Start";
  if (started) {
    startLabel = "Starting...";
  }

  if (sessionLoading || !currentUser) {
    return null;
  }

  return (
    <div className="min-h-screen bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${neonJoiBg})` }}>
      <div className="min-h-screen bg-black/35 flex flex-col">
        <header className="w-full h-12 bg-black/80 px-6 flex items-center justify-between text-white">
          <div className="w-16" />
          <span className="text-lg font-extrabold tracking-tight">WordQuest</span>
          <div className="w-16 flex items-center justify-end gap-1.5 text-sm font-semibold">
            <i className="fa-regular fa-user" />
            <span>{players.length}</span>
          </div>
        </header>

        <main className="flex-1 flex flex-col items-center px-6 pt-8 pb-10">
          <div className="bg-white rounded-md shadow-lg px-6 py-4 flex items-center gap-6">
            <div className="border-r-2 border-gray-200 pr-6 text-left">
              <p className="text-xs font-medium text-gray-600">Join at WordQuest</p>
              <p className="text-sm font-bold text-gray-900">Enter PIN to play</p>
            </div>
            <div>
              <p className="text-xs font-bold text-gray-700">Game PIN:</p>
              <p className="text-4xl sm:text-5xl font-black tracking-wider text-gray-900 leading-none mt-1">
                {formattedPin}
              </p>
            </div>
          </div>

          <div className="w-full max-w-5xl mt-10 flex items-center justify-between">
            <div className="w-28" />
            <h1 className="text-4xl font-extrabold tracking-tight text-white">WordQuest</h1>
            <div className="w-28 flex justify-end">
              <button
                type="button"
                onClick={handleStartQuiz}
                className="px-7 py-2.5 rounded bg-white hover:bg-gray-100 text-gray-900 text-sm font-bold shadow-md"
              >
                {startLabel}
              </button>
            </div>
          </div>

          <section
            aria-label="Joined players"
            className="w-full max-w-4xl mt-8 bg-black/35 border border-white/15 rounded-xl p-6 min-h-48 flex items-center justify-center"
          >
            {playersContent}
          </section>
        </main>
      </div>
    </div>
  );
}
