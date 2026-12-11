import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  AnimatedBar,
  AnimatedNumber,
  Button,
  CopyButton,
  StepMeter,
  Textarea,
  Tooltip,
} from "./ui";

describe("Button", () => {
  it("shows an inline loading state and blocks clicks while loading", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button variant="primary" loading onClick={onClick}>
        Analyze
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Analyze" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("CopyButton", () => {
  it("copies the text and confirms with “Copied”", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);

    render(<CopyButton text="Hello there" id="copy-test" label="Copy rewrite" />);
    await user.click(screen.getByRole("button", { name: "Copy rewrite" }));

    expect(writeText).toHaveBeenCalledWith("Hello there");
    expect(
      await screen.findByRole("button", { name: "Copied to clipboard" }),
    ).toHaveTextContent("Copied");
  });
});

describe("Tooltip", () => {
  it("appears on focus, describes the trigger, and closes on Escape", async () => {
    const user = userEvent.setup();
    render(
      <Tooltip content="Helpful detail">
        <button type="button">Trigger</button>
      </Tooltip>,
    );

    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await user.tab();

    const tooltip = await screen.findByRole("tooltip");
    expect(tooltip).toHaveTextContent("Helpful detail");
    expect(screen.getByRole("button", { name: "Trigger" })).toHaveAttribute(
      "aria-describedby",
      tooltip.id,
    );

    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Trigger" })).not.toHaveAttribute(
      "aria-describedby",
    );
  });
});

describe("animated values", () => {
  it("exposes the final number to assistive tech immediately", () => {
    render(<AnimatedNumber value={82} />);
    expect(screen.getByText("82", { selector: ".sr-only" })).toBeInTheDocument();
  });

  it("reports the real value on the bar meter", () => {
    render(<AnimatedBar value={64} barClassName="bg-accent" aria-label="Risk" />);
    expect(screen.getByRole("meter", { name: "Risk" })).toHaveAttribute(
      "aria-valuenow",
      "64",
    );
  });

  it("labels the step meter with its category", () => {
    render(
      <StepMeter steps={3} filled={2} barClassName="bg-amber" label="Medium likelihood" />,
    );
    expect(
      screen.getByRole("img", { name: "Medium likelihood" }),
    ).toBeInTheDocument();
  });
});

describe("Textarea", () => {
  it("forwards props and the field styles", () => {
    render(<Textarea aria-label="Draft" defaultValue="hi" />);
    const field = screen.getByRole("textbox", { name: "Draft" });
    expect(field).toHaveValue("hi");
    expect(field).toHaveClass("field");
  });
});
