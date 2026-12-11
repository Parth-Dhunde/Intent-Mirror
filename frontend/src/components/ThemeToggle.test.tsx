import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "./ThemeToggle";
import { THEME_STORAGE_KEY, useTheme } from "../lib/theme";

function Harness() {
  const { theme, toggle } = useTheme();
  return <ThemeToggle theme={theme} onToggle={toggle} />;
}

function mockSystemDark(dark: boolean) {
  vi.mocked(window.matchMedia).mockImplementation((query: string) => ({
    matches: dark && query.includes("prefers-color-scheme: dark"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const root = document.documentElement;

beforeEach(() => {
  window.localStorage.clear();
  root.className = "";
  mockSystemDark(false);
});

afterEach(() => {
  mockSystemDark(false);
});

describe("ThemeToggle", () => {
  it("defaults to the system preference when nothing is stored", () => {
    mockSystemDark(true);
    render(<Harness />);

    expect(root).toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light theme" }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("uses light when the system prefers light", () => {
    render(<Harness />);

    expect(root).not.toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeInTheDocument();
  });

  it("toggles the theme, updates the label and remembers the choice", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Switch to dark theme" }));

    expect(root).toHaveClass("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light theme" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Switch to light theme" }));

    expect(root).not.toHaveClass("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("a stored choice overrides the system preference on the next load", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "light");
    mockSystemDark(true);

    render(<Harness />);

    expect(root).not.toHaveClass("dark");
    expect(
      screen.getByRole("button", { name: "Switch to dark theme" }),
    ).toBeInTheDocument();
  });

  it("is reachable and operable with the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.tab();
    const button = screen.getByRole("button", { name: "Switch to dark theme" });
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(root).toHaveClass("dark");
  });
});
