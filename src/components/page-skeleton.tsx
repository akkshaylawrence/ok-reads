export function PageSkeleton() {
  return (
    <main aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="h-3 w-32 rounded bg-muted" />
      <div className="mt-3 h-9 w-56 rounded bg-muted" />
      <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted" />
      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[2/3] rounded-md bg-muted" />)}
      </div>
    </main>
  );
}
