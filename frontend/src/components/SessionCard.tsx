"use client";

import type { TestSession } from "@/types/session";

interface SessionCardProps {
  session: TestSession;
  onReserve: (sessionId: string) => void;
  isSubmitting: boolean;
  canManage?: boolean;
  onEdit?: (session: TestSession) => void;
  onDelete?: (sessionId: string) => void;
  isDeleting?: boolean;
}

export default function SessionCard({
  session,
  onReserve,
  isSubmitting,
  canManage = false,
  onEdit,
  onDelete,
  isDeleting = false,
}: SessionCardProps): JSX.Element {
  return (
    <article className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
          <div>
            <p className="text-uppercase text-secondary small fw-semibold mb-1">{session.language}</p>
            <h2 className="h4 mb-0">{session.location}</h2>
          </div>
          <span className={`badge rounded-pill ${session.isFull ? "text-bg-danger" : "text-bg-success"}`}>
            {session.isFull ? "Full" : `${session.availablePlaces} places left`}
          </span>
        </div>
        <dl className="row small mb-4">
          <dt className="col-4 text-secondary">Date</dt>
          <dd className="col-8">{session.date}</dd>

          <dt className="col-4 text-secondary">Time</dt>
          <dd className="col-8">{session.time}</dd>

          <dt className="col-4 text-secondary">Capacity</dt>
          <dd className="col-8">{session.capacity}</dd>

          <dt className="col-4 text-secondary">Reserved</dt>
          <dd className="col-8">{session.reservedCount}</dd>
        </dl>
        <div className="mt-auto d-flex flex-wrap gap-2">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => onReserve(session.id)}
            disabled={session.isFull || isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Reserve seat"}
          </button>
          {canManage ? (
            <>
              <button className="btn btn-outline-secondary" type="button" onClick={() => onEdit?.(session)}>
                Edit
              </button>
              <button
                className="btn btn-outline-danger"
                type="button"
                onClick={() => onDelete?.(session.id)}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
