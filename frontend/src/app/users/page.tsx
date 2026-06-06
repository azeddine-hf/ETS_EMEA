"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError, api } from "@/lib/api";
import { clearToken, getToken } from "@/lib/auth";
import { formatIsoDate } from "@/lib/format";
import type { User } from "@/types/user";

const EMPTY_FORM = {
  name: "",
  email: "",
};

export default function UsersPage(): JSX.Element {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isAdmin = useMemo(() => currentUser?.roles.includes("ROLE_ADMIN") ?? false, [currentUser]);

  const resetForm = () => {
    setEditingUserId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);

    try {
      const meResponse = await api.getMe();
      setCurrentUser(meResponse.user);

      if (!meResponse.user.roles.includes("ROLE_ADMIN")) {
        setUsers([]);
        return;
      }

      const usersResponse = await api.getUsers();
      setUsers(usersResponse.data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearToken();
        router.replace("/login");
        return;
      }

      setMessage(error instanceof ApiError ? error.message : "Unable to load user profiles.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }

    void loadUsers();
  }, [loadUsers, router]);

  const handleEdit = (user: User) => {
    setEditingUserId(user.id);
    setFieldErrors({});
    setMessage(null);
    setForm({
      name: user.name,
      email: user.email,
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!editingUserId) {
      setMessage("Select a user before saving changes.");
      return;
    }

    setSaving(true);
    setMessage(null);
    setFieldErrors({});

    try {
      const response = await api.updateUser(editingUserId, form);
      setMessage(response.message);
      resetForm();
      await loadUsers();
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
        setFieldErrors(error.errors);
      } else {
        setMessage("Unable to update this user.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="text-center py-5 text-secondary">Loading users...</div>;
  }

  if (!isAdmin) {
    return (
      <section className="row justify-content-center">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <p className="text-uppercase text-secondary small fw-semibold mb-1">Users</p>
              <h1 className="h3 mb-3">Access restricted</h1>
              <p className="text-secondary mb-4">
                User management is only available to administrator accounts.
              </p>
              <Link className="btn btn-primary" href="/account">
                Back to account
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="d-grid gap-4">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="row g-4 align-items-center">
            <div className="col-lg-8">
              <p className="text-uppercase text-secondary small fw-semibold mb-1">Users</p>
              <h1 className="h2 mb-2">Manage user details</h1>
              <p className="text-secondary mb-0">
                Review registered accounts and update names or email addresses when needed.
              </p>
            </div>
            <div className="col-lg-4">
              <div className="bg-body-tertiary border rounded p-3">
                <h2 className="h6 text-uppercase text-secondary mb-3">Overview</h2>
                <ul className="list-unstyled mb-0 small">
                  <li className="mb-2"><strong>{users.length}</strong> registered users</li>
                  <li className="mb-2"><strong>{users.filter((user) => user.roles.includes("ROLE_ADMIN")).length}</strong> administrators</li>
                  <li><strong>{users.filter((user) => !user.roles.includes("ROLE_ADMIN")).length}</strong> standard users</li>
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

      <div className="row g-4">
        <div className="col-xl-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
                <div>
                  <p className="text-uppercase text-secondary small fw-semibold mb-1">Registered users</p>
                  <h2 className="h4 mb-0">Current accounts</h2>
                </div>
              </div>

              <div className="d-grid gap-3">
                {users.map((user) => (
                  <article key={user.id} className="border rounded p-3">
                    <div className="d-flex justify-content-between align-items-start gap-3 flex-wrap">
                      <div>
                        <h3 className="h5 mb-1">{user.name}</h3>
                        <p className="text-secondary mb-2">{user.email}</p>
                        <div className="d-flex flex-wrap gap-2 small">
                          <span className={`badge ${user.roles.includes("ROLE_ADMIN") ? "text-bg-dark" : "text-bg-secondary"}`}>
                            {user.roles.includes("ROLE_ADMIN") ? "Administrator" : "User"}
                          </span>
                          {currentUser?.id === user.id ? (
                            <span className="badge text-bg-light border">You</span>
                          ) : null}
                        </div>
                      </div>
                      <button className="btn btn-outline-primary btn-sm" type="button" onClick={() => handleEdit(user)}>
                        Edit
                      </button>
                    </div>
                    <dl className="row small mt-3 mb-0">
                      <dt className="col-sm-4 text-secondary">Joined</dt>
                      <dd className="col-sm-8">{formatIsoDate(user.createdAt)}</dd>

                      <dt className="col-sm-4 text-secondary">Last update</dt>
                      <dd className="col-sm-8 mb-0">{formatIsoDate(user.updatedAt)}</dd>
                    </dl>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-xl-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
                <div>
                  <p className="text-uppercase text-secondary small fw-semibold mb-1">Update user</p>
                  <h2 className="h4 mb-0">{editingUserId ? "Edit selected user" : "Select a user to edit"}</h2>
                </div>
                {editingUserId ? (
                  <button className="btn btn-outline-secondary btn-sm" type="button" onClick={resetForm}>
                    Cancel
                  </button>
                ) : null}
              </div>

              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <div>
                  <label className="form-label" htmlFor="user-name">Name</label>
                  <input
                    className="form-control"
                    id="user-name"
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    disabled={!editingUserId}
                  />
                  {fieldErrors.name?.map((error) => (
                    <div key={error} className="form-text text-danger">{error}</div>
                  ))}
                </div>

                <div>
                  <label className="form-label" htmlFor="user-email">Email</label>
                  <input
                    className="form-control"
                    id="user-email"
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    disabled={!editingUserId}
                  />
                  {fieldErrors.email?.map((error) => (
                    <div key={error} className="form-text text-danger">{error}</div>
                  ))}
                </div>

                <button className="btn btn-primary" type="submit" disabled={saving || !editingUserId}>
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
