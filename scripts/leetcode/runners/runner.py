"""Runs C++ or Python programs on their tests. Used by verify.js inside a container.

Job lines on stdin:     name, code, input, input...   (tab separated, all but the name in base64)
Result lines on stdout: name, result, result...       ("=" and the output in base64, or "!" and an error)
"""
import base64, io, os, shutil, signal, subprocess, sys, tempfile
from multiprocessing import Pool

LANGUAGE, WORKERS = sys.argv[1], int(sys.argv[2])
TIMEOUT = 4


def run_cpp(code, inputs):
    folder = tempfile.mkdtemp(dir="/tmp")
    try:
        with open(f"{folder}/main.cpp", "w") as file:
            file.write(code)
        # The evaluator uses C++17, but some reference solutions need a newer version
        for version in ("c++17", "c++23"):
            built = subprocess.run(["g++", f"-std={version}", "-w", "-o", "main", "main.cpp"], cwd=folder, capture_output=True, text=True)
            if built.returncode == 0:
                break
        else:
            return ["!compile " + built.stderr[:300]] * len(inputs)
        results = []
        for text in inputs:
            try:
                done = subprocess.run([f"{folder}/main"], input=text, capture_output=True, text=True, timeout=TIMEOUT)
                results.append("=" + done.stdout if done.returncode == 0 else f"!exit {done.returncode}")
            except subprocess.TimeoutExpired:
                results.append("!timeout")
        return results
    finally:
        shutil.rmtree(folder)


def run_python(code, inputs):
    try:
        program = compile(code, "main.py", "exec")
    except SyntaxError as error:
        return [f"!compile {error}"] * len(inputs)
    return [run_forked(program, text) for text in inputs]


def run_forked(program, text):
    """A fork is much faster than starting Python and importing everything for each test."""
    reader, writer = os.pipe()
    pid = os.fork()
    if pid == 0:
        os.close(reader)
        signal.signal(signal.SIGALRM, signal.SIG_DFL)
        signal.alarm(TIMEOUT)
        sys.stdin, sys.stdout = io.StringIO(text), io.StringIO()
        try:
            exec(program, {"__name__": "__main__"})
            result = "=" + sys.stdout.getvalue()
        except BaseException as error:
            result = f"!{type(error).__name__} {error}"[:300]
        with os.fdopen(writer, "w") as pipe:
            pipe.write(result)
        os._exit(0)
    os.close(writer)
    with os.fdopen(reader) as pipe:
        result = pipe.read()
    os.waitpid(pid, 0)
    return result or "!timeout"


def run(line):
    name, *fields = line.rstrip("\n").split("\t")
    code, *inputs = [base64.b64decode(field).decode() for field in fields]
    results = (run_cpp if LANGUAGE == "CPP" else run_python)(code, inputs)
    return "\t".join([name] + [base64.b64encode(result.encode()).decode() for result in results])


if __name__ == "__main__":
    if LANGUAGE == "PYTHON":
        import bisect, collections, functools, heapq, itertools, math, operator, random, re, string, typing
    with Pool(WORKERS) as pool:
        for result in pool.imap_unordered(run, sys.stdin):
            print(result, flush=True)
