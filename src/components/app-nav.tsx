"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Plus } from "lucide-react";
import { useSignOut } from "@/hooks/use-auth-mutations";
import { Brand } from "./brand";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

export function AppNav({ name, isAdmin }: { name: string; isAdmin: boolean }) {
  const pathname = usePathname();
  const signOutMutation = useSignOut();
  const links = [
    { href: "/library", label: "Library" },
    { href: "/lists", label: "Lists" },
    { href: "/profile", label: "Profile" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : [])
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6">
        <Brand />
        <nav className="ms-10 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Button key={link.href} asChild variant="ghost" size="sm" className={cn(pathname === link.href && "bg-accent text-accent-foreground")}>
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:block">{name}</span>
          <Button asChild size="sm">
            <Link href="/library/new"><Plus className="size-4" /> Add book</Link>
          </Button>
          <Button variant="ghost" size="icon" onClick={() => signOutMutation.mutate()} disabled={signOutMutation.isPending} aria-label="Sign out">
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
      <nav className="flex overflow-x-auto border-t px-3 py-1 md:hidden">
        {links.map((link) => (
          <Button key={link.href} asChild variant="ghost" size="sm" className={cn("shrink-0", pathname === link.href && "bg-accent text-accent-foreground")}>
            <Link href={link.href}>{link.label}</Link>
          </Button>
        ))}
      </nav>
    </header>
  );
}
