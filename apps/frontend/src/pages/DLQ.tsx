export function DLQ() {
  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary text-destructive">Dead Letter Queue</h2>
      </div>
      <div className="rounded-xl border-none glass overflow-hidden p-8 text-center text-muted-foreground">
        No jobs in the Dead Letter Queue.
      </div>
    </div>
  )
}
