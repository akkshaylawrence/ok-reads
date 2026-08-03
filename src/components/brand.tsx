import Link from "next/link";
import { BookOpen } from "lucide-react";

export function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2.5 font-medium tracking-[-0.02em]"><span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><BookOpen className="size-4" aria-hidden="true" /></span><span>Ok Reads</span></Link>;
}
