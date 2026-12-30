const LENGTH = 180;

/** How a text in Markdown begins, as one line of plain text without headings. `text` can end anywhere. */
function toExcerpt(text) {
    const plain = text
        .replace(/```[^]*?(```|$)/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^\s*#{1,6}\s.*$/gm, ' ')
        .replace(/^\s*(>|[-*+]|\d+\.)\s+/gm, '')
        .replace(/^[\s|:-]+$/gm, ' ')
        .replace(/[*`]|__/g, '')
        .replace(/[|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return plain.length <= LENGTH ? plain : `${plain.slice(0, LENGTH).replace(/\s\S*$/, '')}…`;
}

module.exports = toExcerpt;
