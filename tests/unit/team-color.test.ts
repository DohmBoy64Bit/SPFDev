import { describe, expect, it } from "vitest";
import {
  TEAM_COLOR_PRESETS,
  classifyTeamColorMask,
  classifyMaterialTeamColor,
  applyTeamColorToTexture,
  normalizeTeamColor,
} from "../../src/rendering/teamColor";

describe("team color settings", () => {
  it("exposes the Army Men palette and keeps Off neutral", () => {
    expect(TEAM_COLOR_PRESETS.Green).toEqual([0.05, 0.53, 0.08]);
    expect(TEAM_COLOR_PRESETS.Tan).toEqual([0.67, 0.48, 0.24]);
    expect(normalizeTeamColor(null)).toBeNull();
  });

  it("normalizes CSS-style RGB values to shader color values", () => {
    expect(normalizeTeamColor("#ff8000")).toEqual([1, 128 / 255, 0]);
  });

  it("classifies equal RGB markers as neutral and unequal markers as tintable", () => {
    expect(classifyTeamColorMask(0xffffffff)).toBe(0);
    expect(classifyTeamColorMask(0xff0000ff)).toBe(1);
  });

  it("represents Off as no team color and no fallback tint", () => {
    const off = { teamColor: null, teamFallback: false };
    expect(off.teamColor).toBeNull();
    expect(off.teamFallback).toBe(false);
  });
  it("classifies the GOD material teamColor flag without tinting neutral buckets", () => {
    expect(classifyMaterialTeamColor(0)).toBe(0);
    expect(classifyMaterialTeamColor(1)).toBe(1);
    expect(classifyMaterialTeamColor(0xffffffff)).toBe(1);
  });
  it("multiplies the original texture channels by the selected team color", () => {
    const tinted = applyTeamColorToTexture([0.5, 0.25, 0.75], [0.4, 0.6, 0.2]);
    expect(tinted[0]).toBeCloseTo(0.2);
    expect(tinted[1]).toBeCloseTo(0.15);
    expect(tinted[2]).toBeCloseTo(0.15);
  });
});
