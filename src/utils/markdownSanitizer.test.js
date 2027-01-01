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

test('keeps tables', () => {
    const html = render('Text\n\n| Column | Type |\n|---|---|\n| `id` | int \\| text |\n| name | |\n\nMore');
    assert.match(html, /<th>Column<\/th>\s*<th>Type<\/th>/);
    assert.match(html, /<td><code>id<\/code><\/td>\s*<td>int \| text<\/td>/);
    assert.match(html, /<td>name<\/td>\s*<td><\/td>/);
    assert.match(html, /<p>More<\/p>/);
    assert.equal(html.match(/<tr>/g).length, 3);
    assert.doesNotMatch(render('<table><tr><td onclick="x()">a<script>alert(1)</script></td></tr></table>'), /onclick|<script/);
});

test('keeps formulas as they are', () => {
    const formula = '```math\n\\frac{a_1}{b} < \\sum_{i=1}^n x_i^2 \\\\\n\\text{a & b}\n```';
    assert.ok(sanitize(`Text\n\n${formula}\n\nMore with \`\\(x_1 * x_2\\)\``).includes(formula));
    assert.match(sanitize('`\\(x_1 * x_2\\)`'), /^`\\\(x_1 \* x_2\\\)`$/);
    // Not a way to get HTML in
    assert.doesNotMatch(render('~~~math\n```\n<script>alert(1)</script>\n~~~'), /<script/i);
});

test('keeps charts as they are', () => {
    const chart = '```chart\n{"type":"bar","title":"Sales <2025>","unit":"%","labels":["2024","2025"],"series":[{"name":"A_1 & B","values":[10,20]}]}\n```';
    assert.ok(sanitize(`Look:\n\n${chart}\n\nHow much?`).includes(chart));
    assert.doesNotMatch(render('~~~chart\n<script>alert(1)</script>\n~~~'), /<script/i);
});

test('keeps diagrams as they are', () => {
    const diagram = '```mermaid\nclassDiagram\n    class Shape {\n        <<interface>>\n        +area() int\n    }\n    Shape <|-- Circle\n    Shape "1" o-- "*" Group~T~\n```';
    assert.ok(sanitize(`Our classes:\n\n${diagram}\n\nMore`).includes(diagram));
    assert.doesNotMatch(render('~~~mermaid\n<script>alert(1)</script>\n~~~'), /<script/i);
});

test('goes on counting after something between two items', () => {
    assert.match(sanitize('1. One\n\n```math\nx\n```\n\n2. Two\n3. Three'), /^1\. +One[^]*\n2\. +Two\n3\. +Three/);
});
