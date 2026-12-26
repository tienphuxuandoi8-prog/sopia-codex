/**
 * SOPHIA CODEX - LIGHTWEIGHT ZERO-DEPENDENCY MARKDOWN PARSER
 * Tối ưu hóa siêu tốc, không phụ thuộc thư viện ngoài, tương thích 100% mọi môi trường Node.js & Serverless
 */

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatInline(text) {
  let out = String(text || '');

  // Inline code placeholders so emphasis inside code is untouched
  const codeBlocks = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeBlocks.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  // Images ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy">');

  // Links [text](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Bold + Italic (***text***)
  out = out.replace(/\*\*\*([^*\n]+?)\*\*\*/g, '<strong><em>$1</em></strong>');

  // Bold (**...** allowing nested single *italic* inside)
  out = out.replace(/\*\*((?:(?!\*\*|\n).)+)\*\*/g, (_, inner) => {
    const parsedInner = inner.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, '<em>$1</em>');
    return `<strong>${parsedInner}</strong>`;
  });

  // Italic (*text*) strictly within a single line
  out = out.replace(/(?<!\*)\*([^*\n]+?)\*(?!\*)/g, '<em>$1</em>');

  // Restore inline code
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeBlocks[Number(idx)] || '');

  return out;
}

function parseMarkdown(md) {
  if (!md) return '';

  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule (--- or ***)
    if (/^(?:-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push('<hr class="my-8 border-stone-200 dark:border-emerald-800/60">');
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      blocks.push(`<h${level}>${formatInline(hMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote (group consecutive > lines)
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(`<blockquote>${quoteLines.map(formatInline).join('<br>')}</blockquote>`);
      continue;
    }

    // Markdown Table (| header | ... | followed by | --- | ... |)
    if (/^\|.+\|$/.test(trimmed) && i + 1 < lines.length && lines[i + 1].trim().includes('---') && /^\|.+\|$/.test(lines[i + 1].trim())) {
      const tableLines = [];
      while (i < lines.length && /^\|.+\|$/.test(lines[i].trim())) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const parseCells = (row) => row.split('|').map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
      const headerCells = parseCells(tableLines[0]);
      const thead = `<thead><tr>${headerCells.map(c => `<th class="border border-stone-200 dark:border-emerald-800 px-4 py-2.5 bg-stone-100/90 dark:bg-emerald-950 font-semibold text-stone-900 dark:text-stone-100">${formatInline(c)}</th>`).join('')}</tr></thead>`;
      const bodyRows = tableLines.slice(2).map(row => {
        const cells = parseCells(row);
        return `<tr class="hover:bg-stone-50/50 dark:hover:bg-emerald-900/30 transition-colors">${cells.map(c => `<td class="border border-stone-200 dark:border-emerald-800/60 px-4 py-2.5 text-stone-700 dark:text-stone-300 leading-relaxed">${formatInline(c)}</td>`).join('')}</tr>`;
      }).join('');
      const tbody = `<tbody>${bodyRows}</tbody>`;
      blocks.push(`<div class="overflow-x-auto my-6"><table class="w-full text-left border-collapse border border-stone-200 dark:border-emerald-800 rounded-xl overflow-hidden text-sm">${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered list (- or *)
    if (/^\s*[-*]\s+/.test(raw)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      blocks.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list (1. 2. 3. ...)
    if (/^\s*\d+\.\s+/.test(raw)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${formatInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      blocks.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Regular paragraph (group lines until blank or block starter)
    const paraLines = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (!curTrim) break;
      if (
        /^(#{1,3})\s+/.test(curTrim) ||
        curTrim.startsWith('>') ||
        /^(?:-{3,}|\*{3,})$/.test(curTrim) ||
        /^\s*[-*]\s+/.test(cur) ||
        /^\s*\d+\.\s+/.test(cur) ||
        (/^\|.+\|$/.test(curTrim) && i + 1 < lines.length && lines[i + 1].trim().includes('---'))
      ) {
        break;
      }
      paraLines.push(formatInline(curTrim));
      i++;
    }
    if (paraLines.length > 0) {
      const joined = paraLines.join('<br>');
      if (paraLines.length === 1 && /^<img\b[^>]*>$/.test(paraLines[0])) {
        blocks.push(paraLines[0]);
      } else {
        blocks.push(`<p>${joined}</p>`);
      }
    }
  }

  return blocks.join('\n');
}

module.exports = {
  parse: parseMarkdown,
  escapeHtml
};
