import { render, screen } from "@testing-library/react";

import LoginPage from "@/app/login/page";

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
}));

jest.mock("@/lib/auth", () => ({
  getToken: jest.fn(() => null),
  setToken: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  api: {
    login: jest.fn(),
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

describe("LoginPage", () => {
  it("renders the login form", () => {
    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });
});
