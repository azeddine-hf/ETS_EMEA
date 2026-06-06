import type { TestSession } from "@/types/session";

export interface ReservationSession {
  id: string;
  language: string;
  date: string;
  time: string;
  location: string;
  capacity: number;
  reservedCount: number;
  availablePlaces: number;
}

export interface Reservation {
  id: string;
  userId: string;
  sessionId: string;
  reservedAt: string;
  status: "confirmed" | "cancelled";
  session: ReservationSession | null;
}

export interface ReservationsResponse {
  data: Reservation[];
}

export type ReservationPayloadSession = TestSession | ReservationSession;
