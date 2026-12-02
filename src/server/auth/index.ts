// Server-only entry. Client/edge code should import from "@/lib/auth-routes".
export { handlers, signIn, signOut } from "./auth";
export { getCurrentUser, requireUser, type SessionUser } from "./session";
export * from "@/lib/auth-routes";
