// The optional Lichess token lives in SSM Parameter Store as a SecureString. The parameter holds `none` until a
// token is set, and the planner then calls Lichess without one. The token goes to `LICHESS_TOKEN`, where the Lichess
// client reads it.
import { GetParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { config } from "../config";

const NO_TOKEN = "none";

export async function loadLichessToken(parameterName: string | undefined): Promise<void> {
  if (!parameterName) return;
  const token = await readParameter(parameterName);
  if (token && token !== NO_TOKEN) process.env["LICHESS_TOKEN"] = token;
}

async function readParameter(name: string): Promise<string | undefined> {
  const client = new SSMClient({ region: config.region });
  const response = await client.send(new GetParameterCommand({ Name: name, WithDecryption: true }));
  return response.Parameter?.Value?.trim();
}
