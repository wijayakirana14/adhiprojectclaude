// Word versions of a note. The library is loaded only when someone picks Word.
import type { Paragraph as DocxParagraph, Table as DocxTable } from "docx";
import { sortItems, type DocumentHeader, type FollowUp, type TranscriptParagraph } from "./minutes";
import { stripInline } from "./note-export";

const INK = "173A3A";
const MUTED = "5F6B66";
const HEADER_FILL = "E7EDE6";
const BORDER = "B9C2BB";
// A4 with 2.54 cm margins is 9026 twips wide.
const COLUMNS = [600, 3726, 1900, 1500, 1300];

/** XML 1.0 forbids most control characters and lone surrogates; Word refuses such a file. */
const xmlSafe = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|\p{Cs}/gu, "");

const LEVELS = [0, 1, 2, 3];
const listIndent = (level: number) => ({ paragraph: { indent: { left: 400 * (level + 1), hanging: 400 } } });

/** A borderless table keeps labels and values aligned in every word processor. */
function headerTable(d: typeof import("docx"), rows: DocumentHeader["rows"]): DocxTable {
  const none = { style: d.BorderStyle.NONE, size: 0, color: "auto" };
  const cell = (text: string, width: number, bold?: true) =>
    new d.TableCell({
      width: { size: width, type: d.WidthType.DXA },
      margins: { top: 30, bottom: 30, left: 0, right: 100 },
      children: [new d.Paragraph({ spacing: { after: 0 }, children: [new d.TextRun({ text: xmlSafe(text), bold })] })],
    });
  return new d.Table({
    width: { size: 9026, type: d.WidthType.DXA },
    columnWidths: [2700, 6326],
    layout: d.TableLayoutType.FIXED,
    borders: { top: none, left: none, right: none, insideHorizontal: none, insideVertical: none, bottom: { style: d.BorderStyle.SINGLE, size: 6, color: BORDER } },
    rows: rows.map(([label, value]) => new d.TableRow({ children: [cell(label, 2700, true), cell(value, 6326)] })),
  });
}

async function build(header: DocumentHeader, body: (d: typeof import("docx")) => Array<DocxParagraph | DocxTable>, lists = 0): Promise<Blob> {
  const d = await import("docx");
  const { rows } = header;
  const document = new d.Document({
    title: xmlSafe(header.title),
    creator: "RecordCraft",
    styles: {
      default: {
        document: { run: { font: "Arial", size: 21 }, paragraph: { spacing: { after: 120, line: 276 } } },
        heading1: { run: { font: "Arial", size: 28, bold: true, color: INK }, paragraph: { spacing: { after: 60 } } },
        heading2: { run: { font: "Arial", size: 24, bold: true, color: INK }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true } },
        heading3: { run: { font: "Arial", size: 22, bold: true, color: INK }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true } },
      },
    },
    numbering: {
      config: [
        // One definition per list: some apps ignore Word's "restart numbering" instances.
        ...Array.from({ length: lists }, (_, i) => ({ reference: `numbers-${i + 1}`, levels: LEVELS.map((level) => ({ level, format: d.LevelFormat.DECIMAL, text: `%${level + 1}.`, alignment: d.AlignmentType.LEFT, style: listIndent(level) })) })),
        { reference: "bullets", levels: LEVELS.map((level) => ({ level, format: d.LevelFormat.BULLET, text: "•", alignment: d.AlignmentType.LEFT, style: listIndent(level) })) },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
        footers: {
          default: new d.Footer({
            children: [new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ children: [d.PageNumber.CURRENT, " / ", d.PageNumber.TOTAL_PAGES], size: 18, color: MUTED })] })],
          }),
        },
        children: [
          new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, alignment: d.AlignmentType.CENTER, children: [new d.TextRun(xmlSafe(header.heading.toUpperCase()))] }),
          new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 240 }, children: [new d.TextRun({ text: xmlSafe(header.title), bold: true, size: 24 })] }),
          headerTable(d, rows),
          new d.Paragraph({ spacing: { after: 60 }, children: [] }),
          ...body(d),
        ],
      },
    ],
  });
  return d.Packer.toBlob(document);
}

