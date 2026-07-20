"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  CircleDot,
  Clock3,
  CopyCheck,
  FileText,
  Gauge,
  Play,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Video,
  X,
} from "lucide-react";
import { brand } from "@/lib/brand";
import {
  type BrickDecision,
  type ContentGame,
  type Signal,
  largestRetentionShift,
  performanceVideos,
  retentionAt,
  signals,
  strategyProfile,
} from "@/lib/creative-intelligence";
import type { DeploymentContract } from "@/lib/deployment-contract";
import type { BrickReviewState, EvidenceCoverage, EvidenceReceipt, IntegrationStatus, PerformanceResponse, ReachJob, ReachReportType, SignalsResponse, SourceRegistryEntry, VideoEvidence, WatchlistSource } from "@/lib/data-contracts";

type Nav = "Signals" | "Strategy" | "Drafts" | "Performance" | "Research";

const navItems: Array<[Nav, typeof Activity]> = [
  ["Signals", Activity],
  ["Strategy", Target],
  ["Drafts", FileText],
  ["Performance", Gauge],
  ["Research", Search],
];

async function fetchSignalResponse() {
  const response = await fetch("/api/signals", { cache: "no-store" });
  if (!response.ok) throw new Error("Signal evidence could not be loaded.");
  return response.json() as Promise<SignalsResponse>;
}

