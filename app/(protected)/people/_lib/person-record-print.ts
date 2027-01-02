export type PersonRecordField = {
  label: string;
  value: string | null | undefined;
  /** Shown when there is no value, so gaps are visible on the record. */
  missing?: string;
};

export type PersonRecordEntry = {
  title: string;
  details?: Array<string | null | undefined>;
  date?: string;
};

export type PersonRecordSection = {
  title: string;
  fields?: PersonRecordField[];
  entries?: PersonRecordEntry[];
};

export type PersonRecordPrintData = {
  organization: {
    name: string;
    address: string;
    phone: string;
    logoUrl: string | null;
  };
  name: string;
  memberId: string;
  summary: string[];
  sections: PersonRecordSection[];
  printedOn?: Date;
};

const IMAGE_WAIT_MS = 3000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Date-only values stay on their calendar day in every time zone. */
export function formatRecordDate(value?: string | null): string {
  if (!value) return "";
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value,
  );
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function buildField({ label, value, missing }: PersonRecordField): string {
  const text = value?.trim();
  return `<div class="field">
        <dt>${escapeHtml(label)}</dt>
        <dd${text ? "" : ' class="missing"'}>${escapeHtml(text || missing || "Not provided")}</dd>
      </div>`;
}

function buildEntry({ title, details, date }: PersonRecordEntry): string {
  const detailLine = (details ?? [])
    .map(detail => detail?.trim())
    .filter((detail): detail is string => Boolean(detail))
    .map(escapeHtml)
    .join(" · ");
  return `<li>
        <div>
          <p class="entry-title">${escapeHtml(title)}</p>
          ${detailLine ? `<p class="entry-detail">${detailLine}</p>` : ""}
        </div>
        ${date ? `<p class="entry-date">${escapeHtml(date)}</p>` : ""}
      </li>`;
}

/** Sections with nothing recorded are left out, as on a resume. */
function buildSection({ title, fields, entries }: PersonRecordSection): string {
  if (!fields?.length && !entries?.length) return "";
  return `<section>
      <h2>${escapeHtml(title)}</h2>
      ${fields?.length ? `<dl>${fields.map(buildField).join("")}</dl>` : ""}
      ${entries?.length ? `<ul>${entries.map(buildEntry).join("")}</ul>` : ""}
    </section>`;
}

export function buildPersonRecordHtml(data: PersonRecordPrintData): string {
  const { organization, name, memberId, summary, sections } = data;
  const printedOn = (data.printedOn ?? new Date()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const contactLine = [organization.address, organization.phone]
    .filter(Boolean)
    .map(escapeHtml)
    .join(" · ");

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${escapeHtml(name)} - Personal Record</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: "Helvetica Neue", Arial, sans-serif;
        font-size: 10.5pt;
        line-height: 1.4;
        color: #0f172a;
        max-width: 7.5in;
        margin: 0 auto;
        padding: 32px 0;
      }
      .org { display: flex; align-items: center; gap: 10px; color: #475569; font-size: 9pt; }
      .org img { width: 36px; height: 36px; object-fit: contain; }
      .org strong { display: block; font-size: 10.5pt; color: #0f172a; }
      .doc-type { margin-left: auto; }
      header { margin-top: 20px; padding-bottom: 12px; border-bottom: 2px solid #0f172a; }
      .name-row { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
      h1 { font-size: 22pt; line-height: 1.15; overflow-wrap: anywhere; }
      .member-id { font-size: 11pt; font-weight: 600; white-space: nowrap; }
      .summary { margin-top: 4px; color: #475569; }
      section { margin-top: 18px; }
      h2 {
        font-size: 11.5pt;
        padding-bottom: 3px;
        margin-bottom: 8px;
        border-bottom: 1px solid #cbd5e1;
        break-after: avoid;
      }
      dl { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 28px; }
      .field { display: grid; grid-template-columns: 1.25in 1fr; gap: 8px; break-inside: avoid; }
      dt { color: #475569; }
      dd { font-weight: 500; overflow-wrap: anywhere; }
      .missing { font-weight: 400; color: #64748b; }
      ul { list-style: none; }
      dl + ul { margin-top: 10px; }
      li { display: flex; justify-content: space-between; gap: 20px; padding: 4px 0; break-inside: avoid; }
      li > div { min-width: 0; overflow-wrap: anywhere; }
      .entry-title { font-weight: 600; }
      .entry-detail { color: #475569; white-space: pre-line; }
      .entry-date { flex-shrink: 0; color: #475569; }
      footer { margin-top: 24px; padding-top: 8px; border-top: 1px solid #cbd5e1; font-size: 8.5pt; color: #475569; }
      @page { margin: 0.6in; }
      @media print { body { padding: 0; max-width: none; } }
    </style>
  </head>
  <body>
    <div class="org">
      ${organization.logoUrl ? `<img src="${escapeHtml(organization.logoUrl)}" alt="" />` : ""}
      <div>
        <strong>${escapeHtml(organization.name)}</strong>
        ${contactLine}
      </div>
      <p class="doc-type">Personal Record</p>
    </div>
    <header>
      <div class="name-row">
        <h1>${escapeHtml(name)}</h1>
        ${memberId ? `<p class="member-id">ID ${escapeHtml(memberId)}</p>` : ""}
      </div>
      <p class="summary">${summary.filter(Boolean).map(escapeHtml).join(" · ")}</p>
    </header>
    ${sections.map(buildSection).join("")}
    <footer>Printed ${escapeHtml(printedOn)} · For church records only. Contains personal information.</footer>
  </body>
</html>`;
}

/** Returns false when the browser blocked the print window. */
export function openPersonRecordPrint(data: PersonRecordPrintData): boolean {
  const printWindow = window.open("", "_blank", "width=960,height=720");
  if (!printWindow) return false;

  printWindow.document.open();
  printWindow.document.write(buildPersonRecordHtml(data));
  printWindow.document.close();

  // Wait for the logo, but never let a slow or broken image block printing.
  const imagesReady = Promise.all(
    Array.from(printWindow.document.images, image =>
      image.decode().catch(() => undefined),
    ),
  );
  const timeout = new Promise(resolve =>
    window.setTimeout(resolve, IMAGE_WAIT_MS),
  );
  void Promise.race([imagesReady, timeout]).then(() => {
    if (printWindow.closed) return;
    printWindow.focus();
    printWindow.print();
  });
  return true;
}
