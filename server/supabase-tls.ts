import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const certificatePaths = [
  resolve(process.cwd(), "server/certs/supabase-root-ca.crt"),
  resolve(process.cwd(), "dist/certs/supabase-root-ca.crt"),
];

const certificatePath = certificatePaths.find(existsSync);

if (!certificatePath) {
  throw new Error("Supabase root CA certificate is missing.");
}

export const supabaseTlsOptions = {
  ca: readFileSync(certificatePath, "utf8"),
  rejectUnauthorized: true,
};
