"use client";

import { useMemo, useState } from "react";

type Research = {
  id: string;
  title: string;
  area: string;
  status: string;
  statusText: string;
  venue?: string;
  role?: string;
  authors?: string;
  doi?: string;
  idea?: string;
  results?: string[];
  caveats?: string;
  repos?: string[];
  tags?: string[];
  nextStep?: string;
};
type Repo = { repo: string; vis: string; updated: string; state: string; summary: string };
type Category = { name: string; repos: Repo[] };
type Competition = { name: string; result: string; detail: string; repo: string };
type Chore = { level: string; text: string };
type Catalog = {
  generated: string;
  note: string;
  research: Research[];
  competitions: Competition[];
  categories: Category[];
  housekeeping: Chore[];
};

const STATUS: Record<string, { label: string; cls: string; rank: number }> = {
  published: { label: "Published", cls: "bg-emerald-600 text-white", rank: 0 },
  accepted: { label: "Accepted", cls: "bg-emerald-500/15 text-emerald-600", rank: 1 },
  revision: { label: "Revision due", cls: "bg-rose-600 text-white", rank: 2 },
  desk: { label: "Needs work", cls: "bg-orange-500/20 text-orange-600", rank: 5 },
  review: { label: "Under review", cls: "bg-sky-500/15 text-sky-600", rank: 2 },
  submitted: { label: "Submitted", cls: "bg-indigo-500/15 text-indigo-500", rank: 3 },
  draft: { label: "Draft ready", cls: "bg-amber-500/15 text-amber-600", rank: 4 },
  progress: { label: "In progress", cls: "bg-neutral-500/15 text-neutral-500", rank: 5 },
  idea: { label: "Idea", cls: "bg-neutral-500/10 text-neutral-500", rank: 6 },
  rejected: { label: "Closed", cls: "bg-rose-500/15 text-rose-600", rank: 7 },
};

const LEVEL: Record<string, string> = {
  urgent: "border-l-rose-600",
  high: "border-l-amber-500",
  medium: "border-l-sky-500",
  low: "border-l-neutral-400",
};

const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function decrypt(passphrase: string): Promise<Catalog> {
  const res = await fetch("/data/ps-vault.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Vault file not found.");
  const v = await res.json();
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: fromB64(v.salt), iterations: v.iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(v.iv) }, key, fromB64(v.ct));
  return JSON.parse(new TextDecoder().decode(plain));
}

