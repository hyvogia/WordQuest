interface PlayerLobbyProps {
  nickname: string;
  score?: number;
}

export default function PlayerLobby({ nickname, score = 0 }: PlayerLobbyProps) {
  return (
    <div className="min-h-screen bg-black/30 flex flex-col justify-between text-white">
      <div />

      <div className="px-4 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">You&apos;re in!</h1>
        <p className="text-base font-semibold text-white/95 mt-2">See your nickname on screen?</p>
      </div>

      <footer className="w-full bg-black/45 px-6 py-3 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold text-white leading-tight">{nickname}</p>
          <p className="text-xs font-semibold text-white/80 leading-tight">{score}</p>
        </div>
        <div />
      </footer>
    </div>
  );
}
