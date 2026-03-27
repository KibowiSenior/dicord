import { useState, useRef, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { Hash, Send } from "lucide-react";
import type { ChatMessage, Channel } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { UserProfilePopup } from "@/components/user-profile-popup";

interface TextChannelProps {
  channel: Channel;
  messages: ChatMessage[];
  onSendMessage: (channelId: string, text: string) => void;
  isConnected: boolean;
}

interface PopupTarget {
  userId: string;
  anchorEl: HTMLElement;
}

export function TextChannel({ channel, messages, onSendMessage, isConnected }: TextChannelProps) {
  const [input, setInput] = useState("");
  const [popup, setPopup] = useState<PopupTarget | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = () => {
    const text = input.trim();
    if (!text || !isConnected) return;
    onSendMessage(channel.id, text);
    setInput("");
  };

  const openPopup = useCallback((userId: string, el: HTMLElement) => {
    setPopup((prev) => (prev?.userId === userId && prev.anchorEl === el ? null : { userId, anchorEl: el }));
  }, []);

  const closePopup = useCallback(() => setPopup(null), []);

  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: "#313338" }}>
      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
        {messages.length === 0 ? (
          <div className="flex flex-col items-start px-4 pt-12 pb-4">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ backgroundColor: "#1E1F22" }}>
              <Hash className="w-9 h-9" style={{ color: "#80848E" }} />
            </div>
            <h3 className="text-white text-xl font-bold mb-1">Welcome to #{channel.name}!</h3>
            {channel.topic && (
              <p className="text-sm" style={{ color: "#B5BAC1" }}>{channel.topic}</p>
            )}
            <p className="text-sm mt-1" style={{ color: "#80848E" }}>This is the beginning of the #{channel.name} channel.</p>
          </div>
        ) : (
          <div className="pb-2">
            {messages.map((msg, idx) => {
              const prev = messages[idx - 1];
              const isGroup = idx > 0 && prev.userId === msg.userId && msg.ts - prev.ts < 5 * 60 * 1000;
              const isMe = msg.userId === user?.id;
              return isGroup ? (
                <CompactMsg key={msg.id} msg={msg} isMe={isMe} />
              ) : (
                <FullMsg key={msg.id} msg={msg} isMe={isMe} onClickUser={openPopup} />
              );
            })}
            <div ref={messagesEndRef} className="h-2" />
          </div>
        )}
      </div>

      <div className="flex-shrink-0 px-4 pb-4 pt-2" style={{ backgroundColor: "#313338" }}>
        <div className="flex items-center rounded-lg px-4 gap-2" style={{ backgroundColor: "#383A40" }}>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            disabled={!isConnected}
            placeholder={isConnected ? `Message #${channel.name}` : "Connecting…"}
            className="flex-1 bg-transparent py-3 text-[15px] focus:outline-none min-w-0"
            style={{ color: "#DBDEE1" }}
            autoComplete="off"
          />
          <button
            onClick={submit}
            disabled={!input.trim() || !isConnected}
            className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded transition-colors disabled:opacity-30"
            style={{ color: input.trim() ? "#5865F2" : "#80848E" }}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {popup && (
        <UserProfilePopup
          key={popup.userId}
          userId={popup.userId}
          anchorEl={popup.anchorEl}
          onClose={closePopup}
        />
      )}
    </div>
  );
}

function FullMsg({
  msg,
  isMe,
  onClickUser,
}: {
  msg: ChatMessage;
  isMe: boolean;
  onClickUser: (userId: string, el: HTMLElement) => void;
}) {
  return (
    <div
      className="px-4 py-0.5 flex gap-4 group"
      style={{ marginTop: "17px" }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(4,4,5,0.07)")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      <button
        className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm font-bold mt-0.5 hover:brightness-90 transition-all cursor-pointer"
        style={{ backgroundColor: msg.avatarColor }}
        onClick={(e) => onClickUser(msg.userId, e.currentTarget)}
      >
        {msg.displayName.charAt(0).toUpperCase()}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-0.5">
          <button
            className="font-semibold text-[15px] hover:underline bg-transparent border-none p-0 cursor-pointer"
            style={{ color: isMe ? "#5865F2" : "#DBDEE1" }}
            onClick={(e) => onClickUser(msg.userId, e.currentTarget)}
          >
            {msg.displayName}
          </button>
          <span className="text-[11px]" style={{ color: "#80848E" }}>
            {format(msg.ts, "p · MM/dd")}
          </span>
        </div>
        <p className="text-[15px] leading-[22px] break-words" style={{ color: "#DBDEE1" }}>{msg.text}</p>
      </div>
    </div>
  );
}

function CompactMsg({ msg, isMe }: { msg: ChatMessage; isMe: boolean }) {
  void isMe;
  return (
    <div
      className="px-4 py-0.5 flex gap-4 group"
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(4,4,5,0.07)")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      <div className="w-10 flex-shrink-0 flex items-center justify-end">
        <span className="text-[11px] opacity-0 group-hover:opacity-100 tabular-nums" style={{ color: "#80848E" }}>
          {format(msg.ts, "HH:mm")}
        </span>
      </div>
      <p className="text-[15px] leading-[22px] break-words flex-1" style={{ color: "#DBDEE1" }}>{msg.text}</p>
    </div>
  );
}
