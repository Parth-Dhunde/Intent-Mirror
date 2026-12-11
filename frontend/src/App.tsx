import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGroup, MotionConfig, motion } from "motion/react";
import { api } from "./lib/api";
import { useTheme } from "./lib/theme";
import { fadeUp, staggerContainer } from "./lib/motion";
import type {
  AnalyzeResponse,
  ContextMessage,
  PersonaId,
  RelationshipType,
  RewriteResponse,
  SimulationResponse,
} from "./lib/types";
import { Header } from "./components/Header";
import { ComposerPanel } from "./components/ComposerPanel";
import { PrivacyCard } from "./components/PrivacyCard";
import { RiskCard } from "./components/RiskCard";
import { Tabs } from "./components/Tabs";
import type { TabDefinition } from "./components/Tabs";
import { InterpretationsPanel } from "./components/InterpretationsPanel";
import { ComparisonPanel } from "./components/ComparisonPanel";
import { SimulatorPanel } from "./components/SimulatorPanel";
import { RewritePanel } from "./components/RewritePanel";
import {
  AnalysisSkeleton,
  IdleState,
  LowRiskPanel,
  SafetyPanel,
  StaleBanner,
} from "./components/States";
import {
  MessageSquare,
  MirrorMark,
  Split,
  Users,
  Wand,
} from "./components/Icons";
import { Badge } from "./components/ui";

type TabKey = "interpretations" | "comparison" | "simulator" | "rewrite";

const EXAMPLE_DRAFT = "Fine. Do whatever you want.";

const EXAMPLE_CONTEXT: ContextMessage[] = [
  {
    id: "ctx_example_decision",
    role: "recipient",
    content:
      "Hey, can we push the launch review to Monday? I know we agreed on Friday, but the QA pass is taking longer than expected.",
    include: true,
  },
];

function newContextId(): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `ctx_${random}`;
}

function cleanContext(context: ContextMessage[]): ContextMessage[] {
  return context
    .filter((message) => message.content.trim().length > 0)
    .map((message) => ({ ...message, content: message.content.trim() }));
}

function buildSignature(
  draft: string,
  context: ContextMessage[],
  relationship: RelationshipType,
  redactPii: boolean,
): string {
  return JSON.stringify({
    draft: draft.trim(),
    context: cleanContext(context).map(({ role, content, include }) => ({
      role,
      content,
      include,
    })),
    relationship,
    redactPii,
  });
}

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Please try again.";
}

