import type { Lesson } from "../lib/owaspLessons";

export default function OwaspFlowDiagram({ lesson }: { lesson: Lesson }) {
  return (
    <figure className="rounded-2xl border border-white/10 bg-slate-950/70 p-5 sm:p-6">
      <figcaption className="mb-5 text-sm font-semibold text-white">
        So entsteht das Sicherheitsproblem – vereinfachtes Ablaufdiagramm
      </figcaption>
      <div className="grid gap-2 md:grid-cols-4 md:gap-3">
        {lesson.attackFlow.map((step, index) => (
          <div key={`${step}-${index}`} className="relative flex items-center gap-2 md:block">
            <div className={`min-w-0 flex-1 rounded-xl border p-4 md:min-h-[128px] ${index === 3 ? "border-rose-400/40 bg-rose-400/10" : "border-cyan-400/20 bg-cyan-400/[0.06]"}`}>
              <div className="font-mono text-xs text-cyan-300">{String(index + 1).padStart(2, "0")}</div>
              <div className="mt-2 text-sm font-semibold text-white">{step}</div>
              <div className="mt-2 text-xs leading-5 text-slate-400">{lesson.flowLabels[index]}</div>
            </div>
            {index < 3 && <span aria-hidden="true" className="shrink-0 text-lg text-cyan-300 md:absolute md:-right-3 md:top-1/2 md:z-10 md:-translate-y-1/2 md:rotate-0">→</span>}
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">Didaktisch vereinfachtes Diagramm – keine vollständige technische Angriffssimulation.</p>
    </figure>
  );
}
