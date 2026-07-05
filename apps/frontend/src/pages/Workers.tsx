import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const workers = [
  { id: "wk_1", queue: "invoice-processing", status: "Idle", cpu: "12%", memory: "1.2GB" },
  { id: "wk_2", queue: "email-delivery", status: "Processing", cpu: "84%", memory: "2.1GB" },
]

export function Workers() {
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
                <TableCell className="text-foreground">{worker.queue}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                    worker.status === 'Idle' 
                      ? 'bg-muted text-muted-foreground border border-muted-foreground/20' 
                      : 'bg-primary/10 text-primary border border-primary/20'
                  }`}>
                    {worker.status === 'Processing' && <span className="w-1.5 h-1.5 rounded-full bg-primary mr-2 animate-pulse"></span>}
                    {worker.status}
                  </span>
                </TableCell>
                <TableCell className="font-mono">{worker.cpu}</TableCell>
                <TableCell className="font-mono">{worker.memory}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
