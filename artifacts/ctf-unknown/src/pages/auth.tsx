import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";

type View = "login" | "register";

export default function AuthPage({ defaultView = "login", prefillInvite = "" }: {
  defaultView?: View;
  prefillInvite?: string;
}) {
  const [view, setView] = useState<View>(defaultView);
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isFirstUser, setIsFirstUser] = useState<boolean | null>(null);
  const { login, register } = useAuth();

  void prefillInvite;

  useEffect(() => {
    api.auth.userCount().then(({ count }) => setIsFirstUser(count === 0)).catch(() => setIsFirstUser(false));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (view === "login") {
        await login(username, password);
      } else {
        await register(username, displayName, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    backgroundColor: "#1E1F22",
    color: "#DBDEE1",
    border: "1px solid rgba(255,255,255,0.08)",
  };

  const Field = ({
    label, value, onChange, type = "text", placeholder, autoComplete, required = true, maxLength,
  }: {
    label: string; value: string; onChange: (v: string) => void; type?: string;
    placeholder: string; autoComplete?: string; required?: boolean; maxLength?: number;
  }) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#B5BAC1" }}>
        {label} {required && <span style={{ color: "#ED4245" }}>*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        className="px-3 py-2.5 rounded text-sm focus:outline-none"
        style={inputStyle}
        onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
        onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
      />
    </label>
  );

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4" style={{ backgroundColor: "#313338" }}>
      <div
        className="w-full max-w-[480px] rounded-[5px] p-8 shadow-2xl"
        style={{ backgroundColor: "#313338", border: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black mb-4"
            style={{ backgroundColor: "#5865F2" }}
          >
            CTF
          </div>
          <h1 className="text-white text-2xl font-bold text-center">
            {view === "login" ? "Welcome back!" : "Create an account"}
          </h1>
          <p className="text-sm mt-1 text-center" style={{ color: "#B5BAC1" }}>
            {view === "login" ? "Sign in to continue to CTF UNKNOW" : "Join CTF UNKNOW"}
          </p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          {view === "register" && (
            <Field
              label="Display Name"
              value={displayName}
              onChange={setDisplayName}
              placeholder="How others see you"
              maxLength={32}
            />
          )}

          <Field
            label="Username"
            value={username}
            onChange={setUsername}
            placeholder="your_username"
            autoComplete="username"
            maxLength={32}
          />

          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={view === "register" ? "At least 6 characters" : "••••••••"}
            autoComplete={view === "login" ? "current-password" : "new-password"}
          />

          {error && (
            <div
              className="px-3 py-2.5 rounded text-sm"
              style={{ backgroundColor: "rgba(237,66,69,0.15)", color: "#ED4245", border: "1px solid rgba(237,66,69,0.3)" }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="py-2.5 rounded font-semibold text-white text-sm transition-opacity disabled:opacity-60 mt-1"
            style={{ backgroundColor: "#5865F2" }}
            onMouseEnter={(e) => { if (!loading) (e.currentTarget.style.backgroundColor = "#4752C4"); }}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
          >
            {loading ? "Please wait…" : view === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-xs mt-5" style={{ color: "#80848E" }}>
          {view === "login" ? (
            isFirstUser ? (
              <>New here?{" "}
                <button
                  onClick={() => { setView("register"); setError(null); }}
                  className="underline"
                  style={{ color: "#00A8FC" }}
                >
                  Create an account
                </button>
              </>
            ) : (
              <>Need an account?{" "}
                <button
                  onClick={() => { setView("register"); setError(null); }}
                  className="underline"
                  style={{ color: "#00A8FC" }}
                >
                  Create one
                </button>
                {" "}or ask for an invite link.
              </>
            )
          ) : (
            <>Already have an account?{" "}
              <button
                onClick={() => { setView("login"); setError(null); }}
                className="underline"
                style={{ color: "#00A8FC" }}
              >
                Sign In
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
