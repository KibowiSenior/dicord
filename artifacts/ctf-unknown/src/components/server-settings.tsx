import { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2, Copy, Check, Hash, Volume2, Link, AlertTriangle, Camera } from "lucide-react";
import { api } from "@/lib/api";
import type { Channel, Invite, Member, Server } from "@/lib/types";
import { useAuth } from "@/hooks/use-auth";
import { ServerIcon } from "@/components/user-avatar";
import { resizeAndEncodeImage } from "@/lib/imageUtils";

interface ServerSettingsProps {
  server: Server;
  onClose: () => void;
  channels: Channel[];
  onChannelsChange: () => void;
  onServerDeleted: () => void;
  onServerUpdated: (s: Server) => void;
}

type Tab = "overview" | "channels" | "invites" | "members";

export function ServerSettings({
  server, onClose, channels, onChannelsChange, onServerDeleted, onServerUpdated,
}: ServerSettingsProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [serverName, setServerName] = useState(server.name);
  const [saving, setSaving] = useState(false);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState<"text" | "voice">("text");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [myRole, setMyRole] = useState<"owner" | "admin" | "member">("member");
  const [iconUrl, setIconUrl] = useState<string | undefined>(server.iconUrl);
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const iconFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.servers.members(server.id).then(({ members }) => {
      setMembers(members);
      const me = members.find((m) => m.id === user?.id);
      if (me) setMyRole(me.role);
    }).catch(() => {});
  }, [server.id, user?.id]);

  useEffect(() => {
    if (tab === "invites") {
      api.servers.invites(server.id).then(({ invites }) => setInvites(invites)).catch(() => {});
    } else if (tab === "members") {
      api.servers.members(server.id).then(({ members }) => setMembers(members)).catch(() => {});
    }
  }, [tab, server.id]);

  const isAdmin = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  const saveServer = async () => {
    setSaving(true);
    setError(null);
    try {
      const { server: updated } = await api.servers.update(server.id, {
        name: serverName,
        iconUrl: iconUrl ?? "",
      });
      onServerUpdated(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleIconFile = async (file: File) => {
    if (!file.type.startsWith("image/")) { setError("Please select an image file"); return; }
    setUploadingIcon(true);
    setError(null);
    try {
      const dataUrl = await resizeAndEncodeImage(file);
      setIconUrl(dataUrl);
    } catch { setError("Failed to process image"); }
    finally { setUploadingIcon(false); }
  };

  const handleDeleteServer = async () => {
    try {
      await api.servers.delete(server.id);
      onServerDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete server");
    }
  };

  const createChannel = async () => {
    if (!newChannelName.trim()) return;
    try {
      await api.servers.createChannel(server.id, newChannelName, newChannelType);
      setNewChannelName("");
      onChannelsChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create channel");
    }
  };

  const deleteChannel = async (id: string) => {
    try {
      await api.servers.deleteChannel(server.id, id);
      onChannelsChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete channel");
    }
  };

  const createInvite = async () => {
    try {
      const { invite } = await api.servers.createInvite(server.id);
      setInvites((prev) => [invite, ...prev]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create invite");
    }
  };

  const deleteInvite = async (code: string) => {
    try {
      await api.servers.deleteInvite(server.id, code);
      setInvites((prev) => prev.filter((i) => i.code !== code));
    } catch {}
  };

  const getInviteLink = (code: string) => {
    const base = window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, "");
    return `${base}/invite/${code}`;
  };

  const copyInviteLink = (code: string) => {
    navigator.clipboard.writeText(getInviteLink(code)).then(() => {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    });
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "channels", label: "Channels" },
    { id: "invites", label: "Invites" },
    { id: "members", label: "Members" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex" style={{ backgroundColor: "rgba(0,0,0,0.7)" }}>
      <div className="m-auto w-full max-w-[740px] max-h-[90vh] rounded-lg overflow-hidden flex flex-col shadow-2xl" style={{ backgroundColor: "#313338" }}>
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm" style={{ backgroundColor: server.iconColor }}>
              {server.name.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-white font-bold text-lg">{server.name}</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full" style={{ color: "#B5BAC1", backgroundColor: "rgba(255,255,255,0.05)" }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden min-h-0">
          <div className="w-48 flex-shrink-0 p-3 overflow-y-auto" style={{ backgroundColor: "#2B2D31" }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="w-full text-left px-3 py-2 rounded text-sm font-medium mb-0.5 transition-colors"
                style={{ color: tab === t.id ? "#DBDEE1" : "#B5BAC1", backgroundColor: tab === t.id ? "rgba(79,84,92,0.32)" : "transparent" }}
                onMouseEnter={(e) => { if (tab !== t.id) e.currentTarget.style.backgroundColor = "rgba(79,84,92,0.16)"; }}
                onMouseLeave={(e) => { if (tab !== t.id) e.currentTarget.style.backgroundColor = "transparent"; }}
              >
                {t.label}
              </button>
            ))}

            {isOwner && (
              <>
                <div className="w-full h-px my-3" style={{ backgroundColor: "rgba(255,255,255,0.06)" }} />
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="w-full text-left px-3 py-2 rounded text-sm font-medium transition-colors"
                  style={{ color: "#ED4245" }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.1)")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                >
                  Delete Server
                </button>
              </>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {error && (
              <div className="mb-4 px-3 py-2 rounded text-sm" style={{ backgroundColor: "rgba(237,66,69,0.15)", color: "#ED4245" }}>
                {error}
              </div>
            )}

            {tab === "overview" && (
              <div className="flex flex-col gap-5">
                <input ref={iconFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleIconFile(f); e.target.value = ""; }} />

                <div>
                  <h3 className="text-white font-semibold mb-3">Server Icon</h3>
                  <div className="flex items-center gap-4">
                    <div
                      className="relative group cursor-pointer flex-shrink-0"
                      onClick={() => isOwner && iconFileRef.current?.click()}
                      title={isOwner ? "Click to upload server icon" : undefined}
                    >
                      <ServerIcon
                        name={server.name}
                        iconColor={server.iconColor}
                        iconUrl={iconUrl}
                        size={72}
                        borderRadius={16}
                      />
                      {isOwner && (
                        <div
                          className="absolute inset-0 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                        >
                          {uploadingIcon ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <Camera className="w-5 h-5 text-white" />
                          )}
                        </div>
                      )}
                    </div>
                    {isOwner && (
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={() => iconFileRef.current?.click()}
                          className="px-3 py-1.5 rounded text-sm font-semibold transition-colors"
                          style={{ backgroundColor: "#5865F2", color: "white" }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#4752C4")}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#5865F2")}
                        >
                          Upload Image
                        </button>
                        {iconUrl && (
                          <button
                            onClick={() => setIconUrl(undefined)}
                            className="px-3 py-1.5 rounded text-sm font-semibold transition-colors"
                            style={{ backgroundColor: "rgba(237,66,69,0.12)", color: "#ED4245" }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.2)")}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.12)")}
                          >
                            Remove Icon
                          </button>
                        )}
                        <p className="text-xs" style={{ color: "#80848E" }}>JPG, PNG, GIF, WebP. Resized to 256px.</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-white font-semibold mb-3">Server Name</h3>
                  <div className="flex gap-2">
                    <input
                      value={serverName}
                      onChange={(e) => setServerName(e.target.value)}
                      disabled={!isOwner}
                      className="flex-1 px-3 py-2 rounded text-sm focus:outline-none"
                      style={{ backgroundColor: "#1E1F22", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.08)" }}
                      onFocus={(e) => (e.target.style.borderColor = "#5865F2")}
                      onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.08)")}
                    />
                    {isOwner && (
                      <button onClick={saveServer} disabled={saving} className="px-4 py-2 rounded text-sm font-semibold text-white" style={{ backgroundColor: "#5865F2" }}>
                        {saving ? "Saving…" : "Save"}
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-xs" style={{ color: "#80848E" }}>
                  Server ID: <span className="font-mono" style={{ color: "#B5BAC1" }}>{server.id}</span>
                </p>
              </div>
            )}

            {tab === "channels" && (
              <div className="flex flex-col gap-4">
                <h3 className="text-white font-semibold">Channels</h3>
                {isAdmin && (
                  <div className="flex flex-col gap-2 p-4 rounded-lg" style={{ backgroundColor: "#2B2D31" }}>
                    <h4 className="text-sm font-semibold" style={{ color: "#B5BAC1" }}>Create Channel</h4>
                    <div className="flex gap-2">
                      <input
                        value={newChannelName}
                        onChange={(e) => setNewChannelName(e.target.value)}
                        placeholder="channel-name"
                        className="flex-1 px-3 py-2 rounded text-sm focus:outline-none"
                        style={{ backgroundColor: "#1E1F22", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.08)" }}
                        onKeyDown={(e) => e.key === "Enter" && createChannel()}
                      />
                      <select
                        value={newChannelType}
                        onChange={(e) => setNewChannelType(e.target.value as "text" | "voice")}
                        className="px-3 py-2 rounded text-sm"
                        style={{ backgroundColor: "#1E1F22", color: "#DBDEE1", border: "1px solid rgba(255,255,255,0.08)" }}
                      >
                        <option value="text">Text</option>
                        <option value="voice">Voice</option>
                      </select>
                      <button onClick={createChannel} className="px-3 py-2 rounded text-sm font-semibold text-white flex items-center gap-1" style={{ backgroundColor: "#5865F2" }}>
                        <Plus className="w-4 h-4" /> Add
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-1">
                  {channels.map((ch) => (
                    <div key={ch.id} className="flex items-center gap-3 px-3 py-2 rounded-lg" style={{ backgroundColor: "#2B2D31" }}>
                      {ch.type === "text" ? <Hash className="w-4 h-4 flex-shrink-0" style={{ color: "#80848E" }} /> : <Volume2 className="w-4 h-4 flex-shrink-0" style={{ color: "#80848E" }} />}
                      <span className="text-sm flex-1" style={{ color: "#DBDEE1" }}>{ch.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: "#1E1F22", color: "#80848E" }}>{ch.type}</span>
                      {isAdmin && (
                        <button
                          onClick={() => deleteChannel(ch.id)}
                          className="w-7 h-7 flex items-center justify-center rounded"
                          style={{ color: "#B5BAC1" }}
                          onMouseEnter={(e) => { e.currentTarget.style.color = "#ED4245"; e.currentTarget.style.backgroundColor = "rgba(237,66,69,0.1)"; }}
                          onMouseLeave={(e) => { e.currentTarget.style.color = "#B5BAC1"; e.currentTarget.style.backgroundColor = "transparent"; }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "invites" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-white font-semibold">Invite Links</h3>
                  {isAdmin && (
                    <button onClick={createInvite} className="px-3 py-1.5 rounded text-sm font-semibold text-white flex items-center gap-1.5" style={{ backgroundColor: "#5865F2" }}>
                      <Plus className="w-3.5 h-3.5" /> Create Invite
                    </button>
                  )}
                </div>
                {invites.length === 0 ? (
                  <p className="text-sm" style={{ color: "#80848E" }}>No active invite links. Create one to share with others.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {invites.map((inv) => (
                      <div key={inv.code} className="flex items-start gap-3 px-4 py-3 rounded-lg" style={{ backgroundColor: "#2B2D31" }}>
                        <Link className="w-4 h-4 mt-0.5 flex-shrink-0" style={{ color: "#80848E" }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs px-2 py-1 rounded break-all" style={{ backgroundColor: "#1E1F22", color: "#DBDEE1" }}>
                              {getInviteLink(inv.code)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1.5">
                            <button
                              onClick={() => copyInviteLink(inv.code)}
                              className="flex items-center gap-1 px-2 py-0.5 rounded text-xs transition-colors"
                              style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "#B5BAC1" }}
                            >
                              {copiedCode === inv.code ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              {copiedCode === inv.code ? "Copied!" : "Copy Link"}
                            </button>
                            <span className="text-xs" style={{ color: "#80848E" }}>
                              By {inv.createdByName} · {inv.uses} use{inv.uses !== 1 ? "s" : ""}
                              {inv.maxUses ? ` / ${inv.maxUses}` : ""}
                            </span>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            onClick={() => deleteInvite(inv.code)}
                            className="w-7 h-7 flex items-center justify-center rounded flex-shrink-0"
                            style={{ color: "#B5BAC1" }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = "#ED4245"; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = "#B5BAC1"; }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "members" && (
              <div className="flex flex-col gap-4">
                <h3 className="text-white font-semibold">Members ({members.length})</h3>
                <div className="flex flex-col gap-1">
                  {members.map((m) => (
                    <div key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg" style={{ backgroundColor: "#2B2D31" }}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0" style={{ backgroundColor: m.avatarColor }}>
                        {m.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold" style={{ color: "#DBDEE1" }}>{m.displayName}</span>
                          <span
                            className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: m.role === "owner" ? "rgba(255,215,0,0.15)" : m.role === "admin" ? "rgba(88,101,242,0.2)" : "rgba(255,255,255,0.05)",
                              color: m.role === "owner" ? "#FFD700" : m.role === "admin" ? "#5865F2" : "#80848E",
                            }}
                          >
                            {m.role}
                          </span>
                        </div>
                        <p className="text-xs" style={{ color: "#80848E" }}>@{m.username}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center" style={{ backgroundColor: "rgba(0,0,0,0.85)" }}>
          <div className="w-full max-w-sm mx-4 rounded-lg p-6 shadow-2xl" style={{ backgroundColor: "#313338" }}>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6" style={{ color: "#ED4245" }} />
              <h3 className="text-white font-bold text-lg">Delete Server</h3>
            </div>
            <p className="text-sm mb-6" style={{ color: "#B5BAC1" }}>
              Are you sure you want to delete <strong style={{ color: "#DBDEE1" }}>{server.name}</strong>? This action cannot be undone. All channels and messages will be permanently deleted.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(false)} className="flex-1 py-2.5 rounded font-semibold text-sm" style={{ backgroundColor: "#2B2D31", color: "#DBDEE1" }}>
                Cancel
              </button>
              <button onClick={handleDeleteServer} className="flex-1 py-2.5 rounded font-semibold text-sm text-white" style={{ backgroundColor: "#ED4245" }}>
                Delete Server
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
