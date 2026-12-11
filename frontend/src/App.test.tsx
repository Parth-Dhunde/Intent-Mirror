import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./lib/api";
import {
  createAnalysis,
  exampleAnalysis,
  exampleRewrite,
  exampleSimulation,
} from "./test/fixtures";

vi.mock("./lib/api", () => ({
  api: {
    health: vi.fn(),
    analyze: vi.fn(),
    simulate: vi.fn(),
    rewrite: vi.fn(),
  },
}));

const analyzeMock = vi.mocked(api.analyze);
const rewriteMock = vi.mocked(api.rewrite);
const simulateMock = vi.mocked(api.simulate);

async function loadExampleAndAnalyze() {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: /load it/i }));
  await user.click(
    screen.getByRole("button", { name: /analyze how this may be read/i }),
  );
  await screen.findByRole("tab", { name: /Readings/ });
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(api.health).mockResolvedValue({
    status: "ok",
    provider: "mock",
    phase: "phase-1",
    default_mode: "mock",
  });
  analyzeMock.mockResolvedValue(exampleAnalysis);
  rewriteMock.mockResolvedValue(exampleRewrite);
  simulateMock.mockResolvedValue(exampleSimulation);
});

describe("IntentMirror app", () => {
  it("loads the example, analyzes it, and renders highlighted evidence", async () => {
    await loadExampleAndAnalyze();

    expect(analyzeMock).toHaveBeenCalledTimes(1);
    expect(analyzeMock.mock.calls[0][0]).toMatchObject({
      message: "Fine. Do whatever you want.",
      relationship_type: "manager",
      redact_pii: false,
      force_analysis: false,
      include_context_comparison: true,
    });
    expect(analyzeMock.mock.calls[0][0].context).toHaveLength(1);

    expect(screen.getByText("Withdrawal under pressure")).toBeInTheDocument();
    expect(
      screen.getByText(/A very short reply plus open-ended permission/i),
    ).toBeInTheDocument();
    expect(document.querySelectorAll("mark").length).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: /Context/ })).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: /Simulator/ }),
    ).toBeInTheDocument();
  });

  it("requires a confirmed intent before rewriting and shows verification", async () => {
    const user = await loadExampleAndAnalyze();

    await user.click(screen.getByRole("tab", { name: /Rewrite/ }));

    expect(
      screen.getByRole("heading", { name: /What did you actually mean/i }),
    ).toBeInTheDocument();
    const confirmButton = screen.getByRole("button", {
      name: /Confirm intent/i,
    });
    expect(confirmButton).toBeDisabled();

    await user.click(
      screen.getByRole("radio", { name: /take responsibility/i }),
    );
    expect(confirmButton).toBeEnabled();
    await user.click(confirmButton);

    await screen.findByText("Meaning preservation verified");
    expect(rewriteMock).toHaveBeenCalledTimes(1);
    expect(rewriteMock.mock.calls[0][0]).toMatchObject({
      message: "Fine. Do whatever you want.",
      confirmed_intent:
        "I want them to take responsibility for the decision.",
      styles: ["direct", "warm", "formal"],
    });
    expect(
      screen.getByText(/I'm frustrated, so I'm stepping back/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/No added claims/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Formal" }));
    expect(
      screen.getByText(/I am frustrated with this situation/i),
    ).toBeInTheDocument();
  });

  it("blocks analysis UI for safety-flagged messages", async () => {
    analyzeMock.mockResolvedValue(
      createAnalysis({
        safety: {
          flagged: true,
          category: "threat",
          message: "This message appears to contain a threat.",
          policy:
            "IntentMirror does not optimize messages for harassment, threats, coercion, deception, or manipulation.",
        },
        interpretations: [],
        intent_options: [],
        clarification_questions: [],
        context_comparison: null,
        ambiguity: null,
      }),
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /load it/i }));
    await user.click(
      screen.getByRole("button", { name: /analyze how this may be read/i }),
    );

    expect(
      await screen.findByText(/can.t be optimized here/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
  });

  it("shows the low-risk state and can force a deeper analysis", async () => {
    analyzeMock.mockResolvedValue(
      createAnalysis({
        risk: {
          level: "low",
          score: 12,
          rationale:
            "The message is specific, polite, and has a clear next step.",
          should_analyze: false,
          triggers: [],
        },
        meta: {
          ...exampleAnalysis.meta,
          analysis_skipped: true,
        },
      }),
    );

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /load it/i }));
    await user.click(
      screen.getByRole("button", { name: /analyze how this may be read/i }),
    );

    expect(
      await screen.findByText("This message looks clear"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Analyze anyway/i }));

    await waitFor(() => expect(analyzeMock).toHaveBeenCalledTimes(2));
    expect(analyzeMock.mock.calls[1][0]).toMatchObject({
      force_analysis: true,
    });
  });

  it("marks results stale after the draft changes", async () => {
    const user = await loadExampleAndAnalyze();

    const draft = screen.getByLabelText(/Your draft/i);
    await user.type(draft, " Extra");

    expect(
      await screen.findByText(/Your draft or context changed/i),
    ).toBeInTheDocument();
  });

  it("runs reader simulations with the selected personas", async () => {
    const user = await loadExampleAndAnalyze();

    await user.click(screen.getByRole("tab", { name: /Simulator/ }));
    await user.click(
      screen.getByRole("button", { name: /Run 3 simulations/i }),
    );

    expect(
      await screen.findByText(/They may read this as frustration/i),
    ).toBeInTheDocument();
    expect(simulateMock).toHaveBeenCalledTimes(1);
    expect(simulateMock.mock.calls[0][0]).toMatchObject({
      message: "Fine. Do whatever you want.",
      personas: ["manager", "peer", "customer"],
      confirmed_intent: null,
    });
  });

  it("has a theme toggle in the header", async () => {
    const user = userEvent.setup();
    render(<App />);

    const banner = screen.getByRole("banner");
    const toggle = within(banner).getByRole("button", {
      name: /Switch to (dark|light) theme/,
    });
    const wasDark = document.documentElement.classList.contains("dark");
    await user.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(!wasDark);
  });

  it("shows the original and the rewrite side by side with a copy action", async () => {
    const user = await loadExampleAndAnalyze();

    await user.click(screen.getByRole("tab", { name: /Rewrite/ }));
    await user.click(
      screen.getByRole("radio", { name: /take responsibility/i }),
    );
    await user.click(screen.getByRole("button", { name: /Confirm intent/i }));
    await screen.findByText("Meaning preservation verified");

    expect(screen.getByRole("region", { name: "Original" })).toBeInTheDocument();
    const rewrite = screen.getByRole("region", { name: "Rewrite" });
    await user.click(
      within(rewrite).getByRole("button", { name: "Copy rewrite" }),
    );
    expect(
      await within(rewrite).findByRole("button", { name: "Copied to clipboard" }),
    ).toBeInTheDocument();
  });
});
