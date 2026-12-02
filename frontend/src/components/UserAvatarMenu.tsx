import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { UsersContext } from "../UsersContext";

export default function UserAvatarMenu() {
  const { currentUser, logout } = useContext(UsersContext);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!currentUser) return null;

  async function handleSignOut() {
    setOpen(false);
    await logout("/login");
  }

  let popupNode = null;
  if (open) {
    popupNode = (
      <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-50">
        <div className="px-5 pt-5 pb-4 flex flex-col items-center text-center bg-white">
          <i className="fa-solid fa-circle-user text-6xl text-[#26890c]" aria-hidden="true" />
          <p className="mt-2.5 text-sm font-bold text-gray-900 truncate max-w-full">{currentUser.username}</p>
          <p className="text-xs font-medium text-[#1368ce] mt-0.5">WordQuest Host</p>
        </div>

        <div className="border-t border-gray-100 py-1.5">
          <Link
            to="/host-dashboard"
            onClick={() => setOpen(false)}
            className="w-full px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2.5"
          >
            <i className="fa-solid fa-sliders text-gray-500 w-4 text-center" />
            <span>Host Dashboard</span>
          </Link>
        </div>

        <div className="border-t border-gray-100 py-1.5">
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full px-4 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2.5"
          >
            <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={menuRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="User avatar menu"
        aria-expanded={open}
        className="flex items-center justify-center rounded-full focus:outline-none hover:opacity-90"
      >
        <i className="fa-solid fa-circle-user text-3xl text-[#26890c]" />
      </button>
      {popupNode}
    </div>
  );
}
