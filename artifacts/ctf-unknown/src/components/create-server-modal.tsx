import { useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import type { Server } from "@/lib/types";

interface CreateServerModalProps {
  onClose: () => void;
  onCreated: (server: Server) => void;
}

export function CreateServerModal({ onClose, onCreated }: CreateServerModalProps) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { server } = await api.servers.create(name.trim());
      onCreated(server);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-[460px] mx-4 rounded-lg overflow-hidden shadow-2xl" style={{ backgroundColor: "#313338" }}>
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <div>
            <h2 className="text-white font-bold text-xl">Create a Server</h2>
            <p className="text-sm mt-1" style={{ color: "#B5BAC1" }}>
              Your server is where you and your friends hang out. Make yours and start talking.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full flex-shrink-0 ml-4"
            style={{ color: "#B5BAC1", backgroundColor: "rgba(255,255,255,0.05)" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="px-6 pb-6 flex flex-col gap-4">
          <div className="flex items-center justify-center py-4">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-white text-3xl font-black"
              style={{ backgroundColor: "#5865F2" }}
            >
              {name.trim().charAt(0).toUpperCase() || "S"}
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#B5BAC1" }}>
              Server Name <span style={{ color: "#ED4245" }}>*</span>
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Awesome Server"
              required
              maxLength={100}
              autoFocus
              className="px-3 py-2.5 rounded text-sm focus:outline-none"
              style={{
                backgroundColor: "#1E1F22",
                color: "#DBDEE1",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
              onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
            />
          </label>

          <p className="text-xs" style={{ color: "#80848E" }}>
            By creating a server, you agree to be its owner and manage its members and channels. Your server will start with a #general text channel, #off-topic, and a voice channel.
          </p>

          {error && (
            <div className="px-3 py-2.5 rounded text-sm" style={{ backgroundColor: "rgba(237,66,69,0.15)", color: "#ED4245" }}>
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded font-semibold text-sm"
              style={{ backgroundColor: "#2B2D31", color: "#DBDEE1" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#383A40")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#2B2D31")}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="flex-1 py-2.5 rounded font-semibold text-sm text-white disabled:opacity-60"
              style={{ backgroundColor: "#5865F2" }}
              onMouseEnter={(e) => { if (!loading) (e.currentTarget.style.backgroundColor = "#4752C4"); }}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
            >
              {loading ? "Creating…" : "Create Server"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
