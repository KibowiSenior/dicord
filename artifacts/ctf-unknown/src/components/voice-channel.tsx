import { Mic, MicOff, Headphones, PhoneOff } from "lucide-react";
import type { VoicePeer } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { AudioRenderer } from "@/components/audio-renderer";

interface VoiceChannelProps {
  channelName: string;
  peers: VoicePeer[];
  myConnId: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  onLeave: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
}

export function VoiceChannel({
  channelName,
  peers,
  myConnId,
  isMuted,
  isDeafened,
  localStream,
  remoteStreams,
  onLeave,
  onToggleMute,
  onToggleDeafen,
}: VoiceChannelProps) {
  const { user } = useAuth();
  const allParticipants = [
    ...(user ? [{
      connId: myConnId ?? "me",
      userId: user.id,
      displayName: user.displayName,
      avatarColor: user.avatarColor,
      muted: isMuted,
      isMe: true,
    }] : []),
    ...peers.map((p) => ({ ...p, isMe: false })),
  ];

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: "#2B2D31" }}>
      <AudioRenderer remoteStreams={remoteStreams} isDeafened={isDeafened} />

      {/* Channel name */}
      <div className="px-6 py-4 flex-shrink-0" style={{ borderBottom: "1px solid rgba(4,4,5,0.15)" }}>
        <h2 className="text-white font-bold text-lg">🔊 {channelName}</h2>
        <p className="text-sm mt-0.5" style={{ color: "#80848E" }}>
          {allParticipants.length} participant{allParticipants.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Participants grid */}
      <div className="flex-1 overflow-y-auto p-6">
        {allParticipants.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl" style={{ backgroundColor: "#1E1F22" }}>
              🎙️
            </div>
            <p className="font-semibold" style={{ color: "#DBDEE1" }}>No one else is here</p>
            <p className="text-sm" style={{ color: "#80848E" }}>Be the first to join!</p>
          </div>
        ) : (
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}>
            {allParticipants.map((p) => (
              <ParticipantCard key={p.connId} participant={p} localStream={p.isMe ? localStream : null} />
            ))}
          </div>
        )}
      </div>

      {/* Controls */}
      <div
        className="flex-shrink-0 px-6 py-4 flex items-center justify-center gap-3"
        style={{ backgroundColor: "#232428", borderTop: "1px solid rgba(4,4,5,0.2)" }}
      >
        <ControlBtn onClick={onToggleMute} active={isMuted} title={isMuted ? "Unmute" : "Mute"}>
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </ControlBtn>
        <ControlBtn onClick={onToggleDeafen} active={isDeafened} title={isDeafened ? "Undeafen" : "Deafen"}>
          <Headphones className="w-5 h-5" />
        </ControlBtn>
        <ControlBtn onClick={onLeave} danger title="Disconnect">
          <PhoneOff className="w-5 h-5" />
        </ControlBtn>
      </div>
    </div>
  );
}

interface Participant {
  connId: string;
  userId: string;
  displayName: string;
  avatarColor: string;
  muted: boolean;
  isMe: boolean;
}

function ParticipantCard({ participant, localStream }: { participant: Participant; localStream: MediaStream | null }) {
  void localStream;
  return (
    <div
      className="flex flex-col items-center gap-3 p-4 rounded-xl"
      style={{ backgroundColor: "#232428" }}
    >
      <div className="relative">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold"
          style={{
            backgroundColor: participant.avatarColor,
            boxShadow: !participant.muted ? `0 0 0 3px ${participant.avatarColor}44` : "none",
          }}
        >
          {participant.displayName.charAt(0).toUpperCase()}
        </div>
        {participant.muted && (
          <div
            className="absolute bottom-0 right-0 w-5 h-5 rounded-full flex items-center justify-center"
            style={{ backgroundColor: "#ED4245", border: "2px solid #232428" }}
          >
            <MicOff className="w-3 h-3 text-white" />
          </div>
        )}
      </div>
      <div className="text-center">
        <p className="text-sm font-semibold" style={{ color: "#DBDEE1" }}>
          {participant.displayName}
        </p>
        {participant.isMe && (
          <p className="text-xs" style={{ color: "#80848E" }}>You</p>
        )}
      </div>
    </div>
  );
}

function ControlBtn({
  onClick, active, danger, title, children,
}: {
  onClick: () => void; active?: boolean; danger?: boolean; title: string; children: React.ReactNode;
}) {
  const activeColor = danger ? "#ED4245" : "#ED4245";
  return (
    <button
      onClick={onClick}
      title={title}
      className="w-12 h-12 flex items-center justify-center rounded-xl transition-colors"
      style={{
        backgroundColor: active || danger ? "rgba(237,66,69,0.15)" : "rgba(255,255,255,0.05)",
        color: active || danger ? activeColor : "#B5BAC1",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.25)";
        e.currentTarget.style.color = "#ED4245";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = active || danger ? "rgba(237,66,69,0.15)" : "rgba(255,255,255,0.05)";
        e.currentTarget.style.color = active || danger ? activeColor : "#B5BAC1";
      }}
    >
      {children}
    </button>
  );
}
