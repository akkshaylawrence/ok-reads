import Image from "next/image";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export function BookCover({ bookId, title, hasCover, className, priority = false }: { bookId: string; title: string; hasCover: boolean; className?: string; priority?: boolean }) {
  return <div className={cn("relative aspect-[2/3] overflow-hidden rounded-md bg-[linear-gradient(145deg,oklch(.37_.08_146),oklch(.69_.07_100))] shadow-md", className)}>{hasCover ? <Image src={`/api/covers/${bookId}`} alt={`Cover of ${title}`} fill sizes="(max-width: 640px) 40vw, 180px" className="object-cover" priority={priority} unoptimized /> : <div className="flex h-full flex-col justify-between p-4 text-primary-foreground"><BookOpen className="size-5 opacity-75" /><span className="line-clamp-4 text-sm font-medium leading-tight">{title}</span><span className="font-mono text-[9px] uppercase tracking-[.2em] opacity-70">Ok Reads</span></div>}</div>;
}
