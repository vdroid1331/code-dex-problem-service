=== Replay a Log of Changes | medium | Data Engineering, Hash Table | apply_changes(table: dict, changes: list) -> list
A database writes each change to a log, and a copy of it elsewhere reads this log (change data capture). Bring the copy up to date.

`table` maps each key to `[position, value]`, where `position` is that of the last change that was applied to this key. Each change is `[position, operation, key, value]`, with the operation `"upsert"` or `"delete"`. Messages can arrive twice or in the wrong order, so a change only counts if its `position` is larger than that of everything seen for this key before. This is also true after a delete: an older upsert must not bring the row back.

Return `[key, value]` for all rows that exist at the end, sorted by key.
--- notes
A deleted row has to leave something behind, known as a tombstone: its position. Without it, an old message that arrives late would bring the row back to life. Comparing positions makes the whole thing idempotent, so the log can be read again from any earlier place after a crash, with the same result. Kafka's compacted topics and Cassandra keep tombstones for a while, too, and delete them later.
--- numpy
def apply_changes(table, changes):
    rows = {key: (position, value, True) for key, (position, value) in table.items()}
    for position, operation, key, value in changes:
        if key not in rows or position > rows[key][0]:
            rows[key] = (position, value, operation == "upsert")
    return [[key, value] for key, (_, value, exists) in sorted(rows.items()) if exists]
--- check
def apply_changes(table, changes):
    everything = [[position, "upsert", key, value] for key, (position, value) in table.items()] + changes
    result = []
    for key in sorted({change[2] for change in everything}):
        best = None
        for change in everything:
            if change[2] == key and (best is None or change[0] > best[0]): best = change
        if best[1] == "upsert": result.append([key, best[3]])
    return result
--- expect
[["a", "new"], ["c", "first"]]
[["b", "2"]]
--- tests
{"a": [1, "old"], "b": [2, "here"]}, [[5, "upsert", "a", "new"], [6, "delete", "b", None], [7, "upsert", "c", "first"]]
{"b": [3, "2"]}, [[9, "delete", "a", None], [4, "upsert", "a", "late"], [2, "upsert", "b", "older"]]
{}, []
{"x": [10, "x"]}, [[11, "delete", "x", None], [11, "upsert", "x", "again"], [12, "upsert", "x", "back"], [11, "delete", "x", None]]
{}, [[int(p), "delete" if p % 4 == 0 else "upsert", "k" + str(p % 7), str(p)] for p in perm(60)]
=== Windows and Late Events | hard | Data Engineering, Simulation, Sliding Window | count_windows(events: list, size: int, lateness: int) -> list
Count events in windows of `size` seconds: from 0 up to but not including `size`, from there to `2 * size`, and so on. Each event is the second in which it happened, and they are in the order in which they arrived, which can be another one.

The **watermark** is the largest time seen so far, including the current event, minus `lateness`. It says: nothing earlier will come any more. For each event, in this order:

1. If its window is already closed, drop the event. It doesn't change anything.
2. Otherwise count it in its window, and raise the watermark if its time is the largest so far.
3. Close each open window whose end is at most the watermark, the earliest first.

At the end, close all open windows, again the earliest first. Return a list of two lists: the closed windows as `[start, count]` in the order in which they were closed, and the times of the dropped events in the order in which they arrived. Windows without events don't appear. A window without events that lies completely before the watermark counts as closed, too.
--- notes
A stream never ends, so somebody has to decide when a window is complete. A large `lateness` waits for stragglers, but results come late and more windows stay in memory. A small one is fast, and drops more. Flink, Spark and Beam all work like this. Instead of dropping, they can also send a corrected result or put late events aside, to be counted by a job in the night.
--- numpy
def count_windows(events, size, lateness):
    opened, closed, dropped = {}, [], []
    watermark = float("-inf")
    for time in events:
        start = time // size * size
        if start + size <= watermark:
            dropped.append(time)
            continue
        opened[start] = opened.get(start, 0) + 1
        watermark = max(watermark, time - lateness)
        for window in sorted(opened):
            if window + size <= watermark:
                closed.append([window, opened.pop(window)])
    closed += [[window, count] for window, count in sorted(opened.items())]
    return [closed, dropped]
