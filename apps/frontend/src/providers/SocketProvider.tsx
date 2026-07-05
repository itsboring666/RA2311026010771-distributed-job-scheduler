import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/providers/AuthProvider';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const SocketProvider = ({ children }: { children: ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { toast } = useToast();
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;

    // Assuming backend runs on 4000 locally
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';
    
    const socketInstance = io(backendUrl, {
      auth: { token },
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      setIsConnected(true);
      console.log('Connected to WebSocket server');
    });

    socketInstance.on('disconnect', () => {
      setIsConnected(false);
      console.log('Disconnected from WebSocket server');
    });

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });
    
    // Global notifications for job status
    socketInstance.on('job:failed', (data) => {
      toast({
        title: "Job Failed",
        description: `Job ID ${data.jobId} in queue ${data.queueId} failed. ${data.error ? 'Reason: ' + data.error : ''}`,
        variant: "destructive",
      });
    });

    socketInstance.on('job:completed', (data) => {
      toast({
        title: "Job Completed",
        description: `Job ID ${data.jobId} completed successfully.`,
      });
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [toast, token]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