export default function Dashboard() {
  const [activeNav, setActiveNav] = useState<Nav>("Signals");
  const [selectedId, setSelectedId] = useState(1);
  const [query, setQuery] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [watchlist, setWatchlist] = useState("All watchlists");
  const [sort, setSort] = useState("score");
  const [sourceOpen, setSourceOpen] = useState(false);
  const [game, setGame] = useState<ContentGame>(strategyProfile.contentGame);
  const [topic, setTopic] = useState("A launch film for a new gravel bike");
  const [draftSaved, setDraftSaved] = useState(false);
  const [youtubeStatus, setYoutubeStatus] = useState<IntegrationStatus | null>(null);
  const [deploymentContract, setDeploymentContract] = useState<DeploymentContract | null>(null);
  const [signalVideos, setSignalVideos] = useState<VideoEvidence[] | null>(null);
  const [signalLoadState, setSignalLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [signalSources, setSignalSources] = useState<WatchlistSource[]>([]);
  const [signalReceipt, setSignalReceipt] = useState<EvidenceReceipt | null>(null);
  const [sourceInput, setSourceInput] = useState("");
  const [sourceWatchlist, setSourceWatchlist] = useState("Creative references");
  const [sourceSaving, setSourceSaving] = useState(false);
  const [sourceMessage, setSourceMessage] = useState<string | null>(null);
  const displaySignals = useMemo(() => signalVideos === null ? signals : signalVideos.map(toDisplaySignal), [signalVideos]);
  const watchlistBySignalId = useMemo(() => new Map((signalVideos ?? []).map((video) => [toDisplaySignal(video).id, signalSources.find((source) => source.id === video.sourceId)?.watchlist ?? "All watchlists"])), [signalSources, signalVideos]);
  const selected = displaySignals.find((signal) => signal.id === selectedId) ?? displaySignals[0] ?? signals[0];
  const selectedVideoId = signalVideos?.find((video) => toDisplaySignal(video).id === selected.id)?.id ?? `demo-video-${selected.id}`;
  const selectedEvidence = signalVideos?.find((video) => toDisplaySignal(video).id === selected.id);
  const filtered = useMemo(
    () => [...displaySignals]
      .filter((signal) => (signal.score === null || signal.score >= minScore) && `${signal.title} ${signal.channel}`.toLowerCase().includes(query.toLowerCase()))
      .filter((signal) => watchlist === "All watchlists" || !watchlistBySignalId.size || watchlistBySignalId.get(signal.id) === watchlist)
      .sort((a, b) => (sort === "recent" ? a.id - b.id : (b.score ?? -1) - (a.score ?? -1))),
    [displaySignals, query, minScore, sort, watchlist, watchlistBySignalId],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/integrations/youtube/status", { cache: "no-store", signal: controller.signal })
      .then(async (response) => response.ok ? response.json() as Promise<IntegrationStatus> : null)
      .then((status) => setYoutubeStatus(status))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setYoutubeStatus(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/integrations/youtube/deployment", { cache: "no-store", signal: controller.signal })
      .then(async (response) => response.ok ? response.json() as Promise<DeploymentContract> : null)
      .then((contract) => setDeploymentContract(contract))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setDeploymentContract(null);
      });
    return () => controller.abort();
  }, []);

  const loadSignals = () => { setSignalLoadState("loading"); return fetchSignalResponse()
    .then((response) => { setSignalVideos(response.videos); setSignalSources(response.sources); setSignalReceipt(response.receipt); setSignalLoadState("ready"); })
    .catch(() => { setSignalVideos([]); setSignalSources([]); setSignalReceipt(null); setSignalLoadState("error"); }); };

  useEffect(() => {
    let active = true;
    fetchSignalResponse()
      .then((response) => { if (!active) return; setSignalVideos(response.videos); setSignalSources(response.sources); setSignalReceipt(response.receipt); setSignalLoadState("ready"); })
      .catch(() => { if (!active) return; setSignalVideos([]); setSignalSources([]); setSignalReceipt(null); setSignalLoadState("error"); });
    return () => { active = false; };
  }, []);

  const connectYouTube = () => {
    if (youtubeStatus?.state === "not-configured") {
      window.alert("Add the four server-only Google OAuth variables in .env.local, then restart ProducerOS before connecting a channel.");
      return;
    }
    window.location.assign("/api/integrations/youtube/connect");
  };

  const needsCaptionConsent = youtubeStatus?.state === "connected" && !youtubeStatus.connection?.scopes.includes("https://www.googleapis.com/auth/youtube.force-ssl");

  const disconnectYouTube = async () => {
    if (!window.confirm("Disconnect YouTube and remove the local token record?")) return;
    const response = await fetch("/api/integrations/youtube/disconnect", { method: "POST" });
    if (response.ok) {
      const nextStatus = await fetch("/api/integrations/youtube/status", { cache: "no-store" }).then((result) => result.json() as Promise<IntegrationStatus>);
      setYoutubeStatus(nextStatus);
    }
  };

  const addSource = async () => {
    setSourceSaving(true);
    setSourceMessage(null);
    try {
      const response = await fetch("/api/signals/sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input: sourceInput, watchlist: sourceWatchlist }) });
      const payload = await response.json() as { error?: string; source?: WatchlistSource };
      if (!response.ok) throw new Error(payload.error ?? "Source could not be added.");
      setSourceMessage(payload.source?.status === "blocked" || payload.source?.status === "unavailable" || payload.source?.status === "error" ? `Source retained with ${payload.source.status} coverage; no YouTube request was used.` : payload.source?.status === "connected" ? "Source connected and public evidence refreshed." : payload.source?.status === "demo" ? "Explicit demo source loaded; this is not channel data." : "Source queued and evidence refreshed.");
      setSourceInput("");
      await loadSignals();
    } catch (error: unknown) {
      setSourceMessage(error instanceof Error ? error.message : "Source could not be added.");
    } finally {
      setSourceSaving(false);
    }
  };

  const refreshSource = async (sourceId: string) => {
    setSourceMessage(null);
    try {
      const response = await fetch(`/api/signals/sources/${encodeURIComponent(sourceId)}/refresh`, { method: "POST" });
      const payload = await response.json() as { error?: string; source?: WatchlistSource };
      if (!response.ok) throw new Error(payload.error ?? "Source could not be refreshed.");
      setSourceMessage(payload.source?.status === "blocked" || payload.source?.status === "unavailable" || payload.source?.status === "error" ? `Source retained with ${payload.source.status} coverage.` : payload.source?.status === "connected" ? "Source evidence refreshed through the official Data API." : "Source evidence refreshed.");
      await loadSignals();
    } catch (error: unknown) {
      setSourceMessage(error instanceof Error ? error.message : "Source could not be refreshed.");
    }
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark"><span>{brand.shortName}</span></div>
        <nav aria-label="Primary navigation">
          {navItems.map(([label, Icon]) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} aria-label={label} title={label} onClick={() => setActiveNav(label)}>
              <Icon size={19} />
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom"><button className="avatar" aria-label="Account">JB</button></div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div><p className="eyebrow">{brand.descriptor}</p><h1>{activeNav === "Signals" ? "Signal desk" : activeNav}</h1></div>
          <div className="top-actions">
            <div className="sync-state" title={youtubeStatus?.receipt?.note ?? "Connection and evidence status"}><CircleDot size={13} /> {youtubeStatus?.state === "connected" ? `Channel linked · ${youtubeStatus.connection?.channelTitle}` : youtubeStatus?.state === "expired" ? `Channel token needs refresh · ${youtubeStatus.connection?.channelTitle ?? "YouTube"}` : youtubeStatus?.state === "failed" ? "YouTube connection failed · retry consent" : youtubeStatus?.state === "disconnected" ? "YouTube disconnected · no private channel linked" : youtubeStatus?.state === "configured" ? "OAuth ready · channel not linked" : "Demo evidence · no live accounts connected"}</div>
            {deploymentContract && <div className="sync-state" title={deploymentContract.note}>Storage gate · {deploymentContract.state.replaceAll("-", " ")}</div>}
            {activeNav === "Signals" && <><button className="button secondary" onClick={() => { setSourceOpen(true); setSourceMessage(null); }}><Plus size={15} /> Add source</button><button className="button primary" onClick={connectYouTube}><Activity size={15} /> {needsCaptionConsent ? "Enable captions" : youtubeStatus?.state === "connected" ? "Reconnect YouTube" : "Connect YouTube"}</button>{youtubeStatus?.state === "connected" && <button className="button secondary" onClick={disconnectYouTube}>Disconnect</button>}<a className="button secondary" href="/api/integrations/youtube/export">Export</a></>}
          </div>
        </header>

        {activeNav === "Signals" && signalLoadState === "error" && <section className="data-unavailable"><p className="section-kicker">Public signal evidence</p><h2>Signal evidence is unavailable</h2><p>The server-side source contract failed. No demo fixture is substituted after a failed request.</p><button className="button secondary" onClick={() => { void loadSignals(); }}>Try again</button></section>}
        {activeNav === "Signals" && signalLoadState === "ready" && signalVideos?.length === 0 && <section className="data-unavailable"><p className="section-kicker">Public signal evidence</p><h2>No permitted source evidence yet</h2><p>Add a channel URL, @handle, or explicit demo source. Blocked and unavailable inputs remain visible in the source receipt.</p></section>}
        {activeNav === "Signals" && signalLoadState !== "error" && !(signalLoadState === "ready" && signalVideos?.length === 0) && <SignalsView key={selectedVideoId} {...{ selected, selectedId, setSelectedId, filtered, query, setQuery, minScore, setMinScore, watchlist, setWatchlist, sort, setSort, setActiveNav, selectedVideoId, selectedEvidence, signalReceipt }} />}
        {activeNav === "Strategy" && <StrategyView game={game} setGame={setGame} />}
        {activeNav === "Drafts" && <DraftsView selected={selected} videoId={selectedVideoId} topic={topic} setTopic={setTopic} saved={draftSaved} setSaved={setDraftSaved} />}
        {activeNav === "Performance" && <PerformanceView />}
        {activeNav === "Research" && <ResearchView />}
      </section>

      {sourceOpen && <div className="modal-backdrop" onMouseDown={() => setSourceOpen(false)}><section className="remix-modal" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true"><button className="modal-close" onClick={() => setSourceOpen(false)}><X size={18} /></button><p className="section-kicker">Watchlist intake</p><h2>Add a YouTube source</h2><p className="modal-intro">Use a channel URL or @handle for the official Data API adapter. Type <b>demo</b> to load explicit representative evidence without a network request.</p><label className="field-label">Channel or creator URL<input className="text-input" value={sourceInput} onChange={(event) => setSourceInput(event.target.value)} placeholder="@creator, youtube.com/@creator, or demo" /></label><label className="field-label modal-select">Assign to watchlist<select value={sourceWatchlist} onChange={(event) => setSourceWatchlist(event.target.value)}><option>Creative references</option><option>Paid social</option><option>Format experiments</option></select></label>{sourceMessage && <p className="demo-note left">{sourceMessage}</p>}<button className="button primary full" onClick={addSource} disabled={sourceSaving}>{sourceSaving ? "Refreshing evidence…" : <><Check size={16} /> Add and refresh source</>}</button><div className="watchlist-sources"><p className="section-kicker">Stored watchlist sources</p>{signalSources.length === 0 && <p className="demo-note left">No sources have been added yet.</p>}{signalSources.map((source) => <div className="watchlist-source" key={source.id}><div><b>{source.channelTitle ?? source.input}</b><small>{source.watchlist} · {source.status} · {source.videosCount} videos</small></div><button className="button secondary" onClick={() => refreshSource(source.id)}>Refresh</button></div>)}</div><p className="demo-note">Public input is rejected unless the official adapter is configured. No scraping or transcript request is made.</p></section></div>}
    </main>
  );
}

function toDisplaySignal(video: VideoEvidence): Signal {
  return {
    id: stableNumericId(video.id),
    score: video.outlier.score,
    channel: video.channelTitle,
    title: video.title,
    age: ageLabel(video.publishedAt),
    views: compactViews(video.views),
    duration: durationLabel(video.durationSeconds),
    status: video.outlier.score === null ? "Analysing" : "Ready",
    color: ["#d95f3d", "#d6a73c", "#657a68", "#54677a", "#6f665d"][stableNumericId(video.id) % 5],
    hook: "Producer observation pending; source intent is not asserted.",
    format: video.format,
    bricks: signals[0].bricks,
  };
}

function stableNumericId(value: string) {
  if (value.startsWith("demo-video-")) return Number(value.replace("demo-video-", "")) || 1;
  // Keep live IDs deterministic while making collisions across a large watchlist
  // vanishingly unlikely; the old 0–9999 range produced duplicate React keys.
  return [...value].reduce((total, character) => (total * 131 + character.charCodeAt(0)) % 9_000_000_000_000, 17);
}

function compactViews(value: number | null) {
  if (value === null) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

function durationLabel(value: number) {
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

function ageLabel(value: string) {
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
}

function SignalsView({ selected, selectedId, setSelectedId, filtered, query, setQuery, minScore, setMinScore, watchlist, setWatchlist, sort, setSort, setActiveNav, selectedVideoId, selectedEvidence, signalReceipt }: {
  selected: typeof signals[number]; selectedId: number; setSelectedId: (id: number) => void; filtered: typeof signals; query: string; setQuery: (value: string) => void; minScore: number; setMinScore: (value: number) => void; watchlist: string; setWatchlist: (value: string) => void; sort: string; setSort: (value: string) => void; setActiveNav: (nav: Nav) => void; selectedVideoId: string; selectedEvidence?: VideoEvidence; signalReceipt: EvidenceReceipt | null;
}) {
  const [activeBrick, setActiveBrick] = useState("hook");
  const [decisions, setDecisions] = useState<Record<string, BrickDecision>>(() => Object.fromEntries(selected.bricks.map((item) => [item.id, item.decision])));
  const [reviewStates, setReviewStates] = useState<Record<string, BrickReviewState>>(() => Object.fromEntries(selected.bricks.map((item) => [item.id, "draft"])));
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [transcriptText, setTranscriptText] = useState("");
  const [transcriptAuthor, setTranscriptAuthor] = useState("");
  const [transcriptMessage, setTranscriptMessage] = useState<string | null>(null);
  const [captionTracks, setCaptionTracks] = useState<Array<{ id: string; language?: string; name?: string; trackKind?: string }>>([]);
  const [captionMessage, setCaptionMessage] = useState<string | null>(null);
  const brick = selected.bricks.find((item) => item.id === activeBrick) ?? selected.bricks[0];
  useEffect(() => {
    fetch(`/api/analysis?videoId=${encodeURIComponent(selectedVideoId)}`, { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ analyses?: Array<{ observations: Array<{ id: string; decision: BrickDecision; reviewState: BrickReviewState }> }> }> : { analyses: [] })
      .then(({ analyses }) => {
        const latest = analyses?.at(-1);
        if (!latest) return;
        setDecisions(Object.fromEntries(latest.observations.map((observation) => [observation.id, observation.decision])));
        setReviewStates(Object.fromEntries(latest.observations.map((observation) => [observation.id, observation.reviewState])));
      })
      .catch(() => undefined);
  }, [selectedVideoId]);
  const saveAnalysis = async () => {
    const response = await fetch("/api/analysis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoId: selectedVideoId, observations: selected.bricks.map((item) => ({ ...item, decision: decisions[item.id] ?? item.decision, evidenceRefs: [selectedVideoId], sourceType: "public-signal", reviewState: reviewStates[item.id] ?? "draft" })) }) });
    const payload = await response.json() as { error?: string };
    setReviewMessage(response.ok ? "Seven-brick review saved as a draft receipt." : payload.error ?? "The brick review could not be saved.");
  };
  const saveTranscript = async () => {
    const response = await fetch("/api/evidence/transcript", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoId: selectedVideoId, text: transcriptText, author: transcriptAuthor }) });
    const payload = await response.json() as { error?: string };
    if (response.ok) { setTranscriptText(""); setTranscriptMessage("Manual transcript receipt saved. ProducerOS did not fetch captions or scrape a transcript."); }
    else setTranscriptMessage(payload.error ?? "The manual transcript could not be saved.");
  };
  const loadOwnedCaptionTracks = async () => {
    const response = await fetch(`/api/evidence/captions?videoId=${encodeURIComponent(selectedVideoId)}`, { cache: "no-store" });
    const payload = await response.json() as { error?: string; tracks?: Array<{ id: string; language?: string; name?: string; trackKind?: string }> };
    if (!response.ok) { setCaptionTracks([]); setCaptionMessage(payload.error ?? "Owned captions are unavailable."); return; }
    setCaptionTracks(payload.tracks ?? []);
    setCaptionMessage(payload.tracks?.length ? "Owned caption tracks found. Choose one to save as evidence." : "No caption tracks were returned for this owned video.");
  };
  const saveOwnedCaption = async (captionId: string) => {
    const response = await fetch("/api/evidence/captions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ videoId: selectedVideoId, captionId }) });
    const payload = await response.json() as { error?: string };
    setCaptionMessage(response.ok ? "Owned caption downloaded and saved as a private evidence receipt." : payload.error ?? "Owned caption could not be downloaded.");
  };
  return <>
    <div className="metrics-strip">
      <Metric label="Signals scanned" value={String(filtered.length)} note={signalReceipt?.coverage === "demo" ? "Explicit demo source" : "Stored source evidence"} />
      <Metric label="Outliers found" value={String(filtered.filter((signal) => signal.score !== null && signal.score >= 3).length)} note="Above 3.0× cohort median" accent />
      <Metric label="Brick-ready" value={String(filtered.filter((signal) => signal.status === "Ready").length)} note="Evidence + review state" />
      <Metric label="Experiments" value="—" note="Producer-controlled" />
    </div>
    <div className="desk-grid">
      <section className="signal-panel">
        <div className="panel-heading"><div><p className="section-kicker">Ranked intelligence</p><h2>Strongest outliers</h2></div><span className="result-count">{filtered.length} signals</span></div>
        <div className="filters">
          <label className="search"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search signals" /></label>
          <label className="select-like"><select value={watchlist} onChange={(event) => setWatchlist(event.target.value)} aria-label="Watchlist"><option>All watchlists</option><option>Creative references</option><option>Paid social</option><option>Format experiments</option></select><ChevronDown size={14} /></label>
          <label className="select-like"><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort signals"><option value="score">Sort: score</option><option value="recent">Sort: recent</option></select><ChevronDown size={14} /></label>
          <label className="score-filter"><SlidersHorizontal size={14} /> Score {minScore}.0×<input aria-label="Minimum score" type="range" min="0" max="8" value={minScore} onChange={(event) => setMinScore(Number(event.target.value))} /></label>
        </div>
        <div className="table-head"><span>Rank / source</span><span>Performance</span><span>State</span></div>
        <div className="signal-list">{filtered.map((signal, index) => <button key={signal.id} className={`signal-row ${selectedId === signal.id ? "selected" : ""}`} onClick={() => setSelectedId(signal.id)}><span className="rank">{String(index + 1).padStart(2, "0")}</span><span className="thumb" style={{ background: signal.color }}><Play size={17} fill="currentColor" /><small>{signal.duration}</small></span><span className="signal-copy"><b>{signal.title}</b><small>{signal.channel} · {signal.age}</small></span><span className="performance"><b>{signal.score === null ? "—" : `${signal.score.toFixed(1)}×`}</b><small>{signal.views} views</small></span><span className={`status status-${signal.status.toLowerCase()}`}>{signal.status === "Ready" && <Check size={11} />}{signal.status}</span><ArrowUpRight className="row-arrow" size={15} /></button>)}</div>
        <p className="method-note"><Gauge size={13} /> Score compares views with the channel&apos;s format cohort median. It is evidence of relative performance, not a prediction. {signalReceipt ? `${signalReceipt.coverage} · ${signalReceipt.note}` : "Loading source receipt…"}</p>
      </section>
      <aside className="detail-panel">
        <div className="detail-top"><div><p className="section-kicker">Seven-brick analysis</p><h2>{selected.channel}</h2></div><button className="icon-button" aria-label="Save signal"><Bookmark size={16} /></button></div>
        <div className="video-preview" style={{ background: `linear-gradient(135deg, ${selected.color}, #171a1c 72%)` }}><span className="big-play"><Play size={19} fill="currentColor" /></span><div><span>{selected.score === null ? "SCORE UNAVAILABLE" : `${selected.score.toFixed(1)}× OUTLIER`} · {selected.format}</span><p>{selected.title}</p></div></div>
        <div className="evidence-row"><span><Target size={14} /> Hook <b>Aligned</b></span><span><Clock3 size={14} /> {selected.duration}</span><span><Video size={14} /> {selected.format}</span></div>
        <div className="outlier-receipt"><div><span>Baseline</span><b>{selectedEvidence?.outlier.baseline.value ?? "—"} views</b></div><div><span>Cohort</span><b>{selectedEvidence?.outlier.cohort ?? "Demo format cohort"}</b></div><div><span>Sample / uncertainty</span><b>{selectedEvidence?.outlier.sampleSize ?? "—"} · {selectedEvidence?.outlier.uncertainty ?? "unavailable"}</b></div><p>Formula {selectedEvidence?.outlier.formulaVersion ?? "illustrative-demo"} · data age {selectedEvidence?.outlier.dataAge ?? "not stated"}. {selectedEvidence?.outlier.note ?? "Demo evidence is illustrative; source creator intent is not asserted."} {selectedEvidence?.receipt.note ?? ""}</p></div>
        <div className="brick-tabs" aria-label="Seven-brick analysis">{selected.bricks.map((item) => <button key={item.id} className={activeBrick === item.id ? "selected" : ""} onClick={() => setActiveBrick(item.id)}>{item.number}</button>)}</div>
        <div className="analysis-block"><div className="block-title"><p className="block-label">{brick.number}. {brick.name}</p><div className="brick-controls"><select className={`decision decision-${(decisions[brick.id] ?? brick.decision).toLowerCase()}`} value={decisions[brick.id] ?? brick.decision} aria-label={`${brick.name} decision`} onChange={(event) => setDecisions({ ...decisions, [brick.id]: event.target.value as BrickDecision })}><option>Hold</option><option>Change</option><option>Test</option></select><select className={`review-state review-${(reviewStates[brick.id] ?? "draft").toLowerCase()}`} value={reviewStates[brick.id] ?? "draft"} aria-label={`${brick.name} review state`} onChange={(event) => setReviewStates({ ...reviewStates, [brick.id]: event.target.value as BrickReviewState })}><option value="draft">Review: draft</option><option value="approved">Review: approved</option><option value="rejected">Review: rejected</option></select></div></div><p className="brick-observation">{brick.observation}</p><div className="mechanism-line"><span>Reusable mechanism</span><b>{brick.reusableMechanism}</b></div><div className="guardrail"><ShieldCheck size={14} /><span>{brick.originalGuardrail}</span></div><button className="button secondary" onClick={saveAnalysis}>Save seven-brick review</button>{reviewMessage && <p className="demo-note left">{reviewMessage}</p>}</div>
        <div className="analysis-block hook-block"><p className="block-label">Opening hook · observed</p><blockquote>“{selected.hook}”</blockquote><p>Visual, spoken, and text hooks answer the same question. That alignment reduces confusion before the proof arrives.</p></div>
        <div className="analysis-block transcript-block"><p className="block-label">Transcript evidence</p><p className="demo-note left">Paste permitted transcript evidence, or list/download captions from the connected channel after granting the approved YouTube caption permission. Public transcript scraping remains blocked.</p><textarea className="text-input transcript-input" value={transcriptText} onChange={(event) => setTranscriptText(event.target.value)} placeholder="Paste permitted transcript evidence" aria-label="Manual transcript text" /><input className="text-input" value={transcriptAuthor} onChange={(event) => setTranscriptAuthor(event.target.value)} placeholder="Supplying producer" aria-label="Transcript supplying producer" /><button className="button secondary" onClick={saveTranscript} disabled={!transcriptText.trim() || !transcriptAuthor.trim()}>Save manual transcript receipt</button>{transcriptMessage && <p className="demo-note left">{transcriptMessage}</p>}<div className="caption-actions"><button className="button secondary" onClick={loadOwnedCaptionTracks}>List owned captions</button>{captionTracks.map((track) => <button className="button secondary" key={track.id} onClick={() => saveOwnedCaption(track.id)}>Save {track.language ?? "caption"}{track.trackKind ? ` · ${track.trackKind}` : ""}</button>)}</div>{captionMessage && <p className="demo-note left">{captionMessage}</p>}</div>
        <button className="remix-cta" onClick={() => setActiveNav("Drafts")}><Sparkles size={16} /><span><b>Build an original draft</b><small>Hold the mechanism, change the expression</small></span><ArrowUpRight size={17} /></button>
      </aside>
    </div>
  </>;
}

function StrategyView({ game, setGame }: { game: ContentGame; setGame: (game: ContentGame) => void }) {
  const games: ContentGame[] = ["Entertainment", "Education", "Consumer product", "Educational product", "B2B / high-ticket"];
  return <div className="page-grid strategy-grid">
    <section className="page-main"><p className="section-kicker">Channel operating system</p><h2>Make the content goal explicit</h2><p className="page-intro">The game changes what good performance means. ProducerOS uses this profile to make recommendations, not to impose one universal view target.</p>
      <div className="profile-card"><div><span>Audience identity</span><b>{strategyProfile.audience}</b></div><div><span>Desired feeling</span><b>{strategyProfile.emotion}</b></div><div><span>Viewer action</span><b>{strategyProfile.action}</b></div></div>
      <div className="game-list">{games.map((item) => <button key={item} className={`game-card ${game === item ? "selected" : ""}`} onClick={() => setGame(item)}><span>{game === item ? <Check size={15} /> : <Target size={15} />}</span><div><b>{item}</b><small>{gameCopy[item]}</small></div></button>)}</div>
    </section>
    <aside className="page-aside"><p className="section-kicker">Decision rule</p><h2>{game}</h2><p>{gameCopy[game]}</p><div className="principle-list"><span><b>Click</b> Package the value honestly.</span><span><b>Watch</b> Confirm the promise before explaining it.</span><span><b>Continue</b> Deliver useful or emotional moments worth staying for.</span><span><b>Return</b> Make the next piece feel like a natural continuation.</span></div><p className="demo-note left">Demo profile · persistence and organisation settings are not connected.</p></aside>
  </div>;
}

const gameCopy: Record<ContentGame, string> = {
  Entertainment: "Optimise for broad reach, emotional payoff, and repeatable attention.",
  Education: "Optimise for clear, practical value that earns the next watch.",
  "Consumer product": "Optimise for visual desire, context, and product affinity.",
  "Educational product": "Optimise for understanding before conversion.",
  "B2B / high-ticket": "Optimise for qualified trust and practical proof, not raw volume.",
};

function DraftsView({ selected, videoId, topic, setTopic, saved, setSaved }: { selected: typeof signals[number]; videoId: string; topic: string; setTopic: (topic: string) => void; saved: boolean; setSaved: (saved: boolean) => void }) {
  const [decisions, setDecisions] = useState<Record<string, BrickDecision>>(() => Object.fromEntries(selected.bricks.map((brick) => [brick.id, brick.decision])));
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [approvalState, setApprovalState] = useState<"draft" | "approved" | "rejected">("draft");
  const [draftHook, setDraftHook] = useState("A new hook will be generated from this topic and the selected structural decisions.");
  const [draftScriptDirection, setDraftScriptDirection] = useState("Save the brief to generate a producer-controlled direction.");
  const held = selected.bricks.filter((brick) => decisions[brick.id] === "Hold");
  const saveDraft = async () => {
    const response = await fetch("/api/drafts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: draftId ?? undefined, videoId, topic, sourceMechanism: "Diagnosis → proof → rule → payoff", decisions, evidenceRefs: [videoId], originalityGuardrail: "Use original wording, footage, music, proof, and brand expression." }) });
    const payload = await response.json() as { error?: string; version?: number; id?: string; hook?: string; scriptDirection?: string };
    if (response.ok) { setSaved(true); setDraftId(payload.id ?? null); setApprovalState("draft"); setDraftHook(payload.hook ?? draftHook); setDraftScriptDirection(payload.scriptDirection ?? draftScriptDirection); setSaveMessage(`Draft receipt saved · version ${payload.version ?? 1}.`); } else { setSaveMessage(payload.error ?? "Draft could not be saved."); }
  };
  const reviewDraft = async (nextState: "approved" | "rejected") => {
    if (!draftId) return;
    const response = await fetch(`/api/drafts/${encodeURIComponent(draftId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ approvalState: nextState }) });
    const payload = await response.json() as { error?: string };
    if (response.ok) { setApprovalState(nextState); setSaveMessage(`Draft receipt marked ${nextState}.`); } else setSaveMessage(payload.error ?? "Draft review could not be saved.");
  };
  return <div className="page-grid draft-grid">
    <section className="page-main"><p className="section-kicker">Original production draft</p><h2>Reassemble a mechanism, not a video</h2><p className="page-intro">Choose deliberately what to hold, change, or test. Every held brick keeps an originality guardrail.</p>
      <label className="field-label">New topic, product or offer<textarea value={topic} onChange={(event) => { setTopic(event.target.value); setSaved(false); }} /></label>
      <div className="draft-bricks">{selected.bricks.map((brick) => <div className="draft-brick" key={brick.id}><div><span>{brick.number}</span><b>{brick.name}</b><small>{brick.reusableMechanism}</small></div><select value={decisions[brick.id]} aria-label={`${brick.name} decision`} onChange={(event) => { setDecisions({ ...decisions, [brick.id]: event.target.value as BrickDecision }); setSaved(false); }}><option>Hold</option><option>Change</option><option>Test</option></select></div>)}</div>
    </section>
    <aside className="page-aside draft-receipt"><p className="section-kicker">Brick receipt</p><h2>Draft direction</h2><div className="receipt-row"><span>Source mechanism</span><b>Diagnosis → proof → rule → payoff</b></div><div className="receipt-row"><span>Held principles</span><b>{held.length ? held.map((brick) => brick.name).join(", ") : "None"}</b></div><div className="receipt-row"><span>Opening overlap</span><b>Visual + spoken + text aligned</b></div><div className="receipt-row"><span>Value moments</span><b>Proof before explanation · payoff closes the loop</b></div><div className="draft-preview"><span>HOOK · PENDING PRODUCER REVIEW</span><p>{draftHook}</p><span>SCRIPT DIRECTION</span><p>{draftScriptDirection}</p></div><div className="guardrail"><ShieldCheck size={14} /><span>Use original wording, footage, music, proof, and brand expression.</span></div><button className="button primary full" onClick={saveDraft}>{saved ? <><Check size={16} /> Draft saved</> : <><CopyCheck size={16} /> Save original draft</>}</button>{draftId && <div className="draft-review-actions"><span>Approval: {approvalState}</span><div><button className="button secondary" onClick={() => reviewDraft("approved")} disabled={approvalState === "approved"}>Approve</button><button className="button secondary" onClick={() => reviewDraft("rejected")} disabled={approvalState === "approved"}>Reject</button></div></div>}{saveMessage && <p className="demo-note left">{saveMessage}</p>}<p className="demo-note left">Draft receipt is stored locally as a versioned, producer-controlled record. It is never silently published.</p></aside>
  </div>;
}

function PerformanceView() {
  const [videoId, setVideoId] = useState("");
  const [snapshot, setSnapshot] = useState<PerformanceResponse | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [requestVersion, setRequestVersion] = useState(0);
  const [retentionNote, setRetentionNote] = useState("Retention query pending for this owned video…");
  const [reachJobs, setReachJobs] = useState<ReachJob[]>([]);
  const [reportTypes, setReportTypes] = useState<ReachReportType[]>([]);
  const [reportTypeId, setReportTypeId] = useState("");
  const [reportTypeMessage, setReportTypeMessage] = useState<string | null>(null);
  const [reachMessage, setReachMessage] = useState<string | null>(null);
  const liveVideoId = snapshot?.receipt.mode === "live" ? snapshot.video.id : null;

  useEffect(() => {
    const controller = new AbortController();

    fetch(`/api/performance${videoId ? `?videoId=${encodeURIComponent(videoId)}` : ""}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Performance data request failed.");
        return response.json() as Promise<PerformanceResponse>;
      })
      .then((nextSnapshot) => {
        setSnapshot(nextSnapshot);
        setVideoId(nextSnapshot.video.id);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSnapshot(null);
        setLoadState("error");
      });

    return () => controller.abort();
  }, [videoId, requestVersion]);

  useEffect(() => {
    if (!liveVideoId) return;
    const controller = new AbortController();
    fetch(`/api/performance/retention?videoId=${encodeURIComponent(liveVideoId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json() as { normalizedPoints?: typeof performanceVideos[number]["retention"]; error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Retention is unavailable.");
        setSnapshot((current) => current ? { ...current, video: { ...current.video, retention: payload.normalizedPoints ?? [] } } : current);
        setRetentionNote("Owned retention loaded from the single-video Analytics report.");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setRetentionNote(error instanceof Error ? error.message : "Retention is unavailable; no values were inferred.");
      });
    return () => controller.abort();
  }, [liveVideoId]);

  useEffect(() => {
    fetch("/api/performance/reach", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<{ jobs: ReachJob[] }> : { jobs: [] })
      .then(({ jobs }) => setReachJobs(jobs))
      .catch(() => setReachJobs([]));
  }, []);

  const scheduleReach = async () => {
    setReachMessage(null);
    const response = await fetch("/api/performance/reach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reportTypeId: reportTypeId || undefined }) });
    const payload = await response.json() as { error?: string } & Partial<ReachJob>;
    if (!response.ok) {
      setReachMessage(payload.error ?? "Reach reporting is unavailable.");
      return;
    }
    setReachMessage("Reach report scheduled. Reporting data is delayed until Google publishes the report.");
    const jobs = await fetch("/api/performance/reach", { cache: "no-store" }).then((result) => result.json() as Promise<{ jobs: ReachJob[] }>);
    setReachJobs(jobs.jobs);
  };

  const loadReportTypes = async () => {
    setReportTypeMessage(null);
    const response = await fetch("/api/performance/reach/report-types", { cache: "no-store" });
    const payload = await response.json() as { error?: string; reportTypes?: ReachReportType[] };
    if (!response.ok) {
      setReportTypeMessage(payload.error ?? "Reach report types are unavailable.");
      return;
    }
    const nextTypes = payload.reportTypes ?? [];
    setReportTypes(nextTypes);
    setReportTypeId("");
    setReportTypeMessage(nextTypes.length ? "Choose the approved reach report type before scheduling." : "No non-deprecated report types were returned.");
  };

  const pollReach = async (job: ReachJob) => {
    const response = await fetch(`/api/performance/reach/${encodeURIComponent(job.id)}?action=poll`, { method: "POST" });
    const payload = await response.json() as { error?: string } & Partial<ReachJob>;
    setReachMessage(response.ok ? (payload.status === "ready" ? "Reach report is ready to ingest." : "Report is still delayed; no reach values were inferred.") : payload.error ?? "Reach report could not be checked.");
    const jobs = await fetch("/api/performance/reach", { cache: "no-store" }).then((result) => result.json() as Promise<{ jobs: ReachJob[] }>);
    setReachJobs(jobs.jobs);
  };

  const ingestReach = async (job: ReachJob) => {
    const response = await fetch(`/api/performance/reach/${encodeURIComponent(job.id)}?action=ingest`, { method: "POST" });
    const payload = await response.json() as { error?: string; rows?: unknown[] };
    setReachMessage(response.ok ? `Reach report ingested · ${payload.rows?.length ?? 0} rows are now available to Performance.` : payload.error ?? "Reach report could not be ingested.");
    const jobs = await fetch("/api/performance/reach", { cache: "no-store" }).then((result) => result.json() as Promise<{ jobs: ReachJob[] }>);
    setReachJobs(jobs.jobs);
  };

  const fallbackVideo = performanceVideos.find((item) => item.id === videoId) ?? performanceVideos[0];
  const video = snapshot?.video ?? fallbackVideo;
  const retention7 = retentionAt(video.retention, 7);
  const retention30 = retentionAt(video.retention, 30);
  const shift = largestRetentionShift(video.retention);

  if (loadState === "error") {
    return <section className="data-unavailable"><p className="section-kicker">Owned-channel performance</p><h2>Performance data is unavailable</h2><p>The dashboard could not load the server-side performance contract. No fixture is substituted after a failed request.</p><button className="button secondary" onClick={() => { setLoadState("loading"); setRequestVersion((version) => version + 1); }}>Try again</button></section>;
  }

  return <>
    <div className="metrics-strip performance-metrics"><Metric label="Views" value={formatCompact(video.views)} note={coverageNote(snapshot?.metricCoverage?.views, "Video views")} /><Metric label="Avg duration" value={formatDuration(video.averageViewDuration)} note={coverageNote(snapshot?.metricCoverage?.averageViewDuration, "Average view duration")} /><Metric label="Content minutes" value={formatCompact(video.estimatedMinutesWatched)} note={coverageNote(snapshot?.metricCoverage?.estimatedMinutesWatched, "Measured total watch time")} /><Metric label="Watched" value={video.averageViewPercentage === null ? "—" : `${video.averageViewPercentage}%`} note={coverageNote(snapshot?.metricCoverage?.averageViewPercentage, baselineNote(video.baselineViewPercentage, "%"))} accent={video.averageViewPercentage !== null && video.baselineViewPercentage[1] !== null && video.averageViewPercentage > video.baselineViewPercentage[1]} /><Metric label="Impressions" value={formatCompact(video.impressions)} note={coverageNote(snapshot?.metricCoverage?.impressions, "Thumbnail impressions")} /><Metric label="Thumbnail CTR" value={video.ctr === null ? "—" : `${video.ctr}%`} note={coverageNote(snapshot?.metricCoverage?.ctr, baselineNote(video.baselineCtr))} accent={video.ctr !== null && video.baselineCtr[1] !== null && video.ctr > video.baselineCtr[1]} /></div>
    <div className="performance-page">
      <div className="panel-heading"><div><p className="section-kicker">Owned-channel performance</p><h2>Learn which brick to test next</h2></div><label className="select-like performance-select"><select value={videoId} onChange={(event) => { setLoadState("loading"); setVideoId(event.target.value); }} aria-label="Performance video">{snapshot?.receipt.mode === "live" && <option value={snapshot.video.id}>{snapshot.video.format} · {snapshot.video.title}</option>}{performanceVideos.map((item) => <option value={item.id} key={item.id}>{item.format} · {item.title}</option>)}</select><ChevronDown size={14} /></label></div>
      {snapshot && <p className="method-note"><Gauge size={13} /> Coverage: {snapshot.receipt.coverage} · {snapshot.receipt.note} {snapshot.dateRange ? `Retrieved for ${snapshot.dateRange.startDate}–${snapshot.dateRange.endDate}.` : ""}</p>}
      <section className="reach-card"><div><p className="section-kicker">Delayed reach reporting</p><h3>Impressions and thumbnail CTR</h3><p>Schedule the official YouTube Reporting job when the report type is configured. Google publishes these metrics later; the dashboard never fills the gap with estimates.</p></div><div className="reach-controls"><button className="button secondary" onClick={loadReportTypes}>List approved report types</button>{reportTypes.length > 0 && <select className="text-input" value={reportTypeId} onChange={(event) => setReportTypeId(event.target.value)} aria-label="Approved reach report type"><option value="">Select a report type…</option>{reportTypes.map((reportType) => <option value={reportType.id} key={reportType.id}>{reportType.name ?? reportType.id}</option>)}</select>}<button className="button secondary" onClick={scheduleReach} disabled={!reportTypeId}>Schedule reach report</button></div>{reportTypeMessage && <p className="demo-note left">{reportTypeMessage}</p>}{reachMessage && <p className="demo-note left">{reachMessage}</p>}{reachJobs.length > 0 && <div className="reach-jobs">{reachJobs.slice(0, 3).map((job) => <div className="reach-job" key={job.id}><span>{job.status}</span><small>{job.receipt.coverage} · due {job.firstReportDueAt ? new Date(job.firstReportDueAt).toLocaleDateString() : "not stated"}</small>{job.status === "pending" && <button className="button secondary" onClick={() => pollReach(job)}>Check report</button>}{job.status === "ready" && <button className="button secondary" onClick={() => ingestReach(job)}>Ingest report</button>}</div>)}</div>}</section>
      <section className="retention-card"><div className="chart-heading"><div><b>{video.title}</b><small>{video.format} · {Math.floor(video.durationSeconds / 60)}:{String(video.durationSeconds % 60).padStart(2, "0")}</small></div><span>Retention is format-aware, not a universal pass/fail.</span></div><RetentionChart points={video.retention} duration={video.durationSeconds} sponsor={video.sponsor} /><p className="demo-note left retention-coverage">{snapshot?.receipt.mode === "live" ? retentionNote : "Demo retention fixture · no owned-channel retention request made."}</p><div className="retention-summary"><span><b>{retention7 ?? "—"}%</b> at 7 sec</span><span><b>{retention30 ?? "—"}%</b> at 30 sec</span><span><b>{shift ? `${shift.change > 0 ? "+" : ""}${shift.change.toFixed(0)}%` : "—"}</b> largest shift</span></div></section>
      <div className="diagnosis-grid">{video.diagnoses.map((diagnosis) => <article className={`diagnosis-card state-${diagnosis.state.toLowerCase().replaceAll(" ", "-")}`} key={diagnosis.label}><span>{diagnosis.label}</span><div><b>{diagnosis.state}</b><p>{diagnosis.body}</p></div></article>)}</div>
      {video.sponsor && <p className="sponsor-note"><ShieldCheck size={14} /> {video.sponsor.note}</p>}
    </div>
  </>;
}

function RetentionChart({ points, duration, sponsor }: { points: typeof performanceVideos[number]["retention"]; duration: number; sponsor?: { start: number; end: number; note: string } }) {
  const coordinates = points.map((point) => `${(point.seconds / duration) * 100},${100 - point.percentage}`).join(" ");
  return <div className="chart-wrap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Audience retention curve"><defs><linearGradient id="retention-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ed6a3b" stopOpacity=".32" /><stop offset="100%" stopColor="#ed6a3b" stopOpacity="0" /></linearGradient></defs>{[25, 50, 75].map((value) => <line key={value} x1="0" x2="100" y1={value} y2={value} className="chart-gridline" />)}{sponsor && <rect x={(sponsor.start / duration) * 100} y="0" width={((sponsor.end - sponsor.start) / duration) * 100} height="100" className="sponsor-zone" />}<polygon points={`0,100 ${coordinates} 100,100`} fill="url(#retention-fill)" /><polyline points={coordinates} className="retention-line" /></svg><div className="chart-labels"><span>Start</span><span>{Math.floor(duration / 2 / 60)}:{String(Math.floor(duration / 2) % 60).padStart(2, "0")}</span><span>{Math.floor(duration / 60)}:{String(duration % 60).padStart(2, "0")}</span></div></div>;
}

function ResearchView() {
  const [sources, setSources] = useState<SourceRegistryEntry[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/source-registry", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Source registry request failed.");
        return response.json() as Promise<{ sources: SourceRegistryEntry[] }>;
      })
      .then(({ sources: nextSources }) => {
        setSources(nextSources);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setLoadState("error");
      });
    return () => controller.abort();
  }, []);

  return <div className="page-grid research-grid"><section className="page-main"><p className="section-kicker">Recent research</p><h2>Evidence before ideas</h2><p className="page-intro">Bring time-bound conversations into the production process without passing off attention signals as private performance data.</p><div className="research-prompt"><Search size={17} /><div><b>What are independent producers discussing about premium interview formats?</b><small>30-day research window · demo query</small></div><button className="button primary">Run research</button></div><div className="research-finding"><span>01</span><div><p className="block-label">Evidence cluster · demo</p><h3>Proof-first explanations are a repeatable response to “talking head” fatigue.</h3><p>ProducerOS will preserve the source URL, date, source status, and uncertainty before a producer approves this as a usable direction.</p><div className="finding-tags"><span>Cross-source pending</span><span>Human approval required</span></div></div></div><div className="research-finding"><span>02</span><div><p className="block-label">Research intake</p><h3>Import a reviewed Last30Days brief, then decide which evidence deserves a production experiment.</h3><p>Last30Days remains separate from ProducerOS. Its YouTube scraping routes are excluded.</p><div className="finding-tags"><span>Manual import</span><span>No data connector yet</span></div></div></div></section><aside className="page-aside"><p className="section-kicker">Source registry</p><h2>Policy-aware by design</h2><div className="source-registry">{loadState === "loading" && <p className="demo-note left">Loading source policy contract…</p>}{loadState === "error" && <p className="demo-note left">Source registry is unavailable. No local substitute is shown.</p>}{sources.map((source) => <div key={source.id}><span className={`source-state ${source.state}`}>{source.state.replaceAll("-", " ")}</span><b>{source.name}</b><small>{source.policy}</small></div>)}</div><p className="demo-note left">Crawl4AI can be used only for approved non-YouTube websites. The registry becomes persistent with the live integration.</p></aside></div>;
}

function Metric({ label, value, note, accent = false }: { label: string; value: string; note: string; accent?: boolean }) {
  return <div className={`metric ${accent ? "metric-accent" : ""}`}><span>{label}</span><div><b>{value}</b><small>{note}</small></div></div>;
}

function baselineNote(values: [number | null, number | null], suffix = "%") {
  return values[0] === null || values[1] === null ? "Baseline unavailable" : `Baseline ${values[0]}–${values[1]}${suffix}`;
}

function coverageNote(coverage: EvidenceCoverage | undefined, fallback: string) {
  if (!coverage) return fallback;
  if (coverage === "delayed") return "Delayed · Reporting API evidence pending";
  if (coverage === "unavailable") return "Unavailable · source did not supply this metric";
  if (coverage === "partial") return "Partial · inspect receipt";
  return `${coverage} · ${fallback}`;
}

function formatCompact(value: number | null) {
  if (value === null) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  return value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);
}

function formatDuration(value: number | null) {
  if (value === null) return "—";
  const minutes = Math.floor(value / 60);
  const seconds = Math.round(value % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
