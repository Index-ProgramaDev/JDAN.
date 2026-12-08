async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status})`);
  }
  return data;
}

export const adminApi = {
  checkAuth: () =>
    request<{ authenticated: boolean; email?: string; requiresEmail?: boolean }>('/api/auth'),

  login: (payload: { email?: string; password: string }) =>
    request<{ authenticated: boolean; email: string }>('/api/auth', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ authenticated: boolean }>('/api/auth', {
      method: 'DELETE',
    }),

  getOverview: () => request<import('./admin.types').OverviewData>('/api/admin/overview'),

  list: <T>(resource: string) =>
    request<{ items: T[] }>(`/api/admin/${resource}`).then((r) => r.items),

  create: <T>(resource: string, payload: Partial<T>) =>
    request<{ item: T }>(`/api/admin/${resource}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then((r) => r.item),

  update: <T>(resource: string, payload: Partial<T>) =>
    request<{ item: T }>(`/api/admin/${resource}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then((r) => r.item),

  remove: (resource: string, id: string) =>
    request<{ ok: boolean }>(`/api/admin/${resource}?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
