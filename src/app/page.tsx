import Link from "next/link";
import { ArrowRight, BookMarked, Search, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  { icon: Search, title: "Find it once", copy: "Look up an ISBN, keep the metadata and cover locally, and make corrections whenever you like." },
  { icon: BookMarked, title: "Remember the journey", copy: "Track status, progress, dates, ratings, notes, personal lists, and yearly reading goals." },
  { icon: ShieldCheck, title: "Private by design", copy: "Separate libraries, invitation-only accounts, self-hosted storage, and no social pressure." },
];

export default function Home() {
  return <main className="paper-grid min-h-screen overflow-x-clip">
    <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 lg:px-8"><Brand /><nav className="flex items-center gap-2"><Button asChild variant="ghost" className="hidden sm:inline-flex"><Link href="/login">Sign in</Link></Button><Button asChild><Link href="/library"><span className="sm:hidden">Library</span><span className="hidden sm:inline">Open library</span><ArrowRight className="size-4" /></Link></Button></nav></header>
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 lg:grid-cols-[1.1fr_.9fr] lg:px-8 lg:pb-28 lg:pt-24">
      <div><div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground"><Sparkles className="size-3.5 text-primary" /> Your books. Your pace. Your server.</div><h1 className="max-w-3xl text-5xl font-medium tracking-[-0.055em] sm:text-6xl lg:text-7xl">A quieter place for a lifetime of reading.</h1><p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">Ok Reads is a polished, self-hosted reading journal for small private groups—thoughtful enough for every book, calm enough to use every day.</p><div className="mt-8 flex flex-wrap gap-3"><Button asChild size="lg"><Link href="/setup">Set up your library <ArrowRight className="size-4" /></Link></Button><Button asChild size="lg" variant="outline"><Link href="/login">I already have an account</Link></Button></div></div>
      <div className="relative mx-auto w-full max-w-md"><div className="absolute -inset-8 -z-10 rounded-full bg-primary/10 blur-3xl" /><Card className="rotate-1 overflow-hidden"><div className="grid grid-cols-[116px_1fr] gap-5 p-5"><div className="aspect-[2/3] rounded-md bg-[linear-gradient(145deg,#264b36,#76916b)] p-4 text-sm font-medium leading-tight text-white shadow-lg">THE<br/>SECRET<br/>GARDEN<div className="mt-20 text-[9px] font-normal uppercase tracking-widest">Frances Hodgson Burnett</div></div><div className="py-2"><span className="font-mono text-[11px] uppercase tracking-widest text-primary">Currently reading</span><h2 className="mt-3 text-2xl font-medium tracking-tight">The Secret Garden</h2><p className="mt-1 text-sm text-muted-foreground">Frances Hodgson Burnett</p><div className="mt-8 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full w-[68%] rounded-full bg-primary" /></div><div className="mt-2 flex justify-between font-mono text-[11px] text-muted-foreground"><span>191 of 280 pages</span><span>68%</span></div><p className="mt-7 border-s-2 border-primary/40 ps-3 text-sm italic leading-6 text-muted-foreground">“A lovely reminder that attention changes what we see.”</p></div></div></Card></div>
    </section>
    <section className="border-y bg-card/65"><div className="mx-auto grid max-w-6xl gap-px px-5 py-16 md:grid-cols-3 lg:px-8">{features.map(({ icon: Icon, title, copy }) => <Card key={title} className="border-0 bg-transparent shadow-none"><CardContent className="p-6"><span className="mb-5 grid size-10 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" /></span><h2 className="text-lg font-medium tracking-tight">{title}</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p></CardContent></Card>)}</div></section>
    <footer className="mx-auto flex max-w-6xl items-center justify-between px-5 py-8 text-xs text-muted-foreground lg:px-8"><span>Ok Reads · self-hosted and private</span><span className="font-mono">v0.1</span></footer>
  </main>;
}
