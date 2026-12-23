/** Fills "{name}" placeholders. An unknown name throws rather than showing braces to a visitor. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`Missing value for {${name}} in "${template}"`);
    return String(values[name]);
  });
}
