"use client";

import { formatIsoDateTime } from "@/lib/format";
import type { Reservation } from "@/types/reservation";

interface ReservationCardProps {
  reservation: Reservation;
  onCancel: (reservationId: string) => void;
  isSubmitting: boolean;
}

export default function ReservationCard({
  reservation,
  onCancel,
  isSubmitting,
}: ReservationCardProps): JSX.Element {
  const session = reservation.session;

  return (
    <article className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="text-uppercase text-secondary small fw-semibold mb-1">Reservation</p>
            <h2 className="h4 mb-0">{session ? `${session.language} in ${session.location}` : reservation.sessionId}</h2>
          </div>
          <span className={`badge rounded-pill ${reservation.status === "cancelled" ? "text-bg-secondary" : "text-bg-primary"}`}>
            {reservation.status}
          </span>
        </div>
        <dl className="row small mb-4">
          <dt className="col-5 text-secondary">Date</dt>
          <dd className="col-7">{session?.date ?? "Unavailable"}</dd>

          <dt className="col-5 text-secondary">Time</dt>
          <dd className="col-7">{session?.time ?? "Unavailable"}</dd>

          <dt className="col-5 text-secondary">Available places</dt>
          <dd className="col-7">{session ? session.availablePlaces : "Unavailable"}</dd>

          <dt className="col-5 text-secondary">Reserved at</dt>
          <dd className="col-7">{formatIsoDateTime(reservation.reservedAt)}</dd>
        </dl>
        {reservation.status === "confirmed" ? (
          <button
            className="btn btn-outline-danger mt-auto"
            type="button"
            onClick={() => onCancel(reservation.id)}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Cancelling..." : "Cancel reservation"}
          </button>
        ) : null}
      </div>
    </article>
  );
}
