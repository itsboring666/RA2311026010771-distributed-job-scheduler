import { BrowserRouter, Routes, Route } from "react-router-dom"
import { ThemeProvider } from "@/components/theme-provider"
import { SocketProvider } from "@/providers/SocketProvider"
import { AuthProvider } from "@/providers/AuthProvider"
import { Toaster } from "@/components/ui/toaster"
import { AppLayout } from "@/components/layout/AppLayout"
import { AuthLayout } from "@/components/layout/AuthLayout"
import { Login } from "@/pages/auth/Login"
import { Register } from "@/pages/auth/Register"
import { Dashboard } from "@/pages/Dashboard"
import { Organizations } from "@/pages/Organizations"
import { Projects } from "@/pages/Projects"
import { Queues } from "@/pages/Queues"
import { Jobs } from "@/pages/Jobs"
import { Workers } from "@/pages/Workers"
import { DLQ } from "@/pages/DLQ"
import { Analytics } from "@/pages/Analytics"
import { Logs } from "@/pages/Logs"
import { Settings } from "@/pages/Settings"

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
            {/* Auth Routes */}
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            {/* App Routes */}
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/organizations" element={<Organizations />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/queues" element={<Queues />} />
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/workers" element={<Workers />} />
              <Route path="/dlq" element={<DLQ />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/logs" element={<Logs />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
          </BrowserRouter>
          <Toaster />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
