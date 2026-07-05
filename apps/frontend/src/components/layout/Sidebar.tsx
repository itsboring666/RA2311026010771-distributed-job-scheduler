import { NavLink } from "react-router-dom"
import { 
  LayoutDashboard, 
  Building2, 
  FolderKanban, 
  ListTree, 
  Activity, 
  Server, 
  Skull, 
  Settings, 
  PieChart, 
  ScrollText 
} from "lucide-react"
import { cn } from "@/lib/utils"

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Organizations", href: "/organizations", icon: Building2 },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Queues", href: "/queues", icon: ListTree },
  { name: "Jobs", href: "/jobs", icon: Activity },
  { name: "Workers", href: "/workers", icon: Server },
  { name: "Dead Letter Queue", href: "/dlq", icon: Skull },
  { name: "Analytics", href: "/analytics", icon: PieChart },
  { name: "Execution Logs", href: "/logs", icon: ScrollText },
  { name: "Settings", href: "/settings", icon: Settings },
]

export function Sidebar({ className }: { className?: string }) {
  return (
    <div className={cn("pb-12 h-full flex flex-col bg-transparent", className)}>
      <div className="space-y-4 py-4">
        <div className="px-3 py-2">
          <h2 className="mb-6 px-4 text-xl font-bold tracking-tight text-glow text-primary flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-primary" />
            </div>
            Job Scheduler
          </h2>
          <div className="space-y-1">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                    isActive
                      ? "text-primary-foreground shadow-md"
                      : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <div className="absolute inset-0 bg-gradient-to-r from-primary to-primary/80 opacity-90" />
                    )}
                    <item.icon className={cn("h-4 w-4 relative z-10", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary transition-colors")} />
                    <span className="relative z-10">{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
