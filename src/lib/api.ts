const TOKEN_KEY = "uniconnect_jwt";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      data?: Record<string, unknown>;
    };
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data as T;
}

export async function uploadFile(file: File): Promise<{
  url: string;
  name: string;
  type: string;
  size: number;
}> {
  const formData = new FormData();
  formData.append("file", file);

  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL?.trim().replace(/\/+$/, "");
  const vercelSafeLimit = 4 * 1024 * 1024;
  const endpoint =
    file.size > vercelSafeLimit && socketUrl ? `${socketUrl}/api/uploads` : "/api/uploads";

  const res = await apiFetch<{
    file: { url: string; name: string; type: string; size: number };
  }>(endpoint, {
    method: "POST",
    body: formData,
  });
  return res.file;
}

