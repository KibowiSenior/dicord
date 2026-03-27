import { useState } from "react";
import { Hash, Users, MessageSquare, Mic, MicOff, Headphones, PhoneOff, Menu, X, Volume2 } from "lucide-react";
import { NameModal } from "@/components/name-modal";
import { VoiceGrid } from "@/components/voice-grid";
import { ChatArea } from "@/components/chat-area";
import { AudioRenderer } from "@/components/audio-renderer";
import { useVoiceRoom } from "@/hooks/use-voice-room";
import { cn, getAvatarColor } from "@/lib/utils";
import type { User } from "@/lib/types";

export default function Room() {
  const {
    hasJoined,
    isConnected,
    myId,
    myName,
    isMuted,
    isDeafened,
    users,
    messages,
    remoteStreams,
    joinRoom,
    leaveRoom,
    toggleMute,
    toggleDeafen,
    sendChat,
  } = useVoiceRoom();

  const [mobileTab, setMobileTab] = useState<"voice" | "chat">("voice");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const unreadCount = messages.length;

  if (!hasJoined) {
    return <NameModal onJoin={joinRoom} />;
  }

  return (
    <div
      className="w-full h-[100dvh] flex flex-col overflow-hidden"
      style={{ backgroundColor: "#313338", fontFamily: "Inter, 'gg sans', sans-serif" }}
    >
      <AudioRenderer remoteStreams={remoteStreams} isDeafened={isDeafened} />

      {/* ── TOP HEADER ── */}
      <div
        className="flex-shrink-0 h-12 flex items-center px-3 sm:px-4 gap-2 z-20"
        style={{ backgroundColor: "#313338", borderBottom: "1px solid rgba(4,4,5,0.2)" }}
      >
        {/* Mobile hamburger */}
        <button
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded hover:bg-white/10 transition-colors flex-shrink-0"
          onClick={() => setSidebarOpen(true)}
          style={{ color: "#B5BAC1" }}
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Channel name */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Hash className="w-5 h-5 flex-shrink-0" style={{ color: "#80848E" }} />
          <span className="font-semibold text-[15px] text-white truncate">general</span>
          <span className="hidden sm:block text-[13px] flex-shrink-0" style={{ color: "#B5BAC1" }}>
            · Voice &amp; text
          </span>
        </div>

        {/* Status */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4" style={{ color: "#B5BAC1" }} />
            <span className="text-sm font-medium" style={{ color: "#B5BAC1" }}>{users.length}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{
                backgroundColor: isConnected ? "#23A55A" : "#F0B232",
                boxShadow: isConnected ? "0 0 5px #23A55A" : "none",
              }}
            />
            <span className="hidden sm:block text-[11px] font-medium uppercase tracking-wider" style={{ color: "#B5BAC1" }}>
              {isConnected ? "Connected" : "Connecting…"}
            </span>
          </div>
        </div>
      </div>

      {/* ── MAIN BODY ── */}
      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* ── DESKTOP SIDEBAR ── */}
        <div
          className="hidden lg:flex flex-shrink-0 h-full"
          style={{ width: "240px" }}
        >
          <DesktopSidebar
            users={users}
            myId={myId}
            myName={myName}
            isMuted={isMuted}
            isDeafened={isDeafened}
            onToggleMute={toggleMute}
            onToggleDeafen={toggleDeafen}
            onLeave={leaveRoom}
          />
        </div>

        {/* ── MOBILE DRAWER OVERLAY ── */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div
              className="absolute inset-0 bg-black/60"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative flex h-full z-10" style={{ width: "280px" }}>
              <DesktopSidebar
                users={users}
                myId={myId}
                myName={myName}
                isMuted={isMuted}
                isDeafened={isDeafened}
                onToggleMute={() => { toggleMute(); }}
                onToggleDeafen={() => { toggleDeafen(); }}
                onLeave={() => { leaveRoom(); setSidebarOpen(false); }}
              />
              <button
                className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center z-20"
                style={{ backgroundColor: "#232428", color: "#B5BAC1" }}
                onClick={() => setSidebarOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── DESKTOP: voice + chat side by side ── */}
        <div className="hidden lg:flex flex-1 min-w-0 overflow-hidden">
          <div
            className="flex-1 min-w-0 overflow-hidden"
            style={{ backgroundColor: "#2B2D31", borderRight: "1px solid rgba(4,4,5,0.15)" }}
          >
            <VoiceGrid users={users} remoteStreams={remoteStreams} myId={myId} myName={myName} isMuted={isMuted} />
          </div>
          <div className="w-[360px] flex-shrink-0 overflow-hidden" style={{ backgroundColor: "#313338" }}>
            <ChatArea messages={messages} onSendMessage={sendChat} isConnected={isConnected} />
          </div>
        </div>

        {/* ── MOBILE / TABLET: tabbed view ── */}
        <div className="lg:hidden flex-1 flex flex-col min-w-0 overflow-hidden">
          {mobileTab === "voice" ? (
            <div className="flex-1 overflow-hidden" style={{ backgroundColor: "#2B2D31" }}>
              <VoiceGrid users={users} remoteStreams={remoteStreams} myId={myId} myName={myName} isMuted={isMuted} />
            </div>
          ) : (
            <div className="flex-1 overflow-hidden" style={{ backgroundColor: "#313338" }}>
              <ChatArea messages={messages} onSendMessage={sendChat} isConnected={isConnected} />
            </div>
          )}
        </div>
      </div>

      {/* ── MOBILE BOTTOM BAR: tabs + controls always visible ── */}
      <div
        className="lg:hidden flex-shrink-0 flex items-center justify-between px-2 py-1 z-30"
        style={{ backgroundColor: "#232428", borderTop: "1px solid rgba(4,4,5,0.3)", minHeight: "56px" }}
      >
        {/* Tab buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setMobileTab("voice")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              mobileTab === "voice"
                ? "text-white bg-white/10"
                : "text-[#B5BAC1] hover:text-white hover:bg-white/5"
            )}
          >
            <Volume2 className="w-4 h-4" />
            <span>Voice</span>
          </button>
          <button
            onClick={() => setMobileTab("chat")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors relative",
              mobileTab === "chat"
                ? "text-white bg-white/10"
                : "text-[#B5BAC1] hover:text-white hover:bg-white/5"
            )}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat</span>
            {mobileTab !== "chat" && messages.length > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white"
                style={{ backgroundColor: "#5865F2" }}
              >
                {messages.length > 9 ? "9+" : messages.length}
              </span>
            )}
          </button>
        </div>

        {/* My info */}
        <div className="flex items-center gap-2 flex-1 mx-2 min-w-0">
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
              className="absolute bottom-0 right-0 w-[12px] h-[12px] rounded-full flex items-center justify-center"
              style={{ backgroundColor: "#232428" }}
            >
              <div className="w-[8px] h-[8px] rounded-full" style={{ backgroundColor: "#23A55A" }} />
            </div>
          </div>
          <span className="text-[13px] font-semibold text-white truncate">{myName}</span>
        </div>

        {/* Controls — always visible */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <ControlButton
            onClick={toggleMute}
            title={isMuted ? "Unmute" : "Mute"}
            active={isMuted}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </ControlButton>
          <ControlButton
            onClick={toggleDeafen}
            title={isDeafened ? "Undeafen" : "Deafen"}
            active={isDeafened}
          >
            <Headphones className="w-5 h-5" />
          </ControlButton>
          <ControlButton
            onClick={leaveRoom}
            title="Disconnect"
            danger
          >
            <PhoneOff className="w-5 h-5" />
          </ControlButton>
        </div>
      </div>
    </div>
  );
}

function ControlButton({
  onClick,
  title,
  active,
  danger,
  children,
}: {
  onClick: () => void;
  title: string;
  active?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-10 h-10 flex items-center justify-center rounded-lg transition-colors flex-shrink-0"
      style={{
        color: active || danger ? "#F23F43" : "#B5BAC1",
        backgroundColor: "transparent",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(242,63,67,0.2)";
        (e.currentTarget as HTMLButtonElement).style.color = "#F23F43";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
        (e.currentTarget as HTMLButtonElement).style.color = active || danger ? "#F23F43" : "#B5BAC1";
      }}
    >
      {children}
    </button>
  );
}

interface DesktopSidebarProps {
  users: User[];
  myId: string | null;
  myName: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onLeave: () => void;
}

function DesktopSidebar({ users, myId, myName, isMuted, isDeafened, onToggleMute, onToggleDeafen, onLeave }: DesktopSidebarProps) {
  return (
    <div className="flex h-full w-full">
      {/* Narrow server icon bar */}
      <div
        className="w-[72px] h-full flex flex-col items-center pt-3 pb-2 gap-2 flex-shrink-0"
        style={{ backgroundColor: "#1E1F22" }}
      >
        <div
          className="w-12 h-12 rounded-[16px] overflow-hidden flex items-center justify-center text-white text-sm font-bold cursor-pointer hover:rounded-[12px] transition-all"
          style={{ backgroundColor: "#5865F2" }}
          title="CTF UNKNOW"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/ctf-logo.png`}
            alt="CTF"
            className="w-full h-full object-cover"
            onError={(e) => {
              const el = e.target as HTMLImageElement;
              el.style.display = "none";
              el.parentElement!.textContent = "CTF";
            }}
          />
        </div>
        <div className="w-8 h-[2px] rounded-full" style={{ backgroundColor: "#35373C" }} />
      </div>

      {/* Channel sidebar */}
      <div className="flex-1 flex flex-col min-w-0" style={{ backgroundColor: "#2B2D31" }}>
        {/* Server header */}
        <div
          className="h-12 flex items-center px-4 cursor-pointer select-none flex-shrink-0"
          style={{ borderBottom: "1px solid rgba(4,4,5,0.2)" }}
        >
          <span className="text-white font-bold text-[15px] truncate flex-1">CTF UNKNOW</span>
        </div>

        {/* Channel list */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pt-4 px-2 pb-2">
          <div className="px-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-[0.02em]" style={{ color: "#80848E" }}>
              Voice Channels
            </span>
          </div>
          <div>
            <div className="discord-channel-btn active" style={{ paddingLeft: "8px" }}>
              <Volume2 className="w-[18px] h-[18px] flex-shrink-0" style={{ color: "#80848E" }} />
              <span className="text-[15px] font-medium flex-1">general</span>
              <span className="text-xs" style={{ color: "#80848E" }}>{users.length}</span>
            </div>
            <div className="pl-4 pr-1 pt-0.5 flex flex-col gap-[1px]">
              {users.map((user) => {
                const isMe = user.id === myId;
                return (
                  <div
                    key={user.id}
                    className="flex items-center gap-2 px-2 rounded cursor-default"
                    style={{ minHeight: "32px" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.16)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <div className="relative flex-shrink-0">
                      <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white", getAvatarColor(user.name))}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      {user.muted && (
                        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full flex items-center justify-center" style={{ backgroundColor: "#2B2D31" }}>
                          <MicOff className="w-2 h-2" style={{ color: "#F23F43" }} />
                        </div>
                      )}
                    </div>
                    <span className="text-sm truncate" style={{ color: isMe ? "#DBDEE1" : "#B5BAC1" }}>
                      {user.name}{isMe && <span style={{ color: "#80848E" }}> (you)</span>}
                    </span>
                  </div>
                );
              })}
              {users.length === 0 && (
                <p className="text-xs italic px-2 py-1" style={{ color: "#80848E" }}>No one here yet</p>
              )}
            </div>
          </div>
        </div>

        {/* User control panel */}
        <div
          className="h-[52px] flex items-center px-2 flex-shrink-0 gap-1"
          style={{ backgroundColor: "#232428" }}
        >
          <div
            className="flex items-center gap-2 flex-1 min-w-0 px-1 py-1 rounded cursor-pointer"
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.32)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <div className="relative flex-shrink-0">
              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white", getAvatarColor(myName || "U"))}>
                {myName?.charAt(0).toUpperCase() || "?"}
              </div>
              <div className="absolute bottom-0 right-0 w-[14px] h-[14px] rounded-full flex items-center justify-center" style={{ backgroundColor: "#232428" }}>
                <div className="w-[10px] h-[10px] rounded-full" style={{ backgroundColor: "#23A55A" }} />
              </div>
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-[13px] font-semibold text-white truncate leading-tight">{myName || "…"}</span>
              <span className="text-[11px] leading-tight" style={{ color: "#80848E" }}>
                {isMuted ? "Muted" : isDeafened ? "Deafened" : "Online"}
              </span>
            </div>
          </div>

          <button
            onClick={onToggleMute}
            title={isMuted ? "Unmute" : "Mute"}
            className={cn("discord-icon-btn w-8 h-8 rounded flex-shrink-0", isMuted ? "active-destructive" : "")}
          >
            {isMuted ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
          </button>
          <button
            onClick={onToggleDeafen}
            title={isDeafened ? "Undeafen" : "Deafen"}
            className={cn("discord-icon-btn w-8 h-8 rounded flex-shrink-0", isDeafened ? "active-destructive" : "")}
          >
            <Headphones className="w-[18px] h-[18px]" />
          </button>
          <button
            onClick={onLeave}
            title="Disconnect"
            className="discord-icon-btn destructive w-8 h-8 rounded flex-shrink-0"
          >
            <PhoneOff className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
