import { Card, CardContent } from "@/components/ui/card"
import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useAuth } from "@/providers/AuthProvider"

export function Logs() {
  const [logs, setLogs] = useState<any[]>([])
  const { activeProjectId } = useAuth()

  useEffect(() => {
    if (activeProjectId) {
      api.get(`/projects/${activeProjectId}/logs`).then((res: any) => {
        setLogs(res.data || [])
      }).catch((err: any) => console.error(err))
    }
  }, [activeProjectId])
  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Execution Logs</h2>
      </div>
      <Card className="bg-black text-green-400 font-mono text-sm">
        <CardContent className="p-4 h-[600px] overflow-y-auto">
          {logs.map((log, i) => {
            const workerId = log.execution?.workerId || 'System';
            const timestamp = new Date(log.timestamp).toLocaleString();
            let color = "text-green-400";
            if (log.level === 'error') color = "text-red-400";
            if (log.level === 'warn') color = "text-yellow-400";

            return (
              <div key={log.id || i} className={`mb-1 ${color}`}>
                [{timestamp}] [{workerId}] {log.message}
              </div>
            )
          })}
          {logs.length === 0 && <div className="text-muted-foreground">No execution logs found.</div>}
        </CardContent>
      </Card>
    </div>
  )
}
