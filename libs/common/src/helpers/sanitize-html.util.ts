import sanitizeHtml = require('sanitize-html');

export function sanitizeHtmlContent(html: string): string {
  if (!html) return html;
  
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'u', 's', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'img', 'div', 'span',
      'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'sub', 'sup', 'mark',
      'del', 'ins', 'small', 'abbr', 'cite', 'q', 'dfn', 'time', 'address'
    ],
    allowedAttributes: {
      'a': ['href', 'title', 'target', 'rel'],
      'img': ['src', 'alt', 'title', 'width', 'height', 'loading'],
      'div': ['class', 'id'],
      'span': ['class', 'id'],
      'p': ['class'],
      'code': ['class'],
      'pre': ['class'],
      'blockquote': ['cite'],
      'table': ['class', 'border', 'cellpadding', 'cellspacing'],
      'th': ['colspan', 'rowspan', 'scope'],
      'td': ['colspan', 'rowspan'],
      'time': ['datetime'],
      'abbr': ['title'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data'],
    },
    allowedClasses: {
      'code': ['language-*'],
      'pre': ['language-*'],
      'div': ['*'],
      'span': ['*'],
      'p': ['*'],
    },
    allowedStyles: {
      '*': {
        'color': [/^#[0-9a-fA-F]{3,6}$/, /^rgb/, /^rgba/],
        'text-align': [/^left$/, /^right$/, /^center$/, /^justify$/],
        'font-size': [/^\d+(?:px|em|rem|%)$/],
        'font-weight': [/^normal$/, /^bold$/, /^\d+$/],
        'text-decoration': [/^none$/, /^underline$/, /^line-through$/],
      },
      'img': {
        'width': [/^\d+(?:px|%)?$/],
        'height': [/^\d+(?:px|%)?$/],
      },
    },
  });
}
