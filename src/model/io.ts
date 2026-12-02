import JSZip from 'jszip';
import { AppPrefs, RecentDocEntry, WordDocument } from './types';
import { defaultSettings } from './templates';

const DOCS_KEY = 'wordcraft.documents.v1';
const PREFS_KEY = 'wordcraft.prefs.v1';

export const DEFAULT_PREFS: AppPrefs = {
  author: 'Studio Author',
  appearance: 'system',
  showRuler: true,
  showGridlines: false,
  showNavPane: true,
  countUnit: 'words',
  qatIds: ['file.save', 'edit.undo', 'edit.redo'],
  recentColors: ['#156082', '#0F4761', '#E97132', '#196B24'],
  autosave: true,
};

export function loadPrefs(): AppPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: AppPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStoredDocuments(): Record<string, WordDocument> {
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, WordDocument>;
  } catch {
    return {};
  }
}

export function saveDocumentToStorage(doc: WordDocument): WordDocument {
  const updated: WordDocument = {
    ...doc,
    updatedAt: new Date().toISOString(),
    savedLocally: true,
  };
  try {
    const all = loadStoredDocuments();
    all[updated.id] = updated;
    localStorage.setItem(DOCS_KEY, JSON.stringify(all));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function deleteStoredDocument(id: string): void {
  try {
    const all = loadStoredDocuments();
    delete all[id];
    localStorage.setItem(DOCS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function listRecentDocuments(): RecentDocEntry[] {
  const all = loadStoredDocuments();
  return Object.values(all)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((d) => {
      const text = htmlToPlainText(d.bodyHtml);
      return {
        id: d.id,
        title: d.title || 'Document1',
        updatedAt: d.updatedAt,
        wordCount: countTextStats(text).words,
        snippet: text.slice(0, 96),
      };
    });
}

export function htmlToPlainText(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.innerText || div.textContent || '').replace(/\u00a0/g, ' ').trim();
}

export function countTextStats(text: string): {
  words: number;
  chars: number;
  charsNoSpaces: number;
  paragraphs: number;
  lines: number;
} {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const lines = trimmed ? trimmed.split(/\n+/).length : 0;
  return { words, chars, charsNoSpaces, paragraphs: lines, lines };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rgbCssToHex(color: string): string | null {
  if (!color) return null;
  const hexMatch = color.trim().match(/^#([0-9a-fA-F]{6})$/);
  if (hexMatch) return hexMatch[1].toUpperCase();
  const rgbMatch = color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
    return [rgbMatch[1], rgbMatch[2], rgbMatch[3]]
      .map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  }
  return null;
}

interface RunFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string | null;
  font?: string | null;
  sizePt?: number | null;
}

function serializeRunsToWml(node: Node, fmt: RunFormat = {}): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (!text) return '';
    const rPr: string[] = [];
    if (fmt.font) rPr.push(`<w:rFonts w:ascii="${escapeXml(fmt.font)}" w:hAnsi="${escapeXml(fmt.font)}"/>`);
    if (fmt.bold) rPr.push('<w:b/>');
    if (fmt.italic) rPr.push('<w:i/>');
    if (fmt.underline) rPr.push('<w:u w:val="single"/>');
    if (fmt.strike) rPr.push('<w:strike/>');
    if (fmt.color) rPr.push(`<w:color w:val="${fmt.color}"/>`);
    if (fmt.sizePt) rPr.push(`<w:sz w:val="${Math.round(fmt.sizePt * 2)}"/>`);
    const rPrXml = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
    return `<w:r>${rPrXml}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>`;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') return '<w:r><w:br/></w:r>';
  if (tag === 'del' || el.classList.contains('wc-del')) return '';

  const nextFmt: RunFormat = { ...fmt };
  if (tag === 'b' || tag === 'strong' || el.style.fontWeight === 'bold' || Number(el.style.fontWeight) >= 600) {
    nextFmt.bold = true;
  }
  if (tag === 'i' || tag === 'em' || el.style.fontStyle === 'italic') {
    nextFmt.italic = true;
  }
  if (tag === 'u' || el.style.textDecoration.includes('underline')) {
    nextFmt.underline = true;
  }
  if (tag === 's' || tag === 'strike' || el.style.textDecoration.includes('line-through')) {
    nextFmt.strike = true;
  }
  const colorAttr = el.getAttribute('color') || el.style.color;
  if (colorAttr) {
    const hex = rgbCssToHex(colorAttr);
    if (hex) nextFmt.color = hex;
  }
  if (el.style.fontFamily) {
    nextFmt.font = el.style.fontFamily.replace(/['"]/g, '').split(',')[0].trim();
  }
  if (el.style.fontSize && el.style.fontSize.endsWith('pt')) {
    nextFmt.sizePt = parseFloat(el.style.fontSize);
  }

  let out = '';
  el.childNodes.forEach((child) => {
    out += serializeRunsToWml(child, nextFmt);
  });
  return out;
}

function paragraphStyleId(el: HTMLElement): string | null {
  const tag = el.tagName.toLowerCase();
  if (tag === 'h1' || el.classList.contains('wc-style-h1')) return 'Heading1';
  if (tag === 'h2' || el.classList.contains('wc-style-h2')) return 'Heading2';
  if (tag === 'h3' || el.classList.contains('wc-style-h3')) return 'Heading3';
  if (el.classList.contains('wc-style-title')) return 'Title';
  if (el.classList.contains('wc-style-subtitle')) return 'Subtitle';
  if (tag === 'blockquote' || el.classList.contains('wc-style-quote')) return 'Quote';
  return null;
}

export async function exportDocxBlob(doc: WordDocument): Promise<Blob> {
  const container = document.createElement('div');
  container.innerHTML = doc.bodyHtml;
  const bodyXmlParts: string[] = [];

  const emitParagraph = (el: HTMLElement, extraPpr = '') => {
    const styleId = paragraphStyleId(el);
    const align = el.style.textAlign;
    const pPr: string[] = [];
    if (styleId) pPr.push(`<w:pStyle w:val="${styleId}"/>`);
    if (align && ['left', 'center', 'right', 'justify'].includes(align)) {
      const val = align === 'justify' ? 'both' : align;
      pPr.push(`<w:jc w:val="${val}"/>`);
    }
    if (extraPpr) pPr.push(extraPpr);
    const pPrXml = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
    const runs = serializeRunsToWml(el);
    bodyXmlParts.push(`<w:p>${pPrXml}${runs}</w:p>`);
  };

  container.childNodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (el.classList.contains('wc-page-break')) {
      bodyXmlParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    } else if (tag === 'ul' || tag === 'ol') {
      const numId = tag === 'ul' ? '1' : '2';
      el.querySelectorAll(':scope > li').forEach((li) => {
        emitParagraph(li as HTMLElement, `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numId}"/></w:numPr>`);
      });
    } else if (tag === 'table') {
      const rowsXml: string[] = [];
      el.querySelectorAll('tr').forEach((tr) => {
        const cellsXml: string[] = [];
        tr.querySelectorAll('th, td').forEach((cell) => {
          const isHeader = cell.tagName.toLowerCase() === 'th';
          const shd = isHeader ? '<w:shd w:val="clear" w:color="auto" w:fill="156082"/>' : '';
          const runs = serializeRunsToWml(cell, isHeader ? { bold: true, color: 'FFFFFF' } : {});
          cellsXml.push(`<w:tc><w:tcPr>${shd}</w:tcPr><w:p>${runs}</w:p></w:tc>`);
        });
        rowsXml.push(`<w:tr>${cellsXml.join('')}</w:tr>`);
      });
      bodyXmlParts.push(
        `<w:tbl><w:tblPr><w:tblBorders><w:top w:val="single" w:sz="4" w:color="D0D7DE"/><w:bottom w:val="single" w:sz="4" w:color="D0D7DE"/><w:insideH w:val="single" w:sz="4" w:color="D0D7DE"/><w:left w:val="none"/><w:right w:val="none"/><w:insideV w:val="none"/></w:tblBorders></w:tblPr>${rowsXml.join('')}</w:tbl>`
      );
    } else {
      emitParagraph(el);
    }
  });

  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );
  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/>
</Relationships>`
  );
  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="24"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:rPr><w:sz w:val="56"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:rPr><w:color w:val="595959"/><w:sz w:val="28"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:color w:val="0F4761"/><w:sz w:val="40"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:color w:val="0F4761"/><w:sz w:val="32"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:rPr><w:color w:val="0F4761"/><w:sz w:val="28"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:i/><w:color w:val="404040"/></w:rPr></w:style>
</w:styles>`
  );
  zip.file(
    'word/numbering.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/></w:lvl></w:abstractNum>
  <w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/></w:lvl></w:abstractNum>
  <w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>
  <w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`
  );

  const widthTwips = doc.settings.pageSize === 'a4' ? 11906 : 12240;
  const heightTwips = doc.settings.pageSize === 'a4' ? 16838 : doc.settings.pageSize === 'legal' ? 20160 : 15840;
  const pgW = doc.settings.orientation === 'landscape' ? heightTwips : widthTwips;
  const pgH = doc.settings.orientation === 'landscape' ? widthTwips : heightTwips;

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXmlParts.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="${pgW}" w:h="${pgH}"${doc.settings.orientation === 'landscape' ? ' w:orient="landscape"' : ''}/>
      <w:pgMar w:top="${Math.round(doc.settings.margins.top * 1440)}" w:right="${Math.round(doc.settings.margins.right * 1440)}" w:bottom="${Math.round(doc.settings.margins.bottom * 1440)}" w:left="${Math.round(doc.settings.margins.left * 1440)}"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}

export async function importDocxFile(file: File, author: string): Promise<WordDocument> {
  const zip = await JSZip.loadAsync(file);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Invalid .docx archive: missing word/document.xml');
  }
  const xmlText = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xml = parser.parseFromString(xmlText, 'application/xml');
  const body = xml.getElementsByTagName('w:body')[0];
  if (!body) {
    throw new Error('Invalid .docx archive: missing document body');
  }

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const blocks: string[] = [];
  let pendingListTag: 'ul' | 'ol' | null = null;
  let pendingListItems: string[] = [];

  const flushList = () => {
    if (pendingListTag && pendingListItems.length) {
      blocks.push(`<${pendingListTag}>${pendingListItems.join('')}</${pendingListTag}>`);
    }
    pendingListTag = null;
    pendingListItems = [];
  };

  const renderRun = (r: Element): string => {
    const texts = Array.from(r.getElementsByTagName('w:t')).map((t) => escapeHtml(t.textContent || '')).join('');
    const hasBr = r.getElementsByTagName('w:br').length > 0;
    if (!texts && !hasBr) return '';
    const rPr = r.getElementsByTagName('w:rPr')[0];
    let html = texts || (hasBr ? '<br>' : '');
    if (rPr) {
      const color = rPr.getElementsByTagName('w:color')[0]?.getAttribute('w:val');
      const sz = rPr.getElementsByTagName('w:sz')[0]?.getAttribute('w:val');
      const styles: string[] = [];
      if (color && /^[0-9A-Fa-f]{6}$/.test(color)) styles.push(`color: #${color}`);
      if (sz && !Number.isNaN(Number(sz))) styles.push(`font-size: ${Number(sz) / 2}pt`);
      if (styles.length) html = `<span style="${styles.join('; ')}">${html}</span>`;
      if (rPr.getElementsByTagName('w:b').length) html = `<b>${html}</b>`;
      if (rPr.getElementsByTagName('w:i').length) html = `<i>${html}</i>`;
      if (rPr.getElementsByTagName('w:u').length) html = `<u>${html}</u>`;
      if (rPr.getElementsByTagName('w:strike').length) html = `<s>${html}</s>`;
    }
    return html;
  };

  Array.from(body.children).forEach((child) => {
    const name = child.nodeName;
    if (name === 'w:p') {
      const pPr = child.getElementsByTagName('w:pPr')[0];
      const pStyle = pPr?.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || '';
      const numPr = pPr?.getElementsByTagName('w:numPr')[0];
      const jc = pPr?.getElementsByTagName('w:jc')[0]?.getAttribute('w:val');

      const isPageBreak = Array.from(child.getElementsByTagName('w:br')).some(
        (b) => b.getAttribute('w:type') === 'page'
      );
      if (isPageBreak) {
        flushList();
        blocks.push('<div class="wc-page-break" contenteditable="false">Page Break</div>');
        return;
      }

      const content = Array.from(child.children)
        .filter((c) => c.nodeName === 'w:r' || c.nodeName === 'w:hyperlink')
        .map((c) => {
          if (c.nodeName === 'w:r') return renderRun(c);
          return Array.from(c.getElementsByTagName('w:r')).map(renderRun).join('');
        })
        .join('') || '<br>';

      if (numPr) {
        const numId = numPr.getElementsByTagName('w:numId')[0]?.getAttribute('w:val');
        const listTag: 'ul' | 'ol' = numId === '2' ? 'ol' : 'ul';
        if (pendingListTag && pendingListTag !== listTag) flushList();
        pendingListTag = listTag;
        pendingListItems.push(`<li>${content}</li>`);
        return;
      }

      flushList();
      const alignStyle = jc ? ` style="text-align: ${jc === 'both' ? 'justify' : jc}"` : '';
      if (pStyle === 'Heading1') blocks.push(`<h1 class="wc-style-h1"${alignStyle}>${content}</h1>`);
      else if (pStyle === 'Heading2') blocks.push(`<h2 class="wc-style-h2"${alignStyle}>${content}</h2>`);
      else if (pStyle === 'Heading3') blocks.push(`<h3 class="wc-style-h3"${alignStyle}>${content}</h3>`);
      else if (pStyle === 'Title') blocks.push(`<p class="wc-style-title"${alignStyle}>${content}</p>`);
      else if (pStyle === 'Subtitle') blocks.push(`<p class="wc-style-subtitle"${alignStyle}>${content}</p>`);
      else if (pStyle === 'Quote') blocks.push(`<blockquote class="wc-style-quote"${alignStyle}>${content}</blockquote>`);
      else blocks.push(`<p class="wc-style-normal"${alignStyle}>${content}</p>`);
    } else if (name === 'w:tbl') {
      flushList();
      const rows = Array.from(child.children)
        .filter((c) => c.nodeName === 'w:tr')
        .map((tr, rowIdx) => {
          const cells = Array.from(tr.children)
            .filter((c) => c.nodeName === 'w:tc')
            .map((tc) => {
              const txt = Array.from(tc.getElementsByTagName('w:r')).map(renderRun).join('') || '&nbsp;';
              return rowIdx === 0 ? `<th>${txt}</th>` : `<td>${txt}</td>`;
            })
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');
      blocks.push(`<table class="wc-table-accent"><tbody>${rows}</tbody></table>`);
    }
  });
  flushList();

  return {
    id: `import_${Date.now().toString(36)}`,
    title: file.name.replace(/\.[^.]+$/, ''),
    author,
    subject: '',
    bodyHtml: blocks.join('\n') || '<p class="wc-style-normal"><br></p>',
    headerLeft: '',
    headerRight: '',
    showFooterPageNumbers: true,
    settings: defaultSettings(),
    comments: [],
    sources: [],
    updatedAt: new Date().toISOString(),
    savedLocally: false,
  };
}

export function exportMarkdown(doc: WordDocument): string {
  const container = document.createElement('div');
  container.innerHTML = doc.bodyHtml;
  const lines: string[] = [];

  const inlineText = (el: HTMLElement): string => {
    let out = '';
    el.childNodes.forEach((n) => {
      if (n.nodeType === Node.TEXT_NODE) {
        out += n.textContent || '';
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        const child = n as HTMLElement;
        const t = child.tagName.toLowerCase();
        const inner = inlineText(child);
        if (t === 'b' || t === 'strong') out += `**${inner}**`;
        else if (t === 'i' || t === 'em') out += `*${inner}*`;
        else if (t === 'a') out += `[${inner}](${child.getAttribute('href') || ''})`;
        else out += inner;
      }
    });
    return out;
  };

  container.childNodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1' || el.classList.contains('wc-style-title')) lines.push(`# ${inlineText(el)}\n`);
    else if (tag === 'h2' || el.classList.contains('wc-style-subtitle')) lines.push(`## ${inlineText(el)}\n`);
    else if (tag === 'h3') lines.push(`### ${inlineText(el)}\n`);
    else if (tag === 'blockquote') lines.push(`> ${inlineText(el)}\n`);
    else if (tag === 'ul') {
      el.querySelectorAll(':scope > li').forEach((li) => lines.push(`- ${inlineText(li as HTMLElement)}`));
      lines.push('');
    } else if (tag === 'ol') {
      el.querySelectorAll(':scope > li').forEach((li, i) => lines.push(`${i + 1}. ${inlineText(li as HTMLElement)}`));
      lines.push('');
    } else if (tag === 'table') {
      const trs = Array.from(el.querySelectorAll('tr'));
      trs.forEach((tr, idx) => {
        const cols = Array.from(tr.querySelectorAll('th, td')).map((c) => inlineText(c as HTMLElement));
        lines.push(`| ${cols.join(' | ')} |`);
        if (idx === 0) lines.push(`| ${cols.map(() => '---').join(' | ')} |`);
      });
      lines.push('');
    } else {
      lines.push(`${inlineText(el)}\n`);
    }
  });
  return lines.join('\n').trim() + '\n';
}

