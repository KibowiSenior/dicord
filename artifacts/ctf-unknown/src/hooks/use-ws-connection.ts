import { useState, useEffect, useRef, useCallback } from "react";

function getWsUrl() {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws`;
}

export function useWsConnection(token: string | null) {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [connId, setConnId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!token) {
      setWs(null);
      setConnId(null);
      setIsConnected(false);
      return;
    }

    let socket: WebSocket;

    const connect = () => {
      socket = new WebSocket(getWsUrl());

      socket.onopen = () => {
        socket.send(JSON.stringify({ type: "join", token }));
      };

      socket.onmessage = (ev) => {
        if (!mountedRef.current) return;
        let msg: Record<string, unknown>;
        try { msg = JSON.parse(ev.data); } catch { return; }

        if (msg.type === "joined") {
          setConnId(msg.connId as string);
          setIsConnected(true);
        } else if (msg.type === "ping") {
          socket.send(JSON.stringify({ type: "pong", ts: msg.ts }));
        } else if (msg.type === "error") {
          console.error("WS error from server:", msg.message);
        }
      };

      socket.onclose = () => {
        if (!mountedRef.current) return;
        setIsConnected(false);
        setConnId(null);
        if (token && mountedRef.current) {
          reconnectRef.current = setTimeout(connect, 3000);
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      setWs(socket);
    };

    connect();

    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      socket?.close();
    };
  }, [token]);

  const send = useCallback((data: object) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }, [ws]);

  return { ws, connId, isConnected, send };
}
