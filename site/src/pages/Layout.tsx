// The frame of every page: the site name, the page, and scroll positions that come back on Back.
import { Outlet, ScrollRestoration } from "react-router";
import { SiteHeader } from "../components/SiteHeader";

export function Layout() {
  return (
    <>
      <SiteHeader />
      <main className="page">
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}
