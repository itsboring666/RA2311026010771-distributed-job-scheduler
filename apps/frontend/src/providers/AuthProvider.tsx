import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { api } from '@/lib/api';

interface User {
  id: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  activeOrgId: string | null;
  setActiveOrgId: (id: string) => void;
  activeProjectId: string | null;
  setActiveProjectId: (id: string) => void;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('codity_token'));
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(localStorage.getItem('codity_active_org'));
  const [activeProjectId, setActiveProjectIdState] = useState<string | null>(localStorage.getItem('codity_active_project'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api.get('/auth/me')
        .then((res) => {
          setUser(res.data.user || res.data);
          
          // Fetch orgs to set a default if none selected
          if (!activeOrgId) {
            api.get('/organizations').then(orgRes => {
              if (orgRes.data && orgRes.data.length > 0) {
                const firstOrgId = orgRes.data[0].id;
                setActiveOrg(firstOrgId);
                // Also auto-select first project in that org
                if (!activeProjectId) {
                  api.get(`/organizations/${firstOrgId}/projects`).then(projRes => {
                    if (projRes.data && projRes.data.length > 0) {
                      setActiveProject(projRes.data[0].id);
                    }
                  });
                }
              }
            });
          } else if (!activeProjectId) {
            // Org is known but no project — fetch and auto-select first
            api.get(`/organizations/${activeOrgId}/projects`).then(projRes => {
              if (projRes.data && projRes.data.length > 0) {
                setActiveProject(projRes.data[0].id);
              }
            });
          }
        })
        .catch(() => {
          logout();
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const setActiveOrg = (id: string) => {
    localStorage.setItem('codity_active_org', id);
    setActiveOrgIdState(id);
    // Clear active project when org changes
    localStorage.removeItem('codity_active_project');
    setActiveProjectIdState(null);
  }

  const setActiveProject = (id: string) => {
    localStorage.setItem('codity_active_project', id);
    setActiveProjectIdState(id);
  }

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('codity_token', newToken);
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('codity_token');
    localStorage.removeItem('codity_active_org');
    localStorage.removeItem('codity_active_project');
    setToken(null);
    setUser(null);
    setActiveOrgIdState(null);
    setActiveProjectIdState(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, activeOrgId, setActiveOrgId: setActiveOrg, activeProjectId, setActiveProjectId: setActiveProject, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
