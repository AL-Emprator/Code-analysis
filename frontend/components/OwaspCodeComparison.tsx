"use client";

import { useState } from "react";
import type { Lesson } from "../lib/owaspLessons";

export default function OwaspCodeComparison({ lesson }: { lesson: Lesson }) {
  const [selected, setSelected] = useState<"unsafe" | "safe">("unsafe");
  const [copied, setCopied] = useState(false);
  const code = selected === "unsafe" ? lesson.unsafeCode : lesson.safeCode;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Codevergleich">
          <button type="button" aria-pressed={selected === "unsafe"} onClick={() => {setSelected("unsafe");setCopied(false);}} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${selected === "unsafe" ? "bg-rose-400/15 text-rose-200 ring-1 ring-rose-400/40" : "text-slate-400 hover:bg-white/10"}`}>
            Unsicherer Code
          </button>
          <button type="button" aria-pressed={selected === "safe"} onClick={() => {setSelected("safe");setCopied(false);}} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${selected === "safe" ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/40" : "text-slate-400 hover:bg-white/10"}`}>
            Sichere Variante
          </button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">{lesson.language}</span>
          <button type="button" onClick={() => void copyCode()} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-slate-200 hover:bg-white/10">{copied ? "Kopiert ✓" : "Code kopieren"}</button>
        </div>
      </div>
      <div className="overflow-x-auto p-4 sm:p-6">
        <pre className="min-w-max text-xs leading-7 text-slate-200 sm:text-sm"><code>{code.split("\n").map((line, index) => <span key={index} className="block"><span aria-hidden="true" className="mr-5 inline-block w-6 select-none text-right text-slate-600">{index + 1}</span>{line || " "}</span>)}</code></pre>
      </div>
      <p className="border-t border-white/10 bg-white/[0.025] p-4 text-sm leading-6 text-slate-300">{lesson.codeExplanation}</p>
      <p className="px-4 pb-4 text-xs text-slate-500">Lehrbeispiel: Der Ausschnitt ist vereinfacht und ersetzt keine vollständige sichere Implementierung.</p>
    </div>
  );
}
