"use client";

import { type FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { ApiError, api } from "@/lib/api";
import { getToken, setToken } from "@/lib/auth";

export default function LoginPage(): JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (getToken()) {
      router.replace("/reservations");
    }
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage(null);
    setFieldErrors({});

    try {
      const response = await api.login({ email, password });
      setToken(response.token);
      router.push("/reservations");
    } catch (error) {
      if (error instanceof ApiError) {
        setMessage(error.message);
        setFieldErrors(error.errors);
      } else {
        setMessage("Unable to sign in right now.");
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
            <div className="card border-0 shadow-sm h-100 bg-primary text-white">
              <div className="card-body p-4 p-lg-5">
                <p className="text-uppercase small fw-semibold mb-2">Welcome back</p>
                <h1 className="display-6 fw-semibold">Sign in to manage your bookings.</h1>
                <p className="mt-3 mb-4 text-white-50">
                  Review upcoming sessions, reserve a seat, and keep track of your reservations in one place.
                </p>
                <ul className="mb-0 ps-3">
                  <li className="mb-2">Sign in with your email and password.</li>
                  <li>Continue directly to your reservations.</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body p-4 p-lg-5">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
                  <div>
                    <p className="text-uppercase text-secondary small fw-semibold mb-1">Login</p>
                    <h1 className="h2 mb-0">Sign in</h1>
                  </div>
                  <Link className="btn btn-outline-secondary btn-sm" href="/register">
                    Create account
                  </Link>
                </div>

                <form className="d-grid gap-3" onSubmit={handleSubmit}>
                  <div>
                    <label className="form-label" htmlFor="email">Email</label>
                    <input
                      className="form-control"
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                    {fieldErrors.email?.map((error) => (
                      <div key={error} className="form-text text-danger">
                        {error}
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="form-label" htmlFor="password">Password</label>
                    <input
                      className="form-control"
                      id="password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                    {fieldErrors.password?.map((error) => (
                      <div key={error} className="form-text text-danger">
                        {error}
                      </div>
                    ))}
                  </div>

                  <button className="btn btn-primary" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Signing in..." : "Log in"}
                  </button>
                </form>

                {message ? (
                  <div className="alert alert-danger mt-4 mb-0" role="alert">
                    {message}
                  </div>
                ) : null}

                <hr className="my-4" />

                <div className="text-secondary">
                  <p className="fw-semibold mb-1">New here</p>
                  <p className="mb-0">
                    Create an account with your name, email address, and password to start booking sessions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
