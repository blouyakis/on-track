import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { BackToProjects, ProjectTabs } from "@/components/project-tabs";

afterEach(cleanup);

const DASHBOARD = "Dashboard: planned and logged hours";

describe("ProjectTabs", () => {
  test("gives the overseer the log and the dashboard, marking the current one", () => {
    render(<ProjectTabs projectId="p-1" current="dashboard" showDashboard />);

    const log = screen.getByRole("link", { name: "Project log" });
    const dashboard = screen.getByRole("link", { name: DASHBOARD });
    expect(log.getAttribute("href")).toBe("/projects/p-1");
    expect(dashboard.getAttribute("href")).toBe("/projects/p-1/dashboard");
    expect(dashboard.getAttribute("aria-current")).toBe("page");
    expect(log.getAttribute("aria-current")).toBeNull();
  });

  test("shows a contributor no Dashboard tab", () => {
    render(<ProjectTabs projectId="p-1" current="log" showDashboard={false} />);

    expect(
      screen
        .getByRole("link", { name: "Project log" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.queryByRole("link", { name: DASHBOARD })).toBeNull();
  });
});

describe("BackToProjects", () => {
  // The arrow is decoration: the link's name stays "Your projects".
  test("links back to your projects", () => {
    render(<BackToProjects />);

    expect(
      screen.getByRole("link", { name: "Your projects" }).getAttribute("href"),
    ).toBe("/");
  });
});
