import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Play } from "lucide-react"
import { useEffect, useState } from "react"
import { useSocket } from "@/providers/SocketProvider"
import { api } from "@/lib/api"
import { useAuth } from "@/providers/AuthProvider"
import { useToast } from "@/hooks/use-toast"
import { Link } from "react-router-dom"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

export function Jobs() {
  const [jobs, setJobs] = useState<any[]>([])
  const [queues, setQueues] = useState<any[]>([])
  const [selectedQueueId, setSelectedQueueId] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const { socket } = useSocket()
  const { activeProjectId, activeOrgId } = useAuth()
  const { toast } = useToast()
  const [selectedJob, setSelectedJob] = useState<any | null>(null)

  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newJobType, setNewJobType] = useState("")
  const [newJobData, setNewJobData] = useState("{}")
  const [newJobDependencies, setNewJobDependencies] = useState("")
  const [newJobLockKey, setNewJobLockKey] = useState("")
  const [isEnqueuing, setIsEnqueuing] = useState(false)

  // Fetch queues when project changes
  useEffect(() => {
    if (!activeProjectId || !activeOrgId) return;
    api.get(`/organizations/${activeOrgId}/projects/${activeProjectId}/queues`).then(res => {
      const qs = res.data || []
      setQueues(qs)
      if (qs.length > 0 && !selectedQueueId) {
        setSelectedQueueId(qs[0].id)
      }
    }).catch(err => {
      console.error(err)
    })
  }, [activeProjectId])

  const fetchJobs = async () => {
    if (!activeProjectId || !selectedQueueId) return;
    try {
      setLoading(true)
      const res = await api.get(`/projects/${activeProjectId}/queues/${selectedQueueId}/jobs`)
      setJobs(res.data || [])
    } catch (err: any) {
      toast({ title: "Error", description: "Failed to load jobs", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  // Fetch jobs when queue changes
  useEffect(() => {
    fetchJobs()
  }, [selectedQueueId, activeProjectId])

  // Handle socket updates
  useEffect(() => {
    if (!socket || !selectedQueueId) return

    const updateJobStatus = (id: string, status: string) => {
      setJobs(prev => prev.map(j => j.id === id ? { ...j, status } : j))
    }

    socket.on('job:active', (data) => {
      if (data.queueId === selectedQueueId) updateJobStatus(data.jobId, 'ACTIVE')
    })
    socket.on('job:completed', (data) => {
      if (data.queueId === selectedQueueId) updateJobStatus(data.jobId, 'COMPLETED')
    })
    socket.on('job:failed', (data) => {
      if (data.queueId === selectedQueueId) updateJobStatus(data.jobId, 'FAILED')
    })

    return () => {
      socket.off('job:active')
      socket.off('job:completed')
      socket.off('job:failed')
    }
  }, [socket, selectedQueueId])

  const handleEnqueue = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeProjectId || !selectedQueueId) return;
    setIsEnqueuing(true)
    try {
      let dataObj: any = {};
      try {
        dataObj = JSON.parse(newJobData)
      } catch (e) {
        throw new Error("Invalid JSON data")
      }
      
      if (newJobLockKey) {
        dataObj.lockKey = newJobLockKey;
      }

      let deps: any[] | undefined = undefined;
      if (newJobDependencies) {
        try {
          deps = JSON.parse(newJobDependencies)
        } catch (e) {
          throw new Error("Invalid Dependencies JSON array")
        }
      }

      await api.post(`/projects/${activeProjectId}/queues/${selectedQueueId}/jobs`, {
        type: newJobType,
        data: dataObj,
        dependencies: deps
      })
      toast({ title: "Success", description: "Job enqueued successfully" })
      setNewJobType("")
      setNewJobData("{}")
      setNewJobDependencies("")
      setNewJobLockKey("")
      setIsDialogOpen(false)
      fetchJobs()
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to enqueue job", variant: "destructive" })
    } finally {
      setIsEnqueuing(false)
    }
  }

  if (!activeProjectId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-4">
        <h2 className="text-2xl font-semibold">No Project Selected</h2>
        <p className="text-muted-foreground">Please select a project to view and manage jobs.</p>
        <Button asChild><Link to="/projects">Go to Projects</Link></Button>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Jobs Explorer</h2>
        <div className="flex items-center space-x-4">
          <Select value={selectedQueueId} onValueChange={setSelectedQueueId}>
            <SelectTrigger className="w-[200px] bg-black/20 border-white/10">
              <SelectValue placeholder="Select a queue" />
            </SelectTrigger>
            <SelectContent>
              {queues.map(q => (
                <SelectItem key={q.id} value={q.id}>{q.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25" disabled={!selectedQueueId}>
                <Play className="mr-2 h-4 w-4" /> Enqueue Job
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] glass-card border-none">
              <form onSubmit={handleEnqueue}>
                <DialogHeader>
                  <DialogTitle>Enqueue Job</DialogTitle>
                  <DialogDescription className="text-muted-foreground">
                    Manually trigger a job on the selected queue.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="type" className="text-right">Type</Label>
                    <Input id="type" value={newJobType} onChange={(e) => setNewJobType(e.target.value)} className="col-span-3 bg-black/20 border-white/10" placeholder="sendEmail" required />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="data" className="text-right">Data (JSON)</Label>
                    <Input id="data" value={newJobData} onChange={(e) => setNewJobData(e.target.value)} className="col-span-3 bg-black/20 border-white/10" placeholder='{"userId": 123}' required />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="dependencies" className="text-right">Dependencies</Label>
                    <Input id="dependencies" value={newJobDependencies} onChange={(e) => setNewJobDependencies(e.target.value)} className="col-span-3 bg-black/20 border-white/10" placeholder='[{"type":"child"}]' />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="lockKey" className="text-right">Lock Key</Label>
                    <Input id="lockKey" value={newJobLockKey} onChange={(e) => setNewJobLockKey(e.target.value)} className="col-span-3 bg-black/20 border-white/10" placeholder='Optional distributed lock key' />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={isEnqueuing}>
                    {isEnqueuing ? "Enqueueing..." : "Enqueue"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Job Details Dialog */}
          <Dialog open={!!selectedJob} onOpenChange={(open) => !open && setSelectedJob(null)}>
            <DialogContent className="sm:max-w-[600px] glass-card border-none">
              <DialogHeader>
                <DialogTitle>Job Details</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  ID: <span className="font-mono text-primary">{selectedJob?.id}</span>
                </DialogDescription>
              </DialogHeader>
              {selectedJob && (
                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Type</Label>
                    <div className="col-span-3 text-sm font-medium">{selectedJob.type}</div>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Status</Label>
                    <div className="col-span-3 text-sm font-medium">{selectedJob.status}</div>
                  </div>
                  <div className="grid grid-cols-4 items-start gap-4">
                    <Label className="text-right mt-2">Payload</Label>
                    <pre className="col-span-3 bg-black/40 p-3 rounded-lg text-xs font-mono text-muted-foreground overflow-x-auto">
                      {JSON.stringify(selectedJob.data, null, 2)}
                    </pre>
                  </div>
                  {selectedJob.result && (
                    <div className="grid grid-cols-4 items-start gap-4">
                      <Label className="text-right mt-2">Result</Label>
                      <pre className="col-span-3 bg-emerald-500/10 p-3 rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto">
                        {JSON.stringify(selectedJob.result, null, 2)}
                      </pre>
                    </div>
                  )}
                  {selectedJob.error && (
                    <div className="grid grid-cols-4 items-start gap-4">
                      <Label className="text-right mt-2">Error</Label>
                      <pre className="col-span-3 bg-destructive/10 p-3 rounded-lg text-xs font-mono text-destructive overflow-x-auto">
                        {selectedJob.error}
                      </pre>
                    </div>
                  )}
                  {selectedJob.aiFailureSummary && (
                    <div className="grid grid-cols-4 items-start gap-4">
                      <Label className="text-right mt-2">AI Summary</Label>
                      <div className="col-span-3 bg-amber-500/10 p-3 rounded-lg text-xs font-mono text-amber-400 overflow-x-auto whitespace-pre-wrap">
                        {selectedJob.aiFailureSummary}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="flex items-center space-x-2">
        <Input placeholder="Filter jobs by type or ID..." className="max-w-sm bg-black/20 border-white/10 focus-visible:ring-primary" />
      </div>
      <div className="rounded-xl border-none glass overflow-hidden">
        <Table>
          <TableHeader className="bg-black/20 border-b border-white/[0.05]">
            <TableRow className="border-none hover:bg-transparent">
              <TableHead className="text-muted-foreground font-semibold">Job Type</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Status</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Duration</TableHead>
              <TableHead className="text-muted-foreground font-semibold">Retries</TableHead>
              <TableHead className="text-right text-muted-foreground font-semibold">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
              </TableRow>
            ) : jobs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No jobs found in this queue.</TableCell>
              </TableRow>
            ) : jobs.map((job) => (
              <TableRow key={job.id} className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors">
                <TableCell className="font-medium text-foreground">
                  {job.type}
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">{job.id}</div>
                </TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
                    job.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                    job.status === 'FAILED' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 
                    job.status === 'ACTIVE' ? 'bg-primary/10 text-primary border border-primary/20' :
                    'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                  }`}>
                    {job.status === 'ACTIVE' && <span className="w-1.5 h-1.5 rounded-full bg-primary mr-2 animate-pulse"></span>}
                    {job.status}
                  </span>
                  {job.aiFailureSummary && (
                    <div className="mt-2 text-xs text-amber-300 bg-amber-400/10 p-2 rounded border border-amber-400/20 max-w-sm">
                      <strong>AI Summary:</strong> {job.aiFailureSummary}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-muted-foreground">{job.processedAt ? 'Processed' : '-'}</span>
                </TableCell>
                <TableCell>
                  {job.attemptsMade > 0 ? (
                    <span className="text-amber-500 font-medium">{job.attemptsMade}</span>
                  ) : (
                    <span className="text-muted-foreground">0</span>
                  )}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button variant="ghost" size="sm" className="hover:bg-primary/20 hover:text-primary" onClick={() => setSelectedJob(job)}>View Details</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
