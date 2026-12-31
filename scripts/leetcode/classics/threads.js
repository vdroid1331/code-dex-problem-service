// Like specials.js, for problems about threads. Those are only in the languages that LeetCode has for them here:
// C++, Java and Python. The driver starts the threads, and writes down in which order the code calls its functions.

const GLUE = {
    CPP: `struct Judge {
    mutex lock;
    vector<string> events;
    vector<thread> threads;
    exception_ptr problem;
    void add(const string& event) {
        lock_guard<mutex> guard(lock);
        events.push_back(event);
    }
    void start(function<void()> work) {
        threads.emplace_back([this, work] {
            try {
                work();
            } catch (...) {
                lock_guard<mutex> guard(lock);
                problem = current_exception();
            }
        });
    }
    void join() {
        for (thread& one : threads) one.join();
        if (problem) rethrow_exception(problem);
    }
    string text(const string& between = "") {
        string out;
        for (size_t i = 0; i < events.size(); i++) out += (i ? between : "") + events[i];
        return out;
    }
};`,
    JAVA: `interface JudgeWork {
    void run() throws Exception;
}
class Judge {
    final List<String> events = Collections.synchronizedList(new ArrayList<>());
    final List<Thread> threads = new ArrayList<>();
    volatile Throwable problem;
    void add(String event) { events.add(event); }
    void start(JudgeWork work) {
        Thread thread = new Thread(() -> {
            try {
                work.run();
            } catch (Throwable error) {
                problem = error;
            }
        });
        threads.add(thread);
        thread.start();
    }
    void join() {
        try {
            for (Thread thread : threads) thread.join();
        } catch (InterruptedException error) {
            problem = error;
        }
        if (problem != null) throw new RuntimeException(problem);
    }
    static void sleep(int milliseconds) {
        try {
            Thread.sleep(milliseconds);
        } catch (InterruptedException error) {
            throw new RuntimeException(error);
        }
    }
    String text(String between) { return String.join(between, events); }
}`,
    PYTHON: `import threading as _threading
import time as _time

class _Judge:
    def __init__(self):
        self.events, self.threads, self.problem = [], [], None

    def start(self, work, *args):
        def run():
            try:
                work(*args)
            except BaseException as error:
                self.problem = error
        thread = _threading.Thread(target=run)
        self.threads.append(thread)
        thread.start()

    def join(self):
        for thread in self.threads:
            thread.join()
        if self.problem:
            raise self.problem`
};
// Java has these on LeetCode, too
const IMPORTS = { JAVA: ['', '.atomic', '.locks'].map(part => `import java.util.concurrent${part}.*;`).join('\n') };
const END = { CPP: 'judge.join();\nreturn judge.text();', JAVA: 'judge.join();\nreturn judge.text("");', PYTHON: 'judge.join()\nreturn "".join(judge.events)' };
const NOTHING = { CPP: 'function<void()>', JAVA: 'Runnable', PYTHON: '\'Callable[[], None]\'' };
const NUMBER = { CPP: 'function<void(int)>', JAVA: 'IntConsumer', PYTHON: '\'Callable[[int], None]\'' };

