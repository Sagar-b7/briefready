/**
 * Crisp native vector PDFKit renderer for all 9 BriefReady UML diagrams.
 * Draws directly onto PDF pages using PDFKit primitives (no browser or headless
 * Chromium required), styled in the clean editorial white + cobalt + charcoal palette.
 */

const C = {
  ink: '#111827',
  soft: '#374151',
  muted: '#6B7280',
  border: '#D1D5DB',
  bgSoft: '#F8FAFC',
  cobalt: '#0B5CFF',
  cobaltBg: '#EFF5FF',
  cobaltBorder: '#BFDBFE',
  terra: '#C95534',
  terraBg: '#FEF2EE',
  teal: '#0F766E',
  tealBg: '#F0FDFA',
};

function drawArrow(doc, x1, y1, x2, y2, color = C.soft, dashed = false) {
  doc.save();
  doc.strokeColor(color).lineWidth(0.9);
  if (dashed) doc.dash(3, { space: 2 });
  doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
  doc.undash();
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const len = 5;
  doc.fillColor(color);
  doc
    .moveTo(x2, y2)
    .lineTo(x2 - len * Math.cos(angle - Math.PI / 6), y2 - len * Math.sin(angle - Math.PI / 6))
    .lineTo(x2 - len * Math.cos(angle + Math.PI / 6), y2 - len * Math.sin(angle + Math.PI / 6))
    .closePath()
    .fill();
  doc.restore();
}

function drawStickActor(doc, cx, cy, label) {
  doc.save();
  doc.strokeColor(C.ink).lineWidth(1.2);
  doc.circle(cx, cy - 16, 6).stroke();
  doc.moveTo(cx, cy - 10).lineTo(cx, cy + 8).stroke();
  doc.moveTo(cx - 10, cy - 4).lineTo(cx + 10, cy - 4).stroke();
  doc.moveTo(cx, cy + 8).lineTo(cx - 8, cy + 20).stroke();
  doc.moveTo(cx, cy + 8).lineTo(cx + 8, cy + 20).stroke();
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.ink).text(label, cx - 42, cy + 24, {
    width: 84,
    align: 'center',
  });
  doc.restore();
}

function renderUseCase(doc, model, x, y, w, h) {
  const sysX = x + 105;
  const sysW = w - 210;
  doc.save();
  doc.roundedRect(sysX, y + 8, sysW, h - 16, 8).fillAndStroke(C.bgSoft, C.cobalt);
  doc.font('Helvetica-Bold').fontSize(9).fillColor(C.cobalt).text(model.systemName || 'System', sysX + 10, y + 16, { width: sysW - 20, align: 'center' });

  const ucs = (model.useCases || []).slice(0, 10);
  const gap = Math.min(34, (h - 54) / Math.max(ucs.length, 1));
  const actor1X = x + 44;
  const actor1Y = y + h * 0.36;
  const actor2X = x + 44;
  const actor2Y = y + h * 0.78;
  drawStickActor(doc, actor1X, actor1Y, model.primaryActor || 'User');
  drawStickActor(doc, actor2X, actor2Y, model.secondaryActor || 'Admin');

  ucs.forEach((uc, idx) => {
    const cy = y + 48 + idx * gap;
    const isAdmin = /manage|approve|accept|view activity|fulfill/i.test(uc);
    doc.roundedRect(sysX + 26, cy - 11, sysW - 52, 22, 11).fillAndStroke('#FFFFFF', isAdmin ? C.terra : C.cobaltBorder);
    doc.font('Helvetica').fontSize(7.2).fillColor(C.ink).text(uc, sysX + 34, cy - 4, {
      width: sysW - 68,
      align: 'center',
      lineBreak: false,
    });
    if (isAdmin) {
      drawArrow(doc, actor2X + 18, actor2Y - 4, sysX + 26, cy, C.terra);
    } else {
      drawArrow(doc, actor1X + 18, actor1Y - 4, sysX + 26, cy, C.cobalt);
    }
  });

  const exts = (model.externalActors || []).slice(0, 3);
  exts.forEach((ext, idx) => {
    const ey = y + 70 + idx * 90;
    doc.roundedRect(x + w - 92, ey - 16, 86, 32, 6).fillAndStroke(C.terraBg, C.terra);
    doc.font('Helvetica-Bold').fontSize(6.8).fillColor(C.terra).text(ext, x + w - 88, ey - 6, { width: 78, align: 'center' });
    const targetIdx = Math.min(idx + 2, Math.max(0, ucs.length - 1));
    const ty = y + 48 + targetIdx * gap;
    drawArrow(doc, sysX + sysW - 26, ty, x + w - 92, ey, C.muted, true);
  });
  doc.restore();
}

