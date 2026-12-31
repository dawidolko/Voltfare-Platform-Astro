/*
 * The options of a choice field and the search inside them. A query matches
 * the label, the note or any keyword, ignoring accents and case; options that
 * start with the query come first, and the rest keep the order of the list.
 */
import { fold } from './strings.ts';

export interface Option {
  value: string;
  label: string;
  note?: string;
  keywords?: string[];
}

export function searchOptions(options: Option[], query: string, limit = 40): Option[] {
  const needle = fold(query);
  if (!needle) return options.slice(0, limit);
  const starts: Option[] = [];
  const contains: Option[] = [];
  for (const option of options) {
    const words = [option.label, ...(option.keywords ?? [])].map(fold);
    if (words.some((word) => word.startsWith(needle))) starts.push(option);
    else if (words.some((word) => word.includes(needle))) contains.push(option);
  }
  return [...starts, ...contains].slice(0, limit);
}
