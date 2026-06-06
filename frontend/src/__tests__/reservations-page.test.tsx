import { render, screen, waitFor } from "@testing-library/react";

import ReservationsPage from "@/app/reservations/page";

const mockReplace = jest.fn();
const getMyReservations = jest.fn();
const cancelReservation = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock("@/lib/auth", () => ({
  getToken: jest.fn(() => "test-token"),
  clearToken: jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  api: {
    getMyReservations: (...args: unknown[]) => getMyReservations(...args),
    cancelReservation: (...args: unknown[]) => cancelReservation(...args),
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

describe("ReservationsPage", () => {
  beforeEach(() => {
    getMyReservations.mockResolvedValue({
      data: [
        {
          id: "reservation-1",
          userId: "user-1",
          sessionId: "session-1",
          reservedAt: "2026-06-05T10:00:00+00:00",
          status: "confirmed",
          session: {
            id: "session-1",
            language: "French",
            date: "2026-08-12",
            time: "14:00",
            location: "Rabat - ETS Center",
            capacity: 12,
            reservedCount: 3,
            availablePlaces: 9,
          },
        },
      ],
    });
  });

  it("renders the reservations page and cancel button", async () => {
    render(<ReservationsPage />);

    await waitFor(() => expect(getMyReservations).toHaveBeenCalled());

    expect(screen.getByRole("heading", { name: /track and cancel your bookings/i })).toBeInTheDocument();
    expect(screen.getByText(/rabat - ets center/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /cancel reservation/i })).toBeInTheDocument();
  });
});
