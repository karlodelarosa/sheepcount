"use client";

import { Network, UserRound } from "lucide-react";
import {
  resolveStructureNode,
  sortStructureNodes,
  STRUCTURE_SOURCE_LABELS,
  type StructureNode,
  type StructureSources,
} from "@/lib/org-chart-structure";

export function StructureChart({
  nodes,
  sources,
}: {
  nodes: StructureNode[];
  sources: StructureSources;
}) {
  function branch(parentId: string | null, depth = 0) {
    const children = sortStructureNodes(
      nodes.filter(n => n.parentId === parentId),
    );
    if (!children.length || depth >= 30) return null;
    return (
      <ul
        aria-label={
          depth === 0
            ? "Organization reporting structure"
            : "Reports to this box"
        }
        className={`flex justify-center ${depth ? "relative mt-6 before:absolute before:-top-6 before:left-1/2 before:h-6 before:border-l before:border-border" : "min-w-full"}`}
      >
        {children.map(node => {
          const resolved = resolveStructureNode(node, sources);
          return (
            <li
              key={node.id}
              className={`relative flex flex-col items-center px-3 ${depth ? "pt-6 before:absolute before:inset-x-0 before:top-0 before:border-t before:border-border first:before:left-1/2 last:before:right-1/2 after:absolute after:top-0 after:left-1/2 after:h-6 after:border-l after:border-border" : ""}`}
            >
              <div className="relative w-56 rounded-xl border border-border bg-card p-4 text-center shadow-sm">
                <span className="mx-auto mb-3 flex size-9 items-center justify-center rounded-lg bg-[var(--accent-color-soft)] text-[var(--accent-color)]">
                  {node.source === "heading" ? (
                    <Network className="size-4" aria-hidden="true" />
                  ) : (
                    <UserRound className="size-4" aria-hidden="true" />
                  )}
                </span>
                <p className="break-words font-semibold text-foreground">
                  {resolved.title}
                </p>
                {node.source !== "heading" && (
                  <p className="mt-1 break-words text-sm text-muted-foreground">
                    {resolved.missing
                      ? "Source unavailable — edit this box"
                      : (resolved.personName ?? "No one assigned yet")}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  {STRUCTURE_SOURCE_LABELS[node.source]}
                </p>
              </div>
              {branch(node.id, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  }
  if (!nodes.length)
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        No boxes yet. Choose Edit structure to add your first box.
      </p>
    );
  return (
    <div
      role="region"
      aria-label="Organization chart. Scroll sideways to see all boxes."
      tabIndex={0}
      className="overflow-x-auto rounded-xl border border-border/60 bg-muted/20 p-4 outline-offset-4 sm:p-6"
    >
      <div className="w-max min-w-full pb-2">{branch(null)}</div>
    </div>
  );
}
