import { useState, useRef, useCallback, useEffect } from "react";
import type { VoicePeer } from "@/lib/types";

interface VoiceState {
  isInVoice: boolean;
  currentChannelId: string | null;
  peers: VoicePeer[];
  myConnId: string | null;
  isMuted: boolean;
  isDeafened: boolean;
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
}

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
  ],
};

const initState = (): VoiceState => ({
  isInVoice: false,
  currentChannelId: null,
  peers: [],
  myConnId: null,
  isMuted: false,
  isDeafened: false,
  localStream: null,
  remoteStreams: new Map(),
});

type WsCallback = (msg: Record<string, unknown>) => void;

export function useVoiceRoom(ws: WebSocket | null, onChat: WsCallback) {
  const [state, setState] = useState<VoiceState>(initState);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const streamRef = useRef<MediaStream | null>(null);
  const myConnIdRef = useRef<string | null>(null);
  const currentChannelRef = useRef<string | null>(null);

  const sendWs = useCallback((data: object) => {
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }, [ws]);

  const makePeerConnection = useCallback((connId: string) => {
    const existing = pcsRef.current.get(connId);
    if (existing && existing.connectionState !== "closed" && existing.connectionState !== "failed") {
      return existing;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => pc.addTrack(t, streamRef.current!));
    } else {
      pc.addTransceiver("audio", { direction: "recvonly" });
    }

    pc.onicecandidate = (e) => {
      if (e.candidate && myConnIdRef.current) {
        sendWs({ type: "ice-candidate", to: connId, from: myConnIdRef.current, candidate: e.candidate.toJSON() });
      }
    };

    pc.ontrack = (e) => {
      if (e.streams?.[0]) {
        setState((prev) => {
          const next = new Map(prev.remoteStreams);
          next.set(connId, e.streams[0]);
          return { ...prev, remoteStreams: next };
        });
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === "disconnected" || pc.iceConnectionState === "failed") {
        pc.close();
        pcsRef.current.delete(connId);
        setState((prev) => {
          const next = new Map(prev.remoteStreams);
          next.delete(connId);
          return { ...prev, remoteStreams: next };
        });
      }
    };

    pcsRef.current.set(connId, pc);
    return pc;
  }, [sendWs]);

  useEffect(() => {
    if (!ws) return;
    const handler = async (ev: MessageEvent) => {
      let msg: Record<string, unknown>;
      try { msg = JSON.parse(ev.data); } catch { return; }
      const type = msg.type as string;

      if (type === "voice-joined") {
        const channelId = msg.channelId as string;
        const existingPeers = (msg.existingPeers as VoicePeer[]) || [];
        currentChannelRef.current = channelId;
        setState((prev) => ({
          ...prev,
          isInVoice: true,
          currentChannelId: channelId,
          peers: existingPeers,
        }));
        for (const peer of existingPeers) {
          if (!pcsRef.current.has(peer.connId)) {
            const pc = makePeerConnection(peer.connId);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendWs({ type: "offer", to: peer.connId, from: myConnIdRef.current, sdp: offer });
          }
        }
        return;
      }

      if (type === "voice-users") {
        const users = (msg.users as VoicePeer[]) || [];
        setState((prev) => ({ ...prev, peers: users.filter((u) => u.connId !== myConnIdRef.current) }));
        return;
      }

      if (type === "voice-user-joined") {
        const peer = msg.peer as VoicePeer;
        if (peer.connId === myConnIdRef.current) return;
        setState((prev) => ({
          ...prev,
          peers: [...prev.peers.filter((p) => p.connId !== peer.connId), peer],
        }));
        return;
      }

      if (type === "voice-user-left") {
        const connId = msg.connId as string;
        const pc = pcsRef.current.get(connId);
        if (pc) { pc.close(); pcsRef.current.delete(connId); }
        setState((prev) => {
          const streams = new Map(prev.remoteStreams);
          streams.delete(connId);
          return { ...prev, peers: prev.peers.filter((p) => p.connId !== connId), remoteStreams: streams };
        });
        return;
      }

      if (type === "offer") {
        if (!myConnIdRef.current) return;
        const pc = makePeerConnection(msg.from as string);
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendWs({ type: "answer", to: msg.from, from: myConnIdRef.current, sdp: answer });
        } catch (err) {
          console.warn("Failed to handle offer:", err);
        }
        return;
      }

      if (type === "answer") {
        const pc = pcsRef.current.get(msg.from as string);
        if (pc && pc.signalingState !== "stable") {
          try { await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp as RTCSessionDescriptionInit)); } catch {}
        }
        return;
      }

      if (type === "ice-candidate") {
        const pc = pcsRef.current.get(msg.from as string);
        if (pc && msg.candidate) {
          try { await pc.addIceCandidate(new RTCIceCandidate(msg.candidate as RTCIceCandidateInit)); } catch {}
        }
        return;
      }

      if (type === "chat") {
        onChat(msg);
        return;
      }
    };

    ws.addEventListener("message", handler);
    return () => ws.removeEventListener("message", handler);
  }, [ws, makePeerConnection, sendWs, onChat]);

  const joinVoice = useCallback(async (channelId: string) => {
    if (currentChannelRef.current !== channelId) {
      if (!streamRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          streamRef.current = stream;
          setState((prev) => ({ ...prev, localStream: stream }));
        } catch {
          console.warn("Mic unavailable — listen-only mode");
        }
      }
      sendWs({ type: "voice-join", channelId });
    }
  }, [sendWs]);

  const leaveVoice = useCallback(() => {
    sendWs({ type: "voice-leave" });
    pcsRef.current.forEach((pc) => pc.close());
    pcsRef.current.clear();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    currentChannelRef.current = null;
    setState((prev) => ({
      ...prev,
      isInVoice: false,
      currentChannelId: null,
      peers: [],
      isMuted: false,
      isDeafened: false,
      localStream: null,
      remoteStreams: new Map(),
    }));
  }, [sendWs]);

  const toggleMute = useCallback(() => {
    setState((prev) => {
      const next = !prev.isMuted;
      streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
      sendWs({ type: "mute-toggle" });
      return { ...prev, isMuted: next };
    });
  }, [sendWs]);

  const toggleDeafen = useCallback(() => {
    setState((prev) => {
      const nextDeafened = !prev.isDeafened;
      const nextMuted = nextDeafened ? true : prev.isMuted;
      streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = !nextMuted; });
      if (nextMuted !== prev.isMuted) sendWs({ type: "mute-toggle" });
      return { ...prev, isDeafened: nextDeafened, isMuted: nextMuted };
    });
  }, [sendWs]);

  const setMyConnId = useCallback((id: string) => {
    myConnIdRef.current = id;
    setState((prev) => ({ ...prev, myConnId: id }));
  }, []);

  return { ...state, joinVoice, leaveVoice, toggleMute, toggleDeafen, setMyConnId };
}
