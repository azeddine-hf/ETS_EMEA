import { render, screen, waitFor } from "@testing-library/react";

import UsersPage from "@/app/users/page";

const mockReplace = jest.fn();
const mockRouter = { replace: mockReplace };
const getMe = jest.fn();
const getUsers = jest.fn();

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
    getUsers: (...args: unknown[]) => getUsers(...args),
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

describe("UsersPage", () => {
  beforeEach(() => {
    getMe.mockResolvedValue({
      user: {
        id: "admin-1",
        name: "Admin User",
        email: "admin@example.com",
        roles: ["ROLE_ADMIN", "ROLE_USER"],
        createdAt: "2026-06-01T10:00:00+00:00",
        updatedAt: "2026-06-01T10:00:00+00:00",
      },
    });

    getUsers.mockResolvedValue({
      data: [
        {
          id: "admin-1",
          name: "Admin User",
          email: "admin@example.com",
          roles: ["ROLE_ADMIN", "ROLE_USER"],
          createdAt: "2026-06-01T10:00:00+00:00",
          updatedAt: "2026-06-01T10:00:00+00:00",
        },
        {
          id: "user-1",
          name: "Candidate User",
          email: "candidate@example.com",
          roles: ["ROLE_USER"],
          createdAt: "2026-06-02T10:00:00+00:00",
          updatedAt: "2026-06-02T10:00:00+00:00",
        },
      ],
    });
  });

  it("renders the user management page for admins", async () => {
    render(<UsersPage />);

    expect(await screen.findByRole("heading", { name: /manage user details/i })).toBeInTheDocument();
    await waitFor(() => expect(getUsers).toHaveBeenCalled());
    expect(screen.getByText(/candidate user/i)).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /edit/i })).toHaveLength(2);
    expect(screen.getByRole("button", { name: /save changes/i })).toBeInTheDocument();
  });
});
