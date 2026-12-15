import { render, screen } from "@testing-library/react";
import { SpeedChart } from "./speed-chart";
import type { PsiMetric } from "@/lib/types";

const metrics: PsiMetric[] = [
  { id: "lcp", label: "Largest Contentful Paint", value: "2.1 s", score: 92 },
  { id: "cls", label: "Cumulative Layout Shift", value: "0.18", score: 61 },
  { id: "tbt", label: "Total Blocking Time", value: "540 ms", score: 24 },
];

describe("SpeedChart", () => {
  it("shows an empty-state message when there are no metrics", () => {
    render(<SpeedChart metrics={[]} />);
    expect(
      screen.getByText(/No PageSpeed lab metrics available/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: /PageSpeed lab metrics chart/i })
    ).not.toBeInTheDocument();
  });

  it("renders the chart and an accessible text legend for each metric", () => {
    render(<SpeedChart metrics={metrics} />);

    expect(
      screen.getByRole("img", { name: /PageSpeed lab metrics chart/i })
    ).toBeInTheDocument();

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent(
      "Largest Contentful Paint: 2.1 s — score 92 out of 100 (Good)"
    );
    expect(items[1]).toHaveTextContent(
      "Cumulative Layout Shift: 0.18 — score 61 out of 100 (Needs improvement)"
    );
    expect(items[2]).toHaveTextContent(
      "Total Blocking Time: 540 ms — score 24 out of 100 (Poor)"
    );
  });
});
