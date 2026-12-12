import { describe, expect, it } from "vitest";
import { splitStudioActions, type ActionGroup } from "./studioActions";

describe("splitStudioActions", () => {
  it("keeps overdue waiting cases actionable and separates passive cases", () => {
    const items: { key: string; group: ActionGroup; priority: number }[] = [
      { key: "waiting", group: "waiting", priority: 3 },
      { key: "new", group: "requests", priority: 2 },
      { key: "expired", group: "waiting", priority: 1 },
      { key: "reply", group: "messages", priority: 1 },
    ];
    const result = splitStudioActions(items);
    expect(result.active.map(item => item.key)).toEqual(["expired", "reply", "new"]);
    expect(result.waiting.map(item => item.key)).toEqual(["waiting"]);
    expect(items.map(item => item.key)).toEqual(["waiting", "new", "expired", "reply"]);
  });
  it("handles an empty queue", () => {
    expect(splitStudioActions([])).toEqual({ active: [], waiting: [] });
  });
});
