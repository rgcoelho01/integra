"use client";

import { useState } from "react";
import { Users, Copy, Check, Circle } from "lucide-react";

export interface OnlinePresenceUser {
  userId: string;
  name: string;
  discipline: string;
  editingSection: string | null;
}

export function PresenceBar({
  inviteCode,
  onlineUsers,
}: {
  inviteCode: string;
  onlineUsers: OnlinePresenceUser[];
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback silencioso
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
          <Users className="h-4 w-4 text-teal-700" />
          Coautores online ({onlineUsers.length}):
        </span>
        {onlineUsers.map((u) => (
          <span
            key={u.userId}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-900"
          >
            <Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" />
            <span className="font-medium">{u.name}</span>
            {u.discipline && (
              <span className="text-emerald-700">({u.discipline})</span>
            )}
            {u.editingSection && (
              <span className="rounded bg-emerald-100 px-1.5 py-0.2 text-[10px] font-semibold text-emerald-800">
                editando
              </span>
            )}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-slate-700 transition hover:bg-slate-100"
        title="Copiar código de convite para outros professores"
      >
        Convite: <strong>{inviteCode}</strong>
        {copied ? (
          <Check className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <Copy className="h-3.5 w-3.5 text-slate-400" />
        )}
      </button>
    </div>
  );
}
