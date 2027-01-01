/* global db, handle, now, report */
// Runs next to the code of a user: starts a real HTTP server for it, and sends the requests of a test.
// What a test looks like is in README.md. driver.py does the same in Python
;(async () => {
    const http = require('node:http');
    const { readFileSync, writeSync } = require('node:fs');
    console.log = console.info = console.error; // what a solution prints is no part of its answer
    const lines = readFileSync(0, 'utf8').split('\n').filter(line => line.trim());
    const answers = [], saved = {};
    const fail = error => { writeSync(2, `${error?.stack ?? error}\n`); process.exit(1); };
    const sorted = value => Array.isArray(value) ? value.map(sorted)
        : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
    const toJson = value => JSON.stringify(sorted(value));

    const server = http.createServer(async (incoming, outgoing) => {
        try {
            const chunks = [];
            for await (const chunk of incoming) chunks.push(chunk);
            const rawBody = Buffer.concat(chunks).toString();
            const [path, search = ''] = incoming.url.split('?');
            const answer = await handle({
                method: incoming.method, path, query: Object.fromEntries(new URLSearchParams(search)),
                headers: incoming.headers, body: rawBody ? JSON.parse(rawBody) : null, rawBody
            });
            if(!answer || typeof answer !== 'object') throw new Error('handle has to return an object, such as { status: 200, body: {} }');
            const { status = 200, headers = {}, body } = answer;
            outgoing.writeHead(status, headers);
            outgoing.end(body === undefined || body === null ? '' : typeof body === 'string' ? body : JSON.stringify(body));
        } catch(error) {
            fail(error);
        }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

    const send = line => new Promise((resolve, reject) => {
        const filled = line.trim().replace(/\{\{(\w+)\}\}/g, (_, name) => saved[name]);
        const [, method, path, body = '', headers = '', shown = ''] = filled.match(/^(\S+) (\S+)(?: (?![|>] )(.+?))?(?: \| (.+?))?(?: > (.+))?$/) ?? fail(`Not a request: ${line}`);
        const sent = Object.fromEntries(headers.split('; ').filter(Boolean).map(header => header.split(/: (.*)/s)));
        if(body) Object.assign(sent, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
        const request = http.request({ port: server.address().port, host: '127.0.0.1', method, path, headers: sent, agent: false }, async response => {
            let text = '';
            response.setEncoding('utf8');
            for await (const chunk of response) text += chunk;
            let value = text;
            try { value = JSON.parse(text); } catch { /* a text */ }
            const extra = [];
            for(const name of shown.split(', ').filter(Boolean)) {
                if(!name.startsWith('$')) extra.push(`${name}: ${response.headers[name.toLowerCase()] ?? '-'}`);
                else {
                    const [field, as = field] = name.slice(1).split(':');
                    if(value?.[field] === undefined) continue;
                    saved[as] = value[field];
                    value = { ...value, [field]: `$${as}` };
                }
            }
            resolve([response.statusCode, text && toJson(value), extra.length > 0 && `| ${extra.join('; ')}`].filter(Boolean).join(' '));
        });
        request.on('error', reject);
        request.end(body);
    });

    for(let i = 0; i < lines.length; i++) {
        const line = lines[i];
        globalThis.startCount?.(); // for problems that count queries
        if(line.startsWith('wait ')) now.clock += Number(line.slice(5));
        else if(line.startsWith('given ')) globalThis.given = JSON.parse(line.slice(6));
        else if(line === 'report') answers.push(toJson(report()));
        else if(line.startsWith('sql ')) answers.push(toJson(db.prepare(line.slice(4)).all()));
        else if(line === 'together') {
            const group = [];
            while(lines[i + 1]?.startsWith('  ')) {
                group.push(send(lines[++i]));
                await new Promise(resolve => setTimeout(resolve, 25));
            }
            answers.push(...(await Promise.all(group)).sort());
        } else answers.push(await send(line));
    }
    writeSync(1, `${answers.join('\n')}\n`);
    process.exit();
})().catch(error => { console.error(error); process.exit(1); });