/** methods: [name, [[type, name], ...]], where a type is NOTHING, NUMBER or int. */
function classStub(language, name, init, methods) {
    const list = params => params.map(([type, param]) => {
        const shown = type[language] ?? type;
        return language === 'PYTHON' ? `${param}: ${shown}` : `${shown} ${param}`;
    });
    const [first, rest] = language === 'PYTHON' ? ['        # Write your code here\n        pass', '        pass'] : ['        // Write your code here\n    }', '        \n    }'];
    const doc = params => params.filter(([type]) => typeof type !== 'string').map(([type, param]) => `    ${language === 'PYTHON' ? '#' : '//'} ${param}(${type === NUMBER ? 'x' : ''}) ${param.startsWith('print') ? `prints ${type === NUMBER ? 'the number x' : `"${param.slice(5).toLowerCase()}"`}` : 'has to be called once'}\n`).join('');
    const made = init.map(param => ['int', param]);
    if(language === 'PYTHON') return `class ${name}:\n    def __init__(${['self', ...list(made)].join(', ')}):\n${first}\n${methods.map(([method, params, returns]) => `\n${doc(params)}    def ${method}(${['self', ...list(params)].join(', ')}) -> ${returns ?? 'None'}:\n${rest}\n`).join('')}`.trimEnd();
    const java = language === 'JAVA';
    const body = `    ${java ? 'public ' : ''}${name}(${list(made).join(', ')}) {\n${first}\n${methods.map(([method, params, returns]) => `\n${doc(params)}    ${java ? 'public ' : ''}${returns ?? 'void'} ${method}(${list(params).join(', ')})${java ? ' throws InterruptedException' : ''} {\n${rest}\n`).join('')}`;
    return java ? `class ${name} {\n${body}}` : `class ${name} {\npublic:\n${body}};`;
}

const threaded = (plain, name, init, methods, bodies) => ({
    plain, stubs: Object.fromEntries(Object.keys(GLUE).map(language => [language, classStub(language, name, init, methods)])),
    code: Object.fromEntries(Object.entries(bodies).map(([language, body]) => [language, { imports: IMPORTS[language], glue: GLUE[language], body }]))
});
/** One thread for each method, where the last one starts first. `prints` has what each adds, or nothing for a number. */
function oneEach(name, prints) {
    const work = Object.entries(prints).reverse();
    const nameOf = text => text === null ? 'printNumber' : `print${text[0].toUpperCase()}${text.slice(1)}`;
    return threaded('(int n) string', name, ['n'], Object.entries(prints).map(([method, text]) => [method, [[text === null ? NUMBER : NOTHING, text === 'fizzbuzz' ? 'printFizzBuzz' : nameOf(text)]]]), {
        CPP: `Judge judge;\n${name} object(n);\n${work.map(([method, text]) => `judge.start([&] { object.${method}([&](${text === null ? 'int x' : ''}) { judge.add(${text === null ? 'to_string(x)' : `"${text}"`}); }); });`).join('\n')}\n${END.CPP}`,
        JAVA: `Judge judge = new Judge();\n${name} object = new ${name}(n);\n${work.map(([method, text]) => `judge.start(() -> object.${method}(${text === null ? 'x -> judge.add(String.valueOf(x))' : `() -> judge.add("${text}")`}));`).join('\n')}\n${END.JAVA}`,
        PYTHON: `judge = _Judge()\ntarget = ${name}(n)\n${work.map(([method, text]) => `judge.start(target.${method}, ${text === null ? 'lambda x: judge.events.append(str(x))' : `lambda: judge.events.append("${text}")`})`).join('\n')}\n${END.PYTHON}`
    });
}
const FORKS = [['pickLeftFork', 1, 1], ['pickRightFork', 2, 1], ['eat', 0, 3], ['putLeftFork', 1, 2], ['putRightFork', 2, 2]];
// Each page takes this many milliseconds
const PAGE = 40;

const objects = {
    printInOrder: threaded('(int[] nums) string', 'Foo', [], [['first', [[NOTHING, 'printFirst']]], ['second', [[NOTHING, 'printSecond']]], ['third', [[NOTHING, 'printThird']]]], {
        CPP: `Judge judge;\nFoo object;\nfor (int number : nums) {\n    judge.start([&, number] {\n        if (number == 1) object.first([&] { judge.add("first"); });\n        if (number == 2) object.second([&] { judge.add("second"); });\n        if (number == 3) object.third([&] { judge.add("third"); });\n    });\n    this_thread::sleep_for(chrono::milliseconds(5));\n}\n${END.CPP}`,
        JAVA: `Judge judge = new Judge();\nFoo object = new Foo();\nfor (int number : nums) {\n    judge.start(() -> {\n        if (number == 1) object.first(() -> judge.add("first"));\n        if (number == 2) object.second(() -> judge.add("second"));\n        if (number == 3) object.third(() -> judge.add("third"));\n    });\n    Judge.sleep(5);\n}\n${END.JAVA}`,
        PYTHON: `judge = _Judge()\ntarget = Foo()\nfor number in nums:\n    name = ["first", "second", "third"][number - 1]\n    judge.start(getattr(target, name), lambda name=name: judge.events.append(name))\n    _time.sleep(0.005)\n${END.PYTHON}`
    }),
    fooBar: oneEach('FooBar', { foo: 'foo', bar: 'bar' }),
    zeroEvenOdd: oneEach('ZeroEvenOdd', { zero: null, even: null, odd: null }),
    fizzBuzz: (() => {
        const made = oneEach('FizzBuzz', { fizz: 'fizz', buzz: 'buzz', fizzbuzz: 'fizzbuzz', number: null });
        // A comma between two items, as in the examples
        const comma = { CPP: ['judge.text()', 'judge.text(",")'], JAVA: ['judge.text("")', 'judge.text(",")'], PYTHON: ['"".join', '",".join'] };
        for(const [language, [from, to]] of Object.entries(comma)) made.code[language].body = made.code[language].body.replace(from, to);
        return made;
    })(),
    water: threaded('(string water) string', 'H2O', [], [['hydrogen', [[NOTHING, 'releaseHydrogen']]], ['oxygen', [[NOTHING, 'releaseOxygen']]]], {
        CPP: `Judge judge;\nH2O object;\nfor (char atom : water)\n    judge.start([&, atom] {\n        if (atom == 'H') object.hydrogen([&] { judge.add("H"); });\n        else object.oxygen([&] { judge.add("O"); });\n    });\n${END.CPP}`,
        JAVA: `Judge judge = new Judge();\nH2O object = new H2O();\nfor (char atom : water.toCharArray())\n    judge.start(() -> {\n        if (atom == 'H') object.hydrogen(() -> judge.add("H"));\n        else object.oxygen(() -> judge.add("O"));\n    });\n${END.JAVA}`,
        PYTHON: `judge = _Judge()\ntarget = H2O()\nfor atom in water:\n    judge.start(target.hydrogen if atom == "H" else target.oxygen, lambda atom=atom: judge.events.append(atom))\n${END.PYTHON}`
    }),
    philosophers: threaded('(int n) string', 'DiningPhilosophers', [], [['wantsToEat', [['int', 'philosopher'], ...FORKS.map(([name]) => [NOTHING, name])]]], {
        CPP: `Judge judge;\nDiningPhilosophers object;\nauto action = [&](int who, int fork, int what) {\n    return function<void()>([&judge, who, fork, what] {\n        judge.add("[" + to_string(who) + "," + to_string(fork) + "," + to_string(what) + "]");\n        this_thread::yield();\n    });\n};\nfor (int who = 0; who < 5; who++)\n    judge.start([&, who] {\n        for (int i = 0; i < n; i++) object.wantsToEat(who, ${FORKS.map(([, fork, what]) => `action(who, ${fork}, ${what})`).join(', ')});\n    });\njudge.join();\nreturn "[" + judge.text(",") + "]";`,
        JAVA: `Judge judge = new Judge();\nDiningPhilosophers object = new DiningPhilosophers();\nfor (int i = 0; i < 5; i++) {\n    int who = i;\n    judge.start(() -> {\n        for (int j = 0; j < n; j++) object.wantsToEat(who, ${FORKS.map(([, fork, what]) => `() -> judge.add("[" + who + ",${fork},${what}]")`).join(', ')});\n    });\n}\njudge.join();\nreturn "[" + judge.text(",") + "]";`,
        PYTHON: `judge = _Judge()\ntarget = DiningPhilosophers()\ndef action(who, fork, what):\n    def run():\n        judge.events.append(f"[{who},{fork},{what}]")\n        _time.sleep(0)\n    return run\ndef live(who):\n    for _ in range(n):\n        target.wantsToEat(who, ${FORKS.map(([, fork, what]) => `action(who, ${fork}, ${what})`).join(', ')})\nfor who in range(5):\n    judge.start(live, who)\njudge.join()\nreturn "[" + ",".join(judge.events) + "]"`
    }),
    trafficLight: threaded('(int[] cars, int[] directions, int[] arrivalTimes) string', 'TrafficLight', [], [['carArrived', [['int', 'carId'], ['int', 'roadId'], ['int', 'direction'], [NOTHING, 'turnGreen'], [NOTHING, 'crossCar']]]], {
        CPP: `Judge judge;\nTrafficLight object;\nfor (size_t i = 0; i < cars.size(); i++)\n    judge.start([&, i] {\n        this_thread::sleep_for(chrono::milliseconds(arrivalTimes[i]));\n        int road = directions[i] > 2 ? 2 : 1;\n        object.carArrived(cars[i], road, directions[i], [&judge, road] { judge.add(road == 1 ? "green A" : "green B"); }, [&judge, &cars, i] { judge.add("car " + to_string(cars[i])); });\n    });\njudge.join();\nreturn judge.text(", ");`,
        JAVA: `Judge judge = new Judge();\nTrafficLight object = new TrafficLight();\nfor (int i = 0; i < cars.length; i++) {\n    int car = cars[i], direction = directions[i], time = arrivalTimes[i], road = direction > 2 ? 2 : 1;\n    judge.start(() -> {\n        Judge.sleep(time);\n        object.carArrived(car, road, direction, () -> judge.add(road == 1 ? "green A" : "green B"), () -> judge.add("car " + car));\n    });\n}\njudge.join();\nreturn judge.text(", ");`,
        PYTHON: `judge = _Judge()\ntarget = TrafficLight()\ndef arrive(car, direction, time):\n    _time.sleep(time / 1000)\n    road = 2 if direction > 2 else 1\n    target.carArrived(car, road, direction, lambda: judge.events.append("green " + " AB"[road]), lambda: judge.events.append(f"car {car}"))\nfor one in zip(cars, directions, arrivalTimes):\n    judge.start(arrive, *one)\njudge.join()\nreturn ", ".join(judge.events)`
    }),
    // The producers share the items, and the consumers take some of them. What is left is taken at the end
    blockingQueue: threaded('(int producers, int consumers, int capacity, int[] items, int taken) string', 'BoundedBlockingQueue', ['capacity'], [['enqueue', [['int', 'element']]], ['dequeue', [], 'int'], ['size', [], 'int']], {
        CPP: `Judge judge;\nBoundedBlockingQueue queue(capacity);\nvector<int> found;\nfor (int i = 0; i < producers; i++)\n    judge.start([&, i] {\n        for (size_t j = i; j < items.size(); j += producers) queue.enqueue(items[j]);\n    });\nthis_thread::sleep_for(chrono::milliseconds(20));\nif (queue.size() > capacity) judge.add("The queue has more items than its capacity. ");\nfor (int i = 0; i < consumers; i++)\n    judge.start([&, i] {\n        for (int j = i; j < taken; j += consumers) {\n            int item = queue.dequeue();\n            lock_guard<mutex> guard(judge.lock);\n            found.push_back(item);\n        }\n    });\njudge.join();\nint left = queue.size();\nfor (int i = 0; i < left; i++) found.push_back(queue.dequeue());\nif (producers > 1 || consumers > 1) sort(found.begin(), found.end());\nstring out = "size " + to_string(left) + ", items";\nfor (int item : found) out += " " + to_string(item);\nreturn judge.text() + out;`,
        JAVA: `Judge judge = new Judge();\nBoundedBlockingQueue queue = new BoundedBlockingQueue(capacity);\nList<Integer> found = Collections.synchronizedList(new ArrayList<>());\nfor (int i = 0; i < producers; i++) {\n    int first = i;\n    judge.start(() -> {\n        for (int j = first; j < items.length; j += producers) queue.enqueue(items[j]);\n    });\n}\nJudge.sleep(20);\nif (queue.size() > capacity) judge.add("The queue has more items than its capacity. ");\nfor (int i = 0; i < consumers; i++) {\n    int first = i;\n    judge.start(() -> {\n        for (int j = first; j < taken; j += consumers) found.add(queue.dequeue());\n    });\n}\njudge.join();\nint left = queue.size();\njudge.start(() -> {\n    for (int i = 0; i < left; i++) found.add(queue.dequeue());\n});\njudge.join();\nif (producers > 1 || consumers > 1) Collections.sort(found);\nStringBuilder out = new StringBuilder(judge.text("") + "size " + left + ", items");\nfor (int item : found) out.append(" ").append(item);\nreturn out.toString();`,
        PYTHON: `judge = _Judge()\nqueue, found = BoundedBlockingQueue(capacity), []\ndef produce(first):\n    for item in items[first::producers]:\n        queue.enqueue(item)\ndef consume(first):\n    for _ in range(first, taken, consumers):\n        found.append(queue.dequeue())\nfor i in range(producers):\n    judge.start(produce, i)\n_time.sleep(0.02)\nif queue.size() > capacity:\n    judge.events.append("The queue has more items than its capacity. ")\nfor i in range(consumers):\n    judge.start(consume, i)\njudge.join()\nleft = queue.size()\nfound += [queue.dequeue() for _ in range(left)]\nif producers > 1 or consumers > 1:\n    found.sort()\nreturn "".join(judge.events) + f"size {left}, items" + "".join(f" {item}" for item in found)`
    })
};

/** The crawler of hiddenApis.js, with a page that takes its time. In JavaScript, a call can't wait for it without stopping all others. */
const { webCrawler } = require('./hiddenApis');
const slow = {
    CPP: part => ({ ...part, start: part.start.replace('getUrls(string url) {', `getUrls(string url) {\n        this_thread::sleep_for(chrono::milliseconds(${PAGE}));`) }),
    JAVA: part => ({ ...part, imports: IMPORTS.JAVA, body: part.body.replace('url -> new ArrayList<>(links.getOrDefault(url, List.of()))', `url -> {\n    try {\n        Thread.sleep(${PAGE});\n    } catch (InterruptedException error) {\n        throw new RuntimeException(error);\n    }\n    return new ArrayList<>(links.getOrDefault(url, List.of()));\n}`) }),
    PYTHON: part => ({ ...part, start: part.start.replace('-> List[str]:', `-> List[str]:\n        import time\n        time.sleep(${PAGE / 1000})`) })
};
objects.slowCrawler = { ...webCrawler, code: Object.fromEntries(Object.entries(slow).map(([language, make]) => [language, make(webCrawler.code[language])])) };

module.exports = { objects };
