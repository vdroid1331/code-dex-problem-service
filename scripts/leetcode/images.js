// Saves the images in the converted statements to data/images, and data/images-manifest.json
// that says which file belongs to which address. Files that are already there are kept,
// so it can be run again after a failure.
// Usage: npm run images:leetcode
const fs = require('fs');
const path = require('path');

const { IMAGES_FOLDER, MANIFEST_FILE, MARKDOWN_IMAGE } = require('../../src/utils/localImages');

const DATA = path.join(__dirname, '../../data');
const HOSTS = ['assets.leetcode.com', 's3-lc-upload.s3.amazonaws.com', 'upload.wikimedia.org'];
const DOOCS = 'https://fastly.jsdelivr.net/gh/doocs/leetcode@'; // this host has files of everybody
// Three images in LeetCode's own text point to someone's computer. These are the real ones.
const REPLACEMENTS = Object.fromEntries([1, 2, 3].map(i =>
    [`http://127.0.0.1:49174/shape${i}.jpg`, `https://assets.leetcode.com/uploads/2021/02/25/shape${i}.jpg`]));
// Doocs has its own copies of most images. These are missing there, so they come from LeetCode: [number, day, file].
const MISSING = [
    [1161, '2019/05/03', 'capture.jpg', 'capture.JPG'], [1943, '2021/07/04', 'c1.png'], [3453, '2025/01/06', '4062example1drawio.png'], [3453, '2025/01/15', '4062example2drawio.png'],
    [3532, '2025/03/25', 'screenshot-2025-03-26-at-122249.png'], [3534, '2025/03/25', '4149example1drawio.png'], [3534, '2025/03/25', '4149example2drawio.png'],
    [3544, '2025/03/29', 'tree1-3.jpg'], [3544, '2025/03/29', 'tree2-1.jpg'], [3546, '2025/03/30', 'lc.png'], [3546, '2025/03/30', 'lc.jpeg'], [3548, '2025/03/30', 'lc.jpeg'],
    [3548, '2025/04/01', 'chatgpt-image-apr-1-2025-at-05_28_12-pm.png'], [3548, '2025/04/01', 'chatgpt-image-apr-2-2025-at-02_50_29-am.png'],
    [2627, '2023/04/08', 'screen-shot-2023-04-08-at-11048-pm.png'], [3245, '2024/06/03', 'screenshot-from-2024-06-03-20-14-44.png'],
    [3454, '2025/01/15', '4065example1drawio.png'], [3454, '2025/01/15', '4065example2drawio.png'],
    [3529, '2025/03/03', 'gridexample2fixeddrawio.png'], [3529, '2025/03/03', 'gridtwosubstringsdrawio.png'],
    [3530, '2025/03/10', 'screenshot-2025-03-11-at-021131.png'], [3530, '2025/03/10', 'screenshot-2025-03-11-at-023558.png'],
    [3531, '2025/03/04', 'telegram-cloud-photo-size-5-6212982906394101085-m.jpg'], [3531, '2025/03/04', 'telegram-cloud-photo-size-5-6212982906394101086-m.jpg'],
    [3531, '2025/03/16', 'telegram-cloud-photo-size-5-6248862251436067566-x.jpg'], [3543, '2025/04/09', 'screenshot-2025-04-10-at-061326.png'],
    [3543, '2025/04/09', 'screenshot-2025-04-10-at-061406.png'], [3543, '2025/04/09', 'screenshot-2025-04-10-at-061442.png'],
    [3547, '2025/03/23', 'graphproblemex2drawio.png'], [3547, '2025/05/12', 'screenshot-from-2025-05-13-01-27-52.png'],
    [3553, '2025/04/02', 'tree1-4.jpg'], [3553, '2025/04/02', 'tree1-5.jpg'],
    [3588, '2025/04/19', 'image-20250420010047-1.png'], [4034, '2026/08/31', '111.png'],
    [4034, '2026/08/31', '22-ezgifcom-invert-colors.png']
];
function addressOf(url) {
    const [, number, file] = url.match(/^https:\/\/fastly\.jsdelivr\.net\/.*\/(\d+)\.[^/]*\/images\/([^/]+)$/) ?? [];
    const [, day, , name = file] = MISSING.find(entry => entry[0] === Number(number) && entry[2] === file) ?? [];
    return day ? `https://assets.leetcode.com/uploads/${day}/${name}` : REPLACEMENTS[url] ?? url;
}
const PARALLEL = 6;
const ATTEMPTS = 3;
const MAX_BYTES = 10 * 1024 * 1024;

