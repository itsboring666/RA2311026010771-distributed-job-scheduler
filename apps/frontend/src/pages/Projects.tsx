import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
import { Plus } from "lucide-react"
import { useState, useEffect } from "react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/providers/AuthProvider"
import { Link } from "react-router-dom"

export function Projects() {
  const [projects, setProjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newProjectName, setNewProjectName] = useState("")
  const [newProjectDesc, setNewProjectDesc] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const { toast } = useToast()
  const { activeOrgId, activeProjectId, setActiveProjectId } = useAuth()

  const fetchProjects = async () => {
    if (!activeOrgId) return;
    try {
      setLoading(true)
      const res = await api.get(`/organizations/${activeOrgId}/projects`)
      setProjects(res.data || [])
    } catch (err: any) {
      toast({ title: "Error", description: "Failed to load projects", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProjects()
  }, [activeOrgId])

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrgId) return;
    setIsCreating(true)
    try {
      await api.post(`/organizations/${activeOrgId}/projects`, { name: newProjectName, description: newProjectDesc })
      toast({ title: "Success", description: "Project created successfully" })
      setNewProjectName("")
      setNewProjectDesc("")
      setIsDialogOpen(false)
      fetchProjects()
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create project", variant: "destructive" })
    } finally {
      setIsCreating(false)
    }
  }

  if (!activeOrgId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-4">
        <h2 className="text-2xl font-semibold">No Organization Selected</h2>
        <p className="text-muted-foreground">Please select an organization to view and manage projects.</p>
        <Button asChild><Link to="/organizations">Go to Organizations</Link></Button>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Projects</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] glass-card border-none">
            <form onSubmit={handleCreateProject}>
              <DialogHeader>
                <DialogTitle>Create Project</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Create a new project to group your queues.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="col-span-3 bg-black/20 border-white/10"
                    placeholder="Billing Service"
                    required
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="desc" className="text-right">
                    Description
                  </Label>
                  <Input
                    id="desc"
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    className="col-span-3 bg-black/20 border-white/10"
                    placeholder="Handles payments"
                  />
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
      <div className="rounded-xl border-none glass overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Active Queues</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
              </TableRow>
            ) : projects.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No projects found. Create one to get started.</TableCell>
              </TableRow>
            ) : projects.map((proj: any) => (
              <TableRow key={proj.id}>
                <TableCell className="font-medium">{proj.name} {activeProjectId === proj.id && "(Active)"}</TableCell>
                <TableCell className="text-muted-foreground truncate max-w-[200px]">{proj.description}</TableCell>
                <TableCell>{proj._count?.queues || 0}</TableCell>
                <TableCell className="text-right">
                  <Button variant={activeProjectId === proj.id ? "secondary" : "ghost"} size="sm" onClick={() => setActiveProjectId(proj.id)}>
                    {activeProjectId === proj.id ? "Selected" : "Select"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
