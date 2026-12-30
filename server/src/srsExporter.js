import PDFDocument from 'pdfkit';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  ImageRun,
  PageBreak,
} from 'docx';
import { drawUmlDiagramInPdf } from './umlPdfRenderer.js';

function decodeDataUrlPng(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const m = dataUrl.match(/^data:image\/png;base64,(.+)$/);
  if (!m) return null;
  try {
    return Buffer.from(m[1], 'base64');
  } catch {
    return null;
  }
}

/**
 * Generates a clean, developer-ready DOCX Software Requirements Specification containing:
 * - Minimal document metadata
 * - Functional Requirements & Non-Functional Requirements
 * - Answered Developer Discovery Decisions (when provided)
 * - ALL UML & Architecture Diagrams (embedded high-res PNG when provided, plus Mermaid source)
 */
export async function generateSrsDocxBuffer({
  projectName,
  domainLabel,
  version,
  generatedAt,
  summary,
  functionalRequirements = [],
  nonFunctionalRequirements = [],
  constraints = [],
  developerQuestions = [],
  umlDiagrams = [],
  diagramImages = {},
}) {
  const dateStr = new Date(generatedAt || Date.now()).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const makeTable = (rows) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: '111827' },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: '111827' },
        left: { style: BorderStyle.SINGLE, size: 2, color: 'E5E7EB' },
        right: { style: BorderStyle.SINGLE, size: 2, color: 'E5E7EB' },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'E5E7EB' },
        insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'E5E7EB' },
      },
      rows: [
        new TableRow({
          tableHeader: true,
          children: ['ID', 'Requirement Statement', 'Supporting Evidence / Source', 'Status'].map(
            (heading) =>
              new TableCell({
                shading: { fill: 'F3F4F6' },
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: heading, bold: true, size: 18, color: '111827', font: 'Calibri' })],
                  }),
                ],
              }),
          ),
        }),
        ...rows.map(
          (item) =>
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 13, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: item.id || '', bold: true, size: 18, font: 'Consolas', color: '0B5CFF' })],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 47, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: item.statement || '', size: 19, font: 'Calibri', color: '111827' })],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 26, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: item.evidence || item.source || 'Confirmed client brief', size: 17, font: 'Calibri', color: '6B7280' })],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 14, type: WidthType.PERCENTAGE },
                  children: [
                    new Paragraph({
                      children: [new TextRun({ text: item.status || 'Confirmed', size: 17, bold: true, font: 'Calibri', color: '0F766E' })],
                    }),
                  ],
                }),
              ],
            }),
        ),
      ],
    });

  const answeredQs = (developerQuestions || []).filter(
    (q) => (q.answer && q.answer.trim()) || (q.selectedOptions && q.selectedOptions.length > 0),
  );

  const children = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      children: [
        new TextRun({ text: 'BRIEFREADY', bold: true, size: 18, color: '0B5CFF', font: 'Consolas' }),
        new TextRun({ text: '   |   Software Requirements Specification & UML Blueprint', size: 18, color: '6B7280', font: 'Calibri' }),
      ],
      spacing: { after: 120 },
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: 'Software Requirements Specification', bold: true, size: 40, color: '111827', font: 'Calibri' })],
      spacing: { after: 140 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: 'Project: ', bold: true, size: 20, color: '111827' }),
        new TextRun({ text: projectName || 'Untitled Project', size: 20, color: '111827' }),
        ...(domainLabel ? [
          new TextRun({ text: '     Domain: ', bold: true, size: 20, color: '111827' }),
          new TextRun({ text: domainLabel, size: 20, color: '0B5CFF' }),
        ] : []),
        new TextRun({ text: '     Version: ', bold: true, size: 20, color: '111827' }),
        new TextRun({ text: `v${version || 1}`, size: 20, color: '111827' }),
        new TextRun({ text: '     Generated: ', bold: true, size: 20, color: '111827' }),
        new TextRun({ text: dateStr, size: 20, color: '111827' }),
      ],
      spacing: { after: summary ? 140 : 280 },
    }),
    ...(summary ? [
      new Paragraph({
        children: [new TextRun({ text: summary, size: 20, color: '374151' })],
        spacing: { after: 280 },
      }),
    ] : []),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: '1. Functional Requirements', bold: true, size: 26, color: '111827', font: 'Calibri' })],
      spacing: { before: 120, after: 140 },
    }),
    ...(functionalRequirements.length > 0
      ? [makeTable(functionalRequirements)]
      : [
          new Paragraph({
            children: [new TextRun({ text: 'No confirmed functional requirements recorded yet.', italics: true, color: '6B7280' })],
          }),
        ]),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [new TextRun({ text: '2. Non-Functional Requirements', bold: true, size: 26, color: '111827', font: 'Calibri' })],
      spacing: { before: 300, after: 140 },
    }),
    ...(nonFunctionalRequirements.length > 0
      ? [makeTable(nonFunctionalRequirements)]
      : [
          new Paragraph({
            children: [
              new TextRun({
                text: 'No explicit non-functional requirements were confirmed yet. None were invented.',
                italics: true,
                color: '6B7280',
                size: 19,
              }),
            ],
          }),
        ]),
  ];

  if (constraints.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: '3. Constraints & Acceptance Criteria', bold: true, size: 26, color: '111827', font: 'Calibri' })],
        spacing: { before: 300, after: 140 },
      }),
      makeTable(constraints),
    );
  }

  if (answeredQs.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: `${constraints.length > 0 ? '4' : '3'}. Client Discovery Decisions`, bold: true, size: 26, color: '111827', font: 'Calibri' })],
        spacing: { before: 300, after: 120 },
      }),
    );
    for (const q of answeredQs) {
      const val = [
        ...(q.selectedOptions || []),
        q.answer && q.answer.trim() ? q.answer.trim() : null,
      ].filter(Boolean).join('; ');
      children.push(
        new Paragraph({
          spacing: { after: 90 },
          children: [
            new TextRun({ text: `[${q.category}] ${q.text}: `, bold: true, size: 18, color: '111827' }),
            new TextRun({ text: val, size: 18, color: '0B5CFF' }),
          ],
        }),
      );
    }
  }

  // UML Diagrams section — each on a clean page
  if (Array.isArray(umlDiagrams) && umlDiagrams.length > 0) {
    umlDiagrams.forEach((diag, idx) => {
      children.push(new Paragraph({ children: [new PageBreak()] }));
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ text: `UML ${idx + 1}. ${diag.title}`, bold: true, size: 26, color: '111827', font: 'Calibri' })],
          spacing: { after: 60 },
        }),
      );
      if (diag.summary) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: diag.summary, size: 18, color: '6B7280' })],
            spacing: { after: 160 },
          }),
        );
      }

      const imgBuf = decodeDataUrlPng(diagramImages?.[diag.id]);
      if (imgBuf) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              new ImageRun({
                data: imgBuf,
                type: 'png',
                transformation: { width: 580, height: 340 },
              }),
            ],
          }),
        );
      }

      if (diag.mermaid) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: 'Mermaid Diagram Source (paste into GitHub / Notion / VS Code):', bold: true, size: 16, color: '374151' })],
            spacing: { before: 80, after: 60 },
          }),
        );
        String(diag.mermaid).split('\n').forEach((line) => {
          children.push(
            new Paragraph({
              shading: { fill: 'F8FAFC' },
              spacing: { after: 10 },
              children: [new TextRun({ text: line, font: 'Consolas', size: 14, color: '111827' })],
            }),
          );
        });
      }
    });
  }

  children.push(
    new Paragraph({
      spacing: { before: 320 },
      children: [
        new TextRun({
          text: 'Document note: Generated by BriefReady from confirmed requirements and developer discovery decisions. Not a legal contract.',
          size: 16,
          italics: true,
          color: '6B7280',
        }),
      ],
    }),
  );

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  return Packer.toBuffer(doc);
}

