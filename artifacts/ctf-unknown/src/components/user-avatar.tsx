interface UserAvatarProps {
  displayName: string;
  avatarColor: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
}

export function UserAvatar({ displayName, avatarColor, avatarUrl, size = 32, className = "" }: UserAvatarProps) {
  const letter = (displayName || "?").charAt(0).toUpperCase();
  const style: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: "50%",
    overflow: "hidden",
    backgroundColor: avatarColor,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  if (avatarUrl) {
    return (
      <div style={style} className={className}>
        <img
          src={avatarUrl}
          alt={displayName}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </div>
    );
  }

  return (
    <div
      style={style}
      className={`font-bold text-white ${className}`}
    >
      <span style={{ fontSize: size * 0.4, lineHeight: 1 }}>{letter}</span>
    </div>
  );
}

interface ServerIconProps {
  name: string;
  iconColor: string;
  iconUrl?: string;
  size?: number;
  borderRadius?: number;
  className?: string;
}

export function ServerIcon({ name, iconColor, iconUrl, size = 48, borderRadius = 24, className = "" }: ServerIconProps) {
  const letter = (name || "?").charAt(0).toUpperCase();
  const style: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius,
    overflow: "hidden",
    backgroundColor: iconColor,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  if (iconUrl) {
    return (
      <div style={style} className={className}>
        <img
          src={iconUrl}
          alt={name}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </div>
    );
  }

  return (
    <div style={style} className={`font-bold text-white ${className}`}>
      <span style={{ fontSize: size * 0.38, lineHeight: 1 }}>{letter}</span>
    </div>
  );
}