function renderActivity(doc, model, x, y, w, h) {
  const steps = model.steps || [];
  const cx = x + w / 2 - 20;
  const stepGap = Math.min(46, (h - 24) / Math.max(steps.length, 1));
  doc.save();
  steps.forEach((s, idx) => {
    const sy = y + 20 + idx * stepGap;
    if (s.kind === 'decision') {
      doc.polygon([cx, sy - 16], [cx + 88, sy], [cx, sy + 16], [cx - 88, sy]).fillAndStroke(C.terraBg, C.terra);
      doc.font('Helvetica-Bold').fontSize(6.8).fillColor(C.ink).text(s.label, cx - 64, sy - 4, { width: 128, align: 'center' });
      // Alt branch
      doc.roundedRect(cx + 118, sy - 11, 108, 22, 4).fillAndStroke('#FFFFFF', C.border);
      doc.font('Helvetica').fontSize(6.8).fillColor(C.muted).text(`No: ${s.no || 'Retry'}`, cx + 124, sy - 4, { width: 96, align: 'center' });
      drawArrow(doc, cx + 88, sy, cx + 118, sy, C.muted, true);
    } else {
      const fill = s.kind === 'start' || s.kind === 'end' ? C.cobaltBg : '#FFFFFF';
      const stroke = s.kind === 'start' || s.kind === 'end' ? C.cobalt : C.ink;
      const rad = s.kind === 'start' || s.kind === 'end' ? 12 : 4;
      doc.roundedRect(cx - 102, sy - 12, 204, 24, rad).fillAndStroke(fill, stroke);
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.ink).text(s.label, cx - 96, sy - 4, { width: 192, align: 'center' });
    }
    if (idx < steps.length - 1) {
      const nextY = y + 20 + (idx + 1) * stepGap;
      const startOff = s.kind === 'decision' ? 16 : 12;
      const endOff = steps[idx + 1].kind === 'decision' ? 16 : 12;
      drawArrow(doc, cx, sy + startOff, cx, nextY - endOff, C.cobalt);
    }
  });
  doc.restore();
}

function renderSequence(doc, model, x, y, w, h) {
  const parts = model.participants || [];
  const msgs = (model.messages || []).slice(0, 12);
  const colW = w / Math.max(parts.length, 1);
  doc.save();
  parts.forEach((p, i) => {
    const px = x + colW * i + colW / 2;
    doc.roundedRect(px - 42, y + 8, 84, 24, 5).fillAndStroke(C.cobaltBg, C.cobalt);
    doc.font('Helvetica-Bold').fontSize(7).fillColor(C.ink).text(p, px - 38, y + 16, { width: 76, align: 'center' });
    doc.save();
    doc.strokeColor(C.border).lineWidth(0.8).dash(3, { space: 3 }).moveTo(px, y + 32).lineTo(px, y + h - 12).stroke();
    doc.restore();
  });

  const mGap = Math.min(27, (h - 60) / Math.max(msgs.length, 1));
  msgs.forEach((m, i) => {
    const my = y + 54 + i * mGap;
    const x1 = x + colW * m.from + colW / 2;
    const x2 = x + colW * m.to + colW / 2;
    const dashed = m.to < m.from;
    drawArrow(doc, x1, my, x2, my, dashed ? C.muted : C.cobalt, dashed);
    const lx = Math.min(x1, x2);
    const lw = Math.max(60, Math.abs(x2 - x1));
    doc.font('Helvetica').fontSize(6.4).fillColor(C.ink).text(`${i + 1}. ${m.label}`, lx + 2, my - 9, {
      width: lw - 4,
      align: 'center',
      lineBreak: false,
    });
  });
  doc.restore();
}

