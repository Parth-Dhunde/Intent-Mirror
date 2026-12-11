import { useState } from "react";
import type { PersonaId, SimulationResponse } from "../lib/types";
import { likelihoodMeta, personaOptions } from "../lib/format";
import { motion } from "motion/react";
import { Users } from "./Icons";
import { Badge, Button, Card, Disclosure, IconTile, Skeleton, StepMeter } from "./ui";
import { Caveat, EmptyState, ErrorNotice, SafetyPanel } from "./States";
import { cx } from "../lib/cx";
import { staggerContainer, staggerItem } from "../lib/motion";

const DEFAULT_PERSONAS: PersonaId[] = ["manager", "peer", "customer"];

export function SimulatorPanel({
  simulation,
  loading,
  error,
  onSimulate,
}: {
  simulation: SimulationResponse | null;
  loading: boolean;
  error: string | null;
  onSimulate: (personas: PersonaId[]) => void;
}) {
  const [selected, setSelected] = useState<PersonaId[]>(DEFAULT_PERSONAS);

  function togglePersona(id: PersonaId) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((persona) => persona !== id)
        : [...current, id],
    );
  }

  const resultIds = simulation
    ? [...simulation.simulations.map((item) => item.persona_id)].sort().join(",")
    : "";
  const selectionIds = [...selected].sort().join(",");
  const resultsAreStale = Boolean(simulation) && resultIds !== selectionIds;

  if (simulation?.safety.flagged) {
    return <SafetyPanel safety={simulation.safety} />;
  }

  return (
    <div className="space-y-4">
      <Card className="panel-pad">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <IconTile>
              <Users className="h-5 w-5" />
            </IconTile>
            <div>
              <div className="flex items-center gap-2">
                <p className="eyebrow">Reader simulator</p>
                <Badge tone="outline">Preview</Badge>
              </div>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-ink">
                How might different readers take it?
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                Illustrative personas, not measurements. Each reading is a
                hypothesis grounded in the visible text.
              </p>
            </div>
          </div>
          <Disclosure summary="Why use this?">
            Personas expose blind spots: what feels neutral to you may read as
            terse, ominous, or overly formal to someone with different expectations.
          </Disclosure>
        </div>

        <fieldset className="mt-5">
          <legend className="label">Choose readers</legend>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {personaOptions.map((persona) => {
              const checked = selected.includes(persona.id);
              return (
                <label
                  key={persona.id}
                  className={cx(
                    "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-[border-color,background-color] duration-150 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-surface",
                    checked
                      ? "border-accent/50 bg-accent-soft"
                      : "border-line bg-surface-2/40 hover:border-line-strong",
                  )}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded accent-accent focus:outline-none"
                    checked={checked}
                    onChange={() => togglePersona(persona.id)}
                  />
                  <span>
                    <span className="block text-xs font-semibold text-ink">
                      {persona.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">
                      {persona.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
          <Button
            variant="primary"
            onClick={() => onSimulate(selected)}
            disabled={selected.length === 0}
            loading={loading}
          >
            {!loading ? <Users className="h-4 w-4" /> : null}
            {loading
              ? "Simulating…"
              : `Run ${selected.length || ""} simulation${selected.length === 1 ? "" : "s"}`}
          </Button>
          <span className="text-[11px] text-muted">
            {selected.length === 0
              ? "Select at least one reader."
              : "One pass per reader. Results are illustrative."}
          </span>
        </div>

        {error ? <ErrorNotice className="mt-3">{error}</ErrorNotice> : null}

        {resultsAreStale ? (
          <p className="mt-3 rounded-xl border border-amber/30 bg-amber-soft px-3 py-2 text-xs text-amber">
            Reader selection changed. Run again to refresh these results.
          </p>
        ) : null}
      </Card>

      {loading && !simulation ? (
        <div className="grid gap-3 md:grid-cols-2" aria-hidden="true">
          {selected.map((persona) => (
            <Card key={persona} className="panel-pad">
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded-md" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="mt-5 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-5/6" />
              <Skeleton className="mt-2 h-3 w-2/3" />
              <Skeleton className="mt-5 h-12 w-full rounded-xl" />
            </Card>
          ))}
        </div>
      ) : null}

      {simulation ? (
        <>
          <motion.div
            className="grid gap-3 md:grid-cols-2"
            variants={staggerContainer}
            initial="hidden"
            animate="show"
          >
            {simulation.simulations.map((item, index) => {
              const confidence = likelihoodMeta[item.confidence];
              return (
                <motion.article
                  key={item.persona_id}
                  variants={staggerItem}
                  className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
                  aria-label={`${item.persona_label} simulation`}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <IconTile size="sm">
                        <Users className="h-3.5 w-3.5" />
                      </IconTile>
                      <h3 className="text-sm font-semibold text-ink">
                        {item.persona_label}
                      </h3>
                    </div>
                    <Badge tone="outline">Simulated</Badge>
                  </div>

                  <div className="space-y-3.5 p-4">
                    <div>
                      <p className="kicker">Likely reading</p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">
                        {item.likely_reading}
                      </p>
                    </div>
                    <div>
                      <p className="kicker">Possible emotional effect</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                        {item.emotional_effect}
                      </p>
                    </div>
                    <div>
                      <p className="kicker">Evidence</p>
                      <ul className="mt-1 space-y-1">
                        {item.evidence.map((quote) => (
                          <li
                            key={quote}
                            className="text-xs italic leading-relaxed text-ink-soft"
                          >
                            “{quote}”
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-mint/25 bg-mint-soft px-3 py-2.5">
                      <p className="kicker text-mint">What could help</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                        {item.what_could_help}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                      <div className="flex items-center gap-2">
                        <StepMeter
                          steps={3}
                          filled={confidence.rank}
                          barClassName={confidence.bar}
                          label={confidence.label}
                          delay={0.15 + index * 0.05}
                        />
                        <span className="text-[11px] font-medium text-ink-soft">
                          {confidence.label}
                        </span>
                      </div>
                      <span className="text-[11px] italic text-muted">
                        {item.caveat}
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>

          <Caveat tone="amber">{simulation.meta.simulation_notice}</Caveat>
        </>
      ) : null}

      {!simulation && !loading ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No simulations yet"
          body="Pick a few readers and run a simulation. This never claims to know a real person’s reaction — it only surfaces plausible readings worth checking."
        />
      ) : null}
    </div>
  );
}
