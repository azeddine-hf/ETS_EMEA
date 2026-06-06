"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { clearToken, hasToken } from "@/lib/auth";

interface NavLink {
  href: string;
  label: string;
}

export default function Navbar(): JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const syncAuth = () => setAuthenticated(hasToken());

    syncAuth();
    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);

    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, []);

  const links = useMemo<NavLink[]>(() => {
    if (authenticated) {
      return [
        { href: "/sessions", label: "Sessions" },
        { href: "/reservations", label: "Reservations" },
        { href: "/account", label: "Account" },
      ];
    }

    return [
      { href: "/login", label: "Login" },
      { href: "/register", label: "Register" },
    ];
  }, [authenticated]);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  return (
    <header className="navbar navbar-expand border-bottom bg-white sticky-top shadow-sm">
      <div className="container flex-column flex-lg-row align-items-start align-items-lg-center gap-3 py-2">
        <div className="d-flex flex-column">
          <span className="text-uppercase text-secondary small fw-semibold">ETS EMEA</span>
          <Link className="navbar-brand fw-semibold fs-4 m-0" href={authenticated ? "/sessions" : "/login"}>
            Language Test Booking
          </Link>
        </div>
        <nav aria-label="Main navigation" className="d-flex flex-wrap align-items-center gap-2 ms-lg-auto">
          {links.map((link) => {
            const active = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "btn btn-primary btn-sm" : "btn btn-outline-secondary btn-sm"}
              >
                {link.label}
              </Link>
            );
          })}
          {authenticated ? (
            <button className="btn btn-outline-danger btn-sm" type="button" onClick={handleLogout}>
              Logout
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
