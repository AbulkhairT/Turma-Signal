import type { DirectoryEntry } from "@/lib/directory/view";

export { CATEGORY_COLORS } from "@/lib/directory/categories";

export type MapSelection =
  | { type: "business"; slug: string; focus?: boolean }
  | { type: "group"; slugs: string[]; label: string }
  | null;

/** Space covered by floating UI, so the map keeps markers in the visible area. */
export type MapInsets = { top: number; bottom: number; left: number };

export type MapProps = {
  entries: DirectoryEntry[];
  selection: MapSelection;
  highlightedSlug: string | null;
  onSelect: (selection: MapSelection) => void;
  insets: MapInsets;
};
