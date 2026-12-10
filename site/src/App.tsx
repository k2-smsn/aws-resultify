import { TIERS } from "@resultify-aws/shared";

export function App() {
  return (
    <main className="placeholder">
      <h1>Resultify</h1>
      <p>The elite international games of the day, each one in under 2 minutes.</p>
      <p className="tiers">{TIERS.join(" · ")}</p>
    </main>
  );
}
