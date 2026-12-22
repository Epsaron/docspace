export function countWordsFromDoc(node) {
  if (!node || typeof node !== 'object') return 0;
  const parts = [];

  function walk(current) {
    if (!current) return;
    if (typeof current.text === 'string') {
      parts.push(current.text);
    }
    if (Array.isArray(current.content)) {
      for (const child of current.content) {
        walk(child);
      }
      if (['paragraph', 'heading', 'blockquote', 'listItem'].includes(current.type)) {
        parts.push(' ');
      }
    }
  }

  walk(node);
  const text = parts.join('').replace(/\s+/g, ' ').trim();
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function createEmptyDoc() {
  return {
    type: 'doc',
    content: [{ type: 'paragraph' }],
  };
}

export function extractPlainTextFromDoc(node) {
  if (!node || typeof node !== 'object') return '';
  const lines = [];

  function walkBlock(block) {
    if (!block) return;
    if (block.type === 'paragraph' || block.type === 'heading') {
      const text = (block.content || []).map((c) => c.text || '').join('');
      lines.push(text);
    } else if (block.type === 'blockquote') {
      (block.content || []).forEach((child) => {
        const text = (child.content || []).map((c) => c.text || '').join('');
        lines.push(`> ${text}`);
      });
    } else if (block.type === 'bulletList') {
      (block.content || []).forEach((item) => {
        const text = (item.content || [])
          .flatMap((p) => (p.content || []).map((c) => c.text || ''))
          .join('');
        lines.push(`• ${text}`);
      });
    } else if (block.type === 'orderedList') {
      (block.content || []).forEach((item, idx) => {
        const text = (item.content || [])
          .flatMap((p) => (p.content || []).map((c) => c.text || ''))
          .join('');
        lines.push(`${idx + 1}. ${text}`);
      });
    } else if (block.type === 'codeBlock') {
      const text = (block.content || []).map((c) => c.text || '').join('');
      lines.push(text);
    } else if (Array.isArray(block.content)) {
      block.content.forEach(walkBlock);
    }
  }

  walkBlock(node);
  return lines.join('\n').trim();
}
