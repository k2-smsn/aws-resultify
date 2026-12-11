// The planner Lambda, run every hour by EventBridge Scheduler or by hand.
import { plannerDeps } from "../aws/aws-deps";
import { loadLichessToken } from "../aws/lichess-token";
import { runPlanner, type PlannerReport } from "../planner/run-planner";

export async function handler(): Promise<PlannerReport> {
  await loadLichessToken(process.env["LICHESS_TOKEN_PARAMETER"]);
  const report = await runPlanner(plannerDeps(), Date.now());
  console.log(JSON.stringify(report));
  return report;
}
