import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { FinanceLoader, FinanceSpinner } from "@/components/ui/finance-loader";

describe("<FinanceLoader />", () => {
  it("renders the default loading message", () => {
    render(<FinanceLoader />);
    expect(screen.getByText(/crunching the numbers/i)).toBeInTheDocument();
  });

  it("renders a custom message when provided", () => {
    render(<FinanceLoader message="Loading invoices…" />);
    expect(screen.getByText("Loading invoices…")).toBeInTheDocument();
  });

  it("renders the rupee glyph for branding", () => {
    render(<FinanceLoader />);
    expect(screen.getByText("₹")).toBeInTheDocument();
  });
});

describe("<FinanceSpinner />", () => {
  it("renders without crashing and accepts a className", () => {
    const { container } = render(<FinanceSpinner className="custom" />);
    const spinner = container.querySelector("span");
    expect(spinner).not.toBeNull();
    expect(spinner?.className).toMatch(/custom/);
  });
});
