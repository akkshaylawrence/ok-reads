import Link from "next/link";
import { Brand } from "./brand";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

export function AuthShell({ title, description, children, footer }: { title: string; description: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return <main className="paper-grid grid min-h-screen place-items-center px-5 py-12"><div className="w-full max-w-md"><div className="mb-8 text-center"><Brand /></div><Card><CardHeader><CardTitle className="text-2xl">{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent>{children}</CardContent></Card>{footer && <p className="mt-5 text-center text-sm text-muted-foreground">{footer}</p>}<p className="mt-8 text-center text-xs text-muted-foreground"><Link href="/" className="hover:text-foreground">← Back to Ok Reads</Link></p></div></main>;
}
