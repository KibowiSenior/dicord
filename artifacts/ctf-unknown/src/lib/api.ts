const API_BASE = "/api";

function getToken(): string | null {
  return localStorage.getItem("ctf_token");
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  auth = true
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error ?? `HTTP ${res.status}`);
  return json as T;
}

export const api = {
  auth: {
    register: (username: string, displayName: string, password: string) =>
      request<{ token: string; user: import("./types").AuthUser }>("POST", "/auth/register", {
        username, displayName, password,
      }, false),
    login: (username: string, password: string) =>
      request<{ token: string; user: import("./types").AuthUser }>("POST", "/auth/login", {
        username, password,
      }, false),
    logout: () => request<{ ok: boolean }>("POST", "/auth/logout"),
    me: () => request<{ user: import("./types").AuthUser }>("GET", "/auth/me"),
    userCount: () => request<{ count: number }>("GET", "/auth/usercount", undefined, false),
    updateProfile: (patch: { displayName?: string; bio?: string; avatarColor?: string; avatarUrl?: string }) =>
      request<{ user: import("./types").AuthUser }>("PATCH", "/auth/profile", patch),
  },
  servers: {
    list: () => request<{ servers: import("./types").Server[] }>("GET", "/servers"),
    create: (name: string) =>
      request<{ server: import("./types").Server }>("POST", "/servers", { name }),
    get: (serverId: string) =>
      request<{ server: import("./types").Server }>("GET", `/servers/${serverId}`),
    update: (serverId: string, patch: { name?: string; iconColor?: string; iconUrl?: string }) =>
      request<{ server: import("./types").Server }>("PATCH", `/servers/${serverId}`, patch),
    delete: (serverId: string) =>
      request<{ ok: boolean }>("DELETE", `/servers/${serverId}`),
    leave: (serverId: string) =>
      request<{ ok: boolean }>("POST", `/servers/${serverId}/leave`),
    members: (serverId: string) =>
      request<{ members: import("./types").Member[] }>("GET", `/servers/${serverId}/members`),
    updateMember: (serverId: string, userId: string, role: string) =>
      request<{ ok: boolean }>("PATCH", `/servers/${serverId}/members/${userId}`, { role }),
    channels: (serverId: string) =>
      request<{ channels: import("./types").Channel[] }>("GET", `/servers/${serverId}/channels`),
    createChannel: (serverId: string, name: string, type: "text" | "voice", topic?: string) =>
      request<{ channel: import("./types").Channel }>("POST", `/servers/${serverId}/channels`, { name, type, topic }),
    deleteChannel: (serverId: string, channelId: string) =>
      request<{ ok: boolean }>("DELETE", `/servers/${serverId}/channels/${channelId}`),
    messages: (serverId: string, channelId: string, limit = 50) =>
      request<{ messages: import("./types").ChatMessage[] }>("GET", `/servers/${serverId}/channels/${channelId}/messages?limit=${limit}`),
    invites: (serverId: string) =>
      request<{ invites: import("./types").Invite[] }>("GET", `/servers/${serverId}/invites`),
    createInvite: (serverId: string, maxUses?: number) =>
      request<{ invite: import("./types").Invite }>("POST", `/servers/${serverId}/invites`, { maxUses }),
    deleteInvite: (serverId: string, code: string) =>
      request<{ ok: boolean }>("DELETE", `/servers/${serverId}/invites/${code}`),
  },
  users: {
    profile: (userId: string) =>
      request<{
        user: import("./types").AuthUser;
        mutualServers: Array<{ id: string; name: string; iconUrl?: string; iconColor: string }>;
      }>("GET", `/users/${userId}`),
  },
  invite: {
    preview: (code: string) =>
      request<{ invite: import("./types").InvitePreview }>("GET", `/invite/${code}`, undefined, false),
    join: (code: string) =>
      request<{ server: import("./types").Server; alreadyMember: boolean }>("POST", `/invite/${code}/join`),
  },
};
