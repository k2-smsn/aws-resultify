import { Link } from "react-router";
import { usePageTitle } from "../content/use-page-title";

export function NotFoundPage() {
  usePageTitle("Not found");
  return (
    <div className="message">
      <h1>Not found</h1>
      <p>This page does not exist, or the game is not published yet.</p>
      <Link to="/">See the latest games</Link>
    </div>
  );
}
