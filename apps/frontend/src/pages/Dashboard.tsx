import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, CheckCircle, Users, Timer } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useSocket } from "@/providers/SocketProvider"
import { useAuth } from "@/providers/AuthProvider"
import { useEffect, useState } from "react"
import { api } from "@/lib/api"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

export function Dashboard() {
  const { socket } = useSocket()
  const { activeProjectId } = useAuth()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const fetchStats = () => {
    if (!activeProjectId) { setLoading(false); return; }
    setLoading(true)
    api.get(`/projects/${activeProjectId}/statistics`)
      .then((res: any) => setStats(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchStats()
  }, [activeProjectId])

  // Refresh stats when jobs complete or fail via socket
  useEffect(() => {
    if (!socket) return
    const refresh = () => fetchStats()
    socket.on('job:completed', refresh)
    socket.on('job:failed', refresh)
    return () => {
      socket.off('job:completed', refresh)
      socket.off('job:failed', refresh)
    }
  }, [socket, activeProjectId])

  if (!activeProjectId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center space-y-4">
        <h2 className="text-2xl font-semibold">Welcome to Job Scheduler</h2>
        <p className="text-muted-foreground">Select a project to see your live dashboard.</p>
        <Button asChild><Link to="/projects">Go to Projects</Link></Button>
      </div>
    )
  }

  const chartData = stats?.chartData || []
  const recentFailures = stats?.recentFailures || []

  const timeAgo = (date: string) => {
    const diff = Date.now() - new Date(date).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'just now'
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    return `${Math.floor(hrs / 24)}d ago`
  }

  return (
    <div className="flex-1 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight text-glow text-primary">Dashboard</h2>
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          <span className="text-sm font-medium text-muted-foreground">Live Updates</span>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Jobs</CardTitle>
            <div className="p-2 bg-primary/10 rounded-full">
              <Activity className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{loading ? '—' : (stats?.totalJobs ?? 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {loading ? '' : `${stats?.completedJobs ?? 0} completed · ${stats?.failedJobs ?? 0} failed`}
            </p>
          </CardContent>
        </Card>

        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
            <div className="p-2 bg-emerald-500/10 rounded-full">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-500">
              {loading ? '—' : `${stats?.successRate ?? 100}%`}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Based on all executions</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Workers</CardTitle>
            <div className="p-2 bg-blue-500/10 rounded-full">
              <Users className="h-4 w-4 text-blue-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{loading ? '—' : (stats?.activeWorkers ?? 0)}</div>
            <p className="text-xs text-muted-foreground mt-1">Processing jobs right now</p>
          </CardContent>
        </Card>

        <Card className="glass-card border-none">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Execution Time</CardTitle>
            <div className="p-2 bg-amber-500/10 rounded-full">
              <Timer className="h-4 w-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {loading ? '—' : stats?.avgDurationMs != null ? `${stats.avgDurationMs}ms` : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Last 100 executions</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 glass-card border-none">
          <CardHeader>
            <CardTitle className="text-lg">Job Executions — Last 7 Days</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} dx={-10} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'rgba(9, 9, 11, 0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="hsl(var(--primary))"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorTotal)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3 glass-card border-none">
          <CardHeader>
            <CardTitle className="text-lg">Recent Failures</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentFailures.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  ✅ No recent failures — all good!
                </div>
              ) : recentFailures.map((job: any) => (
                <div key={job.id} className="flex items-center group p-3 rounded-lg hover:bg-white/[0.03] transition-colors">
                  <div className="h-9 w-9 rounded-full bg-destructive/10 flex items-center justify-center mr-4 group-hover:bg-destructive/20 transition-colors flex-shrink-0">
                    <span className="text-destructive font-bold text-xs">ERR</span>
                  </div>
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <p className="text-sm font-medium leading-none text-foreground/90 truncate">{job.type}</p>
                    <p className="text-xs text-muted-foreground truncate">{job.error || 'Unknown error'}</p>
                    <p className="text-xs text-muted-foreground">Queue: {job.queue?.name || 'Unknown'}</p>
                  </div>
                  <div className="text-xs font-medium text-muted-foreground ml-2 flex-shrink-0">
                    {timeAgo(job.updatedAt)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
