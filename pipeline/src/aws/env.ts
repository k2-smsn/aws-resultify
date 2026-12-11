// Reads the settings a Lambda gets from its environment, which Terraform sets.
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`The environment variable ${name} is not set.`);
  return value;
}
