// The frame of every page: the site name, the page, and scroll positions that come back on Back.
import { Link, Outlet, ScrollRestoration } from "react-router";

export function Layout() {
  return (
    <>
      <header className="site-header">
        <Link to="/" className="brand">
          Resultify
        </Link>
        <span className="tagline">Elite chess games, each read in under 2 minutes</span>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