/**
 * Generates a crisp PDF Software Requirements Specification containing
 * Functional Requirements, Non-Functional Requirements, Discovery Decisions,
 * AND ALL UML Diagrams (rendered natively as sharp vector graphics in PDFKit).
 */
export function generateSrsPdfBuffer({
  projectName,
  domainLabel,
  version,
  generatedAt,
  summary,
  functionalRequirements = [],
  nonFunctionalRequirements = [],
  constraints = [],
  developerQuestions = [],
  umlDiagrams = [],
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const dateStr = new Date(generatedAt || Date.now()).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    // Header
    doc.font('Courier-Bold').fontSize(9).fillColor('#0B5CFF').text('BRIEFREADY', { continued: true });
    doc.font('Helvetica').fontSize(9).fillColor('#6B7280').text('   |   Software Requirements Specification & UML Blueprint');
    doc.moveDown(0.5);

    doc.font('Helvetica-Bold').fontSize(22).fillColor('#111827').text('Software Requirements Specification');
    doc.moveDown(0.3);

    const metaParts = [
      `Project: ${projectName || 'Untitled Project'}`,
      domainLabel ? `Domain: ${domainLabel}` : null,
      `Version: v${version || 1}`,
      `Generated: ${dateStr}`,
    ].filter(Boolean);
    doc.font('Helvetica').fontSize(9.5).fillColor('#374151').text(metaParts.join('   |   '));
    doc.moveDown(0.45);
    doc.strokeColor('#111827').lineWidth(1.4).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown(0.9);

    if (summary) {
      doc.font('Helvetica').fontSize(9.5).fillColor('#374151').text(summary, { width: 495 });
      doc.moveDown(1);
    }

    const renderSection = (title, items, emptyMessage) => {
      if (doc.y > 680) doc.addPage();
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#111827').text(title);
      doc.moveDown(0.45);

      if (!items.length) {
        doc.font('Helvetica-Oblique').fontSize(9.5).fillColor('#6B7280').text(emptyMessage);
        doc.moveDown(1);
        return;
      }

      for (const item of items) {
        if (doc.y > 725) doc.addPage();
        const startY = doc.y;
        doc.font('Courier-Bold').fontSize(9).fillColor('#0B5CFF').text(item.id || '', 50, startY, { width: 60 });
        doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#111827').text(item.statement || '', 115, startY, { width: 350 });
        const afterMainY = doc.y;
        doc.font('Courier-Bold').fontSize(7.5).fillColor('#0F766E').text((item.status || 'CONFIRMED').toUpperCase(), 470, startY, {
          width: 75,
          align: 'right',
        });
        doc.y = Math.max(afterMainY, startY + 13);
        doc.font('Helvetica').fontSize(8).fillColor('#6B7280').text(
          `Evidence / Source: ${item.evidence || item.source || 'Confirmed client brief'}`,
          115,
          doc.y,
          { width: 430 },
        );
        doc.moveDown(0.35);
        doc.strokeColor('#E5E7EB').lineWidth(0.5).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown(0.5);
      }
      doc.moveDown(0.7);
    };

    renderSection(
      '1. Functional Requirements',
      functionalRequirements,
      'No confirmed functional requirements recorded yet.',
    );

    renderSection(
      '2. Non-Functional Requirements',
      nonFunctionalRequirements,
      'No explicit non-functional requirements were confirmed yet. None were invented.',
    );

    if (constraints.length > 0) {
      renderSection('3. Constraints & Acceptance Criteria', constraints, 'None recorded.');
    }

    const answeredQs = (developerQuestions || []).filter(
      (q) => (q.answer && q.answer.trim()) || (q.selectedOptions && q.selectedOptions.length > 0),
    );
    if (answeredQs.length > 0) {
      if (doc.y > 660) doc.addPage();
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#111827').text(`${constraints.length > 0 ? '4' : '3'}. Client Discovery Decisions`);
      doc.moveDown(0.45);
      for (const q of answeredQs) {
        if (doc.y > 725) doc.addPage();
        const val = [
          ...(q.selectedOptions || []),
          q.answer && q.answer.trim() ? q.answer.trim() : null,
        ].filter(Boolean).join('; ');
        doc.font('Helvetica-Bold').fontSize(8.8).fillColor('#111827').text(`[${q.category}] ${q.text}`, 50, doc.y, { width: 495 });
        doc.font('Helvetica').fontSize(8.8).fillColor('#0B5CFF').text(`Decision: ${val}`, 60, doc.y, { width: 485 });
        doc.moveDown(0.4);
      }
    }

    // Dedicated vector page per UML diagram!
    if (Array.isArray(umlDiagrams) && umlDiagrams.length > 0) {
      umlDiagrams.forEach((diag, idx) => {
        doc.addPage();
        doc.font('Courier-Bold').fontSize(8).fillColor('#0B5CFF').text(`UML DIAGRAM ${idx + 1} OF ${umlDiagrams.length}`);
        doc.font('Helvetica-Bold').fontSize(16).fillColor('#111827').text(diag.title, 50, doc.y + 2);
        if (diag.summary) {
          doc.font('Helvetica').fontSize(9).fillColor('#6B7280').text(diag.summary, 50, doc.y + 2, { width: 495 });
        }
        doc.moveDown(0.5);
        doc.strokeColor('#E5E7EB').lineWidth(0.8).moveTo(50, doc.y).lineTo(545, doc.y).stroke();

        const boxY = Math.max(doc.y + 16, 118);
        doc.roundedRect(50, boxY, 495, 395, 8).strokeColor('#E5E7EB').lineWidth(0.8).stroke();
        drawUmlDiagramInPdf(doc, diag, 60, boxY + 10, 475, 375);

        // Compact Mermaid reference code below diagram
        const codeY = boxY + 412;
        if (diag.mermaid && codeY < 730) {
          doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#374151').text('Mermaid Source:', 50, codeY);
          const snippet = String(diag.mermaid).split('\n').slice(0, 18).join('\n');
          doc.roundedRect(50, codeY + 12, 495, Math.min(185, 780 - (codeY + 12)), 4).fillAndStroke('#F8FAFC', '#E5E7EB');
          doc.font('Courier').fontSize(6.1).fillColor('#374151').text(snippet, 58, codeY + 18, {
            width: 479,
            height: 170,
          });
        }
      });
    }

    doc.addPage();
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#111827').text('Document Governance Note');
    doc.moveDown(0.4);
    doc.font('Helvetica').fontSize(9.5).fillColor('#4B5563').text(
      `This specification includes ${functionalRequirements.length} Functional Requirement(s), ${nonFunctionalRequirements.length} Non-Functional Requirement(s), ${answeredQs.length} resolved Discovery Decision(s), and ${umlDiagrams.length} dynamically generated UML & architecture diagram(s). Derived strictly from BriefReady records — review with stakeholders before contract sign-off.`,
      { width: 495 },
    );

    doc.end();
  });
}

