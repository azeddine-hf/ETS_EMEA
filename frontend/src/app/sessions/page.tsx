"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import Pagination from "@/components/Pagination";
import SessionCard from "@/components/SessionCard";
import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import type { SessionListMeta, SessionPayload, TestSession } from "@/types/session";
import type { User } from "@/types/user";

const DEFAULT_META: SessionListMeta = {
  page: 1,
  limit: 6,
  total: 0,
  pages: 1,
};

const EMPTY_FORM = {
  language: "",
  date: "",
  time: "",
  location: "",
  capacity: "",
};

interface SessionFormState {
  language: string;
  date: string;
  time: string;
  location: string;
  capacity: string;
}

export default function SessionsPage(): JSX.Element {
  const router = useRouter();
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [meta, setMeta] = useState<SessionListMeta>(DEFAULT_META);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [activeReservation, setActiveReservation] = useState<string | null>(null);
  const [activeDeletion, setActiveDeletion] = useState<string | null>(null);
  const [savingSession, setSavingSession] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [form, setForm] = useState<SessionFormState>(EMPTY_FORM);

  const isAdmin = useMemo(() => currentUser?.roles.includes("ROLE_ADMIN") ?? false, [currentUser]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingSessionId(null);
    setFieldErrors({});
  };

  const loadPageData = useCallback(
    async (page: number) => {
      setLoading(true);

      try {
        const [sessionsResponse, meResponse] = await Promise.all([
          api.getSessions(page, DEFAULT_META.limit),
          api.getMe(),
        ]);

        setSessions(sessionsResponse.data);
        setMeta(sessionsResponse.meta);
        setCurrentUser(meResponse.user);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearToken();
          router.replace("/login");
          return;
        }

        setMessage(error instanceof ApiError ? error.message : "Unable to load sessions.");
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    void loadPageData(DEFAULT_META.page);
  }, [loadPageData, router]);

  const handleReserve = async (sessionId: string) => {
    setActiveReservation(sessionId);
    setMessage(null);
    setFieldErrors({});

    try {
      await api.reserveSession(sessionId);
      setMessage("Reservation created successfully.");
      await loadPageData(meta.page);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Unable to reserve this session.");
    } finally {
      setActiveReservation(null);
    }
  };

  const handleEdit = (session: TestSession) => {
    setEditingSessionId(session.id);
    setFieldErrors({});
    setMessage(null);
    setForm({
      language: session.language,
      date: session.date,
      time: session.time,
      location: session.location,
      capacity: String(session.capacity),
    });
  };

  const handleDelete = async (sessionId: string) => {
    setActiveDeletion(sessionId);
    setMessage(null);
    setFieldErrors({});

    try {
      const response = await api.deleteSession(sessionId);
      setMessage(response.message);
      if (editingSessionId === sessionId) {
        resetForm();
      }
      await loadPageData(meta.page);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Unable to delete this session.");
    } finally {
      setActiveDeletion(null);
    }
  };

  const handleManagementSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingSession(true);
    setMessage(null);
    setFieldErrors({});

    const payload: SessionPayload = {
      language: form.language,
      date: form.date,
      time: form.time,
      location: form.location,
      capacity: Number(form.capacity),
    };

    try {
      const response = editingSessionId
        ? await api.updateSession(editingSessionId, payload)
        : await api.createSession(payload);

      setMessage(response.message);
      resetForm();
      await loadPageData(meta.page);
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
        setFieldErrors(error.errors);
      } else {
        setMessage(editingSessionId ? "Unable to update this session." : "Unable to create this session.");
      }
    } finally {
      setSavingSession(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5 text-secondary">Loading sessions...</div>;
  }

  return (
    <section className="d-grid gap-4">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <p className="text-uppercase text-secondary small fw-semibold mb-1">Sessions</p>
              <h1 className="h2 mb-2">Browse available language test sessions.</h1>
              <p className="text-secondary mb-0">
                Compare dates, times, and locations before choosing the session that fits you best.
              </p>
            </div>
            <div className="col-lg-4">
              <div className="bg-body-tertiary border rounded p-3">
                <h2 className="h6 text-uppercase text-secondary mb-3">Overview</h2>
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-2"><strong>{meta.total}</strong> sessions available</li>
                  <li className="mb-2">Page <strong>{meta.page}</strong> of <strong>{meta.pages}</strong></li>
                  <li><strong>{meta.limit}</strong> sessions shown at a time</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isAdmin ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4">
            <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
              <div>
                <p className="text-uppercase text-secondary small fw-semibold mb-1">Session management</p>
                <h2 className="h4 mb-1">Add or update a session</h2>
                <p className="text-secondary mb-0">
                  Use this form to keep the session schedule current for all candidates.
                </p>
              </div>
              {editingSessionId ? (
                <button className="btn btn-outline-secondary" type="button" onClick={resetForm}>
                  Cancel edit
                </button>
              ) : null}
            </div>

            <form className="row g-3" onSubmit={handleManagementSubmit}>
              <div className="col-md-6">
                <label className="form-label" htmlFor="session-language">Language</label>
                <input
                  className="form-control"
                  id="session-language"
                  value={form.language}
                  onChange={(event) => setForm((current) => ({ ...current, language: event.target.value }))}
                />
                {fieldErrors.language?.map((error) => (
                  <div key={error} className="form-text text-danger">{error}</div>
                ))}
              </div>

              <div className="col-md-3">
                <label className="form-label" htmlFor="session-date">Date</label>
                <input
                  className="form-control"
                  id="session-date"
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
                />
                {fieldErrors.date?.map((error) => (
                  <div key={error} className="form-text text-danger">{error}</div>
                ))}
              </div>

              <div className="col-md-3">
                <label className="form-label" htmlFor="session-time">Time</label>
                <input
                  className="form-control"
                  id="session-time"
                  type="time"
                  value={form.time}
                  onChange={(event) => setForm((current) => ({ ...current, time: event.target.value }))}
                />
                {fieldErrors.time?.map((error) => (
                  <div key={error} className="form-text text-danger">{error}</div>
                ))}
              </div>

              <div className="col-md-8">
                <label className="form-label" htmlFor="session-location">Location</label>
                <input
                  className="form-control"
                  id="session-location"
                  value={form.location}
                  onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))}
                />
                {fieldErrors.location?.map((error) => (
                  <div key={error} className="form-text text-danger">{error}</div>
                ))}
              </div>

              <div className="col-md-4">
                <label className="form-label" htmlFor="session-capacity">Capacity</label>
                <input
                  className="form-control"
                  id="session-capacity"
                  type="number"
                  min="1"
                  value={form.capacity}
                  onChange={(event) => setForm((current) => ({ ...current, capacity: event.target.value }))}
                />
                {fieldErrors.capacity?.map((error) => (
                  <div key={error} className="form-text text-danger">{error}</div>
                ))}
              </div>

              <div className="col-12 d-flex flex-wrap gap-2">
                <button className="btn btn-primary" type="submit" disabled={savingSession}>
                  {savingSession ? "Saving..." : editingSessionId ? "Update session" : "Create session"}
                </button>
                <button className="btn btn-outline-secondary" type="button" onClick={resetForm} disabled={savingSession}>
                  Reset form
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {message ? (
        <div className={`alert ${message.includes("successfully") ? "alert-success" : "alert-danger"} mb-0`} role="alert">
          {message}
        </div>
      ) : null}

      <div className="d-grid gap-4">
        {sessions.length === 0 ? (
          <div className="alert alert-light border mb-0" role="status">No sessions are available yet.</div>
        ) : null}
        <div className="row g-4">
          {sessions.map((session) => (
            <div key={session.id} className="col-12 col-xl-6">
              <SessionCard
                session={session}
                onReserve={handleReserve}
                isSubmitting={activeReservation === session.id}
                canManage={isAdmin}
                onEdit={handleEdit}
                onDelete={handleDelete}
                isDeleting={activeDeletion === session.id}
              />
            </div>
          ))}
        </div>
        <div className="d-flex flex-column flex-lg-row justify-content-between align-items-start align-items-lg-center gap-3">
          <div className="alert alert-light border mb-0 py-2 px-3" role="status">
            {isAdmin
              ? "You can manage the schedule here and still reserve a seat when needed."
              : "Choose a session and reserve your place when seats are available."}
          </div>
          <Pagination currentPage={meta.page} totalPages={meta.pages} onPageChange={(page) => void loadPageData(page)} />
        </div>
      </div>
    </section>
  );
}
