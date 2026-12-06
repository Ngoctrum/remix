import { describe, expect, it } from "vitest";
import { buyableStock } from "@/lib/edge/parent-site.server";

describe("buyableStock", () => {
  it("shows only what the supplier balance can pay for", () => {
    // 1.358đ balance at 250đ each buys 5, even though the supplier has 807.
    expect(buyableStock(807, 250, 1358)).toBe(5);
  });
  it("never shows more than the supplier really has", () => {
    expect(buyableStock(3, 250, 100000)).toBe(3);
  });
  it("shows zero when the balance cannot pay for one", () => {
    expect(buyableStock(807, 250, 200)).toBe(0);
  });
});