export function importMarkdownToHtml(md: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const formatInline = (s: string) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.+?)\*/g, '<i>$1</i>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  return md
    .split(/\n{2,}/)
    .map((block) => {
      const b = block.trim();
      if (!b) return '';
      if (b.startsWith('### ')) return `<h3 class="wc-style-h3">${formatInline(b.slice(4))}</h3>`;
      if (b.startsWith('## ')) return `<h2 class="wc-style-h2">${formatInline(b.slice(3))}</h2>`;
      if (b.startsWith('# ')) return `<h1 class="wc-style-h1">${formatInline(b.slice(2))}</h1>`;
      if (b.startsWith('> ')) return `<blockquote class="wc-style-quote">${formatInline(b.slice(2))}</blockquote>`;
      if (b.startsWith('- ')) {
        const items = b.split('\n').map((l) => `<li>${formatInline(l.replace(/^-\s+/, ''))}</li>`).join('');
        return `<ul>${items}</ul>`;
      }
      if (/^\d+\.\s/.test(b)) {
        const items = b.split('\n').map((l) => `<li>${formatInline(l.replace(/^\d+\.\s+/, ''))}</li>`).join('');
        return `<ol>${items}</ol>`;
      }
      return `<p class="wc-style-normal">${formatInline(b).replace(/\n/g, '<br>')}</p>`;
    })
    .filter(Boolean)
    .join('\n');
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
