import { useContext, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UsersContext } from "./UsersContext";
import type { IUser } from "./UsersContext";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export default function Login() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { setAuthSession } = useContext(UsersContext);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed || !password) {
      setError("Please enter your username or email and password.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/users/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trimmed, password }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message = (data && typeof data.error === "string" && data.error) || "Failed to log in.";
        setError(message);
        return;
      }

      const payload = data as { user: IUser; expiresAt: number | null };
      setAuthSession(payload.user, payload.expiresAt ?? null);
      navigate("/host-dashboard");
    } catch (err) {
      console.error("Login error:", err);
      setError("Failed to connect to server.");
    } finally {
      setSubmitting(false);
    }
  }

  let passwordInputType = "password";
  let eyeIconClass = "fa-regular fa-eye";
  if (showPassword) {
    passwordInputType = "text";
    eyeIconClass = "fa-regular fa-eye-slash";
  }

  let buttonColorClass = "bg-[#cccccc] hover:bg-[#b5b5b5]";
  if (identifier.trim() && password) {
    buttonColorClass = "bg-[#26890c] hover:bg-[#1f700a]";
  }

  let buttonLabel = "Log in";
  if (submitting) {
    buttonLabel = "Logging in...";
  }

  let errorNode = null;
  if (error) {
    errorNode = <p className="text-xs font-medium text-red-600">{error}</p>;
  }

  return (
    <div className="min-h-screen bg-[#f7f7f7] relative overflow-hidden flex flex-col">
      <div className="pointer-events-none fixed -bottom-44 -left-44 w-[520px] h-[520px] rounded-full bg-black/[0.03]" />
      <div className="pointer-events-none fixed -top-24 -right-24 w-[420px] h-[420px] rotate-45 bg-black/[0.03]" />

      <header className="relative z-10 px-6 py-4">
        <Link to="/" className="text-2xl font-extrabold tracking-tight text-[#46178f]">WordQuest</Link>
      </header>

      <main className="flex-1 relative z-10 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-md bg-white rounded-lg shadow-md p-8">
          <h1 className="text-xl font-bold text-gray-900 mb-6">Log in</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-identifier" className="block text-xs font-bold text-gray-800 mb-1.5">
                Username or email
              </label>
              <input
                id="login-identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                className="w-full px-3 py-2.5 border border-gray-300 rounded text-sm text-gray-900 focus:outline-none focus:border-[#1368ce]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-gray-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={passwordInputType}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full pl-3 pr-10 py-2.5 border border-gray-300 rounded text-sm text-gray-900 focus:outline-none focus:border-[#1368ce]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-500 hover:text-gray-800"
                >
                  <i className={eyeIconClass} />
                </button>
              </div>
            </div>

            {errorNode}

            <p className="text-xs text-gray-600">
              Don&apos;t have an account? <Link to="/signup" className="font-semibold text-[#1368ce] underline hover:text-[#0f54a8]">Sign up</Link>
            </p>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-2.5 rounded text-sm font-bold text-white shadow-xs disabled:opacity-50 ${buttonColorClass}`}
            >
              {buttonLabel}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
