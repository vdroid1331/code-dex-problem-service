const marked = require('marked');
const sanitizeHtmlLibrary = require('sanitize-html');
const TurndownService = require('turndown')

const SPECIAL_BLOCKS = ['language-math', 'language-chart', 'language-mermaid'];


function sanitizeMarkdownContent(markdownContent) {
    const turndownService = new TurndownService();

    // Turndown writes text as is, so escaped text such as &lt;script&gt; would come out
    // as a real tag. Keep HTML characters in text escaped.
    const escapeMarkdown = turndownService.escape.bind(turndownService);
    turndownService.escape = (text) => escapeMarkdown(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    addTables(turndownService);
    addSpecialBlocks(turndownService);

    // 1. Convert markdown to html
    const convertedHtml = marked.parse(markdownContent);

    // 2. Sanitize html
    const sanitizedHtml = sanitizeHtmlLibrary(convertedHtml, {
        allowedTags: sanitizeHtmlLibrary.defaults.allowedTags.concat(['img']),
        // `start`, or a list that goes on after a formula would begin at 1 again
        allowedAttributes: { ...sanitizeHtmlLibrary.defaults.allowedAttributes, ol: ['start'] },
        allowedClasses: { code: SPECIAL_BLOCKS }
    });

    // 3. Convert the sanitized html back to markdown
    const sanitizedMarkdown = turndownService.turndown(sanitizedHtml);

    return sanitizedMarkdown;
}

/** Formulas are written as ```math blocks, and charts as ```chart blocks, and diagrams as ```mermaid blocks. Turndown would indent them like other code, and forget what they are. */
function addSpecialBlocks(turndownService) {
    turndownService.addRule('specialBlock', {
        filter: node => node.nodeName === 'PRE' && SPECIAL_BLOCKS.includes(node.firstChild?.className) && !node.textContent.includes('```'),
        replacement: (content, node) => `\n\n\`\`\`${node.firstChild.className.replace('language-', '')}\n${node.textContent.trim()}\n\`\`\`\n\n`
    });
}

/** Turndown would only keep the text of tables. The first row is always the header. */
function addTables(turndownService) {
    turndownService.addRule('cell', {
        filter: ['th', 'td'],
        replacement: content => ` ${content.trim().replace(/\s*\n\s*/g, ' ').replace(/(?<!\\)\|/g, '\\|')} |`
    });
    turndownService.addRule('row', {
        filter: 'tr',
        replacement: (content, row) => {
            const isHeader = row.parentNode.firstChild === row && !row.parentNode.previousSibling;
            return `|${content}\n${isHeader ? `|${'---|'.repeat(row.childNodes.length)}\n` : ''}`;
        }
    });
    turndownService.addRule('rows', { filter: ['thead', 'tbody', 'tfoot'], replacement: content => content });
    turndownService.addRule('table', { filter: 'table', replacement: content => `\n\n${content}\n\n` });
}

module.exports = sanitizeMarkdownContent;