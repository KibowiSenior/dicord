import { Hash, Volume2, Settings, ChevronDown, Mic, MicOff, Headphones, UserCog } from "lucide-react";
import type { Channel, Server } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { UserAvatar } from "@/components/user-avatar";

interface ServerSidebarProps {
  server: Server | null;
  channels: Channel[];
  selectedChannelId: string | null;
  currentVoiceChannelId: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  onSelectChannel: (channelId: string) => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeaveVoice: () => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
}

export function ServerSidebar({
  server,
  channels,
  selectedChannelId,
  currentVoiceChannelId,
  isMuted,
  isDeafened,
  onSelectChannel,
  onToggleMute,
  onToggleDeafen,
  onLeaveVoice,
  onOpenSettings,
  onOpenProfile,
}: ServerSidebarProps) {
  const { user } = useAuth();
  const [myRole, setMyRole] = useState<"owner" | "admin" | "member">("member");

  useEffect(() => {
    if (!server?.id || !user?.id) return;
    api.servers.members(server.id)
      .then(({ members }) => {
        const me = members.find((m) => m.id === user.id);
        if (me) setMyRole(me.role);
      })
      .catch(() => {});
  }, [server?.id, user?.id]);

  const isAdmin = myRole === "owner" || myRole === "admin";
  const textChannels = channels.filter((c) => c.type === "text");
  const voiceChannels = channels.filter((c) => c.type === "voice");

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden" style={{ backgroundColor: "#2B2D31" }}>
      {/* Server header */}
      {server ? (
        <button
          className="h-12 flex items-center justify-between px-4 flex-shrink-0 w-full text-left transition-colors"
          style={{ borderBottom: "1px solid rgba(4,4,5,0.2)" }}
          onClick={onOpenSettings}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.16)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
        >
          <span className="text-white font-bold text-[15px] truncate flex-1">{server.name}</span>
          <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: "#B5BAC1" }} />
        </button>
      ) : (
        <div className="h-12 flex items-center px-4 flex-shrink-0" style={{ borderBottom: "1px solid rgba(4,4,5,0.2)" }}>
          <span className="font-bold text-[15px]" style={{ color: "#80848E" }}>No Server</span>
        </div>
      )}

      {/* Channels list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pt-3 px-2 pb-2">
        {!server ? (
          <div className="px-2 py-4 text-center">
            <p className="text-xs" style={{ color: "#80848E" }}>Select a server to see channels</p>
          </div>
        ) : (
          <>
            {textChannels.length > 0 && (
              <div className="mb-1">
                <SectionHeader label="Text Channels" />
                {textChannels.map((ch) => (
                  <ChannelButton
                    key={ch.id}
                    channel={ch}
                    active={selectedChannelId === ch.id}
                    onClick={() => onSelectChannel(ch.id)}
                  />
                ))}
              </div>
            )}

            {voiceChannels.length > 0 && (
              <div className="mt-3">
                <SectionHeader label="Voice Channels" />
                {voiceChannels.map((ch) => (
                  <ChannelButton
                    key={ch.id}
                    channel={ch}
                    active={selectedChannelId === ch.id}
                    inVoice={currentVoiceChannelId === ch.id}
                    onClick={() => onSelectChannel(ch.id)}
                  />
                ))}
              </div>
            )}

            {isAdmin && (
              <button
                onClick={onOpenSettings}
                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded mt-4 text-xs font-semibold uppercase tracking-wide transition-colors"
                style={{ color: "#80848E" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#DBDEE1")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#80848E")}
              >
                <Settings className="w-3.5 h-3.5" />
                Manage Server
              </button>
            )}
          </>
        )}
      </div>

      {/* User panel */}
      <div className="flex-shrink-0" style={{ backgroundColor: "#232428" }}>
        {currentVoiceChannelId && (
          <div className="px-3 pt-2 pb-1 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs" style={{ color: "#23A55A" }}>
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#23A55A" }} />
              Voice Connected
            </div>
            <button
              onClick={onLeaveVoice}
              className="text-xs px-2 py-0.5 rounded transition-colors"
              style={{ color: "#80848E" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#ED4245"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#80848E"; }}
            >
              Disconnect
            </button>
          </div>
        )}
        <div className="h-[52px] flex items-center px-2 gap-1">
          <button
            onClick={onOpenProfile}
            className="flex items-center gap-2 flex-1 min-w-0 px-1 py-1 rounded cursor-pointer transition-colors"
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.32)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <div className="relative flex-shrink-0">
              <UserAvatar
                displayName={user?.displayName ?? "?"}
                avatarColor={user?.avatarColor ?? "#5865F2"}
                avatarUrl={user?.avatarUrl}
                size={32}
              />
              <div className="absolute bottom-0 right-0 w-[14px] h-[14px] rounded-full flex items-center justify-center" style={{ backgroundColor: "#232428" }}>
                <div className="w-[10px] h-[10px] rounded-full" style={{ backgroundColor: "#23A55A" }} />
              </div>
            </div>
            <div className="flex flex-col flex-1 min-w-0 text-left">
              <span className="text-[13px] font-semibold text-white truncate leading-tight">{user?.displayName ?? "…"}</span>
              <span className="text-[11px] leading-tight truncate" style={{ color: "#80848E" }}>@{user?.username}</span>
            </div>
          </button>

          <IconBtn onClick={onOpenProfile} title="Edit Profile"><UserCog className="w-[18px] h-[18px]" /></IconBtn>
          <IconBtn onClick={onToggleMute} title={isMuted ? "Unmute" : "Mute"} active={isMuted}>
            {isMuted ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
          </IconBtn>
          <IconBtn onClick={onToggleDeafen} title={isDeafened ? "Undeafen" : "Deafen"} active={isDeafened}>
            <Headphones className="w-[18px] h-[18px]" />
          </IconBtn>
          {isAdmin && (
            <IconBtn onClick={onOpenSettings} title="Server Settings">
              <Settings className="w-[18px] h-[18px]" />
            </IconBtn>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="px-2 mb-0.5">
      <span className="text-[11px] font-bold uppercase tracking-[0.02em]" style={{ color: "#80848E" }}>{label}</span>
    </div>
  );
}

function ChannelButton({ channel, active, inVoice, onClick }: {
  channel: Channel; active: boolean; inVoice?: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn("w-full flex items-center gap-1.5 px-2 py-1.5 rounded mb-0.5 text-left transition-colors")}
      style={{ backgroundColor: active ? "rgba(79,84,92,0.48)" : "transparent", color: active ? "#DBDEE1" : "#80848E" }}
      onMouseEnter={(e) => { if (!active) { e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.24)"; e.currentTarget.style.color = "#DBDEE1"; } }}
      onMouseLeave={(e) => { if (!active) { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = "#80848E"; } }}
    >
      {channel.type === "text" ? <Hash className="w-[18px] h-[18px] flex-shrink-0" /> : <Volume2 className="w-[18px] h-[18px] flex-shrink-0" />}
      <span className="text-[15px] font-medium flex-1 truncate">{channel.name}</span>
      {inVoice && <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: "#23A55A" }} />}
    </button>
  );
}

function IconBtn({ onClick, title, active, children }: {
  onClick: () => void; title: string; active?: boolean; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-8 h-8 flex items-center justify-center rounded flex-shrink-0 transition-colors"
      style={{ color: active ? "#ED4245" : "#B5BAC1", backgroundColor: "transparent" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = active ? "rgba(237,66,69,0.1)" : "rgba(79,84,92,0.24)"; e.currentTarget.style.color = active ? "#ED4245" : "#DBDEE1"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = active ? "#ED4245" : "#B5BAC1"; }}
    >
      {children}
    </button>
  );
}
