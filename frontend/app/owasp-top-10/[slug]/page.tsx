import Link from "next/link";
import { notFound } from "next/navigation";
import OwaspCodeComparison from "../../../components/OwaspCodeComparison";
import OwaspFlowDiagram from "../../../components/OwaspFlowDiagram";
import { owaspLessons } from "../../../lib/owaspLessons";
import { getOwaspTopic, owaspTopics } from "../../../lib/owaspTop10";

type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() { return owaspTopics.map(t => ({ slug: t.slug })); }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const topic = getOwaspTopic(slug);
  return { title: topic ? `${topic.id} – ${topic.title} | Security Academy` : "OWASP-Lernseite" };
}

export default async function OwaspDetailPage({ params }: Props) {
  const { slug } = await params;
  const topic = getOwaspTopic(slug);
  const lesson = owaspLessons[slug];
  if (!topic || !lesson) notFound();
  const index = owaspTopics.findIndex(t => t.slug === slug);
  const prev = owaspTopics[index - 1];
  const next = owaspTopics[index + 1];

  return (
    <main className="min-h-screen bg-[#080e20] px-5 py-12 text-slate-100 sm:px-8">
      <article className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/owasp-top-10" className="text-sm font-medium text-cyan-300 hover:text-cyan-200">← Alle OWASP-Risiken</Link>
          <span className="font-mono text-xs text-slate-400">Lernmodul {index + 1} / 10</span>
        </div>
        <div className="mt-6 h-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Lernfortschritt" aria-valuemin={0} aria-valuemax={10} aria-valuenow={index + 1}>
          <div className="h-full rounded-full bg-cyan-400" style={{width: `${(index + 1) * 10}%`}} />
        </div>
        <header className="mt-10 border-b border-white/10 pb-8">
          <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1.5 font-mono text-sm text-cyan-300">{topic.id}</span>
          <h1 className="mt-5 text-3xl font-bold tracking-tight sm:text-5xl">{topic.title}</h1>
          <p className="mt-2 text-lg text-cyan-200">{topic.english}</p>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-300">{topic.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">{lesson.cwe.map(c => <a key={c} href={`https://cwe.mitre.org/data/definitions/${c.replace("CWE-", "")}.html`} target="_blank" rel="noopener noreferrer" className="rounded-md border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:text-cyan-300">{c} ↗</a>)}</div>
        </header>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
            <h2 className="text-lg font-semibold">Warum entsteht das Problem?</h2>
            <p className="mt-3 leading-7 text-slate-300">{lesson.rootCause}</p>
          </section>
          <section className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] p-6">
            <h2 className="text-lg font-semibold">Welche Folgen kann es haben?</h2>
            <p className="mt-3 leading-7 text-slate-300">{lesson.impact}</p>
          </section>
        </div>

        <section className="mt-8">
          <h2 className="mb-3 text-2xl font-bold">1. Praxisbeispiel</h2>
          <p className="mb-5 leading-7 text-slate-300">{topic.example}</p>
          <OwaspFlowDiagram lesson={lesson} />
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">2. Codebeispiel: Fehler und Lösung</h2>
          <p className="mb-5 mt-3 text-slate-300">Wechsle zwischen unsicherem und sicherem Beispiel. Die gezeigten Daten sind ausschließlich Lehrbeispiele.</p>
          <OwaspCodeComparison lesson={lesson} />
        </section>

        <section className="mt-10 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.04] p-6">
          <h2 className="text-xl font-bold">3. So schützt du deine Anwendung</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5 text-slate-300">{topic.protection.map(item => <li key={item} className="leading-7">{item}</li>)}</ul>
        </section>

        <section className="mt-6 rounded-2xl border border-cyan-400/20 bg-cyan-400/[0.04] p-6">
          <h2 className="text-xl font-bold">4. Was erkennt unsere Code Analysis Platform?</h2>
          <p className="mt-3 leading-7 text-slate-300">{topic.coverage}</p>
          <p className="mt-3 text-sm text-slate-400">{lesson.semgrepNote}</p>
          {topic.ruleExamples.length > 0 ? <div className="mt-4 flex flex-wrap gap-2">{topic.ruleExamples.map(r => <span key={r} className="rounded-lg border border-white/10 bg-slate-950 px-3 py-2 font-mono text-xs text-cyan-200">{r}</span>)}</div> : <p className="mt-4 text-sm text-amber-200">Für diese Kategorie ist noch keine spezifische Regelabdeckung belegt.</p>}
          <p className="mt-4 text-xs leading-6 text-slate-400">Wichtig: Keine Findings bedeutet nicht automatisch, dass das Repository sicher ist. Regelabdeckung hängt von Sprache, aktivierten Regeln und der konkreten Implementierung ab.</p>
        </section>

        <section className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-6">
          <h2 className="text-xl font-bold">5. Kontrollfrage für dein Wissen</h2>
          <p className="mt-3 text-slate-300">{lesson.exercise}</p>
          <details className="mt-4 rounded-xl border border-white/10 bg-slate-950/60 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-cyan-300">Hinweis zur Antwort anzeigen</summary>
            <p className="mt-3 text-sm leading-6 text-slate-300">Vergleiche das unsichere mit dem sicheren Codebeispiel und identifiziere die fehlende Sicherheitskontrolle. Eine Begründung ist wichtiger als bloßes Auswendiglernen.</p>
          </details>
        </section>

        <section className="mt-9 rounded-xl border border-white/10 p-5">
          <h2 className="font-semibold">Offizielle Quellen und weitere Informationen</h2>
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <a href={topic.owaspUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline underline-offset-4">OWASP Top 10:2025 ↗</a>
            <a href="https://cheatsheetseries.owasp.org/" target="_blank" rel="noopener noreferrer" className="text-cyan-300 underline underline-offset-4">OWASP Cheat Sheet Series ↗</a>
          </div>
        </section>

        <nav aria-label="Weitere Lernmodule" className="mt-10 flex flex-wrap items-center justify-between gap-4">
          {prev ? <Link href={`/owasp-top-10/${prev.slug}`} className="rounded-xl border border-white/15 px-4 py-3 text-sm hover:bg-white/10">← {prev.id}</Link> : <span />}
          <Link href="/owasp-top-10" className="text-sm text-slate-300 hover:text-cyan-300">Alle 10 Kategorien</Link>
          {next ? <Link href={`/owasp-top-10/${next.slug}`} className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-300 hover:bg-cyan-400/20">{next.id} →</Link> : <span />}
        </nav>
      </article>
    </main>
  );
}
