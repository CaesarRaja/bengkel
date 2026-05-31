"use client";

import { useEffect, useState } from "react";

export function Toast({ message }: { message: string }) {
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setGone(true), 4500);
    return () => clearTimeout(timer);
  }, []);

  if (gone) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <style>{`
        @keyframes toast-in {
          from { opacity: 0; transform: translateX(calc(100% + 2rem)); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes toast-out {
          from { opacity: 1; transform: translateX(0); }
          to { opacity: 0; transform: translateX(calc(100% + 2rem)); }
        }
        .toast-animate { animation: toast-in 0.3s ease-out; }
        .toast-leave { animation: toast-out 0.3s ease-in forwards; }
      `}</style>
      <div className="toast-animate flex items-center gap-3 rounded-xl border border-green-200 dark:border-green-800 bg-white dark:bg-zinc-900 shadow-lg px-5 py-4 text-sm text-green-700 dark:text-green-300">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-green-500"><polyline points="20 6 9 17 4 12" /></svg>
        <span>{message}</span>
        <button type="button" onClick={() => setGone(true)} className="text-green-400 hover:text-green-600 font-medium ml-2 leading-none">&times;</button>
      </div>
    </div>
  );
}
