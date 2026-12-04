import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Tabs } from "./Tabs";
import type { TabDefinition } from "./Tabs";

type TabId = "one" | "two" | "three";

const tabs: TabDefinition<TabId>[] = [
  { id: "one", label: "First", icon: <span /> },
  { id: "two", label: "Second", icon: <span />, count: 2 },
  { id: "three", label: "Third", icon: <span /> },
];

function Harness() {
  const [active, setActive] = useState<TabId>("one");
  return (
    <Tabs
      tabs={tabs}
      active={active}
      onChange={setActive}
      label="Test views"
      panels={{
        one: <p>First panel content</p>,
        two: <p>Second panel content</p>,
        three: <p>Third panel content</p>,
      }}
    />
  );
}

describe("Tabs", () => {
  it("switches panels on click and hides inactive panels", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(
      screen.getByRole("tabpanel", { name: /First/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("tabpanel", { name: /Second/ }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Second/ }));

    expect(screen.getByRole("tabpanel", { name: /Second/ })).toBeVisible();
    expect(
      screen.queryByRole("tabpanel", { name: /First/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Second/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("supports roving focus with arrow keys, Home, and End", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const first = screen.getByRole("tab", { name: "First" });
    first.focus();
    await user.keyboard("{ArrowRight}");

    const second = screen.getByRole("tab", { name: /Second/ });
    expect(second).toHaveFocus();
    expect(second).toHaveAttribute("aria-selected", "true");

    await user.keyboard("{End}");
    expect(screen.getByRole("tab", { name: "Third" })).toHaveFocus();

    await user.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: "First" })).toHaveFocus();
  });
});
