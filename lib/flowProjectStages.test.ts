import { describe, it, expect } from "vitest";
import { PROJECT_STATUSES } from "./projectWorkflow";
import { FLOW_STAGES, flowStage, flowProjectHref } from "./flowProjectStages";
describe("Flow project stages", () => {
  it("maps every existing project status exactly once", () => {
    for (const status of PROJECT_STATUSES) {
      expect(FLOW_STAGES.filter(stage => (stage.statuses as readonly string[]).includes(status))).toHaveLength(1);
      expect(flowStage(status)).not.toBe("unknown");
    }
  });
  it("keeps historical, waiting and unknown statuses distinct", () => {
    expect(flowStage("cancelled")).toBe("finished");
    expect(flowStage("awaiting_deposit")).toBe("waiting");
    expect(flowStage("awaiting_next_session")).toBe("active");
    expect(flowStage("future-status")).toBe("unknown");
  });
  it("encodes identifiers in the existing client workspace route", () => {
    expect(flowProjectHref("a/b", "c&d")).toBe("/admin/clients/a%2Fb?view=projects&project=c%26d");
  });
});
