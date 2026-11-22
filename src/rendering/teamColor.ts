export const TEAM_COLOR_PRESETS = {
  Green: [0.05, 0.53, 0.08],
  Tan: [0.67, 0.48, 0.24],
  Blue: [0.08, 0.28, 0.72],
  Grey: [0.46, 0.49, 0.52],
  Red: [0.72, 0.08, 0.06],
  Orange: [0.9, 0.31, 0.05],
  Purple: [0.46, 0.16, 0.68],
  Teal: [0.05, 0.55, 0.52],
  Olive: [0.34, 0.42, 0.08],
} as const satisfies Record<string, readonly [number, number, number]>;

export type TeamColor = readonly [number, number, number];

export function normalizeTeamColor(value: string | null): TeamColor | null {
  if (!value) return null;
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const hex = match[1];
  return [
    Number.parseInt(hex.slice(0, 2), 16) / 255,
    Number.parseInt(hex.slice(2, 4), 16) / 255,
    Number.parseInt(hex.slice(4, 6), 16) / 255,
  ];
}

export function classifyTeamColorMask(packedColor: number): 0 | 1 {
  const red = packedColor & 0xff;
  const green = (packedColor >>> 8) & 0xff;
  const blue = (packedColor >>> 16) & 0xff;
  return red === green && green === blue ? 0 : 1;
}

export function classifyMaterialTeamColor(flag: number): 0 | 1 {
  return flag === 0 ? 0 : 1;
}

export function applyTeamColorToTexture(
  texture: readonly [number, number, number],
  teamColor: TeamColor,
): [number, number, number] {
  return [
    texture[0] * teamColor[0],
    texture[1] * teamColor[1],
    texture[2] * teamColor[2],
  ];
}
