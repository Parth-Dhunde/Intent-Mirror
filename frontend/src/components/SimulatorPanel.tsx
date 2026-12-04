import { useState } from "react";
import type { PersonaId, SimulationResponse } from "../lib/types";
import { likelihoodMeta, personaOptions } from "../lib/format";
import { Users } from "./Icons";
import { Badge, Button, Card, Disclosure } from "./ui";
import { Caveat, SafetyPanel } from "./States";
import { cx } from "../lib/cx";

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
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="eyebrow">Reader simulator</p>
                <Badge tone="outline">Preview</Badge>
              </div>
              <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-ink">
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
                    "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2",
                    checked
                      ? "border-accent/35 bg-accent-soft/40"
                      : "border-line bg-surface-2/40 hover:border-line-strong",
                  )}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded border-line-strong accent-accent focus:ring-accent"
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

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            onClick={() => onSimulate(selected)}
            disabled={selected.length === 0}
            loading={loading}
          >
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

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-danger/20 bg-danger-soft px-3 py-2 text-xs leading-relaxed text-danger"
          >
            {error}
          </p>
        ) : null}

        {resultsAreStale ? (
          <p className="mt-3 rounded-xl border border-amber/20 bg-amber-soft px-3 py-2 text-xs text-amber">
            Reader selection changed. Run again to refresh these results.
          </p>
        ) : null}
      </Card>

      {loading && !simulation ? (
        <div className="grid gap-3 md:grid-cols-2" aria-hidden="true">
          {selected.map((persona) => (
            <Card key={persona} className="panel-pad">
              <div className="h-4 w-24 animate-pulse rounded-full bg-surface-2" />
              <div className="mt-4 h-3 w-full animate-pulse rounded-full bg-surface-2" />
              <div className="mt-2 h-3 w-5/6 animate-pulse rounded-full bg-surface-2" />
              <div className="mt-2 h-3 w-2/3 animate-pulse rounded-full bg-surface-2" />
            </Card>
          ))}
        </div>
      ) : null}

      {simulation ? (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            {simulation.simulations.map((item) => {
              const confidence = likelihoodMeta[item.confidence];
              return (
                <Card
                  key={item.persona_id}
                  className="animate-fade-up overflow-hidden border-dashed"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/50 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-md bg-accent-soft text-accent">
                        <Users className="h-3.5 w-3.5" />
                      </span>
                      <h3 className="text-xs font-semibold text-ink">
                        {item.persona_label}
                      </h3>
                    </div>
                    <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">
                      Simulated
                    </span>
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Likely reading
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-ink">
                        {item.likely_reading}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Possible emotional effect
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                        {item.emotional_effect}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                        Evidence
                      </p>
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
                    <div className="rounded-xl bg-mint-soft/60 px-3 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-mint">
                        What could help
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                        {item.what_could_help}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] ${confidence.chip}`}
                      >
                        {confidence.label}
                      </span>
                      <span className="text-[10px] italic text-muted">
                        {item.caveat}
                      </span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Caveat tone="amber">{simulation.meta.simulation_notice}</Caveat>
        </>
      ) : null}

      {!simulation && !loading ? (
        <Card className="panel-pad">
          <p className="text-sm leading-relaxed text-muted">
            Pick a few readers and run a simulation. This never claims to know a
            real person’s reaction — it only surfaces plausible readings worth
            checking.
          </p>
        </Card>
      ) : null}
    </div>
  );
}
