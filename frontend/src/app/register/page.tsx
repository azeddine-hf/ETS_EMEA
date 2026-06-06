"use client";

import { type FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError, api } from "@/lib/api";

export default function RegisterPage(): JSX.Element {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});

    try {
      await api.register(form);
      router.push("/login");
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
        setFieldErrors(error.errors);
      } else {
        setMessage("Unable to register right now.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="row justify-content-center">
      <div className="col-12 col-xl-10">
        <div className="row g-4 align-items-stretch">
          <div className="col-lg-5">
            <div className="card border-0 shadow-sm h-100 bg-dark text-white">
              <div className="card-body p-4 p-lg-5">
                <p className="text-uppercase small fw-semibold mb-2 text-light-emphasis">Create your account</p>
                <h1 className="display-6 fw-semibold">Get started with language test booking.</h1>
                <p className="mt-3 mb-0 text-white-50">
                  Set up your account once, then browse sessions, reserve your place, and manage your bookings anytime.
                </p>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body p-4 p-lg-5">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
                  <div>
                    <p className="text-uppercase text-secondary small fw-semibold mb-1">Register</p>
                    <h1 className="h2 mb-0">Create your account</h1>
                  </div>
                  <Link className="btn btn-outline-secondary btn-sm" href="/login">
                    Back to login
                  </Link>
                </div>

                <form className="d-grid gap-3" onSubmit={handleSubmit}>
                  <div>
                    <label className="form-label" htmlFor="name">Name</label>
                    <input
                      className="form-control"
                      id="name"
                      name="name"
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
                    <label className="form-label" htmlFor="register-email">Email</label>
                    <input
                      className="form-control"
                      id="register-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    />
                    {fieldErrors.email?.map((error) => (
                      <div key={error} className="form-text text-danger">
                        {error}
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="form-label" htmlFor="register-password">Password</label>
                    <input
                      className="form-control"
                      id="register-password"
                      name="password"
                      type="password"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                    />
                    {fieldErrors.password?.map((error) => (
                      <div key={error} className="form-text text-danger">
                        {error}
                      </div>
                    ))}
                  </div>
                  <button className="btn btn-dark" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Creating account..." : "Register"}
                  </button>
                </form>

                {message ? (
                  <div className="alert alert-danger mt-4 mb-0" role="alert">
                    {message}
                  </div>
                ) : null}

                <hr className="my-4" />

                <div className="text-secondary">
                  <p className="fw-semibold mb-1">Already registered</p>
                  <p className="mb-0">Sign in to view sessions and manage your reservations.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
