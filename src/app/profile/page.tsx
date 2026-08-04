import { and, eq, gte, sql } from "drizzle-orm";
import { Award, Download, Target } from "lucide-react";
import { upsertGoal } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { db } from "@/db";
import { lists, readingGoals, userBooks } from "@/db/schema";
import { calculateAchievements, goalProgress } from "@/lib/reading";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Profile" }; export const dynamic = "force-dynamic";
const awardLabels: Record<string, string> = { "first-finish": "First finish", "ten-books": "Ten-book trail", critic: "Thoughtful critic", curator: "Shelf curator", "goal-getter": "Goal getter" };
export default async function ProfilePage() {
  const user = await requireUser(); const year = new Date().getFullYear(); const yearStart = `${year}-01-01`;
  const [[facts], [goal]] = await Promise.all([
    db.select({ completedBooks: sql<number>`count(*) filter (where ${userBooks.status} = 'read')::int`, reviewedBooks: sql<number>`count(*) filter (where ${userBooks.review} is not null)::int`, listsCreated: sql<number>`(select count(*)::int from ${lists} where ${lists.userId} = ${user.id})` }).from(userBooks).where(eq(userBooks.userId, user.id)),
    db.select().from(readingGoals).where(and(eq(readingGoals.userId, user.id), eq(readingGoals.year, year))).limit(1),
  ]);
  const [thisYear] = await db.select({ total: sql<number>`count(*)::int` }).from(userBooks).where(and(eq(userBooks.userId, user.id), eq(userBooks.status, "read"), gte(userBooks.finishedAt, yearStart)));
  const progress = goalProgress(thisYear.total, goal?.targetBooks ?? 12); const awards = calculateAchievements({ ...facts, goalAchieved: Boolean(goal && progress.achieved) });
  return <main><div className="flex items-center gap-4"><span className="grid size-14 place-items-center rounded-full bg-primary text-xl font-medium text-primary-foreground">{user.name.slice(0, 1).toUpperCase()}</span><div><h1 className="text-3xl font-medium tracking-[-0.04em]">{user.name}</h1><p className="text-sm text-muted-foreground">{user.email}</p></div></div><div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]"><div className="space-y-6"><Card><CardHeader><CardTitle className="flex items-center gap-2"><Target className="size-5 text-primary" /> {year} reading goal</CardTitle><CardDescription>{progress.completed} of {progress.target} books completed</CardDescription></CardHeader><CardContent><Progress value={progress.percentage} /><p className="mt-3 font-mono text-xs text-muted-foreground">{progress.percentage}% complete</p></CardContent></Card><Card><CardHeader><CardTitle className="flex items-center gap-2"><Award className="size-5 text-primary" /> Achievements</CardTitle><CardDescription>A few gentle milestones from your reading history.</CardDescription></CardHeader><CardContent>{awards.length ? <div className="grid gap-3 sm:grid-cols-2">{awards.map((award) => <div key={award} className="flex items-center gap-3 rounded-lg bg-accent/60 p-3"><span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"><Award className="size-4" /></span><span className="text-sm font-medium">{awardLabels[award]}</span></div>)}</div> : <p className="text-sm text-muted-foreground">Finish your first book to unlock an achievement.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="flex items-center gap-2"><Download className="size-5 text-primary" /> Export library data</CardTitle><CardDescription>Download a complete CSV export of your books, ratings, reviews, and reading history.</CardDescription></CardHeader><CardContent><Button asChild variant="outline"><a href="/api/export" download><Download className="size-4" /> Download CSV</a></Button></CardContent></Card></div><Card className="h-fit"><CardHeader><CardTitle>Set your goal</CardTitle><CardDescription>Choose how many books you’d like to finish this year.</CardDescription></CardHeader><CardContent><form action={upsertGoal} className="space-y-4"><input type="hidden" name="year" value={year} /><div className="space-y-2"><Label htmlFor="targetBooks">Books in {year}</Label><Input id="targetBooks" name="targetBooks" type="number" min="1" max="1000" defaultValue={goal?.targetBooks ?? 12} required /></div><Button type="submit" className="w-full">Save goal</Button></form></CardContent></Card></div></main>;
}
