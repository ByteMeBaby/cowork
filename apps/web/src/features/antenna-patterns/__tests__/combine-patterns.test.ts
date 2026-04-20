import {
  combinePatterns,
  combineRadiationData,
  diagramTypeForOperation,
} from "../combine-patterns";
import type { AntennaPattern, RadiationDataPoint } from "../types";

function uniformPattern(attenuation: number): RadiationDataPoint[] {
  return Array.from({ length: 360 }, (_, i) => ({
    angle: i,
    attenuation,
  }));
}

const patternA: AntennaPattern = {
  id: "a",
  hidden: false,
  creationDate: "2024-01-01",
  patternName: "Pattern A",
  diagramType: "Basic",
  antennaModel: "Model X",
  bandMHz: "900",
  frequencyMHz: "935",
  gainDbi: 15,
  electricTiltExtracted: "2",
  electricTiltCalc: "1.8",
  patternCreator: "Test",
  originalFileName: "a.msi",
  channelType: "BCCH",
  version: "1.0",
  comments: "First pattern",
  horizontalPattern: uniformPattern(10),
  verticalPattern: uniformPattern(20),
};

const patternB: AntennaPattern = {
  ...patternA,
  id: "b",
  patternName: "Pattern B",
  diagramType: "Basic",
  antennaModel: "Model Y",
  bandMHz: "1800",
  gainDbi: 25,
  originalFileName: "b.msi",
  comments: "Second pattern",
  horizontalPattern: uniformPattern(30),
  verticalPattern: uniformPattern(40),
};

describe("combineRadiationData", () => {
  describe("envelope (worst-case = lowest attenuation)", () => {
    it("takes min(a, b) at each angle", () => {
      const a = uniformPattern(10);
      const b = uniformPattern(30);
      const result = combineRadiationData(a, b, "envelope");
      expect(result).toHaveLength(360);
      expect(result[0]?.attenuation).toBe(10);
      expect(result[180]?.attenuation).toBe(10);
    });

    it("uses min on per-angle varying values", () => {
      const a: RadiationDataPoint[] = [
        { angle: 0, attenuation: 5 },
        { angle: 90, attenuation: 15 },
        { angle: 180, attenuation: 25 },
        { angle: 270, attenuation: 35 },
      ];
      const b: RadiationDataPoint[] = [
        { angle: 0, attenuation: 8 },
        { angle: 90, attenuation: 12 },
        { angle: 180, attenuation: 30 },
        { angle: 270, attenuation: 32 },
      ];
      const result = combineRadiationData(a, b, "envelope");
      expect(result.find((p) => p.angle === 0)?.attenuation).toBe(5);
      expect(result.find((p) => p.angle === 90)?.attenuation).toBe(12);
      expect(result.find((p) => p.angle === 180)?.attenuation).toBe(25);
      expect(result.find((p) => p.angle === 270)?.attenuation).toBe(32);
    });
  });

  describe("average", () => {
    it("returns the mean of both values at each angle", () => {
      const a = uniformPattern(10);
      const b = uniformPattern(30);
      const result = combineRadiationData(a, b, "average");
      expect(result[0]?.attenuation).toBe(20);
      expect(result[180]?.attenuation).toBe(20);
    });
  });

  describe("difference", () => {
    it("returns the absolute difference at each angle", () => {
      const a = uniformPattern(10);
      const b = uniformPattern(30);
      const result = combineRadiationData(a, b, "difference");
      expect(result[0]?.attenuation).toBe(20);
    });

    it("returns zero when both inputs are identical", () => {
      const a = uniformPattern(15);
      const b = uniformPattern(15);
      const result = combineRadiationData(a, b, "difference");
      expect(result.every((p) => p.attenuation === 0)).toBe(true);
    });
  });

  describe("angle alignment", () => {
    it("returns the union of angles when sources do not match", () => {
      const a: RadiationDataPoint[] = [
        { angle: 0, attenuation: 0 },
        { angle: 90, attenuation: 10 },
        { angle: 180, attenuation: 20 },
        { angle: 270, attenuation: 30 },
      ];
      const b: RadiationDataPoint[] = [
        { angle: 0, attenuation: 0 },
        { angle: 45, attenuation: 5 },
        { angle: 90, attenuation: 10 },
        { angle: 135, attenuation: 15 },
        { angle: 180, attenuation: 20 },
        { angle: 225, attenuation: 25 },
        { angle: 270, attenuation: 30 },
        { angle: 315, attenuation: 35 },
      ];
      const result = combineRadiationData(a, b, "average");
      const angles = result.map((p) => p.angle);
      expect(angles).toEqual([0, 45, 90, 135, 180, 225, 270, 315]);
    });

    it("interpolates linearly between two known points", () => {
      const a: RadiationDataPoint[] = [
        { angle: 0, attenuation: 0 },
        { angle: 90, attenuation: 10 },
      ];
      const b: RadiationDataPoint[] = [
        { angle: 45, attenuation: 100 },
      ];
      const result = combineRadiationData(a, b, "average");
      // At angle 45: a interpolates to 5 (linear between 0 and 10), b is 100
      // average = (5 + 100) / 2 = 52.5
      const at45 = result.find((p) => p.angle === 45);
      expect(at45?.attenuation).toBeCloseTo(52.5, 5);
    });
  });

  describe("edge cases", () => {
    it("returns empty array when source a is empty", () => {
      const result = combineRadiationData([], uniformPattern(10), "envelope");
      expect(result).toEqual([]);
    });

    it("returns empty array when source b is empty", () => {
      const result = combineRadiationData(uniformPattern(10), [], "envelope");
      expect(result).toEqual([]);
    });

    it("treats single-point input as a constant across the other source", () => {
      const a: RadiationDataPoint[] = [{ angle: 180, attenuation: 7 }];
      const b: RadiationDataPoint[] = [
        { angle: 0, attenuation: 1 },
        { angle: 90, attenuation: 2 },
        { angle: 180, attenuation: 3 },
      ];
      const result = combineRadiationData(a, b, "average");
      // At every angle in b, a's value is 7
      expect(result.find((p) => p.angle === 0)?.attenuation).toBe(4);
      expect(result.find((p) => p.angle === 90)?.attenuation).toBe(4.5);
      expect(result.find((p) => p.angle === 180)?.attenuation).toBe(5);
    });
  });
});

