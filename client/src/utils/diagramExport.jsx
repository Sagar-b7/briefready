import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { UmlSvgGraphic } from '../components/UmlDiagramViewer.jsx';

/**
 * Renders every UML diagram model to a crisp 2x PNG data URL in the browser
 * so DOCX exports can embed real visual UML diagrams alongside Mermaid code.
 */
export async function renderAllDiagramsToPngMap(diagrams = []) {
  const result = {};
  for (const diag of diagrams) {
    try {
      const svgMarkup = renderToStaticMarkup(<UmlSvgGraphic diagram={diag} />);
      const dataUrl = await svgStringToPngDataUrl(svgMarkup, 1640, 940);
      if (dataUrl) result[diag.id] = dataUrl;
    } catch {
      // Skip failing diagram cleanly; server still includes Mermaid source
    }
  }
  return result;
}

function svgStringToPngDataUrl(svgMarkup, width, height) {
  return new Promise((resolve) => {
    const img = new Image();
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const pngUrl = canvas.toDataURL('image/png');
        URL.revokeObjectURL(url);
        resolve(pngUrl);
      } catch {
        URL.revokeObjectURL(url);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
