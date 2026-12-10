import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { readSessions, writeSessions } from '@/lib/chatSessions';

const ChatContext = createContext();

export function ChatProvider({ children }) {
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [hydrated, setHydrated] = useState(false);

  // Load persisted sessions instantly on mount
  useEffect(() => {
    setSessions(readSessions());
    setHydrated(true);
  }, []);

  const commit = useCallback((updater) => {
    setSessions((prev) => {
      const next = updater(prev);
      writeSessions(next);
      return next;
    });
  }, []);

  const createSession = useCallback((title, messages) => {
    const id = `session_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const session = { id, title, messages: messages || [], updatedAt: Date.now() };
    commit((prev) => [session, ...prev]);
    return id;
  }, [commit]);

  const setSessionMessages = useCallback((id, messages) => {
    commit((prev) =>
      prev.map((s) => (s.id === id ? { ...s, messages, updatedAt: Date.now() } : s))
    );
  }, [commit]);

  const renameSession = useCallback((id, title) => {
    commit((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
  }, [commit]);

  const deleteSession = useCallback((id) => {
    commit((prev) => prev.filter((s) => s.id !== id));
    setActiveSessionId((current) => (current === id ? null : current));
  }, [commit]);

  return (
    <ChatContext.Provider
      value={{
        sessions,
        hydrated,
        activeSessionId,
        setActiveSessionId,
        createSession,
        setSessionMessages,
        renameSession,
        deleteSession,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  return useContext(ChatContext);
}