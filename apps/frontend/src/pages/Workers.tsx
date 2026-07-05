import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { useAuth } from "@/providers/AuthProvider"
import { useSocket } from "@/providers/SocketProvider"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, Cpu, MemoryStick, Server } from "lucide-react"

export function Workers() {
  const [workers, setWorkers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const { activeProjectId } = useAuth()
  const { socket } = useSocket()

  const fetchWorkers = () => {
    if (!activeProjectId) return;
    setLoading(true)
    api.get(`/projects/${activeProjectId}/workers`).then((res: any) => {
      setWorkers(res.data || [])
    }).catch((err: any) => console.error(err)).finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchWorkers()
  }, [activeProjectId])

  // Listen for real-time heartbeats from the server
  useEffect(() => {
    if (!socket) return;
    const handleHeartbeat = (data: { workerId: string; cpuUsage: number; memUsage: number }) => {
      setWorkers(prev =>
        prev.map(w =>
          w.id === data.workerId
            ? { ...w, cpuUsage: data.cpuUsage, memUsage: data.memUsage }
            : w
        )
      )
    }
    socket.on('worker:heartbeat', handleHeartbeat)
    return () => { socket.off('worker:heartbeat', handleHeartbeat) }
  }, [socket])

  const activeWorkers = workers.filter(w => w.status === 'ACTIVE').length
  const avgCpu = workers.length > 0
    ? Math.round(workers.reduce((a, w) => a + (w.cpuUsage || 0), 0) / workers.length)
    : 0
  const avgMem = workers.length > 0
    ? Math.round(workers.reduce((a, w) => a + (w.memUsage || 0), 0) / workers.length)
    : 0

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Worker Monitoring</h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Live updates enabled
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Workers</CardTitle>
            <div className="p-2 bg-emerald-500/10 rounded-full">
              <Server className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{activeWorkers}</div>
            <p className="text-xs text-muted-foreground mt-1">{workers.length} total registered</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg CPU Usage</CardTitle>
            <div className="p-2 bg-primary/10 rounded-full">
              <Cpu className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{avgCpu}%</div>
            <p className="text-xs text-muted-foreground mt-1">Across all workers</p>
          </CardContent>
        </Card>
        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Memory</CardTitle>
            <div className="p-2 bg-amber-500/10 rounded-full">
              <Activity className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{avgMem} MB</div>
            <p className="text-xs text-muted-foreground mt-1">Process RSS memory</p>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border-none glass overflow-hidden">
        <Table>
          <TableHeader className="bg-black/20 border-b border-white/[0.05]">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="text-muted-foreground font-semibold">Worker ID</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Queue</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Hostname</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
              <TableHead className="text-muted-foreground font-semibold">CPU</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Memory</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Concurrency</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Jobs Done</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Loading workers...</TableCell>
              </TableRow>
            ) : workers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  No workers found. Create a queue to spawn workers.
                </TableCell>
              </TableRow>
            ) : workers.map((worker) => (
              <TableRow key={worker.id} className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors">
                <TableCell className="font-mono text-primary font-medium text-xs">{worker.id.slice(0, 12)}...</TableCell>
                <TableCell className="text-foreground">{worker.queue?.name || "Unknown"}</TableCell>
                <TableCell className="text-muted-foreground font-mono text-sm">{worker.hostname}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                    worker.status === 'ACTIVE'
                      ? 'bg-primary/10 text-primary border border-primary/20'
                      : worker.status === 'PAUSED'
                      ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                      : 'bg-muted text-muted-foreground border border-muted-foreground/20'
                  }`}>
                    {worker.status === 'ACTIVE' && <span className="w-1.5 h-1.5 rounded-full bg-primary mr-2 animate-pulse"></span>}
                    {worker.status}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-white/10 rounded-full h-1.5 w-16">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-500 ${
                          (worker.cpuUsage || 0) > 70 ? 'bg-destructive' :
                          (worker.cpuUsage || 0) > 40 ? 'bg-amber-500' : 'bg-primary'
                        }`}
                        style={{ width: `${worker.cpuUsage || 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-sm">{worker.cpuUsage != null ? `${worker.cpuUsage}%` : '—'}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{worker.memUsage != null ? `${worker.memUsage} MB` : '—'}</TableCell>
                <TableCell className="font-mono text-sm">{worker.concurrency}</TableCell>
                <TableCell className="font-mono text-sm text-emerald-400">{worker.jobsCompleted}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
