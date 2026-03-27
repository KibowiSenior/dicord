import { useState, useRef, useEffect } from "react";
import { format } from "date-fns";
import { Hash, Send } from "lucide-react";
import { ChatMessage } from "@/lib/types";
import { getAvatarColor } from "@/lib/utils";

interface ChatAreaProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isConnected: boolean;
}

export function ChatArea({ messages, onSendMessage, isConnected }: ChatAreaProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = () => {
    if (input.trim() && isConnected) {
      onSendMessage(input.trim());
      setInput("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: "#313338" }}
    >
      {/* Messages list */}
      <div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
        {messages.length === 0 ? (
          <div className="flex flex-col items-start px-4 pt-10 pb-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center mb-3"
              style={{ backgroundColor: "#5865F2" }}
            >
              <Hash className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-white text-xl font-bold leading-tight mb-1">
              Welcome to #general!
            </h3>
            <p className="text-sm" style={{ color: "#B5BAC1" }}>
              This is the start of the channel.
            </p>
          </div>
        ) : (
          <div className="pb-2">
            {messages.map((msg, idx) => {
              const prev = messages[idx - 1];
              const showHeader =
                idx === 0 ||
                prev.senderId !== msg.senderId ||
                msg.timestamp - prev.timestamp > 5 * 60 * 1000;
              return showHeader ? (
                <FullMessage key={msg.id} msg={msg} />
              ) : (
                <CompactMessage key={msg.id} msg={msg} />
              );
            })}
            <div ref={messagesEndRef} className="h-2" />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div
        className="flex-shrink-0 px-3 sm:px-4 pb-3 pt-2"
        style={{ backgroundColor: "#313338" }}
      >
        <form onSubmit={handleSubmit}>
          <div
            className="flex items-center rounded-lg px-3 gap-2"
            style={{ backgroundColor: "#383A40" }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!isConnected}
              placeholder={isConnected ? "Message #general" : "Connecting..."}
              className="flex-1 bg-transparent py-2.5 text-[15px] focus:outline-none min-w-0"
              style={{ color: "#DBDEE1" }}
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
            />
            <button
              type="submit"
              disabled={!input.trim() || !isConnected}
              className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded transition-colors disabled:opacity-30"
              style={{ color: input.trim() ? "#5865F2" : "#80848E" }}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FullMessage({ msg }: { msg: ChatMessage }) {
  return (
    <div
      className="px-3 sm:px-4 py-0.5 flex gap-3 group"
      style={{ marginTop: "17px" }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(4,4,5,0.07)")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      <div
        className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white text-sm font-bold mt-0.5 ${getAvatarColor(msg.senderName)}`}
      >
        {msg.senderName.charAt(0).toUpperCase()}
      </div>
      <div className="flex flex-col flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-[2px]">
          <span className="font-medium text-[15px] text-white cursor-pointer hover:underline">
            {msg.senderName}
          </span>
          <span className="text-[11px]" style={{ color: "#80848E" }}>
            {format(msg.timestamp, "p · MM/dd")}
          </span>
        </div>
        <span className="text-[15px] leading-[22px] break-words" style={{ color: "#DBDEE1" }}>
          {msg.text}
        </span>
      </div>
    </div>
  );
}

function CompactMessage({ msg }: { msg: ChatMessage }) {
  return (
    <div
      className="px-3 sm:px-4 py-0.5 flex gap-3 group"
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(4,4,5,0.07)")}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
    >
      <div className="w-10 flex-shrink-0 flex items-center justify-end">
        <span className="text-[11px] opacity-0 group-hover:opacity-100 tabular-nums" style={{ color: "#80848E" }}>
          {format(msg.timestamp, "HH:mm")}
        </span>
      </div>
      <span className="text-[15px] leading-[22px] break-words flex-1" style={{ color: "#DBDEE1" }}>
        {msg.text}
      </span>
    </div>
  );
}
