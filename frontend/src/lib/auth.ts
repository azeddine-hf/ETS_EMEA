const TOKEN_KEY = "ets-global-test-token";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function notifyAuthChange(): void {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new Event("auth-change"));
}

export function getToken(): string | null {
  if (!isBrowser()) {
    return null;
  }

  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(TOKEN_KEY, token);
  notifyAuthChange();
}

export function clearToken(): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.removeItem(TOKEN_KEY);
  notifyAuthChange();
}

export function hasToken(): boolean {
  return getToken() !== null;
}
