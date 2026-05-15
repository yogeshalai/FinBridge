import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

describe("<Button />", () => {
  it("renders children", () => {
    render(<Button>Approve</Button>);
    expect(screen.getByRole("button", { name: /approve/i })).toBeInTheDocument();
  });

  it("supports variants without throwing", () => {
    const variants = [
      "default",
      "destructive",
      "outline",
      "secondary",
      "ghost",
      "link",
      "gradient",
      "success",
    ] as const;
    for (const v of variants) {
      const { unmount } = render(<Button variant={v}>x</Button>);
      expect(screen.getByRole("button")).toBeInTheDocument();
      unmount();
    }
  });

  it("fires onClick", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Approve</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("respects the disabled attribute", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Approve
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("<Badge />", () => {
  it("renders with text", () => {
    render(<Badge>Accepted</Badge>);
    expect(screen.getByText(/accepted/i)).toBeInTheDocument();
  });
});

describe("<Input />", () => {
  it("accepts user input", async () => {
    render(<Input placeholder="Vendor" />);
    const input = screen.getByPlaceholderText("Vendor") as HTMLInputElement;
    await userEvent.type(input, "SteelCorp");
    expect(input.value).toBe("SteelCorp");
  });
});
