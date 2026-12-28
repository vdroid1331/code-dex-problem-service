const assert = require('node:assert/strict');
const { test } = require('node:test');
const marked = require('marked');

const sanitize = require('./markdownSanitizer');

// What matters is the HTML that a browser ends up with
const render = (markdown) => marked.parse(sanitize(markdown));

test('removes script tags', () => {
    assert.doesNotMatch(render('Hello <script>alert(1)</script>'), /<script/i);
});

test('removes event handlers but keeps the image', () => {
    const html = render('<img src="https://example.com/a.png" onerror="alert(1)">');
    assert.match(html, /<img src="https:\/\/example.com\/a.png"/);
    assert.doesNotMatch(html, /onerror/i);
});

test('removes javascript: links', () => {
    assert.doesNotMatch(render('[click](javascript:alert(1))'), /javascript:/i);
});

test('does not turn escaped HTML back into real tags', () => {
    assert.doesNotMatch(render('&lt;script&gt;alert(1)&lt;/script&gt;'), /<script/i);
    assert.doesNotMatch(render('&lt;img src=x onerror=alert(1)&gt;'), /<img/i);
    assert.doesNotMatch(render('&amp;lt;script&amp;gt;alert(1)'), /<script/i);
});

test('keeps ordinary formatting', () => {
    const html = render('## Title\n\n**bold** and `a < b`\n\n- one\n- two');
    assert.match(html, /<h2>Title<\/h2>/);
    assert.match(html, /<strong>bold<\/strong>/);
    assert.match(html, /<code>a &lt; b<\/code>/);
    assert.match(html, /<li>one<\/li>/);
});