describe("diagramTypeForOperation", () => {
  it("envelope produces ENV", () => {
    expect(diagramTypeForOperation("envelope")).toBe("ENV");
  });

  it("average produces ENV", () => {
    expect(diagramTypeForOperation("average")).toBe("ENV");
  });

  it("difference produces Basic", () => {
    expect(diagramTypeForOperation("difference")).toBe("Basic");
  });
});

describe("combinePatterns", () => {
  it("returns a pattern with envelope-derived horizontal data", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.horizontalPattern?.[0]?.attenuation).toBe(10);
    expect(result.horizontalPattern).toHaveLength(360);
  });

  it("returns a pattern with average-derived horizontal data", () => {
    const result = combinePatterns(patternA, patternB, { operation: "average" });
    expect(result.horizontalPattern?.[0]?.attenuation).toBe(20);
    expect(result.horizontalPattern).toHaveLength(360);
  });

  it("returns a pattern with difference-derived horizontal data", () => {
    const result = combinePatterns(patternA, patternB, {
      operation: "difference",
    });
    expect(result.horizontalPattern?.[0]?.attenuation).toBe(20);
  });

  it("derives diagramType ENV from envelope operation", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.diagramType).toBe("ENV");
  });

  it("derives diagramType ENV from average operation", () => {
    const result = combinePatterns(patternA, patternB, { operation: "average" });
    expect(result.diagramType).toBe("ENV");
  });

  it("derives diagramType Basic from difference operation", () => {
    const result = combinePatterns(patternA, patternB, {
      operation: "difference",
    });
    expect(result.diagramType).toBe("Basic");
  });

  it("uses max of source gains", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.gainDbi).toBe(25);
  });

  it("default name follows the spec format", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.patternName).toBe("Pattern A_Pattern B_envelope");
  });

  it("accepts a custom patternName override", () => {
    const result = combinePatterns(patternA, patternB, {
      operation: "envelope",
      patternName: "MyCustomName",
    });
    expect(result.patternName).toBe("MyCustomName");
  });

  it("accepts a custom comments override", () => {
    const result = combinePatterns(patternA, patternB, {
      operation: "envelope",
      comments: "Hand-edited comment",
    });
    expect(result.comments).toBe("Hand-edited comment");
  });

  it("default comments mention the source patterns and operation", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.comments).toBe(
      "Combined from Pattern A + Pattern B using envelope",
    );
  });

  it("inherits antennaModel only when both sources match", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.antennaModel).toBe("");
    const sameModel: AntennaPattern = { ...patternB, antennaModel: "Model X" };
    const result2 = combinePatterns(patternA, sameModel, {
      operation: "envelope",
    });
    expect(result2.antennaModel).toBe("Model X");
  });

  it("returns undefined horizontalPattern if either source is missing it", () => {
    const noHorizontal = { ...patternB, horizontalPattern: undefined };
    const result = combinePatterns(patternA, noHorizontal, {
      operation: "envelope",
    });
    expect(result.horizontalPattern).toBeUndefined();
  });

  it("returns undefined verticalPattern if either source is missing it", () => {
    const noVertical = { ...patternA, verticalPattern: undefined };
    const result = combinePatterns(noVertical, patternB, {
      operation: "envelope",
    });
    expect(result.verticalPattern).toBeUndefined();
  });

  it("generates a new UUID for id", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.id).not.toBe("a");
    expect(result.id).not.toBe("b");
    expect(result.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it("sets patternCreator to 'co-work combine'", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.patternCreator).toBe("co-work combine");
  });

  it("sets creationDate to today", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    const today = new Date().toISOString().slice(0, 10);
    expect(result.creationDate).toBe(today);
  });

  it("sets hidden to false", () => {
    const result = combinePatterns(patternA, patternB, { operation: "envelope" });
    expect(result.hidden).toBe(false);
  });
});
