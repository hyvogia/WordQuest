import { useState } from "react";
import type { FormEvent } from "react";

interface PlayerPinProps {
  onJoin?: (pin: string) => void;
}

export default function PlayerPin({ onJoin }: PlayerPinProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = pin.trim();
    if (trimmed.length === 0) {
      setError("Please enter a PIN.");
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
          <label htmlFor="player-pin-input" className="block text-xs font-bold text-gray-700 text-center">PIN</label>
          <input
            id="player-pin-input"
            type="text"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter PIN"
            maxLength={12}
            className="w-full px-3 py-2.5 border-2 border-[#1368ce] rounded text-center text-sm font-bold text-gray-800 placeholder-gray-400 focus:outline-none"
          />
          {errorNode}
          <button type="submit" className="w-full py-2.5 rounded bg-[#333333] hover:bg-[#222222] text-white text-sm font-bold shadow-xs">Join</button>
        </form>
      </div>

      <div />
    </div>
  );
}
