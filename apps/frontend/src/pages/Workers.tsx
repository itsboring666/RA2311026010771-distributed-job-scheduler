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

export function Workers() {
  const [workers, setWorkers] = useState<any[]>([])
  const { activeProjectId } = useAuth()

  useEffect(() => {
    if (activeProjectId) {
      api.get(`/projects/${activeProjectId}/workers`).then((res: any) => {
        setWorkers(res.data || [])
      }).catch((err: any) => console.error(err))
    }
  }, [activeProjectId])

  // Simulate real-time monitoring of CPU and Memory for active workers
  useEffect(() => {
    const interval = setInterval(() => {
      setWorkers(prevWorkers => 
        prevWorkers.map(worker => {
          if (worker.status !== 'ACTIVE') return worker;
          
          // Random walk for CPU and Memory
          const cpuDelta = (Math.random() - 0.5) * 10;
          let newCpu = Math.max(1, Math.min(100, (worker.cpuUsage || 10) + cpuDelta));
          
          const memDelta = (Math.random() - 0.5) * 50;
          let newMem = Math.max(100, Math.min(4096, (worker.memUsage || 512) + memDelta));

          return {
            ...worker,
            cpuUsage: Math.round(newCpu),
            memUsage: Math.round(newMem)
          };
        })
      );
    }, 2500);
    return () => clearInterval(interval);
  }, []);
  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary text-glow text-primary">Worker Monitoring</h2>
      </div>
      <div className="rounded-xl border-none glass overflow-hidden">
        <Table>
          <TableHeader className="bg-black/20 border-b border-white/[0.05]">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="text-muted-foreground font-semibold">Worker ID</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Queue</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
              <TableHead className="text-muted-foreground font-semibold">CPU</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Memory</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {workers.map((worker) => (
              <TableRow key={worker.id} className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors">
                <TableCell className="font-mono text-primary font-medium">{worker.id}</TableCell>
                <TableCell className="text-foreground">{worker.queue?.name || "Unknown"}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                    worker.status === 'IDLE' || worker.status === 'OFFLINE'
                      ? 'bg-muted text-muted-foreground border border-muted-foreground/20' 
                      : 'bg-primary/10 text-primary border border-primary/20'
                  }`}>
                    {worker.status === 'ACTIVE' && <span className="w-1.5 h-1.5 rounded-full bg-primary mr-2 animate-pulse"></span>}
                    {worker.status}
                  </span>
                </TableCell>
                <TableCell className="font-mono">{worker.cpuUsage || '0'}%</TableCell>
                <TableCell className="font-mono">{worker.memUsage || '0'}MB</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
