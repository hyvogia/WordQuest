import { useState } from "react";
import type { FormEvent } from "react";

interface PlayerLoginProps {
  onJoin?: (nickname: string) => void;
}

export default function PlayerLogin({ onJoin }: PlayerLoginProps) {
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (trimmed.length === 0) {
      setError("Please enter a nickname.");
      return;
    }
    setError("");
    if (onJoin) {
      onJoin(trimmed);
    }
  }

  let errorNode = null;
  if (error) {
    errorNode = <p className="text-xs text-red-600 text-center">{error}</p>;
  }

  return (
    <div className="min-h-screen bg-black/30 flex flex-col items-center justify-between py-6 px-4">
      <div />

      <div className="w-full max-w-xs flex flex-col items-center">
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-6">WordQuest</h1>

        <form onSubmit={handleSubmit} className="w-full bg-white rounded-md shadow-lg p-4 space-y-3">
          <label htmlFor="player-nickname-input" className="block text-xs font-bold text-gray-700 text-center">Nickname</label>
          <input id="player-nickname-input" type="text" value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="Nickname" maxLength={20} className="w-full px-3 py-2.5 border-2 border-[#1368ce] rounded text-center text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none" />
          {errorNode}
          <button type="submit" className="w-full py-2.5 rounded bg-[#333333] hover:bg-[#222222] text-white text-sm font-bold shadow-xs">OK, go!</button>
        </form>
      </div>

      <p className="text-xs text-white/90 text-center">Do not use your real name</p>
    </div>
  );
}
