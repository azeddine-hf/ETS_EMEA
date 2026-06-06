import { render, screen, waitFor } from "@testing-library/react";

import SessionsPage from "@/app/sessions/page";

const mockReplace = jest.fn();
const mockRouter = { replace: mockReplace };
const getSessions = jest.fn();
const reserveSession = jest.fn();
const getMe = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => mockRouter,
}));

jest.mock("@/lib/auth", () => ({
  getToken: jest.fn(() => "test-token"),
  clearToken: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  api: {
    getMe: (...args: unknown[]) => getMe(...args),
    getSessions: (...args: unknown[]) => getSessions(...args),
    reserveSession: (...args: unknown[]) => reserveSession(...args),
  },
  ApiError: class ApiError extends Error {
    status: number;
    errors: Record<string, string[]>;

    constructor(message: string, status = 400, errors: Record<string, string[]> = {}) {
      super(message);
      this.status = status;
      this.errors = errors;
    }
  },
}));

describe("SessionsPage", () => {
  beforeEach(() => {
    getMe.mockResolvedValue({
      user: {
        id: "user-1",
        name: "Regular User",
        email: "user@example.com",
        roles: ["ROLE_USER"],
        createdAt: "2026-06-01T10:00:00+00:00",
        updatedAt: "2026-06-01T10:00:00+00:00",
      },
    });

    getSessions.mockResolvedValue({
      data: [
        {
          id: "session-1",
          language: "English",
          date: "2026-07-20",
          time: "09:00",
          location: "Casablanca - ETS Center",
          capacity: 20,
          reservedCount: 4,
          availablePlaces: 16,
          isFull: false,
        },
      ],
      meta: {
        page: 1,
        limit: 6,
        total: 1,
        pages: 1,
      },
    });
  });

  it("renders the sessions list and reserve button", async () => {
    render(<SessionsPage />);

    expect(await screen.findByRole("heading", { name: /browse available language test sessions/i })).toBeInTheDocument();
    await waitFor(() => expect(getSessions).toHaveBeenCalled());
    expect(screen.getByText(/casablanca - ets center/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reserve seat/i })).toBeInTheDocument();
  });

  it("renders admin management controls only for admins", async () => {
    getMe.mockResolvedValueOnce({
      user: {
        id: "admin-1",
        name: "Admin User",
        email: "admin@example.com",
        roles: ["ROLE_ADMIN", "ROLE_USER"],
        createdAt: "2026-06-01T10:00:00+00:00",
        updatedAt: "2026-06-01T10:00:00+00:00",
      },
    });

    render(<SessionsPage />);

    await waitFor(() => expect(getSessions).toHaveBeenCalled());
    expect(await screen.findByRole("heading", { name: /add or update a session/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create session/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });
});
