import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Button } from "@/components/ui/button";
import { StructureEditor } from "@/app/(protected)/leadership/_components/structure-editor";
import { StructureChart } from "@/app/(protected)/leadership/_components/structure-chart";
import {
  createDefaultStructure,
  type StructureNode,
  type StructureSources,
} from "@/lib/org-chart-structure";

const sources: StructureSources = {
  headPastorPersonId: "pastor",
  people: [
    { id: "pastor", name: "Alex Rivera" },
    { id: "secretary", name: "Jamie Cruz" },
    { id: "treasurer", name: "Sam Reyes" },
  ],
  positions: [
    {
      id: "secretary-position",
      title: "Secretary",
      personId: "secretary",
      status: "active",
      term: "2026–2027",
      appointedDate: "2026-01-01",
    },
    {
      id: "treasurer-position",
      title: "Treasurer",
      personId: "treasurer",
      status: "active",
      term: "2026–2027",
      appointedDate: "2026-01-01",
    },
  ],
  ministries: [
    {
      id: "worship",
      name: "Worship Ministry",
      headPersonId: "secretary",
      sortOrder: 0,
    },
  ],
  teams: [
    {
      id: "music",
      ministryId: "worship",
      name: "Music Team",
      headPersonId: "treasurer",
      sortOrder: 0,
    },
  ],
};

function Demo({
  failSave = false,
  empty = false,
}: {
  failSave?: boolean;
  empty?: boolean;
}) {
  const [nodes, setNodes] = useState<StructureNode[]>(
    empty ? [] : createDefaultStructure(sources),
  );
  const [editing, setEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4 text-foreground">
      <h1 className="text-2xl font-bold">Organization Structure</h1>
      <p className="text-sm text-muted-foreground">
        Preview with fictional people. Changes are kept only in this demo.
      </p>
      {editing ? (
        <StructureEditor
          initialNodes={nodes}
          sources={sources}
          saving={saving}
          onCancel={() => setEditing(false)}
          onSave={async draft => {
            setSaving(true);
            try {
              if (failSave) throw new Error("Demo save failure");
              setNodes(draft);
              return true;
            } finally {
              setSaving(false);
            }
          }}
        />
      ) : (
        <>
          <Button onClick={() => setEditing(true)}>Edit structure</Button>
          <StructureChart nodes={nodes} sources={sources} />
        </>
      )}
    </div>
  );
}

const meta = {
  title: "Leadership/Organization Structure",
  component: Demo,
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Editor: Story = {};
export const SaveFailure: Story = { args: { failSave: true } };
export const Empty: Story = { args: { empty: true } };
