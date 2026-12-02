export const COLOR_THEMES = [
  "navy",
  "blush",
  "azure",
  "pitch",
  "lime",
  "sky",
  "sage",
  "duo",
] as const;

export type ColorTheme = (typeof COLOR_THEMES)[number];

export const COLOR_THEME_META: Record<
  ColorTheme,
  { label: string; themeColor: string; backgroundColor: string }
> = {
  navy: {
    label: "Navy",
    themeColor: "#1b3350",
    backgroundColor: "#ffffff",
  },
  blush: {
    label: "Blush",
    themeColor: "#9a3d62",
    backgroundColor: "#ffffff",
  },
  azure: {
    label: "Azure",
    themeColor: "#1d6fe8",
    backgroundColor: "#ffffff",
  },
  pitch: {
    label: "Pitch",
    themeColor: "#14875c",
    backgroundColor: "#ffffff",
  },
  lime: {
    label: "Lime",
    themeColor: "#1e3a6e",
    backgroundColor: "#ffffff",
  },
  sky: {
    label: "Sky",
    themeColor: "#1d4ed8",
    backgroundColor: "#ffffff",
  },
  sage: {
    label: "Sage",
    themeColor: "#8e1d2c",
    backgroundColor: "#ffffff",
  },
  duo: {
    label: "Duo",
    themeColor: "#2563eb",
    backgroundColor: "#ffffff",
  },
};

const THEME_IDS = new Set<string>(COLOR_THEMES);

export function resolveColorTheme(
  value: string | undefined = process.env.COLOR_THEME ??
    process.env.NEXT_PUBLIC_COLOR_THEME,
): ColorTheme {
  const id = value?.trim().toLowerCase();
  if (!id) return "navy";
  if (THEME_IDS.has(id)) return id as ColorTheme;
  console.warn(
    `Unknown COLOR_THEME "${value}". Use one of: ${COLOR_THEMES.join(", ")}. Falling back to navy.`,
  );
  return "navy";
}
