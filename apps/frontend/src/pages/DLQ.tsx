import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useAuth } from "@/providers/AuthProvider"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function DLQ() {
  const [dlqJobs, setDlqJobs] = useState<any[]>([])
  const { activeProjectId } = useAuth()

  useEffect(() => {
    if (activeProjectId) {
      api.get(`/projects/${activeProjectId}/dlq`).then((res: any) => {
        setDlqJobs(res.data || [])
      }).catch((err: any) => console.error(err))
    }
  }, [activeProjectId])

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary text-destructive">Dead Letter Queue</h2>
      </div>
      <div className="rounded-xl border-none glass overflow-hidden p-8 text-center text-muted-foreground">
        {dlqJobs.length === 0 ? (
          "No jobs in the Dead Letter Queue."
        ) : (
          <Table>
            <TableHeader className="bg-black/20 border-b border-white/[0.05]">
              <TableRow className="border-none hover:bg-transparent">
                <TableHead className="text-muted-foreground font-semibold">Job ID</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Type</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Queue</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Reason</TableHead>
                <TableHead className="text-muted-foreground font-semibold">Failed At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dlqJobs.map((job) => (
                <TableRow key={job.id} className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors text-left">
                  <TableCell className="font-mono text-primary font-medium">{job.job?.id || job.jobId}</TableCell>
                  <TableCell className="text-foreground">{job.job?.type || "Unknown"}</TableCell>
                  <TableCell className="text-foreground">{job.job?.queue?.name || "Unknown"}</TableCell>
                  <TableCell className="text-destructive font-semibold max-w-[200px] truncate" title={job.reason}>{job.reason}</TableCell>
                  <TableCell className="font-mono">{new Date(job.failedAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
