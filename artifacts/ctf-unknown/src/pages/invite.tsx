import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import type { InvitePreview } from "@/lib/types";

export default function InvitePage({ code }: { code: string }) {
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const { user, login, register } = useAuth();
  const [, navigate] = useLocation();

  const [authView, setAuthView] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    api.invite.preview(code)
      .then(({ invite }) => setPreview(invite))
      .catch(() => setError("This invite is invalid or has expired."))
      .finally(() => setLoading(false));
  }, [code]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      await api.invite.join(code);
      setJoined(true);
      setTimeout(() => navigate("/"), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join server");
    } finally {
      setJoining(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      if (authView === "login") {
        await login(username, password);
      } else {
        await register(username, displayName, password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#1E1F22",
    color: "#DBDEE1",
    border: "1px solid rgba(255,255,255,0.08)",
    width: "100%",
    padding: "10px 12px",
    borderRadius: "4px",
    fontSize: "14px",
    outline: "none",
  };

  return (
    <div
      className="min-h-[100dvh] flex items-center justify-center p-4"
      style={{ backgroundColor: "#313338" }}
    >
      <div className="w-full max-w-[480px]">
        {loading && (
          <div className="flex items-center justify-center gap-3">
            <div
              className="w-6 h-6 rounded-full border-2 animate-spin"
              style={{ borderColor: "#5865F2", borderTopColor: "transparent" }}
            />
            <span style={{ color: "#B5BAC1" }}>Loading invite…</span>
          </div>
        )}

        {!loading && error && (
          <div
            className="rounded-lg p-8 text-center"
            style={{ backgroundColor: "#2B2D31" }}
          >
            <div className="text-5xl mb-4">🔗</div>
            <h2 className="text-white text-xl font-bold mb-2">Invalid Invite</h2>
            <p style={{ color: "#B5BAC1" }}>{error}</p>
            <button
              onClick={() => navigate("/")}
              className="mt-6 px-6 py-2.5 rounded font-semibold text-white text-sm"
              style={{ backgroundColor: "#5865F2" }}
            >
              Go Home
            </button>
          </div>
        )}

        {!loading && preview && !error && (
          <div
            className="rounded-lg overflow-hidden shadow-2xl"
            style={{ backgroundColor: "#313338" }}
          >
            <div
              className="h-24 w-full flex-shrink-0"
              style={{ background: `linear-gradient(135deg, ${preview.serverIconColor}88, ${preview.serverIconColor}44)` }}
            />

            <div className="px-6 pb-6">
              <div className="flex items-end gap-4 -mt-8 mb-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black border-[4px] flex-shrink-0"
                  style={{
                    backgroundColor: preview.serverIconColor,
                    borderColor: "#313338",
                  }}
                >
                  {preview.serverName.charAt(0).toUpperCase()}
                </div>
              </div>

              <div className="mb-5">
                <h1 className="text-white text-2xl font-bold leading-tight">{preview.serverName}</h1>
                <div className="flex items-center gap-3 mt-1.5">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#23A55A" }} />
                    <span className="text-sm" style={{ color: "#B5BAC1" }}>
                      {preview.memberCount} {preview.memberCount === 1 ? "Member" : "Members"}
                    </span>
                  </div>
                </div>
                <p className="text-xs mt-2" style={{ color: "#80848E" }}>
                  Invited by <span style={{ color: "#DBDEE1" }}>{preview.createdByName}</span>
                </p>
              </div>

              {joined ? (
                <div
                  className="w-full py-3 rounded font-semibold text-white text-sm text-center"
                  style={{ backgroundColor: "#23A55A" }}
                >
                  Joined! Redirecting…
                </div>
              ) : user ? (
                <button
                  onClick={handleJoin}
                  disabled={joining}
                  className="w-full py-3 rounded font-semibold text-white text-sm transition-colors disabled:opacity-60"
                  style={{ backgroundColor: "#5865F2" }}
                  onMouseEnter={(e) => { if (!joining) (e.currentTarget.style.backgroundColor = "#4752C4"); }}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
                >
                  {joining ? "Joining…" : `Accept Invite to ${preview.serverName}`}
                </button>
              ) : (
                <div>
                  <p className="text-sm mb-4 text-center" style={{ color: "#B5BAC1" }}>
                    Sign in or create an account to join <strong style={{ color: "#DBDEE1" }}>{preview.serverName}</strong>
                  </p>

                  <div
                    className="flex mb-4 rounded-lg p-1"
                    style={{ backgroundColor: "#1E1F22" }}
                  >
                    {(["login", "register"] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => { setAuthView(v); setAuthError(null); }}
                        className="flex-1 py-2 text-sm font-semibold rounded-md transition-colors capitalize"
                        style={{
                          backgroundColor: authView === v ? "#5865F2" : "transparent",
                          color: authView === v ? "#fff" : "#B5BAC1",
                        }}
                      >
                        {v === "login" ? "Sign In" : "Register"}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleAuth} className="flex flex-col gap-3">
                    {authView === "register" && (
                      <input
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Display Name"
                        required
                        maxLength={32}
                        style={inputStyle}
                        onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                        onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                      />
                    )}
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Username"
                      required
                      maxLength={32}
                      autoComplete="username"
                      style={inputStyle}
                      onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                      onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={authView === "register" ? "Password (min 6 chars)" : "Password"}
                      required
                      autoComplete={authView === "login" ? "current-password" : "new-password"}
                      style={inputStyle}
                      onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                      onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />

                    {authError && (
                      <div
                        className="px-3 py-2 rounded text-sm"
                        style={{ backgroundColor: "rgba(237,66,69,0.15)", color: "#ED4245" }}
                      >
                        {authError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full py-2.5 rounded font-semibold text-white text-sm disabled:opacity-60"
                      style={{ backgroundColor: "#5865F2" }}
                      onMouseEnter={(e) => { if (!authLoading) (e.currentTarget.style.backgroundColor = "#4752C4"); }}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
                    >
                      {authLoading ? "Please wait…" : authView === "login" ? "Sign In & Join" : "Create Account & Join"}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
