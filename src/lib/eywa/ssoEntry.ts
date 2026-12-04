import { LOGIN_LANDING } from "@/lib/loginLanding";

export const EYWA_STUDIO_ENTRY = "studio";
export const EYWA_STUDIO_PATH = "/studio#studio";
export type EywaSsoEntry = typeof EYWA_STUDIO_ENTRY;

export function readEywaSsoEntry(value: unknown): EywaSsoEntry | undefined {
  return value === EYWA_STUDIO_ENTRY ? value : undefined;
}

export function eywaSsoLanding(entry: EywaSsoEntry | undefined) {
  return entry === EYWA_STUDIO_ENTRY ? EYWA_STUDIO_PATH : LOGIN_LANDING;
}
