/** Competition plate colours, one per weekday: 25 kg red, 20 blue, 15 yellow, 10 green, 5 white. */
export const plates: Record<number, { color: string; text: string; figure: string }> = {
  1: { color: "#c4202f", text: "#ffffff", figure: "#c4202f" },
  2: { color: "#1f57b5", text: "#ffffff", figure: "#1f57b5" },
  3: { color: "#f3b90c", text: "#17212b", figure: "#e0a400" },
  4: { color: "#187a43", text: "#ffffff", figure: "#1c8f4f" },
  // White wouldn't show up on the figure, so Friday's demos use red
  5: { color: "#ffffff", text: "#17212b", figure: "#c4202f" },
};
export const restPlate = { color: "#54636f", text: "#ffffff" };
