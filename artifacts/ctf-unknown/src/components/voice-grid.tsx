import { User } from "@/lib/types";
import { cn, getAvatarColor } from "@/lib/utils";
import { Mic, MicOff } from "lucide-react";

interface VoiceGridProps {
  users: User[];
  remoteStreams: Map<string, MediaStream>;
  myId: string | null;
  myName: string | null;
  isMuted: boolean;
}

export function VoiceGrid({ users, myId, myName, isMuted }: VoiceGridProps) {
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 px-4 text-center">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: "#2B2D31" }}
        >
          <MicOff className="w-7 h-7" style={{ color: "#80848E" }} />
        </div>
        <p className="text-base font-semibold" style={{ color: "#DBDEE1" }}>
          No one in the channel
        </p>
        <p className="text-sm" style={{ color: "#80848E" }}>
          Waiting for others to join.
        </p>
      </div>
    );
  }

  const count = users.length;
  const gridCols =
    count === 1 ? "grid-cols-1" :
    count === 2 ? "grid-cols-2" :
    count <= 4 ? "grid-cols-2" :
    count <= 9 ? "grid-cols-3" :
    "grid-cols-4";

  return (
    <div
      className={cn(
        "grid gap-2 sm:gap-3 p-3 sm:p-4 w-full h-full place-content-center place-items-center",
        gridCols
      )}
    >
      {users.map((user) => {
        const isMe = user.id === myId;
        const displayMuted = isMe ? isMuted : user.muted;
        const displayName = isMe && myName ? myName : user.name;

        return (
          <div
            key={user.id}
            className="relative flex flex-col items-center justify-center rounded-lg w-full"
            style={{
              backgroundColor: "#1E1F22",
              aspectRatio: "16/9",
              maxWidth: count === 1 ? "320px" : "100%",
            }}
          >
            {/* Avatar */}
            <div
              className={cn(
                "rounded-full flex items-center justify-center font-bold text-white",
                count === 1 ? "w-20 h-20 text-3xl sm:w-24 sm:h-24" :
                count <= 4 ? "w-14 h-14 text-xl sm:w-16 sm:h-16 sm:text-2xl" :
                "w-10 h-10 text-base sm:w-12 sm:h-12 sm:text-lg",
                getAvatarColor(displayName)
              )}
              style={{
                boxShadow: displayMuted ? "none" : "0 0 0 3px #23A55A",
                marginBottom: "8px",
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            {/* Name tag */}
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded max-w-[90%]"
              style={{ backgroundColor: "rgba(0,0,0,0.55)" }}
            >
              {displayMuted ? (
                <MicOff className="w-2.5 h-2.5 flex-shrink-0" style={{ color: "#F23F43" }} />
              ) : (
                <Mic className="w-2.5 h-2.5 flex-shrink-0" style={{ color: "#23A55A" }} />
              )}
              <span className="text-[12px] sm:text-[13px] font-medium text-white truncate">
                {displayName}
                {isMe && <span className="ml-1" style={{ color: "#80848E", fontSize: "10px" }}>(you)</span>}
              </span>
            </div>

            {/* Ping */}
            {user.ping > 0 && (
              <div
                className="absolute top-1.5 right-1.5 text-[10px] font-medium px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: "rgba(0,0,0,0.5)",
                  color: user.ping >= 100 ? "#F23F43" : user.ping >= 50 ? "#F0B232" : "#23A55A",
                }}
              >
                {user.ping}ms
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
