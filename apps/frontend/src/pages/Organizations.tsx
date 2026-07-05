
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

export function Organizations() {
  const [orgs, setOrgs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newOrgName, setNewOrgName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const { toast } = useToast()
  const { activeOrgId, setActiveOrgId } = useAuth()

  const fetchOrganizations = async () => {
    try {
      const res = await api.get('/organizations')
      setOrgs(res.data || [])
    } catch (err: any) {
      toast({ title: "Error", description: "Failed to load organizations", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrganizations()
  }, [])

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)
    try {
      await api.post('/organizations', { name: newOrgName })
      toast({ title: "Success", description: "Organization created successfully" })
      setNewOrgName("")
      setIsDialogOpen(false)
      fetchOrganizations()
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to create organization", variant: "destructive" })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="flex-1 space-y-4">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Organizations</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Organization
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] glass-card border-none">
            <form onSubmit={handleCreateOrg}>
              <DialogHeader>
                <DialogTitle>Create Organization</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Create a new organization to manage your projects and queues.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    className="col-span-3 bg-black/20 border-white/10"
                    placeholder="Acme Corp"
                    required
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
              <TableHead>Role</TableHead>
              <TableHead>Members</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">Loading...</TableCell>
              </TableRow>
            ) : orgs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No organizations found. Create one to get started.</TableCell>
              </TableRow>
            ) : orgs.map((org: any) => (
              <TableRow key={org.id}>
                <TableCell className="font-medium">{org.name} {activeOrgId === org.id && "(Active)"}</TableCell>
                <TableCell>{org.myRole || org.role}</TableCell>
                <TableCell>{org._count?.members || 1}</TableCell>
                <TableCell className="text-right">
                  <Button variant={activeOrgId === org.id ? "secondary" : "ghost"} size="sm" onClick={() => setActiveOrgId(org.id)}>
                    {activeOrgId === org.id ? "Selected" : "Select"}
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