function renderClass(doc, model, x, y, w) {
  const classes = (model.classes || []).slice(0, 6);
  const cols = 3;
  const cardW = (w - 28) / cols;
  const cardH = 112;
  doc.save();
  classes.forEach((c, i) => {
    const cx = x + (i % cols) * (cardW + 14);
    const cy = y + 14 + Math.floor(i / cols) * (cardH + 22);
    doc.roundedRect(cx, cy, cardW, cardH, 4).fillAndStroke('#FFFFFF', C.ink);
    doc.rect(cx, cy, cardW, 20).fillAndStroke(C.cobaltBg, C.ink);
    doc.font('Helvetica-Bold').fontSize(8).fillColor(C.cobalt).text(c.name, cx + 6, cy + 6, { width: cardW - 12, align: 'center' });
    let ty = cy + 25;
    (c.attrs || []).slice(0, 4).forEach((a) => {
      doc.font('Courier').fontSize(6.2).fillColor(C.soft).text(`+ ${a}`, cx + 6, ty, { width: cardW - 12, lineBreak: false });
      ty += 11;
    });
    doc.strokeColor(C.border).lineWidth(0.6).moveTo(cx, ty + 2).lineTo(cx + cardW, ty + 2).stroke();
    ty += 7;
    (c.methods || []).slice(0, 2).forEach((m) => {
      doc.font('Courier').fontSize(6.2).fillColor(C.teal).text(`+ ${m}`, cx + 6, ty, { width: cardW - 12, lineBreak: false });
      ty += 11;
    });
  });

  // Relation summary bar underneath
  const ry = y + 292;
  doc.roundedRect(x, ry, w, 58, 6).fillAndStroke(C.bgSoft, C.border);
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.ink).text('Relationships:', x + 10, ry + 8);
  const relText = (model.relations || []).map((r) => `${r.from} → ${r.to} (${r.label})`).join('   •   ');
  doc.font('Courier').fontSize(6.8).fillColor(C.soft).text(relText || 'Domain relationships defined above.', x + 10, ry + 22, { width: w - 20 });
  doc.restore();
}

function renderEr(doc, model, x, y, w) {
  const entities = (model.entities || []).slice(0, 8);
  const cols = 3;
  const cardW = (w - 28) / cols;
  const cardH = 92;
  doc.save();
  entities.forEach((e, i) => {
    const cx = x + (i % cols) * (cardW + 14);
    const cy = y + 10 + Math.floor(i / cols) * (cardH + 14);
    doc.roundedRect(cx, cy, cardW, cardH, 4).fillAndStroke('#FFFFFF', C.teal);
    doc.rect(cx, cy, cardW, 18).fillAndStroke(C.tealBg, C.teal);
    doc.font('Courier-Bold').fontSize(7.6).fillColor(C.teal).text(e.name, cx + 6, cy + 5, { width: cardW - 12, align: 'center' });
    let ty = cy + 23;
    (e.cols || []).slice(0, 5).forEach((col) => {
      doc.font('Courier').fontSize(6.1).fillColor(C.ink).text(col, cx + 6, ty, { width: cardW - 12, lineBreak: false });
      ty += 12;
    });
  });

  const ry = y + 324;
  doc.roundedRect(x, ry, w, 42, 6).fillAndStroke(C.bgSoft, C.border);
  doc.font('Courier').fontSize(6.6).fillColor(C.soft).text(
    'Cardinalities: ' + (model.relations || []).map((r) => `${r.from} [${r.card}] ${r.to}`).join('   |   '),
    x + 10,
    ry + 12,
    { width: w - 20 },
  );
  doc.restore();
}

function renderState(doc, model, x, y, w) {
  const mainNodes = (model.nodes || []).filter((n) => !n.branch);
  const branch = (model.nodes || []).find((n) => n.branch);
  const gap = (w - 20) / Math.max(mainNodes.length, 1);
  doc.save();
  doc.font('Helvetica-Bold').fontSize(9).fillColor(C.soft).text(model.entity || 'Lifecycle States', x, y + 20, { width: w, align: 'center' });
  const cy = y + 115;
  mainNodes.forEach((n, i) => {
    const nx = x + 10 + i * gap + gap / 2;
    const isFinal = i === mainNodes.length - 1;
    doc.roundedRect(nx - 44, cy - 19, 88, 38, 12).fillAndStroke(isFinal ? C.tealBg : C.cobaltBg, isFinal ? C.teal : C.cobalt);
    doc.font('Helvetica-Bold').fontSize(7.2).fillColor(C.ink).text(n.label, nx - 40, cy - 4, { width: 80, align: 'center' });
    if (i < mainNodes.length - 1) {
      drawArrow(doc, nx + 44, cy, nx + gap - 44, cy, C.cobalt);
    }
  });
  if (branch) {
    const bx = x + w / 2;
    const by = cy + 98;
    doc.roundedRect(bx - 64, by - 19, 128, 38, 12).fillAndStroke(C.terraBg, C.terra);
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.terra).text(branch.label, bx - 58, by - 4, { width: 116, align: 'center' });
    drawArrow(doc, bx, cy + 19, bx, by - 19, C.terra, true);
    doc.font('Helvetica').fontSize(6.5).fillColor(C.muted).text('Cancel / Timeout / Refund', bx + 8, cy + 44);
  }
  doc.restore();
}

