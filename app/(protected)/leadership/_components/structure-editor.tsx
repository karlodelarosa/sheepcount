"use client";

import { useState } from "react";
import { CircleHelp, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  createDefaultStructure,
  getParentOptions,
  removeStructureNode,
  resolveStructureNode,
  STRUCTURE_SOURCE_LABELS,
  validateStructure,
  type StructureNode,
  type StructureSources,
} from "@/lib/org-chart-structure";
import { StructureChart } from "./structure-chart";

function FieldLabel({
  id,
  label,
  help,
}: {
  id: string;
  label: string;
  help: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={`Help with ${label.toLowerCase()}`}
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
            onClick={event => {
              event.preventDefault();
              setOpen(value => !value);
            }}
          >
            <CircleHelp className="size-4" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          sideOffset={4}
          className="z-[110] max-w-64 text-sm leading-relaxed"
        >
          {help}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

export function StructureEditor({
  initialNodes,
  sources,
  saving,
  onSave,
  onCancel,
}: {
  initialNodes: StructureNode[];
  sources: StructureSources;
  saving: boolean;
  onSave: (nodes: StructureNode[]) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(initialNodes);
  const [selectedId, setSelectedId] = useState(initialNodes[0]?.id ?? "");
  const [saveError, setSaveError] = useState<string | null>(null);
  const selected = draft.find(n => n.id === selectedId);
  const validation = validateStructure(draft, sources);
  const positionTitles = Array.from(
    new Set([
      "Head Pastor",
      "Secretary",
      "Treasurer",
      ...sources.positions.map(p => p.title),
    ]),
  );
  const sourceOptions =
    selected?.source === "position"
      ? positionTitles.map(title => ({ value: title, label: title }))
      : selected?.source === "ministry"
        ? sources.ministries.map(m => ({ value: m.id, label: m.name }))
        : selected?.source === "team"
          ? sources.teams.map(t => ({
              value: t.id,
              label: `${sources.ministries.find(m => m.id === t.ministryId)?.name ?? "Ministry"} / ${t.name}`,
            }))
          : sources.people.map(p => ({ value: p.id, label: p.name }));
  const updateSelected = (patch: Partial<StructureNode>) => {
    setSaveError(null);
    setDraft(nodes =>
      nodes.map(n => (n.id === selectedId ? { ...n, ...patch } : n)),
    );
  };

  return (
    <div className="space-y-5">
      <form
        className="rounded-xl border border-border bg-card"
        onSubmit={async event => {
          event.preventDefault();
          if (validation || saving) return;
          setSaveError(null);
          try {
            if (await onSave(draft)) onCancel();
            else setSaveError("Your structure wasn't saved. Try again.");
          } catch {
            setSaveError(
              "We couldn't save your structure. Your changes are still here. Try again.",
            );
          }
        }}
      >
        <div className="border-b border-border p-4 sm:p-5">
          <h3 className="font-semibold">Edit structure</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose a box to edit. The preview below changes as you work. Save
            when you are ready.
          </p>
        </div>
        <fieldset
          disabled={saving}
          className="grid min-w-0 md:grid-cols-[240px_minmax(0,1fr)]"
        >
          <legend className="sr-only">
            Organization chart boxes and settings
          </legend>
          <div className="space-y-3 border-b border-border p-4 md:border-b-0 md:border-r">
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              disabled={draft.length >= 200}
              onClick={() => {
                const id = crypto.randomUUID();
                setDraft(nodes => [
                  ...nodes,
                  {
                    id,
                    parentId: null,
                    label: "New box",
                    source: "heading",
                    sourceId: null,
                    sortOrder: 0,
                  },
                ]);
                setSelectedId(id);
                setSaveError(null);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Add box
            </Button>
            <div
              className="max-h-64 space-y-1 overflow-y-auto md:max-h-96"
              role="group"
              aria-label="Choose a box to edit"
            >
              {draft.map(n => (
                <button
                  key={n.id}
                  type="button"
                  aria-pressed={n.id === selectedId}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring ${n.id === selectedId ? "border-[var(--accent-color-border)] bg-[var(--accent-color-soft)] text-foreground" : "border-transparent hover:bg-muted"}`}
                  onClick={() => setSelectedId(n.id)}
                >
                  <span className="block break-words font-medium">
                    {resolveStructureNode(n, sources).title}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {STRUCTURE_SOURCE_LABELS[n.source]}
                  </span>
                </button>
              ))}
              {!draft.length && (
                <p className="p-2 text-sm text-muted-foreground">
                  Add a box to get started.
                </p>
              )}
            </div>
          </div>
          {selected ? (
            <div className="grid min-w-0 content-start gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <div className="space-y-1 sm:col-span-2">
                <FieldLabel
                  id="box-title"
                  label="Box title"
                  help="This is the name shown on the box. Leave it empty to use the name from the source. A heading needs its own title."
                />
                <Input
                  id="box-title"
                  value={selected.label}
                  maxLength={120}
                  placeholder="Use the source name"
                  onChange={e => updateSelected({ label: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <FieldLabel
                  id="box-source"
                  label="Source"
                  help="Where should this box get its person from? For example, Ministry head follows whoever leads that ministry. Heading only makes a box with no person."
                />
                <Select
                  value={selected.source}
                  onValueChange={value =>
                    updateSelected({
                      source: value as StructureNode["source"],
                      sourceId: null,
                    })
                  }
                >
                  <SelectTrigger id="box-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STRUCTURE_SOURCE_LABELS).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
              {!["heading", "head_pastor"].includes(selected.source) && (
                <div className="space-y-1">
                  <FieldLabel
                    id="box-linked-record"
                    label="Linked record"
                    help="Pick the position, ministry, team, or person to show. When its name or leader changes, this box updates too."
                  />
                  <SearchableSelect
                    id="box-linked-record"
                    options={sourceOptions}
                    value={selected.sourceId ?? ""}
                    onValueChange={value => updateSelected({ sourceId: value })}
                    placeholder="Choose a record"
                    searchPlaceholder="Search records..."
                  />
                </div>
              )}
              <div className="space-y-1">
                <FieldLabel
                  id="box-parent"
                  label="Reports to"
                  help="Choose the box directly above this one. For example, choose Head Pastor to draw a line from the pastor to this box. At the top means no box is above it."
                />
                <SearchableSelect
                  id="box-parent"
                  value={selected.parentId ?? "__top__"}
                  options={getParentOptions(draft, selected.id).map(n => ({
                    value: n.id,
                    label: resolveStructureNode(n, sources).title,
                  }))}
                  pinnedOptions={[
                    { value: "__top__", label: "At the top (no one above)" },
                  ]}
                  onValueChange={value =>
                    updateSelected({
                      parentId: value === "__top__" ? null : value,
                    })
                  }
                  searchPlaceholder="Search boxes..."
                />
              </div>
              <div className="space-y-1">
                <FieldLabel
                  id="box-order"
                  label="Display order"
                  help="Smaller numbers appear first among boxes that report to the same person or group. Use 0, 1, 2, and so on. This only changes their order on the chart."
                />
                <Input
                  id="box-order"
                  type="number"
                  min={0}
                  max={9999}
                  step={1}
                  value={
                    Number.isFinite(selected.sortOrder)
                      ? selected.sortOrder
                      : ""
                  }
                  onChange={e =>
                    updateSelected({ sortOrder: e.target.valueAsNumber })
                  }
                  required
                />
              </div>
              <div className="space-y-2 border-t border-border pt-4 sm:col-span-2">
                <p className="text-sm text-muted-foreground">
                  Removing a box moves its boxes up one level. People and
                  ministry records stay the same.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 text-destructive"
                  onClick={() => {
                    const next = removeStructureNode(draft, selected.id);
                    setDraft(next);
                    setSelectedId(next[0]?.id ?? "");
                    setSaveError(null);
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove box
                </Button>
              </div>
            </div>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">
              Choose a box or add a new one.
            </p>
          )}
        </fieldset>
        <div className="space-y-3 border-t border-border p-4 sm:p-5">
          {validation && (
            <p role="status" className="text-sm text-destructive">
              {validation}
            </p>
          )}
          {saveError && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              className="gap-2"
              disabled={saving}
              onClick={() => {
                const defaults = createDefaultStructure(sources);
                setDraft(defaults);
                setSelectedId(defaults[0]?.id ?? "");
                setSaveError(null);
              }}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Use starting structure
            </Button>
            <div className="ml-auto flex gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving || !!validation}
                className="gap-2 bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]"
              >
                <Save className="size-4" aria-hidden="true" />
                {saving ? "Saving..." : "Save structure"}
              </Button>
            </div>
          </div>
        </div>
      </form>
      <div className="space-y-2">
        <h3 className="font-semibold">Preview</h3>
        <StructureChart nodes={draft} sources={sources} />
      </div>
    </div>
  );
}
