import { useEffect, useRef } from "react";

interface AudioRendererProps {
  remoteStreams: Map<string, MediaStream>;
  isDeafened: boolean;
}

function RemoteAudio({ stream, muted }: { stream: MediaStream; muted: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.srcObject = stream;
    }
  }, [stream]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  return <audio ref={audioRef} autoPlay playsInline className="hidden" />;
}

export function AudioRenderer({ remoteStreams, isDeafened }: AudioRendererProps) {
  return (
    <>
      {Array.from(remoteStreams.entries()).map(([id, stream]) => (
        <RemoteAudio key={id} stream={stream} muted={isDeafened} />
      ))}
    </>
  );
}
