import { useState } from "react";

interface NameModalProps {
  onJoin: (name: string) => void;
}

export function NameModal({ onJoin }: NameModalProps) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length > 0) {
      onJoin(trimmed);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div
        className="w-full max-w-[440px] rounded-[5px] overflow-hidden shadow-2xl"
        style={{ backgroundColor: "#313338" }}
      >
        {/* Top banner */}
        <div
          className="px-8 pt-8 pb-4 text-center"
          style={{ backgroundColor: "#111214" }}
        >
          <div
            className="w-[72px] h-[72px] mx-auto mb-4 rounded-full flex items-center justify-center text-white text-3xl font-bold"
            style={{ backgroundColor: "#5865F2" }}
          >
            CTF
          </div>
          <h2 className="text-white text-2xl font-bold leading-tight">Welcome to CTF UNKNOW</h2>
          <p className="mt-2 text-[#B5BAC1] text-sm">
            Enter your display name to join the voice channel.
          </p>
        </div>

        {/* Form area */}
        <div className="px-8 py-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="alias"
                className="block text-xs font-bold uppercase tracking-[0.02em] mb-2"
                style={{ color: "#B5BAC1" }}
              >
                Display Name <span style={{ color: "#F23F43" }}>*</span>
              </label>
              <input
                id="alias"
                type="text"
                autoFocus
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter a display name"
                className="w-full px-3 py-2.5 rounded-[3px] text-white text-base focus:outline-none"
                style={{
                  backgroundColor: "#1E1F22",
                  border: "1px solid #1E1F22",
                  color: "#DBDEE1",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                onBlur={(e) => (e.target.style.borderColor = "#1E1F22")}
              />
            </div>

            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full py-[10px] px-4 rounded-[3px] text-white font-medium text-sm transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: "#5865F2" }}
              onMouseEnter={(e) => { if (name.trim()) (e.target as HTMLElement).style.backgroundColor = "#4752C4"; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.backgroundColor = "#5865F2"; }}
            >
              Join Voice Channel
            </button>
          </form>

          <p className="mt-4 text-center text-xs" style={{ color: "#80848E" }}>
            No account required · Microphone optional
          </p>
        </div>
      </div>
    </div>
  );
}
