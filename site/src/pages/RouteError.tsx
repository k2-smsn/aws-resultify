// Shown when a page cannot load. A missing game or event reads as not found, anything else offers a reload.
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { NotFoundPage } from "./NotFoundPage";

export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  return (
    <div className="message">
      <h1>Something went wrong</h1>
      <p>The page could not load. Check the connection and try again.</p>
      <button type="button" className="chip" onClick={() => window.location.reload()}>
        Reload
      </button>{" "}
      <Link to="/">Home</Link>
    </div>
  );
}