--- check
def count_windows(events, size, lateness):
    kept, dropped = [], []
    for i, time in enumerate(events):
        mark = max([e for j, e in kept], default=-10 ** 9) - lateness
        if (time // size + 1) * size <= mark: dropped.append(time)
        else: kept.append((i, time))
    windows = {}
    for _, time in kept: windows[time // size] = windows.get(time // size, 0) + 1
    def closes(window):
        for i, time in kept:
            if time - lateness >= (window + 1) * size: return i
        return len(events)
    return [[[window * size, windows[window]] for window in sorted(windows, key=lambda w: (closes(w), w))], dropped]
--- expect
[[[0, 3], [10, 2]], [4]]
[[[0, 1], [20, 1]], [3]]
--- tests
[1, 7, 12, 9, 15, 4], 10, 5
[5, 25, 3], 10, 0
[], 10, 5
[30, 1, 2, 31], 10, 100
[59, 60, 61, 0, 119, 120, 58, 180, 119, 121], 60, 30
[max(0, k + d) for k, d in zip(range(0, 200, 4), i(-25, 25, 50))], 15, 12
=== What Has to Run Again? | medium | Data Engineering, Graph, Topological Sort | rerun_order(tasks: dict, changed: list) -> list
A pipeline has tasks, and `tasks` maps the name of each to the names of those whose results it reads. Now the code of the tasks in `changed` is different. Those have to run again, and so does everything that directly or indirectly reads their results. Nothing else should run.

Return the names of the tasks in an order in which each one comes after all that it reads from and that also run again. If several could be next, take the first in the alphabet. If some of these tasks wait for each other in a circle, return an empty list.
--- notes
First find what is affected: turn the arrows around, and walk from the changed tasks to everything behind them. Then sort only this part, always taking a task that waits for nobody, with a heap for the alphabet. This is what `dbt run --select state:modified+` does. An empty result for a circle is better than running half of it. Orchestrators such as Airflow refuse to load a graph with one.
--- numpy
def rerun_order(tasks, changed):
    readers = collections.defaultdict(list)
    for name, sources in tasks.items():
        for source in sources: readers[source].append(name)
    affected, stack = set(changed), list(changed)
    while stack:
        for reader in readers[stack.pop()]:
            if reader not in affected:
                affected.add(reader)
                stack.append(reader)
    waiting = {name: sum(source in affected for source in set(tasks[name])) for name in affected}
    ready = [name for name in affected if waiting[name] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        name = heapq.heappop(ready)
        order.append(name)
        for reader in set(readers[name]):
            waiting[reader] -= 1
            if waiting[reader] == 0: heapq.heappush(ready, reader)
    return order if len(order) == len(affected) else []
--- check
def rerun_order(tasks, changed):
    affected = set(changed)
    while True:
        more = {name for name, sources in tasks.items() if affected & set(sources)} | affected
        if more == affected: break
        affected = more
    order = []
    while len(order) < len(affected):
        ready = sorted(name for name in affected if name not in order and all(s not in affected or s in order for s in tasks[name]))
        if not ready: return []
        order.append(ready[0])
    return order
--- expect
["clean", "daily", "report"]
[]
--- tests
{"load": [], "clean": ["load"], "users": ["load"], "daily": ["clean"], "report": ["users", "daily"]}, ["clean"]
{"a": ["c"], "b": ["a"], "c": ["b"], "d": []}, ["a"]
{"a": [], "b": ["a"]}, []
{"x": [], "b": ["x"], "a": ["x"], "c": ["a", "b"], "z": ["y"], "y": []}, ["y", "x"]
{"a": ["c"], "b": ["a"], "c": ["b"], "d": []}, ["d"]
{f"t{k:02d}": [f"t{j:02d}" for j in sorted(set(pick(range(k), 2)))] if k else [] for k in range(25)}, ["t03", "t20"]
=== Read Only the Files You Need | medium | Data Engineering, Design | files_to_read(files: list, conditions: list) -> list
Formats such as Parquet store the smallest and the largest value of each column next to the data. So a query can skip a file without opening it.

Each file is a dictionary with `name`, and with `columns`, which maps the name of a column to `[smallest, largest, nulls, rows]`: both values, how many values are `null`, and how many rows the file has. If all are `null`, `smallest` and `largest` are `null`, too. Each condition is `[column, operator, value]`, and all of them have to be true for a row. The operators are `=`, `!=`, `<`, `<=`, `>`, `>=`, and `is null`, whose value is `null`. As in SQL, only `is null` is true for a `null`.

Return the names of the files that **could** have a row for the query, in their order. If a file has no numbers for a column, it could have anything there.
--- notes
The question is never whether a file has a match, only whether it can be ruled out. Skipping one too many would make the answer wrong, reading one too many only costs time. `!=` rules out a file only if all its values are this one. It is also why the order of the rows matters so much: if a table is sorted by day, each file has few days, and a query for one day reads one file. In random order, every file has every day, and nothing can be skipped.
--- numpy
def files_to_read(files, conditions):
    def possible(numbers, operator, value):
        if numbers is None: return True
        low, high, nulls, rows = numbers
        if operator == "is null": return nulls > 0
        if nulls == rows: return False
        return {
            "=": low <= value <= high, "!=": not low == high == value, "<": low < value,
            "<=": low <= value, ">": high > value, ">=": high >= value
        }[operator]
    return [file["name"] for file in files if all(possible(file["columns"].get(column), operator, value) for column, operator, value in conditions)]
--- expect
["b"]
["a", "c"]
["a", "b"]
[]
["b"]
["a"]
--- tests
[{"name": "a", "columns": {"day": [1, 10, 0, 100]}}, {"name": "b", "columns": {"day": [11, 20, 0, 100]}}], [["day", "=", 15]]
[{"name": "a", "columns": {"city": ["Agra", "Delhi", 2, 9]}}, {"name": "b", "columns": {"city": ["Pune", "Pune", 0, 5]}}, {"name": "c", "columns": {}}], [["city", "!=", "Pune"]]
[{"name": "a", "columns": {"x": [5, 5, 1, 4]}}, {"name": "b", "columns": {"x": [None, None, 3, 3]}}, {"name": "c", "columns": {"x": [1, 9, 0, 3]}}], [["x", "is null", None]]
[{"name": "a", "columns": {"x": [None, None, 3, 3]}}, {"name": "b", "columns": {"x": [1, 5, 0, 3]}}], [["x", ">", 5]]
[{"name": "a", "columns": {"x": [1, 5, 0, 3], "y": [0, 2, 0, 3]}}, {"name": "b", "columns": {"x": [5, 9, 0, 3], "y": [3, 4, 0, 3]}}, {"name": "c", "columns": {"x": [6, 9, 0, 3], "y": [3, 4, 0, 3]}}], [["x", "<=", 5], ["y", ">=", 3]]
[{"name": "a", "columns": {"x": [1, 5, 0, 3]}}, {"name": "b", "columns": {"x": [2, 9, 0, 3]}}], [["x", "<", 2]]
=== Too Many Small Files | medium | Data Engineering, Greedy | compact_files(sizes: list, target: int) -> list
A stream writes a new file every minute, and thousands of small files make each query slow. Combine them into files of about `target` megabytes.

Files of at least `target` stay alone and aren't touched. Take the others from the largest to the smallest, and files of the same size by their index. Put each one into the first group that still has room for it, which means that the sum stays at most `target`. If there is none, start a new group.

Return the groups with at least two files, each as the sorted indices of its files, in the order in which the groups were started. A group with a single file has nothing to combine.
--- notes
This is bin packing, and "first fit, largest first" is a simple rule that never needs more than about 11/9 of the smallest possible number of groups. Why not one huge file? It couldn't be read by several machines so easily, and each later change would have to write all of it again. Tables in the formats Iceberg and Delta do this in the background, while readers still use the old files.
--- numpy
def compact_files(sizes, target):
    groups = []
    for i in sorted((i for i, size in enumerate(sizes) if size < target), key=lambda i: (-sizes[i], i)):
        group = next((group for group in groups if group[0] + sizes[i] <= target), None)
        if group is None:
            group = [0, []]
            groups.append(group)
        group[0] += sizes[i]
        group[1].append(i)
    return [sorted(files) for _, files in groups if len(files) > 1]
--- check
def compact_files(sizes, target):
    left, room, names = [(-size, i) for i, size in enumerate(sizes) if size < target], [], []
    heapq.heapify(left)
    while left:
        size, i = heapq.heappop(left)
        places = [k for k, free in enumerate(room) if free + size >= 0]
        if not places:
            places = [len(room)]
            room.append(target)
            names.append([])
        room[places[0]] += size
        names[places[0]].append(i)
    return [sorted(name) for name in names if name[1:]]
--- expect
[[0, 1], [3, 4, 5]]
[]
--- tests
[60, 40, 128, 50, 30, 20], 100
[100, 70, 80], 100
[], 100
[10] * 25, 100
i(1, 130, 60), 128
=== One Key Has Most of the Rows | medium | Data Engineering, Hash Table, Math | salt_keys(counts: dict, limit: int) -> dict
Rows are sent to machines by their key, so a key with very many rows keeps one machine busy while all others wait. The solution is to split it: the rows get a second part of the key, the **salt**, which is a number from 0 up.

`counts` has the number of rows of each key. Split each key into as few parts as possible, so that no part has more than `limit` rows. Distribute the rows as evenly as possible: two parts of a key differ by at most one row, and the larger parts come first.

Return a dictionary with the name of each part and its rows. A key that isn't split keeps its name. Otherwise a part is named `key#salt`.
--- notes
A key needs the number of its rows divided by `limit`, rounded up. In a join, the other table then has to be there once for each salt, since each part has to find its partner: that is the price, and why only the large keys are split. For sums, one adds up each part first, and then the parts. Averages need the sum and the count of each part. Newer versions of Spark split large partitions of a join by themselves.
--- numpy
def salt_keys(counts, limit):
    result = {}
    for key, rows in counts.items():
        parts = max(1, -(-rows // limit))
        for salt in range(parts):
            result[key if parts == 1 else f"{key}#{salt}"] = rows // parts + (salt < rows % parts)
    return result
--- check
def salt_keys(counts, limit):
    result = {}
    for key, rows in counts.items():
        parts = [0]
        while sum(parts) < rows:
            if all(part == limit for part in parts): parts.append(0); parts = [0] * len(parts)
            parts[parts.index(min(parts))] += 1
        if len(parts) == 1: result[key] = rows
        else: result.update({f"{key}#{i}": part for i, part in enumerate(parts)})
    return result
--- expect
{"in#0": 4, "in#1": 3, "us": 5}
{"a": 0, "b": 10}
--- tests
{"in": 7, "us": 5}, 5
{"a": 0, "b": 10}, 10
{}, 3
{"x": 11, "y": 1}, 1
{"k" + str(j): int(v) for j, v in enumerate(i(0, 400, 12))}, 37
=== A New Column, a Wider Type | medium | Data Engineering, Hash Table | merge_schemas(old: list, new: list) -> list
The data of today has other columns than the table. Decide whether the table can follow.

A schema is a list of `[name, type, required]`. Build the schema that can hold both, old rows and new ones:

- Columns keep the order of `old`. Those that are only in `new` come after them, in their order.
- A column that is only in one of the two can't be required any more.
- A column that is in both is required only if it is in both.
- Two different types become the wider one, if there is one: `int` → `long` → `double`, and `int` and `date` → `string`. Any other pair, such as `bool` and `int`, or `long` and `string`, can't be combined.

Return the new schema. If a column can't be combined, return `["error", name]` with the first such column in the order of `old`.
--- notes
A column that is missing in old rows has no value there, so it has to allow `null`. That is the whole idea of a change that doesn't break readers: new columns are optional, and types only get wider. From `int` to `long` is safe. From `long` to `double` is not quite, because large numbers lose their last digits, and many tools refuse it. Nobody should rename a column in this way: it looks like one that is gone and one that is new.
--- numpy
def merge_schemas(old, new):
    wider = {("int", "long"): "long", ("int", "double"): "double", ("long", "double"): "double", ("int", "string"): "string", ("date", "string"): "string"}
    later = {name: (kind, required) for name, kind, required in new}
    result = []
    for name, kind, required in old:
        if name not in later:
            result.append([name, kind, False])
            continue
        other, also_required = later.pop(name)
        both = kind if kind == other else wider.get((kind, other)) or wider.get((other, kind))
        if both is None: return ["error", name]
        result.append([name, both, required and also_required])
    return result + [[name, kind, False] for name, (kind, _) in later.items()]
--- expect
[["id", "long", true], ["city", "string", false], ["age", "int", false]]
["error", "ok"]
[["b", "int", false], ["a", "int", false]]
[["a", "double", false], ["b", "string", true], ["c", "string", false]]
["error", "x"]
--- tests
[["id", "int", True], ["city", "string", True]], [["id", "long", True], ["age", "int", True]]
[["id", "int", True], ["ok", "bool", True]], [["ok", "int", True], ["id", "int", True]]
[["b", "int", True]], [["a", "int", True]]
[["a", "double", True], ["b", "date", True], ["c", "string", True]], [["c", "int", False], ["b", "string", True], ["a", "int", False]]
[["y", "int", True], ["x", "long", True]], [["x", "string", True], ["y", "double", True]]
=== Flat Columns From Nested Data | easy | Data Engineering, Recursion | flatten_record(record: dict) -> dict
An API returns nested objects, but a table needs columns. Turn `record` into a flat dictionary:

- The fields of an object get the path to them as their name, with `_` between the parts: `{"user": {"name": "Ann"}}` becomes `user_name`.
- Lists become text, written as JSON without spaces, such as `[1,"a"]`. Whatever is inside of them stays as it is.
- An empty object becomes `null`, so that its column isn't lost.
- If a name is already taken, add `_2` to the later one, or `_3` if that is taken, too, and so on.

Keep the order in which the fields appear.
--- notes
Walking through nested objects is a recursion. The names are the hard part: `{"a_b": 1, "a": {"b": 2}}` has two fields that both want to be `a_b`. Silently overwriting one is a bug that nobody notices for months. Lists could also become rows of a second table with the key of the first. That is the better way if somebody wants to count or filter what is in them.
--- numpy
def flatten_record(record):
    result = {}
    def add(name, value):
        if isinstance(value, dict) and value:
            for key, item in value.items(): add(f"{name}_{key}", item)
            return
        free, number = name, 2
        while free in result:
            free = f"{name}_{number}"
            number += 1
        if isinstance(value, list): value = json.dumps(value, separators=(",", ":"), ensure_ascii=False)
        result[free] = None if value == {} else value
    for key, item in record.items(): add(key, item)
    return result
--- expect
{"id": 7, "user_name": "Ann", "user_address_city": "Pune", "tags": "[\"a\",\"b\"]"}
{"a_b": 1, "a_b_2": 2, "c": null}
{}
{"a_b": 1, "a_b_2": 2, "a_b_3": 3, "x": null}
{"items": "[{\"a\":{\"b\":1}}]", "deep_er_est": false}
--- tests
{"id": 7, "user": {"name": "Ann", "address": {"city": "Pune"}}, "tags": ["a", "b"]}
{"a_b": 1, "a": {"b": 2}, "c": {}}
{}
{"a_b": 1, "a": {"b_2": 2, "b": 3}, "x": None}
{"items": [{"a": {"b": 1}}], "deep": {"er": {"est": False}}}
=== Count Each Message Once | medium | Data Engineering, Simulation | totals_after(batches: list) -> list
A consumer reads messages from a queue, and adds their amounts to the total of each account. Sometimes it crashes, and then the queue sends the same messages again.

Each batch is `[crashed, messages]`, and each message is `[partition, offset, account, amount]`. Within a partition, offsets go up by 1. The totals and the last offset of each partition are in the same database, and both are written in **one transaction** at the end of a batch. If `crashed` is true, the consumer crashed before that: nothing of this batch was written. A message whose offset was already written for its partition has to be ignored.

If there is a gap, so a message whose offset is more than 1 larger than the last one of its partition, something was lost. Stop there, and don't write this batch. The first offset of each partition is 0.

Return a list with the totals as `[account, total]`, sorted by account, and the number of the batch with the gap, or `-1`.
--- notes
"Exactly once" doesn't mean that a message is sent once. It means that it counts once. Two ways lead there: messages that can be repeated without harm, or a result and its offset that are written together. If the offset were written after the totals, a crash in between would count messages twice. If it were written before, they would be lost. Accounts without any written message don't appear.
--- numpy
def totals_after(batches):
    totals, offsets = {}, {}
    for number, (crashed, messages) in enumerate(batches):
        new_totals, new_offsets = dict(totals), dict(offsets)
        for partition, offset, account, amount in messages:
            last = new_offsets.get(partition, -1)
            if offset <= last: continue
            if offset > last + 1: return [[list(item) for item in sorted(totals.items())], number]
            new_offsets[partition] = offset
            new_totals[account] = new_totals.get(account, 0) + amount
        if not crashed: totals, offsets = new_totals, new_offsets
    return [[list(item) for item in sorted(totals.items())], -1]
--- expect
[[["a", 15], ["b", 7]], -1]
[[["a", 1]], 1]
[[["a", 3], ["b", 4]], -1]
[[], -1]
[[], 0]
[[["x", 3]], 2]
--- tests
[[False, [[0, 0, "a", 10], [0, 1, "b", 7]]], [True, [[0, 2, "a", 5]]], [False, [[0, 1, "b", 7], [0, 2, "a", 5]]]]
[[False, [[0, 0, "a", 1]]], [False, [[0, 2, "a", 1]]]]
[[False, [[1, 0, "a", 1], [0, 0, "b", 4]]], [False, [[1, 0, "a", 1], [1, 1, "a", 2], [1, 1, "a", 2]]]]
[[True, [[0, 0, "a", 1]]]]
[[True, [[3, 1, "a", 1]]]]
[[True, [[0, 0, "x", 1]]], [False, [[0, 0, "x", 3]]], [False, [[0, 1, "x", 4], [0, 3, "x", 4]]]]
=== Who Reads Which Partition? | medium | Data Engineering, Greedy | rebalance(assigned: dict, consumers: list, partitions: int) -> dict
The partitions of a topic, numbered from 0, are shared between consumers, and each is read by exactly one. Now some consumers came or went. Share them again, but move as few as possible, because each move costs time.

`assigned` maps the names of the earlier consumers to their partitions, and `consumers` has the names of those that are there now. Work like this:

1. Everybody should get the same number. If that isn't possible, some get one more: those who have the most partitions now come first, and with the same number, the name decides, in alphabetical order.
2. Who has too many gives away those with the largest numbers.
3. All partitions without a consumer are handed out, the smallest number first, each to the first consumer in alphabetical order who doesn't have enough yet.

Return the sorted partitions of each consumer. There is always at least one consumer.
--- notes
The simple way would be `partition % consumers`, which moves almost everything when one consumer joins. Here, only what has to move does. Kafka calls this sticky assignment, and lets all partitions that stay be read meanwhile. More consumers than partitions don't help: some then have nothing to do. So the number of partitions limits how far a group can grow.
--- numpy
def rebalance(assigned, consumers, partitions):
    result = {name: sorted(assigned.get(name, [])) for name in sorted(consumers)}
    share, extra = divmod(partitions, len(consumers))
    by_load = sorted(result, key=lambda name: (-len(result[name]), name))
    wanted = {name: share + (place < extra) for place, name in enumerate(by_load)}
    for name in result: result[name] = result[name][:wanted[name]]
    taken = {partition for owned in result.values() for partition in owned}
    for partition in range(partitions):
        if partition not in taken:
            name = next(name for name in result if len(result[name]) < wanted[name])
            result[name].append(partition)
    return {name: sorted(owned) for name, owned in result.items()}
--- expect
{"a": [0, 1], "b": [3, 4], "c": [2, 5]}
{"a": [0, 1, 3], "c": [2, 4]}
{"x": [0], "y": [1], "z": []}
{"a": [0, 1, 2]}
{"a": [1, 2], "b": [0, 3, 4]}
--- tests
{"a": [0, 1, 2], "b": [3, 4, 5]}, ["a", "b", "c"], 6
{"a": [0, 3], "b": [1, 4], "c": [2]}, ["c", "a"], 5
{}, ["z", "y", "x"], 2
{"b": [2], "c": [1, 0]}, ["a"], 3
{"a": [2, 1], "b": [3, 0, 4]}, ["a", "b"], 5
=== Columns in Less Space | easy | Data Engineering, Array | encode_column(values: list) -> list
Formats that store data by column save a lot of space, because neighbors in a column are alike. Do the two most common steps:

1. **Dictionary:** list the different values in the order in which they first appear, and replace each value by its index in this list.
2. **Run length:** write equal indices in a row only once, as `[index, how often]`.

Return a list with the dictionary and the runs. Also add a third element: how many numbers and texts are stored now. Each value in the dictionary counts 1, and each run 2.
--- notes
A column such as `country` has few different values, so the indices are small numbers that need a few bits each. Sorting the table by this column makes runs long, and then millions of rows need almost nothing. For a column with all values different, both steps make it larger, and Parquet stops using a dictionary if it grows too large. Queries can even use this form directly: a filter compares each value of the dictionary once, and not each row.
--- numpy
def encode_column(values):
    places = {}
    indices = [places.setdefault(value, len(places)) for value in values]
    runs = [[index, len(list(group))] for index, group in itertools.groupby(indices)]
    return [list(places), runs, len(places) + 2 * len(runs)]
--- check
def encode_column(values):
    words, runs = [], []
    for value in values:
        if value not in words: words.append(value)
        if runs and words[runs[-1][0]] == value: runs[-1][1] += 1
        else: runs.append([words.index(value), 1])
    return [words, runs, len(words) + sum(map(len, runs))]
--- expect
[["IN", "US"], [[0, 3], [1, 2], [0, 1]], 8]
[["a", "b", "c"], [[0, 1], [1, 1], [2, 1]], 9]
--- tests
["IN", "IN", "IN", "US", "US", "IN"]
["a", "b", "c"]
[]
[None, None, "", "", None]
sorted(pick(["de", "fr", "in"], 30)) + pick(["de", "fr", "in"], 10)
=== Load Only What Is New | medium | Data Engineering | incremental_load(target: dict, source: list, watermark: int, overlap: int) -> list
Each night, a job copies changed rows. It remembers the **watermark**, the largest `updated_at` that it has seen, so that it only has to read what came later.

Some transactions take long, and their rows become visible late, with an `updated_at` from before the watermark. So the job reads all rows with an `updated_at` larger than `watermark - overlap`, which means some of them again.

`source` has rows `[id, updated_at, value]`, in any order. `target` maps each id, as text, to `[updated_at, value]`. Put each row that is read into the target if its id isn't there, or if its `updated_at` is larger than that in the target.

Return a list with the new target, its ids in numerical order, the new watermark, which never goes down, and how many rows changed something. Each id appears in `source` only once.
--- notes
Reading again is only safe because writing twice does no harm: the same row changes nothing. That is why such a load is a merge by key, and never just an append. The `overlap` has to be longer than the longest transaction. Two things are still not found: rows that are deleted in the source, and updates that forget to set `updated_at`. Reading the log of the database, as in [Replay a Log of Changes](/problems/replay-a-log-of-changes), finds both.
--- numpy
def incremental_load(target, source, watermark, overlap):
    result, changed = dict(target), 0
    for key, updated_at, value in source:
        if updated_at > watermark - overlap and (str(key) not in result or updated_at > result[str(key)][0]):
            result[str(key)] = [updated_at, value]
            changed += 1
    watermark = max([watermark] + [updated_at for _, updated_at, _ in source])
    return [{key: result[key] for key in sorted(result, key=int)}, watermark, changed]
--- expect
[{"1": [100, "a"], "2": [120, "B"], "3": [95, "late"]}, 120, 2]
[{"1": [50, "a"]}, 60, 0]
[{"2": [5, "x"], "10": [7, "y"]}, 7, 2]
[{"5": [30, "new"]}, 30, 1]
[{"1": [9, "a"]}, 20, 0]
--- tests
{"1": [100, "a"], "2": [90, "b"]}, [[1, 100, "a"], [2, 120, "B"], [3, 95, "late"]], 100, 10
{"1": [50, "a"]}, [[2, 50, "old"]], 60, 10
{}, [[10, 7, "y"], [2, 5, "x"]], 0, 0
{"5": [20, "old"]}, [[5, 30, "new"]], 20, 5
{"1": [9, "a"]}, [], 20, 5
=== Count Without Remembering | hard | Data Engineering, Hash Table, Probability | estimate_distinct(days: list, bits: int) -> list
How many different users were there? Remembering all of them takes a lot of memory. HyperLogLog needs only `m = 2 ** bits` small numbers, its registers, which all start at 0.

Take the first 16 hexadecimal digits of the MD5 of a user's name (`hashlib.md5(name.encode()).hexdigest()[:16]`) as a number with 64 bits. Its first `bits` bits choose a register. In the other `64 - bits` bits, count the zeros before the first 1, and add 1. If there is no 1, it is `64 - bits + 1`. The register keeps the largest such number it ever saw.

The estimate is `a * m * m / sum(2 ** -r)` over all registers `r`, with `a = 0.7213 / (1 + 1.079 / m)`. If it is at most `2.5 * m` and there are registers with 0, use `m * ln(m / zeros)` instead, where `zeros` is the number of those.

`days` has a list of names for each day. Return the estimate for each day, and at the end one for all days together, made only from the registers of the days.
--- notes
A number that starts with 10 zeros is rare, so whoever sees one has probably seen about 2 ** 10 different numbers. One such guess is wild, and many registers make it stable: the error is about `1.04 / sqrt(m)`, so 0.8 percent for 16,384 registers, which take 12 KB for billions of users. The same name always does the same, so repeating it changes nothing. And two sketches are merged by the larger of each pair of registers, which is why a warehouse stores one for each day, and can then answer for any week. Databases call this `approx_count_distinct`.
--- numpy
import hashlib

def estimate_distinct(days, bits):
    m = 2 ** bits
    def sketch(names):
        registers = [0] * m
        for name in names:
            value = int(hashlib.md5(name.encode()).hexdigest()[:16], 16)
            rest = value & ((1 << (64 - bits)) - 1)
            place = value >> (64 - bits)
            registers[place] = max(registers[place], 64 - bits - rest.bit_length() + 1)
        return registers
    def estimate(registers):
        result = 0.7213 / (1 + 1.079 / m) * m * m / sum(2.0 ** -r for r in registers)
        zeros = registers.count(0)
        return m * math.log(m / zeros) if result <= 2.5 * m and zeros else result
    sketches = [sketch(names) for names in days]
    merged = [max(column) for column in zip(*sketches)] if sketches else [0] * m
    return [float(estimate(registers)) for registers in [*sketches, merged]]
--- check
import hashlib

def estimate_distinct(days, bits):
    m = 2 ** bits
    def estimate(names):
        found = collections.defaultdict(int)
        for name in names:
            text = "".join(f"{int(digit, 16):04b}" for digit in hashlib.md5(name.encode()).hexdigest()[:16])
            rest = text[bits:]
            found[text[:bits]] = max(found[text[:bits]], len(rest) + 1 if "1" not in rest else rest.index("1") + 1)
        zeros = m - len(found)
        total = zeros + sum(0.5 ** r for r in found.values())
        result = 0.7213 / (1 + 1.079 / m) * m ** 2 / total
        return float(-m * np.log(zeros / m)) if zeros and result <= 2.5 * m else float(result)
    return [estimate(names) for names in days] + [estimate([name for names in days for name in names])]
--- tests
[["ann", "bob", "ann"], ["bob", "cleo"]], 4
[["user" + str(k) for k in range(100)]], 4
[], 4
[["u" + str(k) for k in range(300)], ["u" + str(k) for k in range(200, 500)], []], 6
[["n" + str(k) for k in range(d * 40, d * 40 + 90)] for d in range(8)], 7
=== Share the Nodes by a Ring | medium | Data Engineering, Hash Table, Binary Search | keys_on_ring(nodes: list, keys: list, copies: int) -> dict
Rows are spread over machines by a hash of their key. With `hash % machines`, almost every row moves when a machine is added. A ring avoids this.

The place of a text on the ring is the first 8 hexadecimal digits of its MD5 (`hashlib.md5(text.encode()).hexdigest()[:8]`) as a number. Each node is there `copies` times, at the places of `name#0`, `name#1` and so on. A key belongs to the first node at its own place or after it, and behind the last place, the ring starts again from the front.

Return the sorted keys of each node, also for nodes that have none. The nodes are in alphabetical order. No two places are the same.
--- notes
Sort the places once, and find each key by binary search. If a node is added, it takes only keys from the nodes that come after its places, about `1 / nodes` of all, and nothing moves between the others. With a single place for each node, the parts would have very different sizes. Many copies make them even, and a machine that is twice as strong can have twice as many. Cassandra and DynamoDB share their data in this way.
--- numpy
import bisect, hashlib

def keys_on_ring(nodes, keys, copies):
    place = lambda text: int(hashlib.md5(text.encode()).hexdigest()[:8], 16)
    ring = sorted((place(f"{node}#{copy}"), node) for node in nodes for copy in range(copies))
    places = [at for at, _ in ring]
    result = {node: [] for node in sorted(nodes)}
    for key in sorted(keys):
        result[ring[bisect.bisect_left(places, place(key)) % len(ring)][1]].append(key)
    return result
--- check
import hashlib

def keys_on_ring(nodes, keys, copies):
    place = lambda text: int(hashlib.md5(text.encode()).hexdigest()[:8], 16)
    result = {node: [] for node in sorted(nodes)}
    for key in keys:
        distance = lambda node: min((place(f"{node}#{copy}") - place(key)) % 2 ** 32 for copy in range(copies))
        result[min(nodes, key=distance)].append(key)
    return {node: sorted(found) for node, found in result.items()}
--- tests
["a", "b", "c"], ["k1", "k2", "k3", "k4", "k5"], 1
["b", "a"], ["x", "y", "z"], 3
["only"], ["p", "q"], 1
["n1", "n2", "n3", "n4"], ["key" + str(k) for k in range(40)], 16
["n1", "n2", "n3", "n4", "n5"], ["key" + str(k) for k in range(40)], 16
=== Which Days Are Missing? | easy | Data Engineering, Intervals | missing_ranges(first: str, last: str, loaded: list, longest: int) -> list
Some days were never loaded. Find them, and plan how to catch up.

`first` and `last` are dates such as `"2026-02-27"`, and `loaded` has the days that are there, in any order, maybe twice, and maybe outside of this range. Return the missing days from `first` to `last`, both included, as ranges `[from, to]` in order. Days in a row belong to one range, but no range may have more than `longest` days. Split longer ones, so that all parts but the last one are full.
--- notes
Going through all days and looking each one up in a set is enough, and dates from the library know about months and leap years. Small ranges are safer than one large one: if a part fails, only this part has to run again, and the database has time for others in between. This only works if loading a day twice is harmless, for example because it replaces the whole partition of this day.
--- numpy
import datetime

def missing_ranges(first, last, loaded, longest):
    day, end, there = datetime.date.fromisoformat(first), datetime.date.fromisoformat(last), set(loaded)
    ranges, length = [], 0
    while day <= end:
        if str(day) in there: length = 0
        elif length in (0, longest):
            ranges.append([str(day), str(day)])
            length = 1
        else:
            ranges[-1][1] = str(day)
            length += 1
        day += datetime.timedelta(days=1)
    return ranges
--- expect
[["2026-02-28", "2026-03-01"], ["2026-03-03", "2026-03-03"]]
[["2026-01-01", "2026-01-03"], ["2026-01-04", "2026-01-06"], ["2026-01-07", "2026-01-07"]]
[]
[["2024-02-28", "2024-02-28"], ["2024-02-29", "2024-02-29"], ["2024-03-01", "2024-03-01"]]
[["2025-12-31", "2026-01-01"]]
--- tests
"2026-02-27", "2026-03-03", ["2026-03-02", "2026-02-27", "2026-02-27"], 10
"2026-01-01", "2026-01-07", ["2025-12-31"], 3
"2026-05-05", "2026-05-05", ["2026-05-05"], 1
"2024-02-28", "2024-03-01", [], 1
"2025-12-30", "2026-01-02", ["2026-01-02", "2025-12-30", "2027-01-01"], 5