/** Goes by the content, because some addresses have a wrong extension or none. */
function imageType(bytes) {
    if(bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
    if(bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
    if(/^GIF8[79]a/.test(bytes.subarray(0, 6).toString('latin1'))) return 'gif';
    if(/^RIFF....WEBP/s.test(bytes.subarray(0, 12).toString('latin1'))) return 'webp';
    if(/^\s*(<\?xml[\s\S]*?)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[\s\S]*?)?<svg[\s>]/i.test(bytes.subarray(0, 4096).toString())) return 'svg';
    return null;
}

/** For addresses that will never work. The problem service leaves these images out. */
const broken = message => Object.assign(new Error(message), { broken: true });

async function download(url) {
    if(!URL.canParse(url)) throw broken('not an address');
    const { protocol, hostname } = new URL(url);
    if(protocol !== 'https:' || (!HOSTS.includes(hostname) && !url.startsWith(DOOCS))) throw new Error(`unexpected host ${hostname}`);

    const response = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'image-downloader/1.0' } });
    if(!response.ok) throw [403, 404].includes(response.status) ? broken(`status ${response.status}`) : new Error(`status ${response.status}`);
    if(Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('too big');
    const bytes = Buffer.from(await response.arrayBuffer());
    if(bytes.length > MAX_BYTES) throw new Error('too big');
    const type = imageType(bytes);
    if(!type) throw broken('not an image');
    return { bytes, type };
}

async function withRetries(url) {
    for(let attempt = 1; ; attempt++) {
        try {
            return await download(url);
        } catch(error) {
            const temporary = !error.broken && /status|fetch failed|timeout|aborted/i.test(error.message);
            if(!temporary || attempt === ATTEMPTS) throw error;
            await new Promise(resolve => setTimeout(resolve, attempt * 2000));
        }
    }
}

async function main() {
    const problems = JSON.parse(fs.readFileSync(path.join(DATA, 'leetcode.json'), 'utf8'));
    fs.mkdirSync(IMAGES_FOLDER, { recursive: true });

    // The same image can be in several problems. It is named after the first one.
    const images = new Map();
    for(const { slug, description } of problems) {
        const urls = [...new Set([...description.matchAll(MARKDOWN_IMAGE)].map(match => match[1]))];
        urls.forEach((url, i) => {
            if(!images.has(url)) images.set(url, { name: `${slug}-${i + 1}`, problems: [] });
            images.get(url).problems.push(slug);
        });
    }

    const saved = new Map(fs.readdirSync(IMAGES_FOLDER).map(file => [path.parse(file).name, file]));
    const manifest = {};
    const failed = {};
    const queue = [...images];
    let downloaded = 0;
    await Promise.all(Array.from({ length: PARALLEL }, async () => {
        for(let next; (next = queue.shift()); ) {
            const [url, { name, problems }] = next;
            try {
                if(!saved.has(name)) {
                    const { bytes, type } = await withRetries(addressOf(url));
                    const file = `${name}.${type}`;
                    // Renamed at the end, so that an interrupted run leaves no half files
                    fs.writeFileSync(path.join(DATA, `${file}.part`), bytes);
                    fs.renameSync(path.join(DATA, `${file}.part`), path.join(IMAGES_FOLDER, file));
                    saved.set(name, file);
                    downloaded++;
                }
                manifest[url] = { file: saved.get(name), problems };
            } catch(error) {
                failed[url] = { reason: error.message, broken: Boolean(error.broken), problems };
            }
        }
    }));

    const sorted = object => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(MANIFEST_FILE, JSON.stringify({ images: sorted(manifest), failed: sorted(failed) }, null, 2));
    console.log(`${images.size} images: ${downloaded} downloaded, ${Object.keys(manifest).length - downloaded} already there, ${Object.keys(failed).length} failed`);
    for(const [url, { reason, problems }] of Object.entries(failed)) console.log(`  ${reason}: ${url} (${problems.join(', ')})`);
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
