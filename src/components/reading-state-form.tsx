"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useUpdateReadingState } from "@/hooks/use-book-mutations";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

const labels: Record<string, string> = {
  want_to_read: "Want to read",
  reading: "Reading",
  read: "Finished",
  paused: "Paused",
  dnf: "Did not finish",
};

function getTodayString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ReadingStateForm({
  userBookId,
  initialStatus,
  initialRating,
  initialStartedAt,
  initialFinishedAt,
  initialReview,
}: {
  userBookId: string;
  initialStatus: string;
  initialRating: number | null;
  initialStartedAt: string | null;
  initialFinishedAt: string | null;
  initialReview: string | null;
}) {
  const [status, setStatus] = useState(initialStatus);
  const [startedAt, setStartedAt] = useState(initialStartedAt ?? "");
  const [finishedAt, setFinishedAt] = useState(initialFinishedAt ?? "");

  const updateMutation = useUpdateReadingState();

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
    const today = getTodayString();
    if (newStatus === "read" && !finishedAt) {
      setFinishedAt(today);
    }
    if (newStatus === "reading" && !startedAt) {
      setStartedAt(today);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateMutation.mutate(
      { userBookId, formData },
      {
        onSuccess: () => {
          toast.success("Reading state saved!");
        },
        onError: (err) => {
          toast.error(err.message ?? "Failed to save reading state");
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <select
          id="status"
          name="status"
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        >
          {Object.entries(labels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="rating">Rating</Label>
        <select
          id="rating"
          name="rating"
          defaultValue={initialRating ?? ""}
          className="h-10 w-full rounded-md border bg-background px-3 text-sm"
        >
          <option value="">Not rated</option>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((val) => (
            <option key={val} value={val}>
              {val / 2} stars
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="startedAt">Started date</Label>
          <Input
            id="startedAt"
            name="startedAt"
            type="date"
            value={startedAt}
            onChange={(e) => setStartedAt(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="finishedAt">Finished date</Label>
          <Input
            id="finishedAt"
            name="finishedAt"
            type="date"
            value={finishedAt}
            onChange={(e) => setFinishedAt(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="review">Review</Label>
        <Textarea id="review" name="review" defaultValue={initialReview ?? ""} placeholder="What stayed with you?" />
      </div>

      <Button type="submit" className="w-full" disabled={updateMutation.isPending}>
        {updateMutation.isPending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" /> Saving…
          </>
        ) : (
          "Save changes"
        )}
      </Button>
    </form>
  );
}
