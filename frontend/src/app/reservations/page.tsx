"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import ReservationCard from "@/components/ReservationCard";
import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type { Reservation } from "@/types/reservation";

export default function ReservationsPage(): JSX.Element {
  const router = useRouter();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeCancellation, setActiveCancellation] = useState<string | null>(null);

  const loadReservations = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.getMyReservations();
      setReservations(response.data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearToken();
        router.replace("/login");
        return;
      }

      setMessage(error instanceof ApiError ? error.message : "Unable to load reservations.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    void loadReservations();
  }, [loadReservations, router]);

  const confirmedCount = useMemo(
    () => reservations.filter((reservation) => reservation.status === "confirmed").length,
    [reservations],
  );

  const handleCancel = async (reservationId: string) => {
    setActiveCancellation(reservationId);
    setMessage(null);

    try {
      await api.cancelReservation(reservationId);
      setMessage("Reservation cancelled successfully.");
      await loadReservations();
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Unable to cancel this reservation.");
    } finally {
      setActiveCancellation(null);
    }
  };

  return (
    <section className="d-grid gap-4">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <p className="text-uppercase text-secondary small fw-semibold mb-1">Reservations</p>
              <h1 className="h2 mb-2">Track and cancel your bookings.</h1>
              <p className="text-secondary mb-0">
                Review your upcoming sessions and cancel a booking if your plans change.
              </p>
            </div>
            <div className="col-lg-4">
              <div className="bg-body-tertiary border rounded p-3">
                <h2 className="h6 text-uppercase text-secondary mb-3">Current status</h2>
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-2"><strong>{reservations.length}</strong> reservations total</li>
                  <li className="mb-2"><strong>{confirmedCount}</strong> still confirmed</li>
                  <li><strong>{reservations.length - confirmedCount}</strong> already cancelled</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {message ? (
        <div className={`alert ${message.includes("successfully") ? "alert-success" : "alert-danger"} mb-0`} role="alert">
          {message}
        </div>
      ) : null}

      {loading ? (
        <div className="text-center py-5 text-secondary">Loading reservations...</div>
      ) : reservations.length === 0 ? (
        <div className="alert alert-light border mb-0" role="status">You have no reservations yet. Reserve a session first.</div>
      ) : (
        <div className="row g-4">
          {reservations.map((reservation) => (
            <div key={reservation.id} className="col-12 col-xl-6">
              <ReservationCard
                reservation={reservation}
                onCancel={handleCancel}
                isSubmitting={activeCancellation === reservation.id}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
