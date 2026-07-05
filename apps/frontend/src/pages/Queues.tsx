import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Play, Pause, Plus, ListTree } from "lucide-react"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/providers/AuthProvider"
import { Link } from "react-router-dom"

export function Queues() {
  const [queues, setQueues] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  
  // Form state
  const [name, setName] = useState("")
  const [priority, setPriority] = useState("10")
  const [concurrency, setConcurrency] = useState("5")
  const [retryPolicy, setRetryPolicy] = useState("exponential")
  const [maxAttempts, setMaxAttempts] = useState("3")

  const { toast } = useToast()
  const { activeProjectId, activeOrgId } = useAuth()

  const fetchQueues = async () => {
    if (!activeProjectId || !activeOrgId) return;
    try {
      setLoading(true)
      const res = await api.get(`/organizations/${activeOrgId}/projects/${activeProjectId}/queues`)
      setQueues(res.data || [])
    } catch (err: any) {
      toast({ title: "Error", description: "Failed to load queues", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQueues()
  }, [activeProjectId])

  const handleCreateQueue = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeProjectId || !activeOrgId) return;
    setIsCreating(true)
    try {
      await api.post(`/organizations/${activeOrgId}/projects/${activeProjectId}/queues`, { 
        name, 
        priority: parseInt(priority), 
        concurrency: parseInt(concurrency), 
        retryPolicy, 
        maxAttempts: parseInt(maxAttempts) 
      })
      toast({ title: "Success", description: "Queue created successfully" })
      setName("")
      setIsDialogOpen(false)
      fetchQueues()
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create queue", variant: "destructive" })
    } finally {
      setIsCreating(false)
    }
  }

  const togglePause = async (queueId: string, currentStatus: string) => {
    if (!activeOrgId) return;
    try {
      if (currentStatus === 'paused') {
        await api.post(`/organizations/${activeOrgId}/projects/${activeProjectId}/queues/${queueId}/resume`)
        toast({ title: "Queue Resumed", description: "Queue has been resumed" })
      } else {
        await api.post(`/organizations/${activeOrgId}/projects/${activeProjectId}/queues/${queueId}/pause`)
        toast({ title: "Queue Paused", description: "Queue has been paused" })
      }
      fetchQueues()
    } catch (err: any) {
      toast({ title: "Error", description: "Failed to change queue status", variant: "destructive" })
    }
  }

  if (!activeProjectId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-4">
        <h2 className="text-2xl font-semibold">No Project Selected</h2>
        <p className="text-muted-foreground">Please select a project to view and manage queues.</p>
        <Button asChild><Link to="/projects">Go to Projects</Link></Button>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Queues</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Queue
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] glass-card border-none">
            <form onSubmit={handleCreateQueue}>
              <DialogHeader>
                <DialogTitle>Create Queue</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Create a new BullMQ queue for job processing.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="col-span-3 bg-black/20 border-white/10" placeholder="emails" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="priority" className="text-right">Priority</Label>
                  <Input id="priority" type="number" value={priority} onChange={(e) => setPriority(e.target.value)} className="col-span-3 bg-black/20 border-white/10" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="concurrency" className="text-right">Concurrency</Label>
                  <Input id="concurrency" type="number" value={concurrency} onChange={(e) => setConcurrency(e.target.value)} className="col-span-3 bg-black/20 border-white/10" required />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="retryPolicy" className="text-right">Retry Policy</Label>
                  <div className="col-span-3">
                    <Select value={retryPolicy} onValueChange={setRetryPolicy}>
                      <SelectTrigger className="bg-black/20 border-white/10">
                        <SelectValue placeholder="Select policy" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="exponential">Exponential Backoff</SelectItem>
                        <SelectItem value="fixed">Fixed Interval</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="maxAttempts" className="text-right">Max Attempts</Label>
                  <Input id="maxAttempts" type="number" value={maxAttempts} onChange={(e) => setMaxAttempts(e.target.value)} className="col-span-3 bg-black/20 border-white/10" required />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-3 text-center py-8 text-muted-foreground">Loading queues...</div>
        ) : queues.length === 0 ? (
          <div className="col-span-3 text-center py-8 text-muted-foreground">No queues found. Create one to get started.</div>
        ) : queues.map((queue) => (
          <div key={queue.id} className="rounded-xl border-none glass p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="p-2 bg-primary/20 rounded-lg">
                  <ListTree className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold">{queue.name}</h3>
              </div>
              <span className={`px-2 py-1 text-xs rounded-full ${queue.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                {queue.status}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <span className="text-muted-foreground">Waiting</span>
                <p className="text-2xl font-bold">{queue.jobsWaiting || 0}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">Active</span>
                <p className="text-2xl font-bold">{queue.jobsActive || 0}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">Completed</span>
                <p className="text-2xl font-bold text-green-400">{queue.jobsCompleted || 0}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground">Failed</span>
                <p className="text-2xl font-bold text-red-400">{queue.jobsFailed || 0}</p>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="flex-1 bg-white/[0.05] border-white/[0.1] hover:bg-white/[0.1]"
                onClick={() => togglePause(queue.id, queue.status)}
              >
                {queue.status === 'paused' ? (
                  <><Play className="mr-2 h-4 w-4" /> Resume</>
                ) : (
                  <><Pause className="mr-2 h-4 w-4" /> Pause</>
                )}
              </Button>
              <Button variant="outline" size="sm" className="flex-1 bg-white/[0.05] border-white/[0.1] hover:bg-white/[0.1]">
                Settings
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
