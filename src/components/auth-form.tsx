"use client";

import { useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { useSignIn, useSignUp } from "@/hooks/use-auth-mutations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthForm({ mode, invitationToken, email: initialEmail }: { mode: "login" | "setup" | "invite"; invitationToken?: string; email?: string }) {
  const [error, setError] = useState("");
  const isSignUp = mode !== "login";

  const signInMutation = useSignIn();
  const signUpMutation = useSignUp();

  const isPending = signInMutation.isPending || signUpMutation.isPending;

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    const name = isSignUp ? String(data.get("name")) : undefined;

    if (isSignUp) {
      signUpMutation.mutate(
        { email, password, name, invitationToken },
        { onError: (err) => setError(err.message ?? "Something went wrong. Please try again.") }
      );
    } else {
      signInMutation.mutate(
        { email, password },
        { onError: (err) => setError(err.message ?? "Something went wrong. Please try again.") }
      );
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {isSignUp && (
        <div className="space-y-2">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" autoComplete="name" required placeholder="Ada Lovelace" />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required defaultValue={initialEmail} readOnly={mode === "invite"} placeholder="you@example.com" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" minLength={10} maxLength={128} autoComplete={isSignUp ? "new-password" : "current-password"} required />
        <p className="text-xs text-muted-foreground">{isSignUp ? "Use at least 10 characters." : "Enter the password for your local account."}</p>
      </div>
      {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</div>}
      <Button className="w-full" size="lg" disabled={isPending}>
        {isPending ? <LoaderCircle className="size-4 animate-spin" /> : <>{mode === "login" ? "Sign in" : mode === "setup" ? "Create administrator" : "Accept invitation"}<ArrowRight className="size-4" /></>}
      </Button>
    </form>
  );
}