export default function App() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [draft, setDraft] = useState("");
  const [context, setContext] = useState<ContextMessage[]>([]);
  const [relationship, setRelationship] = useState<RelationshipType>("unknown");
  const [redactPii, setRedactPii] = useState(false);

  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [lastSignature, setLastSignature] = useState<string | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [piiCount, setPiiCount] = useState(0);

  const [activeTab, setActiveTab] = useState<TabKey>("interpretations");

  const [simulation, setSimulation] = useState<SimulationResponse | null>(null);
  const [simulationLoading, setSimulationLoading] = useState(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);

  const [confirmedIntent, setConfirmedIntent] = useState("");
  const [rewrites, setRewrites] = useState<RewriteResponse | null>(null);
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);

  const [provider, setProvider] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);

  const inputVersion = useRef(0);
  const analysisToken = useRef(0);
  const simulationToken = useRef(0);
  const rewriteToken = useRef(0);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .health()
      .then((health) => {
        if (cancelled) return;
        setProvider(health.provider);
        setOnline(true);
      })
      .catch(() => {
        if (cancelled) return;
        setOnline(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentSignature = useMemo(
    () => buildSignature(draft, context, relationship, redactPii),
    [draft, context, relationship, redactPii],
  );
  const isStale = Boolean(
    analysis && lastSignature && currentSignature !== lastSignature,
  );

  function invalidateGenerated() {
    inputVersion.current += 1;
    setSimulation(null);
    setSimulationError(null);
    setRewrites(null);
    setRewriteError(null);
    setConfirmedIntent("");
    setPiiCount(0);
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    setAnalysisError(null);
    invalidateGenerated();
  }

  function handleContextChange(id: string, patch: Partial<ContextMessage>) {
    setContext((current) =>
      current.map((message) =>
        message.id === id ? { ...message, ...patch } : message,
      ),
    );
    setAnalysisError(null);
    invalidateGenerated();
  }

  function handleAddContext() {
    if (context.length >= 30) return;
    setContext((current) => [
      ...current,
      { id: newContextId(), role: "recipient", content: "", include: true },
    ]);
  }

  function handleRemoveContext(id: string) {
    setContext((current) => current.filter((message) => message.id !== id));
    setAnalysisError(null);
    invalidateGenerated();
  }

  function handleClearContext() {
    setContext([]);
    setAnalysisError(null);
    invalidateGenerated();
  }

  function handleRelationshipChange(value: RelationshipType) {
    setRelationship(value);
    setAnalysisError(null);
    invalidateGenerated();
  }

  function handleRedactChange(value: boolean) {
    setRedactPii(value);
    setAnalysisError(null);
    invalidateGenerated();
  }

  function cancelPendingRequests() {
    analysisToken.current += 1;
    setAnalysisLoading(false);
    simulationToken.current += 1;
    setSimulationLoading(false);
    rewriteToken.current += 1;
    setRewriteLoading(false);
  }

  function loadExample() {
    cancelPendingRequests();
    inputVersion.current += 1;
    setDraft(EXAMPLE_DRAFT);
    setContext(EXAMPLE_CONTEXT.map((message) => ({ ...message })));
    setRelationship("manager");
    setRedactPii(false);
    setAnalysis(null);
    setLastSignature(null);
    setAnalysisError(null);
    setPiiCount(0);
    setActiveTab("interpretations");
    setSimulation(null);
    setSimulationError(null);
    setRewrites(null);
    setRewriteError(null);
    setConfirmedIntent("");
    window.setTimeout(() => {
      document.getElementById("draft")?.focus();
    }, 0);
  }

  function clearEverything() {
    cancelPendingRequests();
    inputVersion.current += 1;
    setDraft("");
    setContext([]);
    setRelationship("unknown");
    setRedactPii(false);
    setAnalysis(null);
    setLastSignature(null);
    setAnalysisError(null);
    setPiiCount(0);
    setActiveTab("interpretations");
    setSimulation(null);
    setSimulationError(null);
    setRewrites(null);
    setRewriteError(null);
    setConfirmedIntent("");
    window.setTimeout(() => {
      document.getElementById("draft")?.focus();
    }, 0);
  }

  async function handleAnalyze(force = false) {
    if (!draft.trim()) return;

    const token = analysisToken.current + 1;
    analysisToken.current = token;
    const version = inputVersion.current;
    const clean = cleanContext(context);
    const signature = buildSignature(draft, context, relationship, redactPii);

    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysis(null);
    setLastSignature(null);
    setPiiCount(0);
    setSimulation(null);
    setSimulationError(null);
    setRewrites(null);
    setRewriteError(null);
    setConfirmedIntent("");

    try {
      const response = await api.analyze({
        message: draft,
        context: clean,
        relationship_type: relationship,
        redact_pii: redactPii,
        force_analysis: force,
        include_context_comparison: true,
      });
      if (
        analysisToken.current !== token ||
        inputVersion.current !== version
      ) {
        return;
      }
      setAnalysis(response);
      setLastSignature(signature);
      setPiiCount(response.pii.count);
      if (!response.safety.flagged) {
        setActiveTab("interpretations");
      }
    } catch (error) {
      if (analysisToken.current !== token) return;
      setAnalysisError(messageOf(error));
    } finally {
      if (analysisToken.current === token) {
        setAnalysisLoading(false);
      }
    }
  }

  async function handleSimulate(personas: PersonaId[]) {
    if (!draft.trim() || personas.length === 0) return;

    const token = simulationToken.current + 1;
    simulationToken.current = token;
    const version = inputVersion.current;
    const clean = cleanContext(context);

    setSimulationLoading(true);
    setSimulationError(null);

    try {
      const response = await api.simulate({
        message: draft,
        context: clean,
        relationship_type: relationship,
        personas,
        confirmed_intent: confirmedIntent || null,
        redact_pii: redactPii,
      });
      if (
        simulationToken.current !== token ||
        inputVersion.current !== version
      ) {
        return;
      }
      setSimulation(response);
      setPiiCount(response.pii.count);
    } catch (error) {
      if (simulationToken.current !== token) return;
      setSimulationError(messageOf(error));
    } finally {
      if (simulationToken.current === token) {
        setSimulationLoading(false);
      }
    }
  }

  async function runRewrite(intent: string) {
    if (!draft.trim() || intent.trim().length < 3) return;

    const token = rewriteToken.current + 1;
    rewriteToken.current = token;
    const version = inputVersion.current;
    const clean = cleanContext(context);

    setRewriteLoading(true);
    setRewriteError(null);
    setRewrites(null);

    try {
      const response = await api.rewrite({
        message: draft,
        context: clean,
        relationship_type: relationship,
        confirmed_intent: intent.trim(),
        styles: ["direct", "warm", "formal"],
        redact_pii: redactPii,
      });
      if (rewriteToken.current !== token || inputVersion.current !== version) {
        return;
      }
      setRewrites(response);
      setPiiCount(response.pii.count);
    } catch (error) {
      if (rewriteToken.current !== token) return;
      setRewriteError(messageOf(error));
    } finally {
      if (rewriteToken.current === token) {
        setRewriteLoading(false);
      }
    }
  }

  function handleConfirmIntent(intent: string) {
    if (isStale) {
      setRewriteError(
        "Your draft or context changed. Re-analyze before generating rewrites.",
      );
      return;
    }
    if (intent.trim().length < 3) return;
    setConfirmedIntent(intent.trim());
    setActiveTab("rewrite");
    void runRewrite(intent);
  }

  function handleEditIntent() {
    rewriteToken.current += 1;
    setRewriteLoading(false);
    setConfirmedIntent("");
    setRewrites(null);
    setRewriteError(null);
  }

  function handleRegenerate() {
    if (isStale) {
      setRewriteError(
        "Your draft or context changed. Re-analyze before generating rewrites.",
      );
      return;
    }
    if (!confirmedIntent) return;
    void runRewrite(confirmedIntent);
  }

  useEffect(() => {
    if (!analysis || analysisLoading) return;
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    resultsRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }, [analysis, analysisLoading]);

  const tabs: TabDefinition<TabKey>[] = [
    {
      id: "interpretations",
      label: "Readings",
      icon: <MessageSquare className="h-3.5 w-3.5" />,
      count: analysis?.interpretations.length,
    },
    {
      id: "comparison",
      label: "Context",
      icon: <Split className="h-3.5 w-3.5" />,
    },
    {
      id: "simulator",
      label: "Simulator",
      icon: <Users className="h-3.5 w-3.5" />,
      preview: true,
    },
    {
      id: "rewrite",
      label: "Rewrite",
      icon: <Wand className="h-3.5 w-3.5" />,
    },
  ];

  const showFullAnalysis =
    analysis && !analysis.safety.flagged && !analysis.meta.analysis_skipped;

  const panels = analysis
    ? {
        interpretations: <InterpretationsPanel analysis={analysis} />,
        comparison: <ComparisonPanel analysis={analysis} />,
        simulator: (
          <SimulatorPanel
            simulation={simulation}
            loading={simulationLoading}
            error={simulationError}
            onSimulate={(personas) => void handleSimulate(personas)}
          />
        ),
        rewrite: (
          <RewritePanel
            analysis={analysis}
            confirmedIntent={confirmedIntent}
            rewrites={rewrites}
            loading={rewriteLoading}
            error={rewriteError}
            onConfirmIntent={handleConfirmIntent}
            onEditIntent={handleEditIntent}
            onRegenerate={handleRegenerate}
          />
        ),
      }
    : null;

  const announcement = analysisLoading
    ? "Analyzing the message."
    : simulationLoading
      ? "Running reader simulations."
      : rewriteLoading
        ? "Rewriting and verifying."
        : analysis
          ? `Analysis complete. ${analysis.interpretations.length} readings.`
          : "";

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        <Header
          provider={provider}
          online={online}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 sm:px-6 lg:px-8">
          <motion.section
            className="flex flex-col gap-5 pb-6 pt-8 sm:pb-8 sm:pt-12 lg:flex-row lg:items-end lg:justify-between"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            <div className="max-w-3xl">
              <motion.p variants={fadeUp} className="eyebrow">
                IntentMirror · Phase 1 workspace
              </motion.p>
              <motion.h1
                variants={fadeUp}
                className="text-balance mt-3 font-display text-[2rem] font-bold leading-[1.1] tracking-tighter text-ink sm:text-[2.6rem]"
              >
                Say what you mean.{" "}
                <span className="text-ink-soft">See what it could mean to them.</span>
              </motion.h1>
              <motion.p
                variants={fadeUp}
                className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-[15px]"
              >
                A private space to stress-test a message: plausible readings, honest
                uncertainty, context effects, and rewrites that keep your confirmed
                meaning.
              </motion.p>
            </div>
            <motion.ul
              variants={fadeUp}
              className="hidden shrink-0 flex-wrap justify-end gap-1.5 lg:flex"
              aria-label="Principles"
            >
              {["No mind-reading", "Intent-anchored", "Verified rewrites"].map(
                (label) => (
                  <li key={label}>
                    <Badge tone="neutral" dot>
                      {label}
                    </Badge>
                  </li>
                ),
              )}
            </motion.ul>
          </motion.section>

          <div className="grid items-start gap-5 lg:grid-cols-[400px_minmax(0,1fr)] xl:gap-6">
            <motion.aside
              variants={fadeUp}
              initial="hidden"
              animate="show"
              transition={{ delay: 0.08 }}
              className="scrollbar-thin space-y-4 lg:sticky lg:top-[5rem] lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:p-1 lg:-m-1"
            >
              <ComposerPanel
                draft={draft}
                onDraftChange={handleDraftChange}
                context={context}
                onContextChange={handleContextChange}
                relationship={relationship}
                onRelationshipChange={handleRelationshipChange}
                onAnalyze={() => void handleAnalyze(false)}
                onLoadExample={loadExample}
                onAddContext={handleAddContext}
                onRemoveContext={handleRemoveContext}
                onClearContext={handleClearContext}
                analyzing={analysisLoading}
                error={analysisError}
                onDismissError={() => setAnalysisError(null)}
                isStale={isStale}
              />
              <PrivacyCard
                redactPii={redactPii}
                onRedactPiiChange={handleRedactChange}
                piiCount={piiCount}
                onClear={clearEverything}
              />
            </motion.aside>

            <section
              aria-label="Analysis workspace"
              className="min-w-0 space-y-4 scroll-mt-20"
              ref={resultsRef}
            >
              <p className="sr-only" aria-live="polite">
                {announcement}
              </p>

              <LayoutGroup>
                {isStale && analysis ? (
                  <motion.div layout="position" key="stale">
                    <StaleBanner onRerun={() => void handleAnalyze(false)} />
                  </motion.div>
                ) : null}

                {analysisLoading ? (
                  <motion.div
                    key="loading"
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    <AnalysisSkeleton />
                  </motion.div>
                ) : null}

                {!analysisLoading && !analysis ? (
                  <motion.div
                    key="idle"
                    layout="position"
                    variants={fadeUp}
                    initial="hidden"
                    animate="show"
                    transition={{ delay: 0.12 }}
                  >
                    <IdleState onExample={loadExample} />
                  </motion.div>
                ) : null}

                {!analysisLoading && analysis?.safety.flagged ? (
                  <SafetyPanel safety={analysis.safety} />
                ) : null}

                {!analysisLoading &&
                analysis &&
                !analysis.safety.flagged &&
                analysis.meta.analysis_skipped ? (
                  <LowRiskPanel
                    risk={analysis.risk}
                    onForce={() => void handleAnalyze(true)}
                    loading={analysisLoading}
                  />
                ) : null}

                {!analysisLoading && showFullAnalysis && panels ? (
                  <motion.div
                    key={analysis.request_id}
                    layout="position"
                    className="space-y-4"
                    variants={staggerContainer}
                    initial="hidden"
                    animate="show"
                  >
                    <motion.div variants={fadeUp}>
                      <RiskCard risk={analysis.risk} />
                    </motion.div>
                    <motion.div variants={fadeUp}>
                      <Tabs
                        tabs={tabs}
                        active={activeTab}
                        onChange={setActiveTab}
                        panels={panels}
                        label="Analysis views"
                      />
                    </motion.div>
                  </motion.div>
                ) : null}
              </LayoutGroup>
            </section>
          </div>
        </main>

        <footer className="border-t border-line">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-6 text-[11px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p className="flex items-center gap-2">
              <MirrorMark className="h-4 w-4 shrink-0 text-accent" />
              Interpretations are plausible readings, not facts about people. No
              accounts, database, or telemetry.
            </p>
            <p className="shrink-0">
              Phase 1 · {provider ? provider.replace(/_/g, " ") : "local demo"} · Your
              conversation is not saved.
            </p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