function runs(d: typeof import("docx"), text: string) {
  return text
    .split(/(\*\*.+?\*\*|__.+?__)/)
    .filter(Boolean)
    .map((part) => new d.TextRun({ text: xmlSafe(stripInline(part)), bold: /^(\*\*|__).+\1$/.test(part) || undefined }));
}

function markdownBlocks(d: typeof import("docx"), markdown: string): DocxParagraph[] {
  let list = 0;
  return markdown.split("\n").flatMap((line) => {
    if (!line.trim() || /^\s*(\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)) return [];
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) {
      return new d.Paragraph({ heading: heading[1] === "##" ? d.HeadingLevel.HEADING_2 : d.HeadingLevel.HEADING_3, children: runs(d, heading[2]!) });
    }
    const item = /^(\s*)(\d+[.)]|[-*+])\s+(.+)$/.exec(line);
    if (item) {
      const level = Math.min(3, Math.floor(item[1]!.length / 3));
      const numbered = /\d/.test(item[2]!);
      if (numbered && (!list || (level === 0 && parseInt(item[2]!, 10) === 1))) list++;
      return new d.Paragraph({
        numbering: { reference: numbered ? `numbers-${list}` : "bullets", level },
        spacing: { after: 80 },
        children: runs(d, item[3]!),
      });
    }
    return new d.Paragraph({ children: runs(d, line.replace(/^\s*>\s?/, "").trim()) });
  });
}

function taskTable(d: typeof import("docx"), { items, labels }: FollowUp): DocxParagraph | DocxTable {
  if (!items.length) return new d.Paragraph(xmlSafe(labels.none));
  const cell = (text: string, column: number, head = false) =>
    new d.TableCell({
      width: { size: COLUMNS[column]!, type: d.WidthType.DXA },
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      shading: head ? { type: d.ShadingType.CLEAR, fill: HEADER_FILL, color: "auto" } : undefined,
      children: [new d.Paragraph({ spacing: { after: 0 }, children: [new d.TextRun({ text: xmlSafe(text), bold: head || undefined, size: 19 })] })],
    });
  const row = (values: string[], head = false) => new d.TableRow({ tableHeader: head, cantSplit: true, children: values.map((v, i) => cell(v, i, head)) });
  const line = { style: d.BorderStyle.SINGLE, size: 4, color: BORDER };
  return new d.Table({
    width: { size: 9026, type: d.WidthType.DXA },
    columnWidths: COLUMNS,
    layout: d.TableLayoutType.FIXED,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [
      row([labels.number, labels.task, labels.assignee, labels.due, labels.status], true),
      ...sortItems(items).map((item, i) => row([String(i + 1), item.text, item.assignee ?? "-", item.dueText ?? "-", item.isDone ? labels.done : labels.open])),
    ],
  });
}

export const minutesDocx = (header: DocumentHeader, markdown: string, followUp: FollowUp) =>
  build(header, (d) => [
    ...markdownBlocks(d, markdown),
    new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun(xmlSafe(followUp.heading))] }),
    taskTable(d, followUp),
  ], markdown.split("\n").length);

export const transcriptDocx = (header: DocumentHeader, paragraphs: TranscriptParagraph[]) =>
  build(header, (d) =>
    paragraphs.map(
      ({ time, text }) =>
        new d.Paragraph({
          children: [...(time ? [new d.TextRun({ text: `[${time}] `, bold: true, color: MUTED })] : []), new d.TextRun(xmlSafe(text.replace(/\s*\n\s*/g, " ")))],
        }),
    ),
  );

export const actionItemsDocx = (header: DocumentHeader, followUp: FollowUp) => build(header, (d) => [taskTable(d, followUp)]);
