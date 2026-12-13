import { describe, expect, it } from "vitest";
import { groupOthers } from "../src/lib/madhabGroups";

describe("groupOthers", () => {
  it("groups differing madhabs by simplified status", () => {
    expect(groupOthers({ hanefi: "haram", safii: "temiz", maliki: "bilgi", hanbeli: "supheli" }, "hanefi")).toEqual([
      { status: "helal", madhabs: ["safii", "maliki"] },
      { status: "supheli", madhabs: ["hanbeli"] },
    ]);
  });
  it("is empty without differences", () => {
    expect(groupOthers(undefined, "hanefi")).toEqual([]);
    expect(groupOthers({ hanefi: "haram", safii: "haram" }, "hanefi")).toEqual([]);
  });
});
