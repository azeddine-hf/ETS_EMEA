import { getToken } from "@/lib/auth";
import type { Reservation, ReservationsResponse } from "@/types/reservation";
import type { SessionListResponse, SessionPayload, TestSession } from "@/types/session";
import type { User } from "@/types/user";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

export type FieldErrors = Record<string, string[]>;

interface ApiErrorPayload {
  message?: string;
  detail?: string;
  errors?: FieldErrors;
}

export class ApiError extends Error {
  status: number;
  errors: FieldErrors;

  constructor(message: string, status: number, errors: FieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

type ApiRequestOptions = Omit<RequestInit, "body"> & {
  auth?: boolean;
  body?: unknown;
};

async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = false, body, headers, ...rest } = options;
  const requestHeaders = new Headers(headers ?? {});

  if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = getToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const payload = (await parseResponseBody(response)) as ApiErrorPayload | T | string | null;

  if (!response.ok) {
    const errorPayload = typeof payload === "object" && payload !== null ? (payload as ApiErrorPayload) : {};
    throw new ApiError(
      errorPayload.message ?? errorPayload.detail ?? "Request failed.",
      response.status,
      errorPayload.errors ?? {},
    );
  }

  return payload as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return apiRequest<{ message: string; user: User }>("/register", {
      method: "POST",
      body: payload,
    });
  },
  login(payload: { email: string; password: string }) {
    return apiRequest<{ token: string }>("/login_check", {
      method: "POST",
      body: payload,
    });
  },
  getMe() {
    return apiRequest<{ user: User }>("/me", {
      method: "GET",
      auth: true,
    });
  },
  getUsers() {
    return apiRequest<{ data: User[] }>("/users", {
      method: "GET",
      auth: true,
    });
  },
  updateMe(payload: { name: string; email: string }) {
    return apiRequest<{ message: string; user: User }>("/me", {
      method: "PUT",
      auth: true,
      body: payload,
    });
  },
  updateUser(id: string, payload: { name: string; email: string }) {
    return apiRequest<{ message: string; user: User }>(`/users/${id}`, {
      method: "PUT",
      auth: true,
      body: payload,
    });
  },
  getSessions(page: number, limit: number) {
    return apiRequest<SessionListResponse>(`/sessions?page=${page}&limit=${limit}`, {
      method: "GET",
      auth: true,
    });
  },
  getSession(id: string) {
    return apiRequest<{ data: TestSession }>(`/sessions/${id}`, {
      method: "GET",
      auth: true,
    });
  },
  createSession(payload: SessionPayload) {
    return apiRequest<{ message: string; data: TestSession }>("/sessions", {
      method: "POST",
      auth: true,
      body: payload,
    });
  },
  updateSession(id: string, payload: SessionPayload) {
    return apiRequest<{ message: string; data: TestSession }>(`/sessions/${id}`, {
      method: "PUT",
      auth: true,
      body: payload,
    });
  },
  deleteSession(id: string) {
    return apiRequest<{ message: string }>(`/sessions/${id}`, {
      method: "DELETE",
      auth: true,
    });
  },
  reserveSession(sessionId: string) {
    return apiRequest<{ message: string; data: Reservation }>("/reservations", {
      method: "POST",
      auth: true,
      body: { sessionId },
    });
  },
  getMyReservations() {
    return apiRequest<ReservationsResponse>("/my-reservations", {
      method: "GET",
      auth: true,
    });
  },
  cancelReservation(id: string) {
    return apiRequest<{ message: string; data: Reservation }>(`/reservations/${id}`, {
      method: "DELETE",
      auth: true,
    });
  },
};
