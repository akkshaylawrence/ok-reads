import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

type AuthPayload = {
  email: string;
  password?: string;
  name?: string;
  invitationToken?: string;
  isSignUp?: boolean;
};

export function useSignIn() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password }: AuthPayload) => {
      const res = await fetch("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null) as { message?: string } | null;
        throw new Error(body?.message ?? "Failed to sign in");
      }
      return res.json().catch(() => ({ success: true }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      router.push("/library");
      router.refresh();
    },
  });
}

export function useSignUp() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password, name, invitationToken }: AuthPayload) => {
      const res = await fetch("/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(invitationToken ? { "x-okreads-invitation": invitationToken } : {}),
        },
        body: JSON.stringify({ email, password, name }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null) as { message?: string } | null;
        throw new Error(body?.message ?? "Failed to sign up");
      }
      return res.json().catch(() => ({ success: true }));
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      router.push("/library");
      router.refresh();
    },
  });
}

export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!res.ok) throw new Error("Failed to sign out");
      return res;
    },
    onSuccess: () => {
      queryClient.clear();
      router.push("/");
      router.refresh();
    },
  });
}
