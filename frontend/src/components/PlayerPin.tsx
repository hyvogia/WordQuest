import { useState } from "react";
import type { FormEvent } from "react";

interface PlayerPinProps {
  onJoin?: (pin: string) => void | Promise<void>;
  onChangeNickname?: () => void;
  serverError?: string;
  submitting?: boolean;
}

export default function PlayerPin({ onJoin, onChangeNickname, serverError = "", submitting = false }: PlayerPinProps) {
  const [pin, setPin] = useState("");
  const [localError, setLocalError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = pin.replace(/\s+/g, "");
    if (trimmed.length === 0) {
      setLocalError("Please enter a PIN.");
      return;
    }
    setLocalError("");
    if (onJoin) {
      await onJoin(trimmed);
    }
  }

  const displayedError = localError || serverError;
  let errorNode = null;
  if (displayedError) {
    errorNode = <p className="text-xs text-red-600 text-center">{displayedError}</p>;
  }

  let changeNicknameNode = null;
  if (onChangeNickname && serverError) {
    changeNicknameNode = (
      <button
        type="button"
        onClick={onChangeNickname}
        className="w-full text-xs font-semibold text-[#1368ce] hover:underline text-center"
      >
        Use a different nickname
      </button>
    );
  }

  let buttonLabel = "Join";
  if (submitting) {
    buttonLabel = "Joining...";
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
          {changeNicknameNode}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded bg-[#333333] hover:bg-[#222222] disabled:opacity-50 text-white text-sm font-bold shadow-xs"
          >
            {buttonLabel}
          </button>
        </form>
      </div>

      <div />
    </div>
  );
}
