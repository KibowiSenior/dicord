import { useState, useRef } from "react";
import { X, Check, Camera, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AVATAR_COLORS } from "@/lib/utils";
import { UserAvatar } from "@/components/user-avatar";
import { resizeAndEncodeImage } from "@/lib/imageUtils";

interface ProfileModalProps {
  onClose: () => void;
}

export function ProfileModal({ onClose }: ProfileModalProps) {
  const { user, updateProfile, logout } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor ?? "#5865F2");
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ displayName, bio, avatarColor, avatarUrl });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleImageFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await resizeAndEncodeImage(file);
      setAvatarUrl(dataUrl);
    } catch {
      setError("Failed to process image");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-[460px] rounded-lg overflow-hidden shadow-2xl" style={{ backgroundColor: "#313338" }}>
        {/* Banner */}
        <div className="h-24 relative" style={{ backgroundColor: avatarColor }} />

        {/* Avatar */}
        <div className="px-4 pb-4">
          <div className="relative -mt-10 mb-4 flex items-end justify-between">
            <div
              className="relative group cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              title="Click or drag to upload photo"
            >
              <div className="w-20 h-20 border-4 rounded-full overflow-hidden" style={{ borderColor: "#313338" }}>
                <UserAvatar
                  displayName={displayName || user?.displayName || "?"}
                  avatarColor={avatarColor}
                  avatarUrl={avatarUrl}
                  size={80}
                />
              </div>
              <div
                className="absolute inset-0 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
              >
                {uploading ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Camera className="w-5 h-5 text-white" />
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full transition-colors"
              style={{ color: "#B5BAC1", backgroundColor: "rgba(255,255,255,0.05)" }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.1)")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)")}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {avatarUrl && (
            <button
              onClick={() => setAvatarUrl(undefined)}
              className="flex items-center gap-1.5 text-xs mb-3 transition-colors"
              style={{ color: "#80848E" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "#ED4245")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "#80848E")}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove photo
            </button>
          )}

          <h2 className="text-white text-lg font-bold mb-1">{user?.displayName}</h2>
          <p className="text-sm mb-4" style={{ color: "#80848E" }}>@{user?.username}</p>

          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#B5BAC1" }}>Display Name</span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={32}
                className="px-3 py-2 rounded text-sm focus:outline-none"
                style={{ backgroundColor: "#1E1F22", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.08)" }}
                onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#B5BAC1" }}>About Me</span>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={200}
                rows={3}
                placeholder="Tell others a bit about yourself..."
                className="px-3 py-2 rounded text-sm focus:outline-none resize-none"
                style={{ backgroundColor: "#1E1F22", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.08)" }}
                onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
              />
              <span className="text-xs text-right" style={{ color: "#80848E" }}>{bio.length}/200</span>
            </label>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#B5BAC1" }}>
                {avatarUrl ? "Banner Color" : "Avatar Color"}
              </span>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setAvatarColor(c)}
                    className="w-8 h-8 rounded-full transition-transform hover:scale-110 relative"
                    style={{ backgroundColor: c }}
                    title={c}
                  >
                    {avatarColor === c && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" strokeWidth={3} />
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-sm px-3 py-2 rounded" style={{ backgroundColor: "rgba(237,66,69,0.15)", color: "#ED4245" }}>
                {error}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                onClick={save}
                disabled={saving}
                className="flex-1 py-2 rounded font-semibold text-sm text-white transition-colors disabled:opacity-60"
                style={{ backgroundColor: saved ? "#23A55A" : "#5865F2" }}
              >
                {saved ? "Saved!" : saving ? "Saving…" : "Save Changes"}
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded font-semibold text-sm transition-colors"
                style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#B5BAC1" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.1)")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.05)")}
              >
                Cancel
              </button>
            </div>

            <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }} className="pt-3">
              <button
                onClick={logout}
                className="w-full py-2 rounded text-sm font-semibold transition-colors"
                style={{ color: "#ED4245", backgroundColor: "rgba(237,66,69,0.08)" }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.18)")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.08)")}
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
