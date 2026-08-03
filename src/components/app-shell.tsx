import { AppNav } from "./app-nav";
import { requireUser } from "@/lib/session";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <><AppNav name={user.name} isAdmin={user.role === "admin"} /><div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">{children}</div></>;
}
