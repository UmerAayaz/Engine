import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session } from './session';
interface SessionContextValue {
    session: Session | null;
    setSession: (session: Session) => void;
    logout: () => void;
}
const SessionContext = createContext<SessionContextValue | null>(null);
export function SessionProvider({ children }: {
    children: ReactNode;
}) {
    const [session, setSession] = useState<Session | null>(null);
    function logout() {
        setSession(null);
    }
    return <SessionContext.Provider value={{ session, setSession, logout }}>
        {children}
    </SessionContext.Provider>;
}
export function useSession() {
    const context = useContext(SessionContext);
    if (!context)
        throw new Error('SessionProvider is missing.');
    return context;
}
