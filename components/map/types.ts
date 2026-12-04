import type { DirectoryEntry } from "@/lib/directory/view";

export type MapSelection =
  | { type: "business"; slug: string; focus?: boolean }
  | { type: "group"; slugs: string[]; label: string }
  | null;

export type MapProps = {
  entries: DirectoryEntry[];
  selection: MapSelection;
  highlightedSlug: string | null;
  onSelect: (selection: MapSelection) => void;
};

export const CATEGORY_COLORS: Record<DirectoryEntry["displayCategory"], string> = {
  startup: "#4F46E5",
  smb: "#0F8A7A",
  storefront: "#D06A14"
};
