/** Serializes JSON-LD safely by escaping `<` to prevent script-tag breakout. */
export const jsonLd = (o: unknown): string => JSON.stringify(o).replace(/</g, "\\u003c");