/**
 * Generates a developer-ready Markdown SRS containing tables + fenced Mermaid UML blocks.
 */
export function generateSrsMarkdown({
  projectName,
  domainLabel,
  version,
  generatedAt,
  summary,
  functionalRequirements = [],
  nonFunctionalRequirements = [],
  constraints = [],
  developerQuestions = [],
  umlDiagrams = [],
}) {
  const dateStr = new Date(generatedAt || Date.now()).toISOString().slice(0, 10);
  const answeredQs = (developerQuestions || []).filter(
    (q) => (q.answer && q.answer.trim()) || (q.selectedOptions && q.selectedOptions.length > 0),
  );

  const lines = [
    `# Software Requirements Specification — ${projectName || 'Project'}`,
    '',
    `- **Domain:** ${domainLabel || 'Custom Web Application'}`,
    `- **Version:** v${version || 1}`,
    `- **Generated:** ${dateStr}`,
    '',
    summary ? `## Overview\n\n${summary}\n` : '',
    '## 1. Functional Requirements',
    '',
    ...(functionalRequirements.length
      ? ['| ID | Requirement | Evidence / Source | Status |', '| --- | --- | --- | --- |', ...functionalRequirements.map((r) => `| ${r.id} | ${r.statement} | ${r.evidence || r.source || ''} | ${r.status || 'Confirmed'} |`)]
      : ['_No confirmed functional requirements recorded yet._']),
    '',
    '## 2. Non-Functional Requirements',
    '',
    ...(nonFunctionalRequirements.length
      ? ['| ID | Requirement | Evidence / Source | Status |', '| --- | --- | --- | --- |', ...nonFunctionalRequirements.map((r) => `| ${r.id} | ${r.statement} | ${r.evidence || r.source || ''} | ${r.status || 'Confirmed'} |`)]
      : ['_No explicit non-functional requirements recorded yet._']),
    '',
  ];

  if (constraints.length > 0) {
    lines.push('## 3. Constraints & Acceptance', '');
    lines.push('| ID | Statement | Source |', '| --- | --- | --- |');
    constraints.forEach((c) => lines.push(`| ${c.id} | ${c.statement} | ${c.source || ''} |`));
    lines.push('');
  }

  if (answeredQs.length > 0) {
    lines.push('## 4. Developer Discovery Decisions', '');
    answeredQs.forEach((q) => {
      const val = [...(q.selectedOptions || []), q.answer?.trim()].filter(Boolean).join('; ');
      lines.push(`- **[${q.category}]** ${q.text}\n  - **Decision:** ${val}`);
    });
    lines.push('');
  }

  if (umlDiagrams.length > 0) {
    lines.push('## 5. UML & System Architecture Diagrams', '');
    umlDiagrams.forEach((d, idx) => {
      lines.push(`### 5.${idx + 1} ${d.title}`, '');
      if (d.summary) lines.push(d.summary, '');
      lines.push('```mermaid', d.mermaid || '', '```', '');
    });
  }

  return lines.join('\n');
}
