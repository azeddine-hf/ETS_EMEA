"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { formatIsoDate } from "@/lib/format";
import type { User } from "@/types/user";

export default function AccountPage(): JSX.Element {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [form, setForm] = useState({ name: "", email: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const isAdmin = user?.roles.includes("ROLE_ADMIN") ?? false;

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const loadAccount = async () => {
      try {
        const response = await api.getMe();
        if (!cancelled) {
          setUser(response.user);
          setForm({ name: response.user.name, email: response.user.email });
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearToken();
          router.replace("/login");
          return;
        }

        if (!cancelled) {
          setMessage(error instanceof ApiError ? error.message : "Unable to load account details.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadAccount();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setFieldErrors({});

    try {
      const response = await api.updateMe(form);
      setUser(response.user);
      setForm({ name: response.user.name, email: response.user.email });
      setMessage("Account updated successfully.");
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
        setFieldErrors(error.errors);
      } else {
        setMessage("Unable to update your account.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5 text-secondary">Loading account...</div>;
  }

  return (
    <section className="row g-4">
      <div className="col-lg-7">
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4">
            <p className="text-uppercase text-secondary small fw-semibold mb-1">Account</p>
            <h1 className="h2 mb-4">Update your profile</h1>
            <form className="d-grid gap-3" onSubmit={handleSubmit}>
              <div>
                <label className="form-label" htmlFor="account-name">Name</label>
                <input
                  className="form-control"
                  id="account-name"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                />
                {fieldErrors.name?.map((error) => (
                  <div key={error} className="form-text text-danger">
                    {error}
                  </div>
                ))}
              </div>
              <div>
                <label className="form-label" htmlFor="account-email">Email</label>
                <input
                  className="form-control"
                  id="account-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                />
                {fieldErrors.email?.map((error) => (
                  <div key={error} className="form-text text-danger">
                    {error}
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save profile"}
              </button>
            </form>
            {message ? (
              <div className={`alert mt-4 mb-0 ${fieldErrors.name || fieldErrors.email ? "alert-danger" : "alert-success"}`} role="alert">
                {message}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="col-lg-5">
        <aside className="card border-0 shadow-sm h-100">
          <div className="card-body p-4">
            <p className="text-uppercase text-secondary small fw-semibold mb-1">Profile</p>
            <h2 className="h3 mb-4">{user?.name ?? "Profile"}</h2>
            <dl className="row mb-0">
              <dt className="col-sm-4 text-secondary">Email</dt>
              <dd className="col-sm-8">{user?.email ?? "Unavailable"}</dd>

              <dt className="col-sm-4 text-secondary">Joined</dt>
              <dd className="col-sm-8">{user ? formatIsoDate(user.createdAt) : "Unavailable"}</dd>

              <dt className="col-sm-4 text-secondary">Last update</dt>
              <dd className="col-sm-8 mb-0">{user ? formatIsoDate(user.updatedAt) : "Unavailable"}</dd>
            </dl>
            {isAdmin ? (
              <div className="mt-4">
                <Link className="btn btn-outline-primary" href="/users">
                  Manage users
                </Link>
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  );
}
