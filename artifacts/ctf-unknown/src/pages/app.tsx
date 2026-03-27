import { useState, useEffect, useCallback, useRef } from "react";
import { Hash, Volume2, Menu, X, Mic, MicOff, Headphones, PhoneOff, Plus, Compass } from "lucide-react";
import { UserAvatar, ServerIcon } from "@/components/user-avatar";
import { useLocation } from "wouter";
import { ServerSidebar } from "@/components/server-sidebar";
import { TextChannel } from "@/components/text-channel";
import { VoiceChannel } from "@/components/voice-channel";
import { ProfileModal } from "@/components/profile-modal";
import { ServerSettings } from "@/components/server-settings";
import { CreateServerModal } from "@/components/create-server-modal";
import { useAuth } from "@/hooks/use-auth";
import { useWsConnection } from "@/hooks/use-ws-connection";
import { useVoiceRoom } from "@/hooks/use-voice-room";
import { api } from "@/lib/api";
import type { Channel, ChatMessage, Server } from "@/lib/types";

export default function AppPage() {
  const { user, token } = useAuth();
  const { ws, connId, isConnected, send } = useWsConnection(token);

  const [servers, setServers] = useState<Server[]>([]);
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Map<string, ChatMessage[]>>(new Map());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCreateServer, setShowCreateServer] = useState(false);
  const loadedChannels = useRef<Set<string>>(new Set());
  const [, navigate] = useLocation();

  const handleIncomingChat = useCallback((msg: Record<string, unknown>) => {
    const message = msg.message as ChatMessage | undefined;
    if (!message) return;
    setMessages((prev) => {
      const existing = prev.get(message.channelId) ?? [];
      const updated = new Map(prev);
      updated.set(message.channelId, [...existing, message]);
      return updated;
    });
  }, []);

  const voiceRoom = useVoiceRoom(ws, handleIncomingChat);

  const { joinVoice, setMyConnId } = voiceRoom;

  useEffect(() => {
    if (connId) setMyConnId(connId);
  }, [connId, setMyConnId]);

  const loadServers = useCallback(async () => {
    try {
      const { servers: list } = await api.servers.list();
      setServers(list);
      if (list.length > 0 && !activeServerId) {
        setActiveServerId(list[0].id);
      }
    } catch {}
  }, [activeServerId]);

  useEffect(() => { loadServers(); }, []);

  const loadChannels = useCallback(async (serverId: string) => {
    try {
      const { channels: list } = await api.servers.channels(serverId);
      setChannels(list);
      setSelectedChannelId(null);
      loadedChannels.current.clear();
      if (list.length > 0) {
        const first = list.find((c) => c.type === "text") ?? list[0];
        setSelectedChannelId(first.id);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (activeServerId) loadChannels(activeServerId);
    else { setChannels([]); setSelectedChannelId(null); }
  }, [activeServerId, loadChannels]);

  const loadChannelMessages = useCallback(async (channelId: string) => {
    if (loadedChannels.current.has(channelId)) return;
    if (!activeServerId) return;
    try {
      const { messages: msgs } = await api.servers.messages(activeServerId, channelId);
      loadedChannels.current.add(channelId);
      setMessages((prev) => {
        const updated = new Map(prev);
        if (!updated.has(channelId)) updated.set(channelId, msgs);
        return updated;
      });
    } catch {}
  }, [activeServerId]);

  useEffect(() => {
    if (!selectedChannelId) return;
    const ch = channels.find((c) => c.id === selectedChannelId);
    if (ch?.type === "text") loadChannelMessages(selectedChannelId);
    else if (ch?.type === "voice") joinVoice(selectedChannelId);
  }, [selectedChannelId, joinVoice, loadChannelMessages, channels]);

  const handleSelectChannel = (channelId: string) => {
    setSelectedChannelId(channelId);
    setSidebarOpen(false);
  };

  const handleSendMessage = (channelId: string, text: string) => {
    if (!text.trim() || !user || !activeServerId) return;
    const optimistic: ChatMessage = {
      id: Math.random().toString(36).slice(2),
      serverId: activeServerId,
      channelId,
      userId: user.id,
      displayName: user.displayName,
      avatarColor: user.avatarColor,
      text,
      ts: Date.now(),
    };
    setMessages((prev) => {
      const existing = prev.get(channelId) ?? [];
      const updated = new Map(prev);
      updated.set(channelId, [...existing, optimistic]);
      return updated;
    });
    send({ type: "chat", serverId: activeServerId, channelId, text });
  };

  const handleSelectServer = (serverId: string) => {
    if (serverId === activeServerId) return;
    if (voiceRoom.isInVoice) voiceRoom.leaveVoice();
    setActiveServerId(serverId);
    setSidebarOpen(false);
  };

  const handleServerCreated = (server: Server) => {
    setServers((prev) => [...prev, server]);
    setShowCreateServer(false);
    setActiveServerId(server.id);
  };

  const handleJoinViaCode = async (code: string) => {
    const upper = code.trim().toUpperCase();
    if (!upper) return;
    navigate(`/invite/${upper}`);
  };

  const activeServer = servers.find((s) => s.id === activeServerId) ?? null;
  const selectedChannel = channels.find((c) => c.id === selectedChannelId) ?? null;
  const channelMessages = selectedChannelId ? (messages.get(selectedChannelId) ?? []) : [];

  const ChannelContent = () => {
    if (!activeServer) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center gap-6" style={{ backgroundColor: "#313338" }}>
          <div className="text-6xl">🌐</div>
          <div className="text-center max-w-xs">
            <p className="text-xl font-bold mb-2" style={{ color: "#DBDEE1" }}>No Server Selected</p>
            <p className="text-sm" style={{ color: "#80848E" }}>Create a server or join one via an invite link to get started.</p>
          </div>
          <button
            onClick={() => setShowCreateServer(true)}
            className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm"
            style={{ backgroundColor: "#5865F2" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#4752C4")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
          >
            Create a Server
          </button>
        </div>
      );
    }

    if (!selectedChannel) {
      return (
        <div className="flex-1 flex items-center justify-center" style={{ backgroundColor: "#313338" }}>
          <div className="text-center">
            <p className="text-lg font-semibold" style={{ color: "#DBDEE1" }}>Select a channel</p>
            <p className="text-sm mt-1" style={{ color: "#80848E" }}>Choose a channel from the sidebar.</p>
          </div>
        </div>
      );
    }

    if (selectedChannel.type === "text") {
      return (
        <div className="flex-1 overflow-hidden">
          <TextChannel
            channel={selectedChannel}
            messages={channelMessages}
            onSendMessage={handleSendMessage}
            isConnected={isConnected}
          />
        </div>
      );
    }

    if (selectedChannel.type === "voice" && voiceRoom.isInVoice) {
      return (
        <div className="flex-1 overflow-hidden">
          <VoiceChannel
            channelName={selectedChannel.name}
            peers={voiceRoom.peers}
            myConnId={voiceRoom.myConnId}
            isMuted={voiceRoom.isMuted}
            isDeafened={voiceRoom.isDeafened}
            localStream={voiceRoom.localStream}
            remoteStreams={voiceRoom.remoteStreams}
            onLeave={() => voiceRoom.leaveVoice()}
            onToggleMute={voiceRoom.toggleMute}
            onToggleDeafen={voiceRoom.toggleDeafen}
          />
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4" style={{ backgroundColor: "#2B2D31" }}>
        <div className="text-4xl">🎙️</div>
        <div className="text-center">
          <p className="text-lg font-semibold mb-1" style={{ color: "#DBDEE1" }}>🔊 {selectedChannel.name}</p>
          <p className="text-sm" style={{ color: "#80848E" }}>Click to join this voice channel</p>
        </div>
        <button
          onClick={() => joinVoice(selectedChannel.id)}
          className="px-6 py-2.5 rounded-lg font-semibold text-white text-sm"
          style={{ backgroundColor: "#5865F2" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#4752C4")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
        >
          Join Voice Channel
        </button>
      </div>
    );
  };

  const sidebarJsx = (
    <div className="flex h-full" style={{ width: "300px" }}>
      <ServerList
        servers={servers}
        activeServerId={activeServerId}
        onSelectServer={handleSelectServer}
        onCreateServer={() => setShowCreateServer(true)}
        onJoinViaCode={handleJoinViaCode}
      />
      <ServerSidebar
        server={activeServer}
        channels={channels}
        selectedChannelId={selectedChannelId}
        currentVoiceChannelId={voiceRoom.currentChannelId}
        isMuted={voiceRoom.isMuted}
        isDeafened={voiceRoom.isDeafened}
        onSelectChannel={handleSelectChannel}
        onToggleMute={voiceRoom.toggleMute}
        onToggleDeafen={voiceRoom.toggleDeafen}
        onLeaveVoice={voiceRoom.leaveVoice}
        onOpenSettings={() => setShowSettings(true)}
        onOpenProfile={() => setShowProfile(true)}
      />
    </div>
  );

  return (
    <div className="w-full h-[100dvh] flex overflow-hidden" style={{ backgroundColor: "#313338" }}>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex flex-shrink-0 h-full">
        {sidebarJsx}
      </div>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative flex h-full z-10">
            {sidebarJsx}
            <button
              className="absolute top-2 right-[-36px] w-8 h-8 rounded-full flex items-center justify-center z-20"
              style={{ backgroundColor: "#232428", color: "#B5BAC1" }}
              onClick={() => setSidebarOpen(false)}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <div
          className="flex-shrink-0 h-12 flex items-center px-4 gap-3 z-10"
          style={{ backgroundColor: "#313338", borderBottom: "1px solid rgba(4,4,5,0.2)" }}
        >
          <button
            className="lg:hidden w-8 h-8 flex items-center justify-center rounded flex-shrink-0"
            onClick={() => setSidebarOpen(true)}
            style={{ color: "#B5BAC1" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(255,255,255,0.08)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            {selectedChannel ? (
              <>
                {selectedChannel.type === "text"
                  ? <Hash className="w-5 h-5 flex-shrink-0" style={{ color: "#80848E" }} />
                  : <Volume2 className="w-5 h-5 flex-shrink-0" style={{ color: "#80848E" }} />
                }
                <span className="font-semibold text-[15px] text-white truncate">{selectedChannel.name}</span>
                {selectedChannel.topic && (
                  <span className="hidden md:block text-[13px] truncate" style={{ color: "#B5BAC1" }}>
                    · {selectedChannel.topic}
                  </span>
                )}
              </>
            ) : (
              <span className="font-semibold text-[15px]" style={{ color: "#80848E" }}>
                {activeServer?.name ?? "CTF UNKNOW"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: isConnected ? "#23A55A" : "#F0B232" }} />
            <span className="text-[12px] hidden sm:block" style={{ color: "#80848E" }}>
              {isConnected ? "Connected" : "Connecting…"}
            </span>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden min-h-0">
          <ChannelContent />
        </div>

        {voiceRoom.isInVoice && (
          <div
            className="lg:hidden flex-shrink-0 flex items-center justify-between px-3 py-2 z-10"
            style={{ backgroundColor: "#232428", borderTop: "1px solid rgba(4,4,5,0.3)", minHeight: "52px" }}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <UserAvatar
                displayName={user?.displayName ?? "?"}
                avatarColor={user?.avatarColor ?? "#5865F2"}
                avatarUrl={user?.avatarUrl}
                size={32}
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate leading-tight">{user?.displayName}</p>
                <p className="text-xs truncate" style={{ color: "#23A55A" }}>Voice Connected</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <MobileBtn onClick={voiceRoom.toggleMute} active={voiceRoom.isMuted} title="Mute">
                {voiceRoom.isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </MobileBtn>
              <MobileBtn onClick={voiceRoom.toggleDeafen} active={voiceRoom.isDeafened} title="Deafen">
                <Headphones className="w-4 h-4" />
              </MobileBtn>
              <MobileBtn onClick={voiceRoom.leaveVoice} danger title="Disconnect">
                <PhoneOff className="w-4 h-4" />
              </MobileBtn>
            </div>
          </div>
        )}
      </div>

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
      {showSettings && activeServer && (
        <ServerSettings
          server={activeServer}
          onClose={() => setShowSettings(false)}
          channels={channels}
          onChannelsChange={() => {
            loadedChannels.current.clear();
            if (activeServerId) loadChannels(activeServerId);
          }}
          onServerDeleted={() => {
            setServers((prev) => prev.filter((s) => s.id !== activeServerId));
            setActiveServerId(null);
            setShowSettings(false);
          }}
          onServerUpdated={(s) => {
            setServers((prev) => prev.map((x) => x.id === s.id ? s : x));
          }}
        />
      )}
      {showCreateServer && (
        <CreateServerModal
          onClose={() => setShowCreateServer(false)}
          onCreated={handleServerCreated}
        />
      )}
    </div>
  );
}

function ServerList({
  servers, activeServerId, onSelectServer, onCreateServer, onJoinViaCode,
}: {
  servers: Server[];
  activeServerId: string | null;
  onSelectServer: (id: string) => void;
  onCreateServer: () => void;
  onJoinViaCode: (code: string) => void;
}) {
  const [showJoin, setShowJoin] = useState(false);
  const [joinCode, setJoinCode] = useState("");

  const submitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim()) {
      onJoinViaCode(joinCode.trim());
      setJoinCode("");
      setShowJoin(false);
    }
  };

  return (
    <div
      className="w-[72px] h-full flex flex-col items-center pt-3 pb-3 gap-2 flex-shrink-0 overflow-y-auto custom-scrollbar"
      style={{ backgroundColor: "#1E1F22" }}
    >
      {servers.map((server) => {
        const active = server.id === activeServerId;
        return (
          <div key={server.id} className="relative w-full flex items-center justify-center flex-shrink-0" style={{ height: "56px" }}>
            <div
              className="absolute transition-all rounded-r"
              style={{
                left: 0,
                top: "50%",
                transform: "translateY(-50%)",
                width: "4px",
                height: active ? "40px" : "8px",
                backgroundColor: "#DBDEE1",
                opacity: active ? 1 : 0,
                borderRadius: "0 4px 4px 0",
              }}
            />
            <button
              onClick={() => onSelectServer(server.id)}
              title={server.name}
              className="transition-all overflow-hidden flex-shrink-0"
              style={{ borderRadius: active ? "16px" : "24px", width: 48, height: 48 }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.borderRadius = "16px"; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.borderRadius = "24px"; }}
            >
              <ServerIcon
                name={server.name}
                iconColor={active ? server.iconColor : server.iconColor + "cc"}
                iconUrl={server.iconUrl}
                size={48}
                borderRadius={0}
              />
            </button>
          </div>
        );
      })}

      <div className="w-8 h-[2px] rounded-full flex-shrink-0 mt-1" style={{ backgroundColor: "#35373C" }} />

      <button
        onClick={onCreateServer}
        title="Create a Server"
        className="w-12 h-12 rounded-[24px] flex items-center justify-center transition-all flex-shrink-0"
        style={{ backgroundColor: "#2B2D31", color: "#23A55A" }}
        onMouseEnter={(e) => {
          (e.currentTarget.style.backgroundColor = "#23A55A");
          (e.currentTarget.style.color = "#fff");
          (e.currentTarget.style.borderRadius = "16px");
        }}
        onMouseLeave={(e) => {
          (e.currentTarget.style.backgroundColor = "#2B2D31");
          (e.currentTarget.style.color = "#23A55A");
          (e.currentTarget.style.borderRadius = "24px");
        }}
      >
        <Plus className="w-6 h-6" />
      </button>

      <div className="relative">
        <button
          onClick={() => setShowJoin(!showJoin)}
          title="Join a Server"
          className="w-12 h-12 rounded-[24px] flex items-center justify-center transition-all flex-shrink-0"
          style={{ backgroundColor: "#2B2D31", color: "#23A55A" }}
          onMouseEnter={(e) => {
            (e.currentTarget.style.backgroundColor = "#23A55A");
            (e.currentTarget.style.color = "#fff");
            (e.currentTarget.style.borderRadius = "16px");
          }}
          onMouseLeave={(e) => {
            (e.currentTarget.style.backgroundColor = "#2B2D31");
            (e.currentTarget.style.color = "#23A55A");
            (e.currentTarget.style.borderRadius = "24px");
          }}
        >
          <Compass className="w-5 h-5" />
        </button>

        {showJoin && (
          <div
            className="absolute left-full ml-2 top-0 w-56 rounded-lg p-3 z-50 shadow-xl"
            style={{ backgroundColor: "#18191C", border: "1px solid rgba(255,255,255,0.1)" }}
          >
            <p className="text-xs font-bold uppercase tracking-wide mb-2" style={{ color: "#B5BAC1" }}>
              Join via Invite Code
            </p>
            <form onSubmit={submitJoin} className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABCD1234"
                maxLength={16}
                className="flex-1 px-2 py-1.5 rounded text-sm font-mono"
                style={{ backgroundColor: "#2B2D31", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.1)", outline: "none" }}
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded text-sm font-semibold text-white"
                style={{ backgroundColor: "#5865F2" }}
              >
                Go
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

function MobileBtn({
  onClick, active, danger, title, children,
}: {
  onClick: () => void; active?: boolean; danger?: boolean; title: string; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-9 h-9 flex items-center justify-center rounded-lg flex-shrink-0"
      style={{ color: active || danger ? "#ED4245" : "#B5BAC1" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.15)"; e.currentTarget.style.color = "#ED4245"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; e.currentTarget.style.color = active || danger ? "#ED4245" : "#B5BAC1"; }}
    >
      {children}
    </button>
  );
}
