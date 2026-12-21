import { useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import type { AuthSession } from "./auth";

interface AuthPageProps {
  onAuthenticated: (session: AuthSession) => void;
  notice?: string;
  onClearNotice?: () => void;
}

function toMessage(e: unknown) {
  return e instanceof Error ? e.message : "Terjadi kesalahan";
}

export function AuthPage({
  onAuthenticated,
  notice = "",
  onClearNotice,
}: AuthPageProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const displayMessage = error || notice;

  function switchMode(next: "login" | "register") {
    setMode(next);
    setError("");
    onClearNotice?.();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    onClearNotice?.();
    setLoading(true);

    try {
      const session =
        mode === "login"
          ? await api.login(email.trim(), password)
          : await api.register(email.trim(), password);
      onAuthenticated(session);
    } catch (err) {
      setError(toMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 420, marginTop: "48px" }}>
      <h1 style={{ textAlign: "center" }}>Inventaris Toko</h1>

      <section className="card">
        <h2>{mode === "login" ? "Masuk" : "Daftar Akun"}</h2>

        {displayMessage && (
          <div className="error">
            {displayMessage}
            <button
              type="button"
              onClick={() => {
                setError("");
                onClearNotice?.();
              }}
            >
              ×
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: "grid", gap: "12px" }}
        >
          <label style={{ display: "grid", gap: "4px" }}>
            Email
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="nama@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label style={{ display: "grid", gap: "4px" }}>
            Password
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : undefined}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder={
                mode === "register" ? "Minimal 8 karakter" : "Masukkan password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <div className="row" style={{ marginTop: "4px" }}>
            <button type="submit" disabled={loading}>
              {loading
                ? "Memproses..."
                : mode === "login"
                  ? "Masuk"
                  : "Daftar"}
            </button>
            <button
              type="button"
              className="secondary"
              disabled={loading}
              onClick={() =>
                switchMode(mode === "login" ? "register" : "login")
              }
            >
              {mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}