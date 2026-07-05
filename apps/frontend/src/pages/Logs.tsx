import { Card, CardContent } from "@/components/ui/card"

const logs = [
  "[2026-07-05 10:15:22] [Worker-1] Starting job processing: job_123",
  "[2026-07-05 10:15:23] [Worker-1] Successfully fetched data from external API",
  "[2026-07-05 10:15:24] [Worker-1] Job completed. Duration: 1.2s",
  "[2026-07-05 10:16:01] [Worker-2] Starting job processing: job_124",
  "[2026-07-05 10:16:02] [Worker-2] Error: Connection timeout while reaching database.",
  "[2026-07-05 10:16:02] [Worker-2] Job failed. Moved to DLQ.",
]

export function Logs() {
  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Execution Logs</h2>
      </div>
      <Card className="bg-black text-green-400 font-mono text-sm">
        <CardContent className="p-4 h-[600px] overflow-y-auto">
          {logs.map((log, i) => (
            <div key={i} className="mb-1">{log}</div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
