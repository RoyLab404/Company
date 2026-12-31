const store = new Map<string, unknown>();

function scopedKey(key: string): string {
  const tok = typeof window !== 'undefined' ? localStorage.getItem('access_token') ?? '' : '';
  const tag = tok ? tok.slice(-16) : 'anon';
  return `${tag}:${key}`;
}

export function getSwrCache<T>(key: string): T | null {
  const val = store.get(scopedKey(key));
  return (val as T | undefined) ?? null;
}

export function setSwrCache<T>(key: string, value: T): T {
  store.set(scopedKey(key), value);
  return value;
}
