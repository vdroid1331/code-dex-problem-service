const test = require('node:test');
const assert = require('node:assert');

const { useLocalImages } = require('./localImages');

const manifest = {
    images: { 'https://a.com/x.png': { file: 'two-sum-1.png' } },
    failed: { image: { broken: true }, 'https://a.com/slow.png': { broken: false } }
};

test('uses saved images and keeps the text around them', () => {
    assert.strictEqual(useLocalImages('a ![](https://a.com/x.png) b ![alt](https://a.com/x.png "t")', manifest),
        'a ![](/images/two-sum-1.png) b ![alt](/images/two-sum-1.png "t")');
});

test('leaves out broken images only', () => {
    assert.strictEqual(useLocalImages('a ![](image)b', manifest), 'a b');
    assert.strictEqual(useLocalImages('![](https://a.com/slow.png)', manifest), '![](https://a.com/slow.png)');
    assert.strictEqual(useLocalImages('![](https://other.com/y.png) [link](https://a.com/x.png)', manifest), '![](https://other.com/y.png) [link](https://a.com/x.png)');
});

test('does nothing without a manifest', () => {
    assert.strictEqual(useLocalImages('![](https://a.com/x.png)', { images: {}, failed: {} }), '![](https://a.com/x.png)');
});