function renderComponent(doc, model, x, y, w) {
  const groups = model.groups || [];
  const colW = (w - 28) / Math.max(groups.length, 1);
  doc.save();
  groups.forEach((g, i) => {
    const gx = x + i * (colW + 14);
    doc.roundedRect(gx, y + 36, colW, 210, 8).fillAndStroke(C.bgSoft, i === 1 ? C.cobalt : C.border);
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(i === 1 ? C.cobalt : C.ink).text(g.title, gx + 8, y + 48, { width: colW - 16, align: 'center' });
    (g.nodes || []).forEach((node, j) => {
      const ny = y + 78 + j * 54;
      doc.roundedRect(gx + 12, ny, colW - 24, 38, 5).fillAndStroke('#FFFFFF', C.ink);
      doc.font('Helvetica-Bold').fontSize(7.2).fillColor(C.ink).text(node, gx + 16, ny + 14, { width: colW - 32, align: 'center' });
    });
    if (i < groups.length - 1) {
      drawArrow(doc, gx + colW, y + 140, gx + colW + 14, y + 140, C.cobalt);
    }
  });
  doc.restore();
}

function renderDeployment(doc, model, x, y, w) {
  const nodes = model.nodes || [];
  const gap = w / Math.max(nodes.length, 1);
  const cy = y + 135;
  doc.save();
  nodes.forEach((n, i) => {
    const nx = x + i * gap + 6;
    const nw = gap - 18;
    doc.roundedRect(nx, cy - 36, nw, 72, 6).fillAndStroke(i === 2 ? C.cobaltBg : '#FFFFFF', i === 2 ? C.cobalt : C.ink);
    doc.font('Helvetica-Bold').fontSize(7.4).fillColor(C.ink).text(n.title, nx + 5, cy - 14, { width: nw - 10, align: 'center' });
    doc.font('Courier').fontSize(6.4).fillColor(C.muted).text(n.sub, nx + 5, cy + 8, { width: nw - 10, align: 'center' });
    if (i < nodes.length - 1) {
      drawArrow(doc, nx + nw, cy, nx + nw + 12, cy, C.cobalt);
    }
  });
  doc.restore();
}

function renderArchitecture(doc, model, x, y, w) {
  const layers = model.layers || [];
  const colors = [C.cobaltBg, '#F3F4F6', C.terraBg, C.tealBg, '#F8FAFC'];
  const strokes = [C.cobalt, C.ink, C.terra, C.teal, C.muted];
  doc.save();
  layers.forEach((l, i) => {
    const ly = y + 26 + i * 58;
    doc.roundedRect(x + 12, ly, w - 24, 44, 6).fillAndStroke(colors[i % colors.length], strokes[i % strokes.length]);
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor(C.ink).text(l.label, x + 26, ly + 10, { width: w - 52 });
    doc.font('Helvetica').fontSize(7.4).fillColor(C.soft).text(l.detail, x + 26, ly + 24, { width: w - 52 });
    if (i < layers.length - 1) {
      drawArrow(doc, x + w / 2, ly + 44, x + w / 2, ly + 58, C.cobalt);
    }
  });
  doc.restore();
}

export function drawUmlDiagramInPdf(doc, diagram, boxX = 50, boxY = 120, boxW = 495, boxH = 385) {
  const m = diagram?.model || {};
  switch (m.kind) {
    case 'use_case':
      renderUseCase(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'activity':
      renderActivity(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'sequence':
      renderSequence(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'class':
      renderClass(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'er':
      renderEr(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'state':
      renderState(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'component':
      renderComponent(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'deployment':
      renderDeployment(doc, m, boxX, boxY, boxW, boxH);
      break;
    case 'architecture':
    default:
      renderArchitecture(doc, m, boxX, boxY, boxW, boxH);
      break;
  }
}
