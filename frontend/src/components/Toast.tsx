import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Kind = 'success' | 'error';
type Message = { id: number; text: string; kind: Kind };

const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const nextId = useRef(0);

  const close = useCallback((id: number) => setMessages((list) => list.filter((m) => m.id !== id)), []);
  const show = useCallback(
    (text: string, kind: Kind = 'success') => {
      const id = nextId.current++;
      setMessages((list) => [...list.slice(-2), { id, text, kind }]);
      setTimeout(() => close(id), kind === 'error' ? 8000 : 4500);
    },
    [close],
  );

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2">
        {messages.map(({ id, text, kind }) => (
          <div
            key={id}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-md px-4 py-3 text-white shadow-lg ${kind === 'error' ? 'bg-lost' : 'bg-ink'}`}
          >
            <p className="flex-1">{text}</p>
            <button type="button" onClick={() => close(id)} className="cursor-pointer font-semibold underline">
              Close
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
