import { useEffect, useRef, useState } from "react";
import { X, Server } from "lucide-react";
import { api } from "@/lib/api";
import type { AuthUser } from "@/lib/types";
import { UserAvatar } from "@/components/user-avatar";

interface MutualServer {
  id: string;
  name: string;
  iconUrl?: string;
  iconColor: string;
}

interface UserProfilePopupProps {
  userId: string;
  anchorEl: HTMLElement;
  onClose: () => void;
}

export function UserProfilePopup({ userId, anchorEl, onClose }: UserProfilePopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [userData, setUserData] = useState<{ user: AuthUser; mutualServers: MutualServer[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    api.users.profile(userId).then(setUserData).catch(() => {}).finally(() => setLoading(false));
  }, [userId]);

  useEffect(() => {
    const rect = anchorEl.getBoundingClientRect();
    const popupW = 300;
    const popupH = 400;
    const margin = 8;

    let left = rect.right + margin;
    let top = rect.top;

    if (left + popupW > window.innerWidth - margin) {
      left = rect.left - popupW - margin;
    }
    if (left < margin) left = margin;

    if (top + popupH > window.innerHeight - margin) {
      top = window.innerHeight - popupH - margin;
    }
    if (top < margin) top = margin;

    setPos({ top, left });
  }, [anchorEl]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(e.target as Node) && !anchorEl.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [anchorEl, onClose]);

  return (
    <div
      ref={popupRef}
      className="fixed z-50 rounded-lg overflow-hidden shadow-2xl"
      style={{
        top: pos.top,
        left: pos.left,
        width: 300,
        backgroundColor: "#232428",
        border: "1px solid rgba(255,255,255,0.06)",
      }}
    >
      {loading ? (
        <div className="flex items-center justify-center h-32" style={{ color: "#80848E" }}>
          <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !userData ? (
        <div className="flex items-center justify-center h-24 text-sm" style={{ color: "#80848E" }}>
          Failed to load profile
        </div>
      ) : (
        <ProfileContent user={userData.user} mutualServers={userData.mutualServers} onClose={onClose} />
      )}
    </div>
  );
}

function ProfileContent({
  user,
  mutualServers,
  onClose,
}: {
  user: AuthUser;
  mutualServers: MutualServer[];
  onClose: () => void;
}) {
  return (
    <>
      <div className="relative h-[60px] flex-shrink-0" style={{ backgroundColor: user.avatarColor }}>
        <button
          onClick={onClose}
          className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
          style={{ color: "rgba(255,255,255,0.7)", backgroundColor: "rgba(0,0,0,0.3)" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(0,0,0,0.5)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(0,0,0,0.3)")}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-4 pb-4">
        <div className="relative -mt-9 mb-3">
          <div
            className="rounded-full p-1 inline-block"
            style={{ backgroundColor: "#232428" }}
          >
            <UserAvatar
              displayName={user.displayName}
              avatarColor={user.avatarColor}
              avatarUrl={user.avatarUrl}
              size={72}
            />
          </div>
        </div>

        <div className="mb-3">
          <h3 className="text-white font-bold text-[19px] leading-tight">{user.displayName}</h3>
          <p className="text-sm" style={{ color: "#B5BAC1" }}>@{user.username}</p>
        </div>

        {user.bio && (
          <div
            className="rounded-lg p-3 mb-3 text-sm leading-relaxed"
            style={{ backgroundColor: "#111214", color: "#DBDEE1" }}
          >
            {user.bio}
          </div>
        )}

        {mutualServers.length > 0 && (
          <div>
            <div
              className="text-xs font-bold uppercase tracking-wide mb-2"
              style={{ color: "#80848E" }}
            >
              Mutual Servers — {mutualServers.length}
            </div>
            <div className="flex flex-col gap-1">
              {mutualServers.map((s) => (
                <MutualServerRow key={s.id} server={s} />
              ))}
            </div>
          </div>
        )}

        <div
          className="mt-3 pt-3 text-xs"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)", color: "#80848E" }}
        >
          Member since {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
        </div>
      </div>
    </>
  );
}

function MutualServerRow({ server }: { server: MutualServer }) {
  const letter = server.name.charAt(0).toUpperCase();
  return (
    <div
      className="flex items-center gap-3 px-2 py-1.5 rounded-lg cursor-default"
      style={{ color: "#DBDEE1" }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.06)")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      {server.iconUrl ? (
        <img src={server.iconUrl} alt={server.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
      ) : (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
          style={{ backgroundColor: server.iconColor }}
        >
          {letter}
        </div>
      )}
      <span className="text-sm truncate">{server.name}</span>
      <Server className="w-3 h-3 ml-auto flex-shrink-0" style={{ color: "#80848E" }} />
    </div>
  );
}
