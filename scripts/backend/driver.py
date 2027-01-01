

# Runs next to the code of a user: starts a real HTTP server for it, and sends the requests of a test. driver.js does the same
def _main():
    import http.client, http.server, json, os, re, sys, threading, time, traceback, urllib.parse
    output, sys.stdout = sys.stdout, sys.stderr # what a solution prints is no part of its answer
    lines = [line for line in sys.stdin.read().split("\n") if line.strip()]
    answers, saved = [], {}
    to_json = lambda value: json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=False)

    def fail():
        traceback.print_exc()
        sys.stderr.flush()
        os._exit(1)

    class Handler(http.server.BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        def log_message(self, *_): pass
        def handle_one_request(self):
            try:
                self.raw_requestline = self.rfile.readline(65537)
                if not self.raw_requestline or not self.parse_request(): self.close_connection = True; return
                raw = self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode()
                path, _, search = self.path.partition("?")
                answer = handle({
                    "method": self.command, "path": path, "query": dict(urllib.parse.parse_qsl(search, keep_blank_values=True)),
                    "headers": {name.lower(): value for name, value in self.headers.items()},
                    "body": json.loads(raw) if raw else None, "raw_body": raw,
                })
                if not isinstance(answer, dict): raise TypeError('handle has to return a dictionary, such as {"status": 200, "body": {}}')
                body = answer.get("body")
                data = b"" if body is None else body.encode() if isinstance(body, str) else json.dumps(body).encode()
                status = answer.get("status", 200)
                self.send_response(status)
                for name, value in (answer.get("headers") or {}).items(): self.send_header(name, str(value))
                if status not in (204, 304): self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                if status not in (204, 304) and self.command != "HEAD": self.wfile.write(data)
                self.close_connection = True
            except Exception:
                fail()

    class Server(http.server.ThreadingHTTPServer):
        request_queue_size = 64
    server = Server(("127.0.0.1", 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()

    def send(line):
        filled = re.sub(r"\{\{(\w+)\}\}", lambda match: str(saved.get(match[1])), line.strip())
        match = re.match(r"^(\S+) (\S+)(?: (?![|>] )(.+?))?(?: \| (.+?))?(?: > (.+))?$", filled)
        if not match: raise ValueError(f"Not a request: {line}")
        method, path, body, headers, shown = [part or "" for part in match.groups()]
        sent = dict(header.split(": ", 1) for header in headers.split("; ") if header)
        if body: sent["Content-Type"] = "application/json"
        connection = http.client.HTTPConnection("127.0.0.1", server.server_port)
        connection.request(method, path, body.encode() or None, sent)
        response = connection.getresponse()
        text = response.read().decode()
        connection.close()
        try: value = json.loads(text)
        except ValueError: value = text
        extra = []
        for name in filter(None, shown.split(", ")):
            if not name.startswith("$"): extra.append(f"{name}: {response.headers.get(name, '-')}")
            else:
                field, _, other = name[1:].partition(":")
                if not isinstance(value, dict) or field not in value: continue
                saved[other or field] = value[field]
                value = {**value, field: f"${other or field}"}
        return " ".join(filter(None, [str(response.status), text and to_json(value), extra and f"| {'; '.join(extra)}"]))

    def send_together(group):
        found = [None] * len(group)
        def one(i):
            try: found[i] = send(group[i])
            except Exception: fail()
        threads = []
        for i in range(len(group)):
            threads.append(threading.Thread(target=one, args=(i,)))
            threads[-1].start()
            time.sleep(0.025)
        for thread in threads: thread.join()
        return sorted(found)

    global given
    i = 0
    while i < len(lines):
        line = lines[i]
        i += 1
        if "start_count" in globals(): start_count() # for problems that count queries
        if line.startswith("wait "): now.clock += int(line[5:])
        elif line.startswith("given "): given = json.loads(line[6:])
        elif line == "report": answers.append(to_json(report()))
        elif line.startswith("sql "): answers.append(to_json([dict(row) for row in db.execute(line[4:])]))
        elif line == "together":
            group = []
            while i < len(lines) and lines[i].startswith("  "):
                group.append(lines[i])
                i += 1
            answers += send_together(group)
        else: answers.append(send(line))
    print("\n".join(answers), file=output, flush=True)
    os._exit(0)

_main()
