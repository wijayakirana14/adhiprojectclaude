// Writes the Word templates offered in the articles: npx tsx scripts/build-templates.ts
import { writeFileSync } from "node:fs";
import * as d from "docx";

const WIDTH = 9026; // A4 with 2.54 cm margins, in twips
const LINE = { style: d.BorderStyle.SINGLE, size: 4, color: "B9C2BB" };
const NONE = { style: d.BorderStyle.NONE, size: 0, color: "auto" };
const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
const GRID = { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: LINE, insideVertical: LINE };

const p = (text: string, bold = false) => new d.Paragraph({ spacing: { after: 0 }, children: [new d.TextRun({ text, bold })] });

const table = (widths: number[], rows: string[][], borders: d.ITableBordersOptions, bold: (row: number, column: number) => boolean) =>
  new d.Table({
    width: { size: WIDTH, type: d.WidthType.DXA },
    columnWidths: widths,
    layout: d.TableLayoutType.FIXED,
    borders,
    rows: rows.map(
      (row, r) =>
        new d.TableRow({
          cantSplit: true,
          children: row.map(
            (text, c) =>
              new d.TableCell({ width: { size: widths[c]!, type: d.WidthType.DXA }, margins: { top: 60, bottom: 60, left: 100, right: 100 }, children: text.split("\n").map((line) => p(line, bold(r, c))) }),
          ),
        }),
    ),
  });

interface Template {
  file: string;
  heading: string;
  rows: string[];
  sections: string[];
  /** Left and right signature; none for informal meetings. */
  signatures?: [string, string];
}

const TEMPLATES: Template[] = [
  {
    file: "templat-notulen-rapat-kantor",
    heading: "NOTULEN RAPAT",
    rows: ["Nama rapat", "Hari, tanggal", "Waktu", "Tempat atau tautan", "Pemimpin rapat", "Notulis", "Hadir", "Berhalangan"],
    sections: ["Agenda", "Pembahasan", "Keputusan"],
  },
  {
    file: "templat-notulen-rapat-organisasi",
    heading: "NOTULEN RAPAT ORGANISASI",
    rows: ["Nama organisasi", "Jenis rapat", "Hari, tanggal", "Waktu", "Tempat", "Pemimpin rapat", "Notulis", "Jumlah hadir / undangan"],
    sections: ["Agenda", "Laporan pengurus", "Pembahasan", "Keputusan"],
    signatures: ["Ketua", "Sekretaris"],
  },
  {
    file: "templat-notulen-rapat-osis",
    heading: "NOTULEN RAPAT OSIS",
    rows: ["Nama sekolah", "Kegiatan yang dibahas", "Hari, tanggal", "Waktu", "Tempat", "Pemimpin rapat", "Notulis", "Hadir", "Pembina yang mendampingi"],
    sections: ["Agenda", "Pembahasan", "Rencana anggaran", "Keputusan"],
    signatures: ["Ketua OSIS", "Pembina OSIS"],
  },
  {
    file: "templat-notulen-rapat-warga-rt",
    heading: "NOTULEN RAPAT WARGA",
    rows: ["RT / RW", "Hari, tanggal", "Waktu", "Tempat", "Pemimpin rapat", "Notulis", "Jumlah warga hadir"],
    sections: ["Agenda", "Laporan kas", "Usulan warga", "Keputusan"],
    signatures: ["Ketua RT", "Notulis"],
  },
];

for (const t of TEMPLATES) {
  const heading = (index: number, text: string) =>
    new d.Paragraph({ heading: d.HeadingLevel.HEADING_2, children: [new d.TextRun(`${String.fromCharCode(65 + index)}. ${text}`)] });
  const doc = new d.Document({
    title: t.heading,
    creator: "RecordCraft",
    styles: {
      default: {
        document: { run: { font: "Arial", size: 21 }, paragraph: { spacing: { after: 120, line: 276 } } },
        heading1: { run: { font: "Arial", size: 28, bold: true, color: "173A3A" }, paragraph: { spacing: { after: 240 } } },
        heading2: { run: { font: "Arial", size: 23, bold: true, color: "173A3A" }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true } },
      },
    },
    numbering: {
      config: t.sections.map((_, i) => ({
        reference: `list-${i}`,
        levels: [{ level: 0, format: d.LevelFormat.DECIMAL, text: "%1.", alignment: d.AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 400 } } } }],
      })),
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
        children: [
          new d.Paragraph({ heading: d.HeadingLevel.HEADING_1, alignment: d.AlignmentType.CENTER, children: [new d.TextRun(t.heading)] }),
          table([3000, 6026], t.rows.map((label) => [label, ":"]), NO_BORDERS, (_, c) => c === 0),
          ...t.sections.flatMap((section, i) => [heading(i, section), ...[1, 2, 3].map(() => new d.Paragraph({ numbering: { reference: `list-${i}`, level: 0 }, children: [] }))]),
          heading(t.sections.length, "Tindak lanjut"),
          table([600, 4326, 2300, 1800], [["No.", "Tugas", "Penanggung jawab", "Tenggat"], ...[1, 2, 3, 4].map((n) => [String(n), "", "", ""])], GRID, (r) => r === 0),
          heading(t.sections.length + 1, "Rapat berikutnya"),
          p("Hari, tanggal, waktu, dan topik:"),
          ...(t.signatures
            ? [new d.Paragraph({ spacing: { after: 240 }, children: [] }), table([4513, 4513], [t.signatures.map((s) => `${s},\n\n\n\n(..............................)`)], NO_BORDERS, () => false)]
            : []),
        ],
      },
    ],
  });
  writeFileSync(`public/templat/${t.file}.docx`, await d.Packer.toBuffer(doc));
}