function Badge({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.progress;
  return <span className={`text-[11px] px-1.5 py-0.5 rounded font-medium whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

function RepoLink({ text }: { text: string }) {
  const m = text.match(/^([\w.-]+\/[\w.-]+)(.*)$/);
  if (!m) return <span>{text}</span>;
  return (
    <span>
      <a href={`https://github.com/${m[1]}`} target="_blank" rel="noreferrer" className="text-[var(--brand)] hover:underline">
        {m[1]}
      </a>
      <span className="text-[var(--muted-foreground)]">{m[2]}</span>
    </span>
  );
}

function ResearchCard({ r }: { r: Research }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
      <button onClick={() => setOpen(!open)} className="w-full text-left" aria-expanded={open}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <Badge status={r.status} />
          <span className="text-[11px] text-[var(--muted-foreground)]">{r.area}</span>
        </div>
        <h3 className="font-semibold text-sm leading-snug">{r.title}</h3>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">{r.statusText}</p>
      </button>
      {open && (
        <div className="mt-3 space-y-2.5 text-sm">
          {r.role && (
            <p>
              <span className="font-medium">Role:</span> {r.role}
            </p>
          )}
          {r.authors && <p className="text-[var(--muted-foreground)] text-xs">{r.authors}</p>}
          {r.venue && (
            <p>
              <span className="font-medium">Venue:</span> {r.venue}
            </p>
          )}
          {r.doi && (
            <p>
              <span className="font-medium">DOI:</span>{" "}
              <a className="text-[var(--brand)] hover:underline" href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">
                {r.doi}
              </a>
            </p>
          )}
          {r.idea && <p>{r.idea}</p>}
          {r.results && r.results.length > 0 && (
            <ul className="list-disc pl-5 space-y-1">
              {r.results.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
          {r.nextStep && (
            <p className="text-xs rounded border border-orange-500/40 bg-orange-500/10 p-2">
              <span className="font-semibold">Next step: </span>
              {r.nextStep}
            </p>
          )}
          {r.caveats && (
            <p className="text-xs rounded border border-amber-500/40 bg-amber-500/10 p-2">
              <span className="font-semibold">Careful: </span>
              {r.caveats}
            </p>
          )}
          {r.repos && r.repos.length > 0 && (
            <div className="text-xs space-y-0.5">
              {r.repos.map((x) => (
                <div key={x}>
                  <RepoLink text={x} />
                </div>
              ))}
            </div>
          )}
          {r.tags && (
            <p className="text-[11px] text-[var(--muted-foreground)]">{r.tags.join(" · ")}</p>
          )}
        </div>
      )}
    </article>
  );
}

function Locked({ onOpen }: { onOpen: (c: Catalog) => void }) {
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      onOpen(await decrypt(pass));
    } catch {
      setErr("That passphrase didn't open it.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="max-w-sm mx-auto px-4 py-24">
      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="pp" className="block text-sm font-medium">
          Passphrase
        </label>
        <input
          id="pp"
          type="password"
          autoComplete="current-password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
          autoFocus
        />
        <button
          type="submit"
          disabled={busy || !pass}
          className="w-full rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] px-3 py-2 text-sm font-medium disabled:opacity-50"
        >
          {busy ? "Opening…" : "Open"}
        </button>
        {err && <p className="text-sm text-[var(--destructive)]" role="alert">{err}</p>}
      </form>
    </main>
  );
}

const TABS = ["Needs work", "Research", "Repositories", "Competitions", "To fix"] as const;

export default function Vault() {
  const [data, setData] = useState<Catalog | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Needs work");
  const [q, setQ] = useState("");
  const [area, setArea] = useState("All");
  const [status, setStatus] = useState("All");

  const areas = useMemo(() => (data ? ["All", ...Array.from(new Set(data.research.map((r) => r.area)))] : []), [data]);

  const research = useMemo(() => {
    if (!data) return [];
    const needle = q.toLowerCase();
    return data.research
      .filter((r) => area === "All" || r.area === area)
      .filter((r) => status === "All" || r.status === status)
      .filter((r) => !needle || JSON.stringify(r).toLowerCase().includes(needle))
      .sort((a, b) => (STATUS[a.status]?.rank ?? 9) - (STATUS[b.status]?.rank ?? 9));
  }, [data, q, area, status]);

  const categories = useMemo(() => {
    if (!data) return [];
    const needle = q.toLowerCase();
    return data.categories
      .map((c) => ({ ...c, repos: c.repos.filter((r) => !needle || JSON.stringify(r).toLowerCase().includes(needle)) }))
      .filter((c) => c.repos.length > 0);
  }, [data, q]);

  if (!data) return <Locked onOpen={setData} />;

  const counts = data.research.reduce<Record<string, number>>((acc, r) => {
    acc[r.status] = (acc[r.status] ?? 0) + 1;
    return acc;
  }, {});
  const repoCount = data.categories.reduce((n, c) => n + c.repos.length, 0);

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      <p className="eyebrow mb-2">Private · updated {data.generated}</p>
      <h1 className="text-2xl font-bold font-display mb-2">Everything I&apos;ve built</h1>
      <p className="text-[var(--muted-foreground)] text-sm max-w-2xl mb-6">{data.note}</p>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-8 text-center">
        {[
          ["Research projects", data.research.length],
          ["Published / accepted", (counts.published ?? 0) + (counts.accepted ?? 0)],
          ["Under review / submitted", (counts.review ?? 0) + (counts.submitted ?? 0)],
          ["Needs work", (counts.desk ?? 0) + (counts.revision ?? 0)],
          ["Repositories", repoCount],
        ].map(([k, v]) => (
          <div key={k as string} className="rounded-lg border border-[var(--border)] p-3">
            <div className="text-xl font-bold">{v}</div>
            <div className="text-[11px] text-[var(--muted-foreground)]">{k}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        <div role="tablist" className="flex gap-1 rounded-lg border border-[var(--border)] p-1">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-sm rounded-md ${tab === t ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {(tab === "Research" || tab === "Repositories") && (
          <input
            type="search"
            placeholder="Search…"
            aria-label="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="flex-1 min-w-[10rem] rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
          />
        )}
      </div>

      {tab === "Research" && (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)} className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-sm">
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-md border border-[var(--border)] bg-[var(--background)] px-2 py-1.5 text-sm">
              <option value="All">All statuses</option>
              {Object.entries(STATUS).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.label}
                </option>
              ))}
            </select>
            <span className="text-xs text-[var(--muted-foreground)] self-center">{research.length} shown · click a card for full detail</span>
          </div>
          <div className="grid md:grid-cols-2 gap-3 items-start">
            {research.map((r) => (
              <ResearchCard key={r.id} r={r} />
            ))}
          </div>
        </>
      )}

      {tab === "Needs work" && (
        <div className="grid md:grid-cols-2 gap-3 items-start">
          {data.research
            .filter((r) => r.status === "revision" || r.status === "desk")
            .sort((a, b) => (STATUS[a.status]?.rank ?? 9) - (STATUS[b.status]?.rank ?? 9))
            .map((r) => (
              <ResearchCard key={r.id} r={r} />
            ))}
        </div>
      )}

      {tab === "Repositories" && (
        <div className="space-y-8">
          {categories.map((c) => (
            <section key={c.name}>
              <h2 className="font-semibold mb-2">
                {c.name} <span className="text-[var(--muted-foreground)] font-normal text-sm">({c.repos.length})</span>
              </h2>
              <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--muted)] text-left text-xs text-[var(--muted-foreground)]">
                    <tr>
                      <th className="p-2 font-medium">Repository</th>
                      <th className="p-2 font-medium">State</th>
                      <th className="p-2 font-medium">Updated</th>
                      <th className="p-2 font-medium">What it is</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.repos.map((r) => (
                      <tr key={r.repo} className="border-t border-[var(--border)] align-top">
                        <td className="p-2 whitespace-nowrap">
                          <RepoLink text={r.repo} />
                          {r.vis === "private" && <span className="ml-1 text-[10px] text-[var(--muted-foreground)]">private</span>}
                        </td>
                        <td className="p-2 text-xs whitespace-nowrap">{r.state}</td>
                        <td className="p-2 text-xs whitespace-nowrap text-[var(--muted-foreground)]">{r.updated}</td>
                        <td className="p-2">{r.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === "Competitions" && (
        <div className="grid md:grid-cols-2 gap-3 items-start">
          {data.competitions.map((c) => (
            <article key={c.name} className="rounded-lg border border-[var(--border)] bg-[var(--card)] p-4">
              <h3 className="font-semibold text-sm">{c.name}</h3>
              <p className="text-sm text-[var(--brand)] font-medium mt-1">{c.result}</p>
              {c.detail && <p className="text-sm text-[var(--muted-foreground)] mt-1.5">{c.detail}</p>}
              {c.repo && (
                <p className="text-xs mt-2">
                  <RepoLink text={c.repo} />
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      {tab === "To fix" && (
        <ul className="space-y-2">
          {data.housekeeping.map((h, i) => (
            <li key={i} className={`rounded-md border border-[var(--border)] border-l-4 ${LEVEL[h.level] ?? ""} p-3 text-sm`}>
              <span className="text-[11px] uppercase tracking-wide font-semibold text-[var(--muted-foreground)] mr-2">{h.level}</span>
              {h.text}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
