import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth(); 
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    // 1. Get Token from storage (or from user object if you store it there)
    const storedToken = localStorage.getItem('token');

    // 2. If no user or no token, do not connect. 
    // This prevents "guest" connections that lack identity.
    if (!user || !storedToken) {
      return; 
    }

    // 3. Define URL (Uses Vite environment variable)
    const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    // 4. Initialize Socket
    // We pass the token in 'auth' so middleware can verify it immediately.
    const newSocket = io(socketUrl, {
      auth: { token: storedToken }, 
      transports: ['polling', 'websocket'], // Try polling first, upgrade to websocket (better for some firewalls)
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    // Debugging: Listen for connection events
    newSocket.on('connect', () => {
      console.log(`Socket connected: ${newSocket.id}`);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    setSocket(newSocket);

    // 5. Cleanup
    // When the user logs out (user.id changes) or app unmounts, disconnect.
    return () => {
      if (newSocket) {
        console.log('Disconnecting socket...');
        newSocket.disconnect();
      }
    };
    
    // CRITICAL OPTIMIZATION:
    // We depend on 'user.id' instead of the entire 'user' object.
    // If we used [user], the socket would reconnect every time you won points!
  }, [user?.id]); 

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

// Hook for easy usage in other components
export const useSocket = () => {
  return useContext(SocketContext);
};