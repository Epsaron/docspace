/**
 * Default empty TipTap JSON document structure.
 */
export function createEmptyTipTapDoc() {
  return {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  };
}

/**
 * Validates that a value is a structurally valid TipTap JSON document object.
 */
export function isValidTipTapDoc(doc) {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return false;
  }
  if (doc.type !== 'doc') {
    return false;
  }
  if (doc.content !== undefined && !Array.isArray(doc.content)) {
    return false;
  }
  return true;
}

/**
 * Extracts a short plain-text preview from a TipTap JSON document for dashboard cards.
 */
export function extractPlainText(node, maxLength = 180) {
  if (!node || typeof node !== 'object') return '';
  const parts = [];

  function walk(current) {
    if (!current || parts.join(' ').length >= maxLength) return;
    if (typeof current.text === 'string') {
      parts.push(current.text);
    }
    if (Array.isArray(current.content)) {
      for (const child of current.content) {
        walk(child);
        if (parts.join(' ').length >= maxLength) break;
      }
      if (['paragraph', 'heading', 'blockquote', 'listItem'].includes(current.type)) {
        parts.push(' ');
      }
    }
  }

  walk(node);
  return parts.join('').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

/**
 * Counts words in a TipTap JSON document.
 */
export function countWords(node) {
  const full = extractPlainText(node, 200000);
  if (!full) return 0;
  return full.split(/\s+/).filter(Boolean).length;
}

/**
 * Parses inline markdown marks (**bold**, *italic*, ~~strike~~, `code`)
 * into TipTap inline text nodes without any raw HTML injection.
 */
function parseInlineMarkdown(line) {
  const nodes = [];
  const pattern = /(\*\*(.+?)\*\*|__(.+?)__|~~(.+?)~~|`([^`]+?)`|\*(?!\s)(.+?)(?<!\s)\*|_(?!\s)(.+?)(?<!\s)_)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({ type: 'text', text: line.slice(lastIndex, match.index) });
    }

    if (match[2] !== undefined || match[3] !== undefined) {
      nodes.push({ type: 'text', text: match[2] ?? match[3], marks: [{ type: 'bold' }] });
    } else if (match[4] !== undefined) {
      nodes.push({ type: 'text', text: match[4], marks: [{ type: 'strike' }] });
    } else if (match[5] !== undefined) {
      nodes.push({ type: 'text', text: match[5], marks: [{ type: 'code' }] });
    } else if (match[6] !== undefined || match[7] !== undefined) {
      nodes.push({ type: 'text', text: match[6] ?? match[7], marks: [{ type: 'italic' }] });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push({ type: 'text', text: line.slice(lastIndex) });
  }

  return nodes;
}

function makeParagraphNode(text, isMarkdown) {
  const content = text
    ? isMarkdown
      ? parseInlineMarkdown(text)
      : [{ type: 'text', text }]
    : undefined;
  return content && content.length > 0
    ? { type: 'paragraph', content }
    : { type: 'paragraph' };
}

/**
 * Converts plain text (.txt) or Markdown (.md) content into a clean TipTap JSON document.
 */
export function convertTextToTipTapDoc(rawText, extension = '.txt') {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const isMarkdown = extension.toLowerCase() === '.md';
  const lines = normalized.split('\n');

  if (!isMarkdown) {
    const content = lines.map((line) => makeParagraphNode(line, false));
    return {
      type: 'doc',
      content: content.length > 0 ? content : [{ type: 'paragraph' }],
    };
  }

  const content = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      content.push({ type: 'horizontalRule' });
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      const lang = trimmed.slice(3).trim();
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence
      const codeText = codeLines.join('\n');
      content.push({
        type: 'codeBlock',
        attrs: lang ? { language: lang } : {},
        content: codeText ? [{ type: 'text', text: codeText }] : [],
      });
      continue;
    }

    // Headings (#, ##, ###)
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      content.push({
        type: 'heading',
        attrs: { level },
        content: parseInlineMarkdown(headingMatch[2].trim()),
      });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.match(/^>\s?/)) {
      const quoteParagraphs = [];
      while (i < lines.length && lines[i].match(/^>\s?/)) {
        const quoteText = lines[i].replace(/^>\s?/, '');
        quoteParagraphs.push(makeParagraphNode(quoteText, true));
        i += 1;
      }
      content.push({ type: 'blockquote', content: quoteParagraphs });
      continue;
    }

    // Unordered list
    if (line.match(/^[-*+]\s+/)) {
      const items = [];
      while (i < lines.length && lines[i].match(/^[-*+]\s+/)) {
        const itemText = lines[i].replace(/^[-*+]\s+/, '').trim();
        items.push({
          type: 'listItem',
          content: [makeParagraphNode(itemText, true)],
        });
        i += 1;
      }
      content.push({ type: 'bulletList', content: items });
      continue;
    }

    // Ordered list
    if (line.match(/^\d+\.\s+/)) {
      const items = [];
      while (i < lines.length && lines[i].match(/^\d+\.\s+/)) {
        const itemText = lines[i].replace(/^\d+\.\s+/, '').trim();
        items.push({
          type: 'listItem',
          content: [makeParagraphNode(itemText, true)],
        });
        i += 1;
      }
      content.push({ type: 'orderedList', content: items });
      continue;
    }

    // Normal paragraph
    content.push(makeParagraphNode(line, true));
    i += 1;
  }

  return {
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  };
}
