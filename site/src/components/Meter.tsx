// The must-read meter: four bars and a word, coloured by tier. The word and the number of filled bars carry the
// meaning too, so colour is never the only signal.
import { TIERS, type Tier } from "@resultify-aws/shared";
import { TIER_WORDS } from "@resultify-aws/shared";

export function Meter({ tier }: { tier: Tier }) {
  const filled = TIERS.indexOf(tier) + 1;
  return (
    <span className={`meter tier-${tier}`} title={`${TIER_WORDS[tier]}: ${filled} of 4`}>
      <span className="meter-bars" aria-hidden="true">
        {TIERS.map((_, index) => (
          <span key={index} className={index < filled ? "bar bar-on" : "bar"} />
        ))}
      </span>
      <span className="meter-word">{TIER_WORDS[tier]}</span>
    </span>
  );
}
