// The masthead on top of every page: the date and the events covered, the name that leads Home, a line that says what
// the site is, and the two views of the Home page between two rules.
import { Link, useLocation } from "react-router";
import { localDay, longDate } from "../content/format";

export function SiteHeader() {
  const view = useHomeView();
  const today = new Date();
  return (
    <header className="masthead">
      <div className="masthead-inner">
        <p className="masthead-line">
          <time dateTime={localDay(today)}>{longDate(today)}</time>
          <span className="masthead-motto">
            World Championship · Candidates · World Cup · Tata Steel Masters · Grand Chess Tour
          </span>
        </p>
        <Link to="/" className="wordmark" aria-label="Resultify, the latest games">
          <BrandMark />
          <span>Resultify</span>
        </Link>
        <p className="masthead-about">
          The top games of elite international chess, checked by the Stockfish engine and told in plain words by AI.
          Each one reads in under 2 minutes.
        </p>
        <nav className="site-nav" aria-label="Games">
          <Link to="/" className="nav-link" aria-current={view === "latest" ? "page" : undefined}>
            Latest
          </Link>
          <Link to="/?must=1" className="nav-link" aria-current={view === "must" ? "page" : undefined}>
            Must read
          </Link>
        </nav>
      </div>
    </header>
  );
}

type HomeView = "latest" | "must" | undefined;

// Which view of Home is open. Undefined on a game or event page, so no link shows as current there.
function useHomeView(): HomeView {
  const { pathname, search } = useLocation();
  if (pathname !== "/") return undefined;
  return new URLSearchParams(search).get("must") === "1" ? "must" : "latest";
}

// Four squares of a board, the dark ones in the accent colour.
function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 2 2" aria-hidden="true" focusable="false">
      <rect className="mark-light" x="0" y="0" width="2" height="2" />
      <rect className="mark-dark" x="1" y="0" width="1" height="1" />
      <rect className="mark-dark" x="0" y="1" width="1" height="1" />
    </svg>
  );
}
