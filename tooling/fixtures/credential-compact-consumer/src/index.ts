import { pureCircuits } from "@midnightntwrk/credential-compact";

export const evidence = {
  hasCredentialCircuits: typeof pureCircuits === "object",
};
