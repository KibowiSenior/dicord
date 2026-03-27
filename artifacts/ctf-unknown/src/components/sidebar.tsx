import { Volume2, Mic, MicOff, Headphones, PhoneOff, Settings, ChevronDown } from "lucide-react";
import { User } from "@/lib/types";
import { cn, getAvatarColor } from "@/lib/utils";

interface SidebarProps {
  users: User[];
  myId: string | null;
  myName: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeave: () => void;
}

export function Sidebar({ users, myId, myName, isMuted, isDeafened, onToggleMute, onToggleDeafen, onLeave }: SidebarProps) {
  return (
    <div className="flex h-full flex-shrink-0" style={{ width: "240px" }}>
      {/* Narrow server icon bar */}
      <div
        className="w-[72px] h-full flex flex-col items-center pt-3 pb-2 gap-2 flex-shrink-0"
        style={{ backgroundColor: "#1E1F22" }}
      >
        <div
          className="w-12 h-12 rounded-[16px] flex items-center justify-center text-white text-sm font-bold cursor-pointer transition-all hover:rounded-[12px]"
          style={{ backgroundColor: "#5865F2" }}
          title="CTF UNKNOW"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/ctf-logo.png`}
            alt="CTF"
            className="w-full h-full object-cover rounded-[inherit]"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        </div>

        <div className="w-8 h-[2px] rounded-full mx-auto" style={{ backgroundColor: "#35373C" }} />
      </div>

      {/* Channel sidebar */}
      <div className="flex-1 flex flex-col" style={{ backgroundColor: "#2B2D31" }}>
        {/* Server header */}
        <div
          className="h-12 flex items-center px-4 shadow-[0_1px_0_rgba(4,4,5,0.2)] cursor-pointer select-none flex-shrink-0"
          style={{ borderBottom: "1px solid rgba(4,4,5,0.2)" }}
        >
          <span className="text-white font-bold text-[15px] truncate flex-1">CTF UNKNOW</span>
          <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: "#B5BAC1" }} />
        </div>

        {/* Channels */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pt-4 px-2 pb-2">
          <div className="flex items-center justify-between px-2 mb-1">
            <span
              className="text-[11px] font-bold uppercase tracking-[0.02em] cursor-pointer hover:text-white transition-colors"
              style={{ color: "#80848E" }}
            >
              Voice Channels
            </span>
          </div>

          {/* Voice channel row */}
          <div className="mt-0.5">
            <div
              className="discord-channel-btn active group"
              style={{ paddingLeft: "8px" }}
            >
              <Volume2 className="w-[18px] h-[18px] flex-shrink-0" style={{ color: "#80848E" }} />
              <span className="text-[15px] font-medium flex-1 leading-tight">general</span>
              <span className="text-xs ml-auto" style={{ color: "#80848E" }}>{users.length}</span>
            </div>

            {/* User list under channel */}
            <div className="pl-4 pr-1 pt-0.5 flex flex-col gap-[1px]">
              {users.map((user) => {
                const isMe = user.id === myId;
                return (
                  <div
                    key={user.id}
                    className="flex items-center gap-2 px-2 py-[2px] rounded cursor-default group"
                    style={{ minHeight: "32px" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.16)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <div className="relative flex-shrink-0">
                      <div
                        className={cn(
                          "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white",
                          getAvatarColor(user.name)
                        )}
                      >
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      {user.muted && (
                        <div
                          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: "#2B2D31" }}
                        >
                          <MicOff className="w-2 h-2" style={{ color: "#F23F43" }} />
                        </div>
                      )}
                    </div>
                    <span
                      className="text-sm truncate flex-1"
                      style={{ color: isMe ? "#DBDEE1" : "#B5BAC1" }}
                    >
                      {user.name}{isMe && <span style={{ color: "#80848E" }}> (you)</span>}
                    </span>
                  </div>
                );
              })}

              {users.length === 0 && (
                <p className="text-xs italic px-2 py-1" style={{ color: "#80848E" }}>
                  No one here yet
                </p>
              )}
            </div>
          </div>
        </div>

        {/* User control panel — Discord bottom bar */}
        <div
          className="h-[52px] flex items-center px-2 flex-shrink-0"
          style={{ backgroundColor: "#232428" }}
        >
          {/* Avatar + name */}
          <div className="flex items-center gap-2 flex-1 min-w-0 px-1 cursor-pointer rounded py-1"
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.32)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <div className="relative flex-shrink-0">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white",
                  getAvatarColor(myName || "U")
                )}
              >
                {myName?.charAt(0).toUpperCase() || "?"}
              </div>
              <div
                className="absolute bottom-0 right-0 w-[14px] h-[14px] rounded-full flex items-center justify-center"
                style={{ backgroundColor: "#232428" }}
              >
                <div
                  className="w-[10px] h-[10px] rounded-full"
                  style={{ backgroundColor: "#23A55A" }}
                />
              </div>
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-[13px] font-semibold text-white truncate leading-tight">
                {myName || "…"}
              </span>
              <span className="text-[11px] leading-tight" style={{ color: "#80848E" }}>
                {isMuted ? "Muted" : isDeafened ? "Deafened" : "Online"}
              </span>
            </div>
          </div>

          {/* Control icons */}
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button
              onClick={onToggleMute}
              title={isMuted ? "Unmute" : "Mute"}
              className={cn(
                "discord-icon-btn w-8 h-8 rounded",
                isMuted ? "active-destructive" : ""
              )}
            >
              {isMuted
                ? <MicOff className="w-[18px] h-[18px]" />
                : <Mic className="w-[18px] h-[18px]" />}
            </button>

            <button
              onClick={onToggleDeafen}
              title={isDeafened ? "Undeafen" : "Deafen"}
              className={cn(
                "discord-icon-btn w-8 h-8 rounded",
                isDeafened ? "active-destructive" : ""
              )}
            >
              <Headphones className="w-[18px] h-[18px]" />
            </button>

            <button
              onClick={onLeave}
              title="Disconnect"
              className="discord-icon-btn destructive w-8 h-8 rounded"
            >
              <PhoneOff className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
