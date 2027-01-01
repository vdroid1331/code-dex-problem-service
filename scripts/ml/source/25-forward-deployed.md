=== One Customer, Five Spellings | medium | Forward Deployed, Union Find, Data Quality | same_customers(rows: list) -> list
The customer has merged three shops, and some people are in the list several times. Each row is `[id, email, phone]`. Find out which rows are the same person.

Two rows belong together if they have the same email or the same phone:

- **Emails** are the same without spaces around them and without regard to capital letters.
- **Phones** are the same if their last 10 digits are. Everything that isn't a digit doesn't count. A phone with fewer than 10 digits says nothing.
- An empty email says nothing either.

If A belongs to B, and B to C, all three are one person. Return the groups of ids, each sorted, and sorted by their first id. People with a single row are a group, too.
--- notes
A row can connect two groups that had nothing in common so far. Comparing only with the first row of a group misses that, which is why this is a case for union-find, or for a search through a graph.

Show the customer some groups before you merge anything. There is always a phone number such as the one of the front desk, which 300 people share. And keep the original rows: merging is easy, and taking it apart isn't.
--- numpy
def same_customers(rows):
    parent = {row[0]: row[0] for row in rows}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    first = {}
    for id, email, phone in rows:
        digits = re.sub(r"\D", "", phone)
        for key in (email.strip().lower(), digits[-10:] if len(digits) >= 10 else ""):
            if key: parent[find(id)] = find(first.setdefault(key, id))
    groups = collections.defaultdict(list)
    for id in parent: groups[find(id)].append(id)
    return sorted(sorted(group) for group in groups.values())
--- check
def same_customers(rows):
    def keys(row):
        digits = "".join(c for c in row[2] if c in "0123456789")
        return {row[1].strip().lower(), digits[-10:] if len(digits) > 9 else ""} - {""}
    groups = []
    for row in rows:
        ids, known = {row[0]}, keys(row)
        rest = []
        for other_ids, other_known in groups:
            if known & other_known: ids, known = ids | other_ids, known | other_known
            else: rest.append((ids_ := other_ids, other_known))
        groups = rest + [(ids, known)]
    return sorted(sorted(ids) for ids, _ in groups)
--- expect
[[1, 2, 3], [4]]
[[1], [2]]
--- tests
[[1, "Ann@x.com", ""], [2, "ann@x.com ", "+91 98765 43210"], [3, "", "098765-43210"], [4, "bob@x.com", "123"]]
[[1, "", "123"], [2, "", "123"]]
[[3, "a@x", "1111111111"], [1, "b@x", "2222222222"], [2, "a@x", "2222222222"]]
[[j, "p" + str(v % 23) + "@x.com" if v % 4 else "", "55500000" + str(10 + w)] for j, v, w in zip(range(30), i(0, 99, 30), i(0, 60, 30))]
[[j, "P" + str(v) + "@x.com", str(9000000000 + w)] for j, v, w in zip(range(60), i(0, 70, 60), i(0, 80, 60))]
=== Day First or Month First? | medium | Forward Deployed, Dates, Data Quality | read_dates(dates: list) -> list
A file has a column with dates such as `"03/04/2026"`. Is this in March or in April? One date can't tell, but the whole column can.

Each date has two numbers and a year, with `/`, `.` or `-` between them. All dates of a column have the same order.

Return `[order, dates]`:

- `"day first"`, if a first number is larger than 12, or `"month first"`, if a second one is, with all dates as `"2026-04-03"`
- `"mixed"` with an empty list, if both happen
- `"unclear"` with an empty list, if neither does
--- notes
The dangerous case is "unclear". A program that guesses here works on all test files and shifts the customer's invoices by months. So ask, and write the answer into the settings of this customer.

"Mixed" usually means that somebody has glued files from two countries together, or that Excel has turned a part of them around when the file was opened. Then the column alone can't be repaired.
--- numpy
def read_dates(dates):
    parts = [list(map(int, re.split(r"[/.-]", date))) for date in dates]
    day_first, month_first = any(a > 12 for a, _, _ in parts), any(b > 12 for _, b, _ in parts)
    if day_first == month_first: return ["mixed" if day_first else "unclear", []]
    return ["day first" if day_first else "month first",
            [f"{year}-{b:02}-{a:02}" if day_first else f"{year}-{a:02}-{b:02}" for a, b, year in parts]]
--- check
def read_dates(dates):
    from datetime import datetime
    def attempt(form):
        try: return [datetime.strptime(re.sub("[.-]", "/", date), form).strftime("%Y-%m-%d") for date in dates]
        except ValueError: return None
    day, month = attempt("%d/%m/%Y"), attempt("%m/%d/%Y")
    if day and month: return ["unclear", []]
    if day: return ["day first", day]
    return ["month first", month] if month else ["mixed", []]
--- expect
["day first", ["2026-04-03", "2026-05-31"]]
["unclear", []]
--- tests
["03/04/2026", "31/05/2026"]
["03/04/2026", "1/2/2026"]
["12-25-2025", "1-2-2026"]
["13.01.2026", "01.13.2026"]
[f"{d}/{m}/2026" for d, m in zip(i(1, 29, 40), i(1, 13, 40))]
[f"{m}-{d}-2025" for d, m in zip(i(1, 29, 40), i(1, 13, 40))]
=== Money From Two Continents | medium | Forward Deployed, String, Data Quality | read_amounts(texts: list) -> list
`1,234.50` in New York is `1.234,50` in Berlin, and the customer has offices in both. Turn such texts into numbers.

1. An amount is negative if it has a `-` anywhere, such as `12.50-`, or stands in brackets, such as `(12.50)`.
2. Of the rest, only digits, points and commas count.
3. If there are points **and** commas, the one that comes last separates the cents.
4. If there is only one of the two kinds, and only once, it separates the cents, unless exactly three digits follow. Then it is for thousands.
5. All other points and commas are for thousands.

Return the numbers, and `None` for a text without any digit.
--- notes
`(12.50)` is how accountants write a loss, and `12.50-` is how SAP exports it. Both are easy to lose with a program that just takes the digits, and then a refund becomes a sale.

Rule 4 is a guess: `1.234` could also be one and a bit. For money with two digits after the point, it is a good one. For weights in kilograms it is wrong, so never use one function for both.
--- numpy
def read_amounts(texts):
    result = []
    for text in texts:
        number = re.sub(r"[^\d.,]", "", text)
        if not re.search(r"\d", number):
            result.append(None)
            continue
        marks = re.findall(r"[.,]", number)
        place = max(number.rfind("."), number.rfind(","))
        has_cents = len(set(marks)) == 2 or len(marks) == 1 and len(number) - place - 1 != 3
        whole, cents = (number[:place], number[place + 1:]) if has_cents else (number, "")
        value = float(re.sub(r"[.,]", "", whole or "0") + "." + (cents or "0"))
        result.append(-value if "-" in text or "(" in text else value)
    return result
--- check
def read_amounts(texts):
    def read(text):
        kept = [c for c in text if c.isdigit() or c in ".,"]
        digits = [c for c in kept if c.isdigit()]
        if not digits: return None
        marks = [j for j, c in enumerate(kept) if c in ".,"]
        after = len(kept) - 1 - marks[-1] if marks else 0
        if not marks or (len({kept[j] for j in marks}) == 1 and (len(marks) > 1 or after == 3)): after = 0
        sign = -1 if "-" in text or "(" in text else 1
        return sign * int("".join(digits)) / 10 ** after
    return [read(text) for text in texts]
--- expect
[1234.5, 1234.5, -12.5, null]
[1234.0, 1234567.0, 0.5, 7.0]
--- tests
["$1,234.50", "1.234,50 EUR", "(12.50)", "n/a"]
["1.234", "1,234,567", ",5", "7"]
["12,50-", "- 3", "₹ 12,34,567.80", "1 234,5"]
["1.000.000,00", "0.99", "999,999", "(1,000)", ""]
[f"{v:,.2f}" for v in u(-9999, 9999, 20)] + [f"{v:,.2f}".replace(",", "x").replace(".", ",").replace("x", ".") for v in u(-99999, 99999, 20)]
=== Comma, Semicolon, Something Else | hard | Forward Deployed, String, Parsing | read_table(text: str) -> list
"We'll send you a CSV." The letters stand for values separated by commas, and the file has semicolons.

Return the rows, each as a list of texts:

1. The separator is `,`, `;`, `|` or a tab: the one that is most frequent in the first line, outside of quotes. If several are, take the first in this list.
2. A cell that begins with `"` goes up to the next single `"`, and can contain separators and line breaks. In it, `""` stands for one `"`.
3. Lines end with `\n` or `\r\n`, and the last one may end without. Empty lines are left out. There is none inside of quotes.
4. If the text begins with the character `\ufeff`, ignore it.

Every quote is closed, and a separator or the end of the line comes after it. Write it without the module `csv`.
--- notes
Splitting at line breaks and commas works for the sample file, and breaks with the first address that somebody typed in two lines. So read it character by character, and remember whether you are inside of quotes.

`\ufeff` is the *byte order mark*, which Excel writes at the beginning. Nobody sees it, and then the column `id` doesn't exist, because its name is `\ufeffid`.

Outside of an interview, use the library. Then the work is to find out what the file really is, including its encoding: `Ã¼` instead of `ü` means UTF-8, read as Latin-1.
--- numpy
def read_table(text):
    text = text.removeprefix("\ufeff").replace("\r\n", "\n")
    counts, quoted = collections.Counter(), False
    for c in text:
        if c == '"': quoted = not quoted
        elif c == "\n" and not quoted: break
        elif not quoted: counts[c] += 1
    separator = max(",;|\t", key=lambda c: counts[c])
    rows, row, cell, quoted, at = [], [], "", False, 0
    while at < len(text):
        c = text[at]
        if quoted:
            if c != '"': cell += c
            elif text[at + 1:at + 2] == '"':
                cell += c
                at += 1
            else: quoted = False
        elif c == '"' and not cell: quoted = True
        elif c == separator:
            row.append(cell)
            cell = ""
        elif c == "\n":
            if row or cell: rows.append(row + [cell])
            row, cell = [], ""
        else: cell += c
        at += 1
    return rows + [row + [cell]] if row or cell else rows
--- check
def read_table(text):
    import csv, io
    text = text.lstrip("\ufeff").replace("\r\n", "\n")
    first = re.sub(r'"(?:[^"]|"")*"', "", text).split("\n")[0]
    separator = sorted(",;|\t", key=lambda c: -first.count(c))[0]
    return [row for row in csv.reader(io.StringIO(text, newline=""), delimiter=separator) if row]
--- expect
[["id", "name"], ["1", "Ann; Bob"]]
[["a", "b"], ["say \"hi\"", "x\ny"]]
--- tests
"id;name\n1;\"Ann; Bob\"\n"
"a,b\r\n\"say \"\"hi\"\"\",\"x\ny\""
"\ufeffid\tcity, country\n\n1\tPune, IN\n"
"one\ntwo\n"
"\"a;b\",c,\n,,\n\"\",x,\"\"\"\"\n"
"\n".join("|".join(f'"{a}|{c}"' if c % 3 == 0 else f"{a},{c}" for a, c in zip(i(0, 99, 5), i(0, 9, 5))) for _ in range(12))
=== The Table Starts Somewhere | easy | Forward Deployed, Matrix, Data Quality | find_table(rows: list, wanted: list) -> list
Somebody has made this report by hand. Above the table are a title, a date and an empty row, and below are a total and a comment.

`rows` has the texts of all cells. The **header** is the row that has the most of the names in `wanted`, and the first one if there are several. Names are compared without spaces around them and without regard to capital letters. At least one row has one of them.

The table goes from the row after the header to the row before the first one in which all cells are empty or only have spaces, or to the end.

Return its rows with the cells in the order of `wanted`, and without spaces around them. If a column is missing, or a row is too short for it, the cell is `None`. If a name is there twice, the first counts.
--- notes
Skipping "the first 4 rows" works until next month, when somebody adds a line about the new logo. Looking for the names keeps working, and also if the columns change places.

If less than half of the names are found, a real import should stop and say which ones are missing. An empty result without a message is the worst answer.
--- numpy
def find_table(rows, wanted):
    clean = [[cell.strip() for cell in row] for row in rows]
    names = [name.strip().lower() for name in wanted]
    headers = [[cell.lower() for cell in row] for row in clean]
    start = max(range(len(rows)), key=lambda i: len(set(names) & set(headers[i])))
    places = [headers[start].index(name) if name in headers[start] else math.inf for name in names]
    table = itertools.takewhile(any, clean[start + 1:])
    return [[row[place] if place < len(row) else None for place in places] for row in table]
--- check
def find_table(rows, wanted):
    score = lambda row: sum(any(cell.strip().lower() == name.strip().lower() for cell in row) for name in wanted)
    best, result = max(map(score, rows)), None
    for row in rows:
        if result is None:
            if score(row) == best: result, header = [], row
            continue
        if not "".join(row).strip(): break
        line = []
        for name in wanted:
            fits = [cell.strip() for title, cell in zip(header, row) if title.strip().lower() == name.strip().lower()]
            exists = [j for j, title in enumerate(header) if title.strip().lower() == name.strip().lower()]
            line.append(fits[0] if exists and exists[0] < len(row) else None)
        result.append(line)
    return result
--- expect
[["7", "Ann"], ["8", "Bob"]]
[["1", null]]
--- tests
[["Report March"], [""], ["Name", " ID "], ["Ann", "7"], ["Bob ", "8"], ["", " "], ["Total", "2"]], ["id", "name"]
[["id"], ["1"]], ["ID", "City"]
[["a", "b"], ["x", "a", "b", "c"], ["1", "2", "3", "4"], ["5", "6"]], ["c", "b", "a"]
[["id", "x"]], ["id"]
[["Sales", "id"], ["", ""], ["City", "Sum", "Id", "sum"]] + [[a, str(v), str(j), "no"][:int(k)] for j, (a, v, k) in enumerate(zip(pick(["Pune", " Delhi", "Agra "], 12), i(0, 90, 12), i(1, 5, 12)))], ["id", "sum", "city", "tax"]
=== Their Columns, Our Fields | easy | Forward Deployed, Hash Table, Data Quality | map_columns(headers: list, fields: list) -> list
Every customer calls the same thing by another name. Each of `fields` is `[our name, other names]`, such as `["phone", ["tel", "mobile no"]]`. Find the column for each field.

Names are the same if their letters and digits are, without regard to capital letters: `"Mobile No."` is `"mobile no"`. Everything except `a` to `z` and `0` to `9` doesn't count.

For each field, in this order, take the first column that is still free and has our name. If there is none, try the other names one after the other. Return `[columns, left]`: the header for each field, or `None`, and the headers that nobody needed, in their order.
--- notes
`left` is the useful part. Show it to the customer: "We don't use the columns *Region 2* and *old_id*. Is that right?" In this conversation, you learn more about the data than from any documentation.

Save the result for each customer after somebody has looked at it, instead of guessing again with every file. A model can suggest pairs for the rest, and a person confirms them.
--- numpy
def map_columns(headers, fields):
    plain = lambda name: re.sub(r"[^a-z0-9]", "", name.lower())
    free, columns = list(range(len(headers))), []
    for ours, others in fields:
        found = next((i for name in [ours, *others] for i in free if plain(headers[i]) == plain(name)), None)
        columns.append(None if found is None else headers[found])
        if found is not None: free.remove(found)
    return [columns, [headers[i] for i in free]]
--- check
def map_columns(headers, fields):
    keep = set("abcdefghijklmnopqrstuvwxyz0123456789")
    plain = ["".join(c for c in header.lower() if c in keep) for header in headers]
    columns = []
    for field in fields:
        columns.append(None)
        for name in [field[0]] + field[1]:
            key = "".join(c for c in name.lower() if c in keep)
            if key in plain:
                columns[-1] = headers[plain.index(key)]
                plain[plain.index(key)] = None
                break
    return [columns, [header for header, name in zip(headers, plain) if name is not None]]
--- expect
[["Mobile No.", "E-Mail"], ["Region 2"]]
[["id", null], []]
--- tests
["E-Mail", "Region 2", "Mobile No."], [["phone", ["tel", "mobile no"]], ["email", []]]
["id"], [["id", []], ["number", ["ID"]]]
["Name", "name", "NAME_"], [["full name", ["name"]], ["name", []]]
["Cust ID", "TEL.", "tel", "Ort"], [["city", ["town", "ort"]], ["phone", ["phone number", "tel"]], ["id", ["customer", "cust-id"]], ["fax", ["tel"]], ["vat", []]]
pick(["Tel", "tel.", "Name", "E Mail", "x1", "X-1", "City"], 15), [["phone", ["tel"]], ["name", []], ["mail", ["email", "e-mail"]], ["x1", []], ["second", ["x1", "tel"]], ["zip", []]]
=== Two Systems, Two Totals | easy | Forward Deployed, Hash Table, Data Quality | compare_systems(old: list, new: list) -> list
The move to the new system is done, and the accountant says that the totals differ by 40 euros. Find out where.

Both lists have invoices as `[id, cents]`. Return `[id, problem]` for each id that has one, sorted by id. The first that fits counts:

1. `"missing"`, if it is only in the old system
2. `"extra"`, if it is only in the new one
3. `"twice"`, if the new one has it more often than the old one
4. `"amount"`, if the amounts aren't the same, compared as sorted lists
--- notes
Comparing only the totals isn't enough: a missing invoice and a doubled one can cancel each other out. Comparing only the number of rows isn't either.

Run this after each test of the move, not only at the end, and agree with the customer beforehand what has to be zero. "All ids are there once, with the same cents" is a sentence that somebody can sign. Compare cents as whole numbers, never as floating point numbers.
--- numpy
def compare_systems(old, new):
    before, after = collections.defaultdict(list), collections.defaultdict(list)
    for id, cents in old: before[id].append(cents)
    for id, cents in new: after[id].append(cents)
    problems = []
    for id in sorted(before.keys() | after.keys()):
        a, b = sorted(before.get(id, [])), sorted(after.get(id, []))
        problem = "missing" if not b else "extra" if not a else "twice" if len(b) > len(a) else "amount" if a != b else None
        if problem: problems.append([id, problem])
    return problems
--- check
def compare_systems(old, new):
    result = {}
    ids = {row[0] for row in old + new}
    for id in ids:
        a, b = collections.Counter(c for i, c in old if i == id), collections.Counter(c for i, c in new if i == id)
        if a == b: continue
        if sum(b.values()) == 0: result[id] = "missing"
        elif sum(a.values()) == 0: result[id] = "extra"
        elif sum(b.values()) > sum(a.values()): result[id] = "twice"
        else: result[id] = "amount"
    return [[id, result[id]] for id in sorted(result)]
--- expect
[["A2", "missing"], ["A3", "twice"]]
[["B1", "amount"], ["B9", "extra"]]
--- tests
[["A1", 100], ["A2", 50], ["A3", 50]], [["A3", 50], ["A1", 100], ["A3", 50]]
[["B1", 100]], [["B1", 101], ["B9", 1]]
[["C1", 5], ["C1", 7]], [["C1", 7], ["C1", 5]]
[["C1", 5], ["C1", 7]], [["C1", 5]]
[["I" + str(v), c] for v, c in zip(i(100, 140, 50), i(1, 4, 50))], [["I" + str(v), c] for v, c in zip(i(100, 140, 50), i(1, 4, 50))]
=== Refuse the Row, Not the File | medium | Forward Deployed, Validation, Data Quality | check_rows(rows: list, rules: list, limit: float) -> list
One wrong row among 50,000, and the import fails with "invalid input". Do better: take what is good, and say exactly what is wrong with the rest.

Each rule is `[field, kind, is_required]`. In each row, which is a dictionary of texts, check the fields in the order of the rules:

- It is missing if the row doesn't have it, or if it is empty or only has spaces. This is the reason `"missing"` if it is required, and fine otherwise.
- Otherwise, without the spaces around it, it has to fit the kind, or the reason is `"no <kind>"`:
  - `"number"`: digits with an optional `-` before them
  - `"date"`: such as `2026-02-28`, and a day that exists. Years are from 1900 to 2100
  - `"text"`: always fits

Return `[good, problems]`: the numbers of the good rows, where the first row is 1, and `[row, field, reason]` for each problem. If a share of more than `limit` of all rows is bad, something is wrong with the whole file: then `good` is empty.
--- notes
People can repair "row 4,812, field *birthday*: no date". With "invalid input", they write you a mail. Return all problems of a row at once, or they upload the file five times.

`limit` protects from the opposite mistake. If 60% of the rows are bad, somebody has sent another file, or the columns are in another order, and importing the other 40% does more harm than good.
--- numpy
def check_rows(rows, rules, limit):
    def is_date(text):
        from datetime import date
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text): return False
        try: return 1900 <= date(*map(int, text.split("-"))).year <= 2100
        except ValueError: return False
    fits = {"number": lambda text: re.fullmatch(r"-?[0-9]+", text), "date": is_date, "text": lambda text: True}
    good, problems = [], []
    for number, row in enumerate(rows, 1):
        before = len(problems)
        for field, kind, is_required in rules:
            text = row.get(field, "").strip()
            if not text:
                if is_required: problems.append([number, field, "missing"])
            elif not fits[kind](text): problems.append([number, field, f"no {kind}"])
        if len(problems) == before: good.append(number)
    return [good if len(rows) - len(good) <= limit * len(rows) else [], problems]
--- check
def check_rows(rows, rules, limit):
    def problem(text, kind, is_required):
        if text == "": return "missing" if is_required else None
        if kind == "number": ok = (text[1:] if text[0] == "-" else text).isdigit()
        elif kind == "date":
            ok = len(text) == 10 and text[4] == text[7] == "-" and (text[:4] + text[5:7] + text[8:]).isdigit()
            if ok:
                y, m, d = int(text[:4]), int(text[5:7]), int(text[8:])
                leap = y % 4 == 0 and (y % 100 != 0 or y % 400 == 0)
                ok = 1900 <= y <= 2100 and 1 <= m <= 12 and 1 <= d <= [31, 29 if leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]
        else: ok = True
        return None if ok else "no " + kind
    found = [[j + 1, f, why] for j, row in enumerate(rows) for f, k, r in rules if (why := problem((row.get(f) or "").strip(), k, r))]
    bad = {entry[0] for entry in found}
    return [[j for j in range(1, len(rows) + 1) if j not in bad] if len(bad) <= limit * len(rows) else [], found]
--- expect
[[1], [[2, "age", "no number"], [2, "born", "no date"]]]
[[], [[1, "id", "missing"]]]
--- tests
[{"age": " 30", "born": "1996-02-29"}, {"age": "old", "born": "1997-02-29"}], [["age", "number", True], ["born", "date", False]], 0.5
[{"id": " "}, {"id": "2"}], [["id", "number", True]], 0.1
[{}, {"note": "x", "more": "y"}], [["note", "text", False]], 0.0
[{"n": "-5", "d": "2026-13-01"}, {"n": "--5", "d": "2026-1-01"}, {"n": "5.0", "d": "1899-12-31"}, {"n": "-", "d": "2100-12-31"}, {"n": "0"}], [["d", "date", True], ["n", "number", True]], 0.8
[{"id": a, "day": d} for a, d in zip(pick(["1", "22", "x", " ", "7"], 40), pick(["2026-01-31", "2026-04-31", "2024-02-29", "", "2026-06-30"], 40))], [["id", "number", True], ["day", "date", False]], 0.75
=== Changed on Both Sides | medium | Forward Deployed, Hash Table, Integration | merge_record(last: dict, ours: dict, theirs: dict) -> list
A contact lives in two systems, and both can change it. `last` is how it looked when they were the same. Now compare `ours` and `theirs` with it, field by field. A field can also be missing, which counts like a value of its own.

- If only one side has changed a field, take that side.
- If both have made the same change, take it.
- If both have changed it to something different, it is a conflict: keep ours, and report it.

Return `[record, conflicts]`: the fields that exist after this as `[field, value]`, and the names of the conflicts, both sorted by name.
--- notes
This is a *three-way merge*, as in Git. Without `last`, you only see that the two differ, but not who has changed something. "The newest record wins" then throws away a new phone number because somebody else corrected a letter in the name.

Keeping ours in a conflict is only one choice. Often, one system is the master for a field: the billing system for the address, the support for the phone. Ask who maintains it in real life.
--- numpy
def merge_record(last, ours, theirs):
    nothing, record, conflicts = object(), [], []
    for field in sorted(last.keys() | ours.keys() | theirs.keys()):
        before, a, b = (side.get(field, nothing) for side in (last, ours, theirs))
        if a != before and b != before and a != b: conflicts.append(field)
        value = b if a == before else a
        if value is not nothing: record.append([field, value])
    return [record, conflicts]
--- check
def merge_record(last, ours, theirs):
    changes = lambda side: {k: side.get(k, "<gone>") for k in {*last, *side} if (k in last) != (k in side) or last.get(k) != side.get(k)}
    a, b = changes(ours), changes(theirs)
    merged = {**last, **b, **a}
    return [[[k, v] for k, v in sorted(merged.items()) if v != "<gone>"], sorted(k for k in a if k in b and a[k] != b[k])]
--- expect
[[["name", "Ann B."], ["phone", "2"]], []]
[[["city", "Pune"]], ["city"]]
--- tests
{"name": "Ann", "phone": "1"}, {"name": "Ann B.", "phone": "1"}, {"name": "Ann", "phone": "2"}
{"city": "Agra"}, {"city": "Pune"}, {"city": "Delhi"}
{"a": 1, "b": 2, "c": 3}, {"b": 2, "c": 4}, {"a": 1, "b": 2}
{"x": None}, {}, {"x": 0, "y": None}
{k: v for k, v in zip("abcdefghijkl", i(0, 2, 12))}, {k: v for k, v in zip("abcdefghijkl", i(0, 3, 12)) if v < 2}, {k: v for k, v in zip("abcdefghijklmn", i(0, 3, 14)) if v}
=== Nobody Deletes Ten Thousand People | medium | Forward Deployed, Hash Table, Integration | plan_sync(here: dict, there: dict, limit: float) -> list
Every night, the customer sends a full list of their employees. Accounts of those who aren't on it any more are deleted. One night, the list is empty.

`here` has our accounts and `there` the customer's list, both with an id and the record. Return `[create, update, delete]`, with the ids sorted:

- create what is only there
- update what is in both, with a different record
- delete what is only here, but if that is more than a share `limit` of our accounts, `delete` is `None`, and somebody has to look at it
--- notes
An empty file, half a file, or a file from the test system: each of them will come one day. Adding and changing do little harm, but deleting does. So this is a *safety limit*, and the job should send a message when it is reached, not fail silently.

Even below the limit, block accounts first and delete them weeks later. And make a list of changes before doing them: it can be shown to the customer, tested, and repeated without harm.
--- numpy
def plan_sync(here, there, limit):
    create = sorted(there.keys() - here.keys())
    update = sorted(id for id in here.keys() & there.keys() if here[id] != there[id])
    delete = sorted(here.keys() - there.keys())
    return [create, update, delete if len(delete) <= limit * len(here) else None]
--- check
def plan_sync(here, there, limit):
    plan = [[], [], []]
    for id in sorted({**here, **there}):
        if id not in here: plan[0].append(id)
        elif id not in there: plan[2].append(id)
        elif here[id] != there[id]: plan[1].append(id)
    if len(plan[2]) > limit * len(here): plan[2] = None
    return plan
--- expect
[["c"], ["b"], ["a"]]
[[], [], null]
--- tests
{"a": {"name": "Ann"}, "b": {"name": "Bob"}}, {"b": {"name": "Rob"}, "c": {"name": "Cleo"}}, 0.5
{"a": {}, "b": {}}, {}, 0.1
{}, {"x": {"n": 1}}, 0.0
{"a": {"n": 1, "m": 2}}, {"a": {"m": 2, "n": 1}}, 0.0
{"u" + str(v): {"team": v % 3} for v in perm(40)[:30]}, {"u" + str(v): {"team": v % 4} for v in perm(40)[:30]}, 0.3
=== The Second Message Came First | medium | Forward Deployed, Hash Table, Webhooks | apply_events(events: list) -> list
Another company tells us by webhooks when one of its orders changes. They may arrive twice, and in the wrong order.

Each event is `[event id, order, version, state]`. The version of an order grows with each change, and `state` is `None` if the order was deleted. Go through them in the order in which they arrive:

- Ignore an event whose id was there before.
- Ignore it if we already know this version of the order, or a newer one.
- Otherwise, take its version and state.

Return `[orders, ignored]`: `[order, state]` for all orders that aren't deleted in the end, sorted by order, and the number of events that were ignored.
--- notes
A deleted order has to stay in memory with its version. Otherwise, an older event that arrives late brings it back from the dead. Such an entry is called a *tombstone*.

If the other company only sends times and no versions, take these, but two changes in the same second can't be told apart. Another good way: use the event only as a hint, and ask their API for the order as it is now.

Answer with 200 for what you ignore as well. Otherwise, they will send it again and again.
--- numpy
def apply_events(events):
    seen, orders, ignored = set(), {}, 0
    for id, order, version, state in events:
        if id in seen or version <= orders.get(order, (-math.inf,))[0]:
            ignored += 1
        else:
            orders[order] = (version, state)
        seen.add(id)
    return [[[order, state] for order, (_, state) in sorted(orders.items()) if state is not None], ignored]
--- check
def apply_events(events):
    used, newest = 0, {}
    for j, (id, order, version, state) in enumerate(events):
        earlier = events[:j]
        if any(e[0] == id for e in earlier): continue
        if any(e[1] == order and e[2] >= version for k, e in enumerate(earlier) if all(x[0] != e[0] for x in earlier[:k])): continue
        used += 1
        newest[order] = state
    return [sorted([order, state] for order, state in newest.items() if state is not None), len(events) - used]
--- expect
[[["A", "paid"]], 1]
[[], 1]
--- tests
[["e2", "A", 2, "paid"], ["e1", "A", 1, "new"]]
[["e9", "A", 3, None], ["e7", "A", 2, "sent"]]
[["e1", "A", 1, "new"], ["e1", "A", 5, "paid"], ["e2", "B", 1, "new"]]
[["e" + str(v % 25), "O" + str(v % 4), v % 7, ["new", "paid", "sent", None][v % 4 - v % 3]] for v in i(0, 100, 40)]
[["e" + str(j), "O" + str(v), w, None if w % 5 == 0 else "s" + str(w)] for j, (v, w) in enumerate(zip(i(0, 9, 60), i(0, 12, 60)))]
=== A Hundred Calls a Minute | medium | Forward Deployed, Simulation, Rate Limiting | import_time(rows: int, per_call: int, seconds: int, at_once: int, limit: int, window: int) -> int
"Our API is fast", says the customer, and the import of their 2 million rows takes three days. Work out beforehand how long it takes.

- A call gets up to `per_call` rows and takes `seconds`.
- At most `at_once` calls run at the same time. A new one can start at the moment another ends.
- Among any calls, number `i + limit` can start `window` seconds after number `i` has started, at the earliest.
- Every call starts as early as possible, and the first one at 0.

Return the second at which the last call ends, or 0 without rows.
--- notes
For each call, three things count: when a place is free, when the limit allows it, and that it doesn't start before the one before.

Without a simulation: the limit allows `limit / window` calls per second, and the places `at_once / seconds`. The smaller one decides, and it tells you what to ask for. If it's the limit, more threads don't help at all, and larger pages do.

Say this number in the first week. Often there is another way, such as a nightly export as one file.
--- numpy
def import_time(rows, per_call, seconds, at_once, limit, window):
    starts = []
    for call in range(-(-rows // per_call)):
        start = starts[-1] if starts else 0
        if call >= at_once: start = max(start, starts[call - at_once] + seconds)
        if call >= limit: start = max(start, starts[call - limit] + window)
        starts.append(start)
    return starts[-1] + seconds if starts else 0
--- check
def import_time(rows, per_call, seconds, at_once, limit, window):
    left, running, recent, now = math.ceil(rows / per_call), [], [], 0
    while left or running:
        running = [end for end in running if end > now]
        recent = [start for start in recent if start + window > now]
        while left and len(running) < at_once and len(recent) < limit:
            running.append(now + seconds)
            recent.append(now)
            left -= 1
        if not left and not running: return now
        now += 1
    return 0
--- expect
120
9
--- tests
3, 1, 60, 2, 100, 60
250, 100, 3, 1, 10, 1
0, 50, 3, 1, 10, 1
1000, 10, 2, 8, 30, 60
5000, 25, 7, 3, 20, 30
999, 10, 1, 50, 7, 11
=== Where Did They Put the Email? | medium | Forward Deployed, Parsing, Integration | read_fields(record: dict, paths: list) -> list
The documentation says that the email is in `email`. In the real answers, it is sometimes in `contact.email`, and sometimes in `contacts[0].value`.

`paths` has a list of possible paths for each field that we need. A path has names with points between them, and after each name can be positions in square brackets, such as `a.b[0][1].c`. For each field, return the value of the first path that leads to something other than `None` and `""`, or `None`.

A path leads nowhere if a name isn't there, a position is too large, or there is something else than an object or a list where one is needed.
--- notes
`0` and `False` are values. A check such as `if value:` would throw them away, and then a customer with 0 open invoices has an unknown number of them.

Keep the paths in the settings of each customer, not in the code. And count how often no path fits: a jump from 1% to 40% tells you that they have changed their API, hours before they do.
--- numpy
def read_fields(record, paths):
    def follow(value, path):
        for name, position in re.findall(r"([^.\[\]]+)(?![^\[]*\])|\[(\d+)\]", path):
            if position:
                if not isinstance(value, list) or int(position) >= len(value): return None
                value = value[int(position)]
            else:
                if not isinstance(value, dict) or name not in value: return None
                value = value[name]
        return value
    return [next((value for path in options if (value := follow(record, path)) is not None and value != ""), None) for options in paths]
--- check
def read_fields(record, paths):
    def follow(path):
        value = record
        for part in path.replace("[", ".#").replace("]", "").split("."):
            try:
                if part[0] == "#": value = value[int(part[1:])] if type(value) is list else None
                else: value = value[part] if type(value) is dict else None
            except (KeyError, IndexError): return None
        return value
    result = []
    for options in paths:
        values = [follow(path) for path in options]
        values = [value for value in values if value is not None and value != ""]
        result.append(values[0] if values else None)
    return result
--- expect
["a@x", 0]
[null, "b"]
--- tests
{"email": "", "contacts": [{"value": "a@x"}], "open": 0}, [["email", "contact.email", "contacts[0].value"], ["open"]]
{"a": "text", "b": [["a", "b"]]}, [["a.b", "a[0]"], ["b[1]", "b[0][1]"]]
{"x": {"y": None, "z": False}}, [["x.y", "x.z"], ["x.y"], []]
{"data": {"items": [{"tags": ["p", "q"]}, {"tags": []}], "0": "zero"}}, [["data.items[1].tags[0]", "data.items[0].tags[1]"], ["data.0"], ["data.items[2]"], ["data.items[0]"], ["data.items.tags"]]
{"a": {"b": [{"c": v} for v in ["", None, 3, "x"]]}}, [[f"a.b[{int(p)}].c" for p in i(0, 6, 3)] for _ in range(8)]
=== Groups Inside of Groups | medium | Forward Deployed, Graph, Security | find_roles(groups: dict, roles: dict, users: list) -> list
Everybody at the customer logs in with the company's account, and their groups decide what they may do in our product.

`groups[name]` has the members of a group: users, or the names of other groups, whose members then belong to it as well. Groups can also contain each other in a circle. `roles` says for some groups which role they give: `"admin"`, `"editor"` or `"viewer"`.

Return for each of `users` the strongest role among all their groups, or `None` if they have none. No user has the name of a group.
--- notes
Go from the user upwards: which groups contain them, and which contain these? Remember what was visited, or a circle never ends. Circles do happen, as large directories are older than anybody who maintains them.

Somebody without a role gets `None`, not `"viewer"`. In security, the safe answer is *no*, and whoever needs access will say so.

And when are changes noticed? Somebody who was fired at noon shouldn't be logged in until tonight.
--- numpy
def find_roles(groups, roles, users):
    parents = collections.defaultdict(set)
    for group, members in groups.items():
        for member in members: parents[member].add(group)
    result = []
    for user in users:
        seen, waiting = set(), [user]
        while waiting:
            for group in parents[waiting.pop()] - seen:
                seen.add(group)
                waiting.append(group)
        found = {roles.get(group) for group in seen}
        result.append(next((role for role in ("admin", "editor", "viewer") if role in found), None))
    return result
--- check
def find_roles(groups, roles, users):
    everybody = {group: set(members) for group, members in groups.items()}
    for _ in groups:
        for group in everybody:
            for member in list(everybody[group]): everybody[group] |= everybody.get(member, set())
    strength = ["viewer", "editor", "admin"]
    best = [max((strength.index(role) for group, role in roles.items() if user in everybody.get(group, ())), default=-1) for user in users]
    return [strength[level] if level >= 0 else None for level in best]
--- expect
["editor", null]
["admin"]
--- tests
{"staff": ["ann", "design"], "design": ["bob"], "guests": ["cleo"]}, {"staff": "editor"}, ["bob", "cleo"]
{"a": ["b", "ann"], "b": ["a"]}, {"b": "admin", "a": "viewer"}, ["ann"]
{}, {"ghost": "admin"}, ["ann"]
{"all": ["it", "hr"], "it": ["ops", "ann"], "ops": ["bob"], "hr": ["cleo", "ann"]}, {"all": "viewer", "ops": "admin", "hr": "editor"}, ["ann", "bob", "cleo", "dan"]
{"g" + str(j): ["u" + str(v) for v in i(0, 20, 2)] + ["g" + str(v) for v in i(0, 15, 1)] for j in range(15)}, {"g1": "admin", "g4": "editor", "g7": "viewer", "g9": "editor", "g12": "viewer"}, ["u" + str(j) for j in range(20)]
=== One Product, Forty Customers | medium | Forward Deployed, Recursion, Configuration | settings_for(layers: list) -> list
All customers get the same program. What differs is in settings: those of the product, those of the country, and those of the customer, each on top of the ones before.

Put the `layers` together, from the first to the last:

- If a key is an object in both, put these together in the same way.
- Otherwise, the later value replaces the earlier one, also if it is a list.
- `null` removes the key with everything in it. In an object that is new, such keys are left out, too.

Return all values as `[path, value]`, sorted by path. The path has the keys with points between them. Objects without any values don't appear.
--- notes
A customer's file then only has what is different, perhaps five lines. If each had a full copy, every new setting would have to be added forty times, and nobody would know which differences are on purpose.

Lists are replaced, not joined. Otherwise, a customer could never remove a login method that the product has. It's the same rule as in *JSON Merge Patch* (RFC 7396).

If a customer needs an `if customer == "acme"` in the code, think twice. Make it a setting that others could use, too.
--- numpy
def settings_for(layers):
    def merge(below, above):
        if not isinstance(above, dict): return above
        result = dict(below) if isinstance(below, dict) else {}
        for key, value in above.items():
            if value is None: result.pop(key, None)
            else: result[key] = merge(result.get(key), value)
        return result
    def flatten(value, path):
        if not isinstance(value, dict): return [[".".join(path), value]]
        return [item for key, inner in value.items() for item in flatten(inner, [*path, key])]
    return sorted(flatten(functools.reduce(merge, layers, {}), []), key=lambda item: item[0])
--- check
def settings_for(layers):
    values = {}
    def put(path, value):
        under = [key for key in values if key[:len(path)] == path]
        if isinstance(value, dict):
            for length in range(1, len(path) + 1): values.pop(path[:length], None)
            for key, inner in value.items(): put(path + (key,), inner)
        else:
            for key in under: del values[key]
            if value is not None: values[path] = value
    for layer in layers: put((), layer)
    return sorted([[".".join(path), value] for path, value in values.items()], key=lambda item: item[0])
--- expect
[["login.sso", true], ["name", "Acme"]]
[["a", [3]]]
--- tests
[{"name": "Shop", "login": {"password": True}}, {"name": "Acme", "login": {"sso": True, "password": None}}]
[{"a": [1, 2], "b": {"c": 1}}, {"a": [3], "b": None}]
[{"a": 1}, {"a": {"b": {"c": 2, "d": None}}}, {"a": {"b": {"e": 3}}}]
[{"a": {"b": 1}}, {"a": 5}, {}]
[{"x": {k: v for k, v in zip("abcdef", i(0, 9, 6))}, "y": {"p": 1}}, {"x": {k: None for k in "ace"}, "y": {"q": {"r": [1]}}}, {"x": {"a": 7}, "y": {"p": {"s": False}}}]
=== The First Thing That Went Wrong | medium | Forward Deployed, Hash Table, Debugging | find_causes(lines: list) -> list
4,000 errors in an hour, and the log of the customer has everything mixed up. The last message of a request says "500", and only the first one says why.

Each line is `"time level request message"`, such as `"12:00:07 WARN r7 pool is full, 40 of 40 used"`. The level is `INFO`, `WARN` or `ERROR`. The lines are in the order of time.

For each request with at least one `ERROR`, the cause is its first line with `WARN` or `ERROR`. Replace each number in its message, meaning each group of digits, by `#`, and count equal causes.

Return `[cause, requests]`, the most frequent first, and sorted by text if equally frequent.
--- notes
Sorting the errors by frequency shows "500 from the gateway" 4,000 times, which is true and useless. Grouping by request first turns this into "pool is full" 3,900 times.

It only works if all services write down the same id for a request, and pass it on. If the customer's don't, this is the first thing to ask for, before any dashboard.

Replacing numbers is a simple way to find messages of the same kind. Ids with letters, such as `a8f3`, need a better pattern.
--- numpy
def find_causes(lines):
    first, failed = {}, set()
    for line in lines:
        _, level, request, message = line.split(" ", 3)
        if level != "INFO": first.setdefault(request, re.sub(r"[0-9]+", "#", message))
        if level == "ERROR": failed.add(request)
    causes = collections.Counter(first[request] for request in failed)
    return sorted(([cause, count] for cause, count in causes.items()), key=lambda item: (-item[1], item[0]))
--- check
def find_causes(lines):
    parts = [line.split(" ", 3) for line in lines]
    causes = []
    for request in {part[2] for part in parts}:
        bad = [part for part in parts if part[2] == request and part[1] != "INFO"]
        if any(part[1] == "ERROR" for part in bad):
            text = "".join("#" if c.isdigit() else c for c in bad[0][3])
            while "##" in text: text = text.replace("##", "#")
            causes.append(text)
    return sorted([[cause, causes.count(cause)] for cause in set(causes)], key=lambda item: (-item[1], item[0]))
--- expect
[["pool is full, # of #", 2]]
[["a", 1], ["b", 1]]
--- tests
["1 WARN r1 pool is full, 40 of 40", "2 INFO r2 hello", "2 WARN r2 pool is full, 39 of 40", "3 ERROR r1 500", "4 ERROR r2 500", "5 WARN r3 slow"]
["1 ERROR x b", "1 ERROR y a", "2 ERROR x a"]
["1 INFO r1 fine"]
[f"{j} {l} r{r} {m}" for j, (l, r, m) in enumerate(zip(pick(["INFO", "INFO", "WARN", "ERROR"], 60), i(0, 20, 60), pick(["timeout after 30 s", "timeout after 5 s", "disk 91 percent", "no such user 77"], 60)))]
[f"{j} {l} r{r} {m}" for j, (l, r, m) in enumerate(zip(pick(["INFO", "WARN", "ERROR"], 90), i(0, 45, 90), pick(["retry 1", "retry 22", "500", "lock held by 7"], 90)))]
=== Whose Fault Is the Wait? | medium | Forward Deployed, Intervals, Debugging | time_by_service(spans: list, end: int) -> list
The customer says that we are slow, and we say that it's their database. A trace decides it.

A request goes from millisecond 0 to `end`. Each span is `[service, start, end]`, and says when a service was working on it. While a service calls another one, both are working.

Each millisecond belongs to the service whose span began last among those that are running. If several began at the same time, the one that is later in the list counts. If none is running, it belongs to `"?"`. What is outside of 0 to `end` doesn't count.

Return `[service, milliseconds]` for all with more than 0, the longest first, and sorted by name if equal.
--- notes
Adding up the lengths of all spans counts the waiting of the caller and the work of the called service twice, and can be more than the whole request. Giving each moment to the innermost span fixes this.

`"?"` is often the surprise: time in the network, in a queue, or in code that nobody measures. If it is the largest, measure more before you change anything.

With the numbers on the table, the talk isn't about blame any more: "Of 900 ms, 700 are this query. Shall we look at it together?"
--- numpy
def time_by_service(spans, end):
    points = sorted({0, end, *(min(max(time, 0), end) for _, start, stop in spans for time in (start, stop))})
    total = collections.Counter()
    for a, b in zip(points, points[1:]):
        running = [(start, i, service) for i, (service, start, stop) in enumerate(spans) if start <= a and stop >= b]
        total[max(running)[2] if running else "?"] += b - a
    return sorted(([service, time] for service, time in total.items()), key=lambda item: (-item[1], item[0]))
--- check
def time_by_service(spans, end):
    owner = ["?"] * end
    for service, start, stop in sorted(spans, key=lambda span: span[1]):
        for ms in range(max(start, 0), min(stop, end)): owner[ms] = service
    return sorted([[service, owner.count(service)] for service in set(owner)], key=lambda item: (-item[1], item[0]))
--- expect
[["db", 60], ["api", 30], ["?", 10]]
[["?", 5]]
--- tests
[["api", 0, 90], ["db", 20, 80]], 100
[], 5
[["a", -5, 10], ["b", 5, 50], ["a", 7, 8]], 20
[["x", 0, 4], ["y", 0, 2]], 4
[[name, s, s + d] for name, s, d in zip(pick(["web", "api", "db", "auth"], 15), i(0, 180, 15), i(1, 60, 15))], 200
[[name, s, s + d] for name, s, d in zip(pick(["a", "b", "c"], 30), i(-20, 900, 30), i(1, 80, 30))], 950
=== Only on Tuesday Nights | medium | Forward Deployed, Intervals, Greedy | next_start(windows: list, freezes: list, now: int, minutes: int) -> int
A bank lets us install new versions only at certain times, and never around the end of the month.

`windows` has the times `[start, end]` in which work is allowed, and `freezes` those in which nothing may be changed, all in minutes, in any order. Windows that overlap or touch count as one. So do freezes.

Return the earliest minute, not before `now`, at which work of this length can start, so that all of it is inside of a window and outside of each freeze. It may begin exactly when a freeze ends, and end exactly when one begins. Return `-1` if there is none.
--- notes
The best start is always `now`, the beginning of a window, or the end of a freeze. So try only these, from the earliest on.

In the plan, `minutes` has to include going back to the old version. If the window is two hours and the installation takes 100 minutes, there is no time left when it fails. Most banks ask for exactly this number.
--- numpy
def next_start(windows, freezes, now, minutes):
    joined = []
    for start, end in sorted(windows):
        if joined and start <= joined[-1][1]: joined[-1][1] = max(joined[-1][1], end)
        else: joined.append([start, end])
    for start, end in joined:
        time = max(start, now)
        for begin, stop in sorted(freezes):
            if begin < time + minutes and stop > time: time = stop
        if time + minutes <= end: return time
    return -1
--- check
def next_start(windows, freezes, now, minutes):
    last = max((end for _, end in windows), default=0)
    allowed = [any(a <= t < b for a, b in windows) and not any(a <= t < b for a, b in freezes) for t in range(last)]
    free = 0
    for t in range(now, last):
        free = free + 1 if allowed[t] else 0
        if free == minutes: return t + 1 - minutes
    return -1
--- expect
130
-1
--- tests
[[100, 200]], [[90, 130]], 0, 60
[[100, 150]], [], 120, 40
[[50, 80], [10, 50]], [[0, 20]], 0, 55
[[0, 100], [200, 300]], [[50, 90], [60, 240], [250, 255]], 30, 30
[[s, s + d] for s, d in zip(i(0, 900, 12), i(20, 90, 12))], [[s, s + d] for s, d in zip(i(0, 900, 10), i(5, 60, 10))], 150, 45
[[s, s + d] for s, d in zip(i(0, 900, 12), i(20, 90, 12))], [[s, s + d] for s, d in zip(i(0, 900, 10), i(5, 60, 10))], 0, 75
=== When Does It Pay Off? | easy | Forward Deployed, Math, Business | months_to_pay_off(once: float, monthly: float, cases: int, minutes: float, wage: float, used: list) -> int
"And what do we get for it?" is the first question of every boss. Have a number.

- The project costs `once` at the beginning, and `monthly` at the end of each month.
- There are `cases` a month, and with the product, each takes `minutes` less.
- An hour of work costs `wage`.
- Nobody uses it from the first day on: `used[0]` is the share of cases handled with it in the first month, `used[1]` in the second, and so on. After that, the last share stays.

Return the number of the first month at whose end the savings so far have paid for all costs so far, with a tolerance of `1e-6`. Return `-1` if this takes more than 60 months.
--- notes
The share of people who really use it is in no brochure, and decides everything. At 30%, a project that pays off in four months may never do so. That is why training and a good first week are part of the project, and not extra work.

Show the customer the calculation with *their* numbers, and the three assumptions that matter most. If they correct one of them, it has become their calculation, and this is what you want.

Saved minutes are only saved money if something else gets done in them. Be honest about this before somebody else is.
--- numpy
def months_to_pay_off(once, monthly, cases, minutes, wage, used):
    balance = -once
    for month in range(60):
        share = used[min(month, len(used) - 1)]
        balance += cases * share * minutes / 60 * wage - monthly
        if balance >= -1e-6: return month + 1
    return -1
--- check
def months_to_pay_off(once, monthly, cases, minutes, wage, used):
    shares = np.array((used + [used[-1]] * 60)[:60])
    savings = np.cumsum(shares) * cases * minutes * wage / 60
    costs = once + monthly * np.arange(1, 61)
    return next((int(m) + 1 for m in np.flatnonzero(savings >= costs - 1e-6)), -1)
--- expect
3
-1
--- tests
2000.0, 0.0, 100, 30.0, 20.0, [0.5, 0.5, 1.0]
100.0, 500.0, 100, 6.0, 30.0, [1.0]
0.0, 10.0, 0, 5.0, 30.0, [0.0]
50000.0, 2000.0, 12000, 4.0, 35.0, [0.05, 0.1, 0.2, 0.3]
50000.0, 2000.0, 12000, 4.0, 35.0, [0.05, 0.08]
900.0, 100.0, 60, 10.0, 25.0, [0.0, 0.0, 0.6, 1.0]
=== What Fits Into the Pilot? | medium | Forward Deployed, Bit Manipulation, Business | choose_pilot(features: list, days: int) -> list
The customer has a list of wishes, and you have four weeks. Each feature is `[name, value, days, needs]`, where `needs` has the names of others that have to be built as well.

Return the sorted names of the features with the largest total value that can be built in `days`. If several choices have the same value, take the one with the fewest days, then the one with the fewest features, and then the one whose sorted list of names comes first in the alphabet. There are at most 12 features.
--- notes
With 12 features, there are 4,096 choices, and trying them all is fine. With 100, this is a knapsack with conditions, and hard.

In real life, the list is the easy part. The values come from asking "what would change for you on the day after?", and the days from you, doubled. And what isn't in the pilot has to be written down and agreed on, or everybody remembers something else.

A pilot should also contain the riskiest part. Four weeks of harmless features prove nothing.
--- numpy
def choose_pilot(features, days):
    options = []
    for mask in range(1 << len(features)):
        chosen = [feature for i, feature in enumerate(features) if mask >> i & 1]
        names = sorted(feature[0] for feature in chosen)
        effort = sum(feature[2] for feature in chosen)
        if effort <= days and all(need in names for feature in chosen for need in feature[3]):
            options.append((-sum(feature[1] for feature in chosen), effort, len(names), names))
    return min(options)[3]
--- check
def choose_pilot(features, days):
    table = {feature[0]: feature for feature in features}
    best = [(0, 0, 0, [])]
    def go(left, names, value, effort):
        if effort > days: return
        if not left:
            if all(need in names for name in names for need in table[name][3]): best[0] = min(best[0], (-value, effort, len(names), sorted(names)))
            return
        name, worth, cost, _ = table[left[0]]
        go(left[1:], names, value, effort)
        go(left[1:], names + [name], value + worth, effort + cost)
    go(sorted(table), [], 0, 0)
    return best[0][3]
--- expect
["import", "search"]
["b"]
--- tests
[["search", 8, 10, ["import"]], ["import", 1, 5, []], ["chat", 7, 12, []]], 20
[["a", 5, 4, []], ["b", 5, 3, []]], 4
[["a", 9, 30, []]], 10
[["a", 4, 2, ["b"]], ["b", 0, 2, ["c"]], ["c", 0, 2, ["a"]], ["d", 3, 2, []]], 6
[["f" + str(j), v, d, ["f" + str(w)] if w < j else []] for j, (v, d, w) in enumerate(zip(i(1, 9, 11), i(1, 8, 11), i(0, 14, 11)))], 17
[[chr(97 + j), v, d, []] for j, (v, d) in enumerate(zip(i(1, 4, 9), i(1, 3, 9)))], 6
=== The Last Day Is Missing | easy | Forward Deployed, Debugging, Dates | revenue(sales: list, first: str, last: str) -> int
You have inherited this function from somebody who has left. It adds up the sales of a period. The accountant says: "For March, it's always a bit less than what I have. For a period of a single day, it's 0."

Each sale is `[time, cents]`, such as `["2026-03-31T14:05:00", 1999]`. `first` and `last` are days, such as `"2026-03-31"`, and both belong to the period. Find the mistake and repair it.
--- notes
`"2026-03-31T14:05:00" <= "2026-03-31"` is false, because the longer text comes later in the alphabet. So everything after midnight on the last day is missing. SQL has the same trap: `BETWEEN '2026-03-01' AND '2026-03-31'` on a column with times ends at midnight.

Comparing only the day fixes it. In SQL, `time >= '2026-03-01' AND time < '2026-04-01'` is better, as it can use an index, and nobody has to know how many days a month has.

The hints were good: a small difference, always in the same direction, and the extreme case of one day. Ask for such cases first.
--- broken
def revenue(sales, first, last):
    total = 0
    for time, cents in sales:
        if first <= time <= last:
            total += cents
    return total
--- numpy
def revenue(sales, first, last):
    total = 0
    for time, cents in sales:
        if first <= time[:10] <= last:
            total += cents
    return total
--- check
def revenue(sales, first, last):
    from datetime import date, datetime
    return sum(cents for time, cents in sales if date.fromisoformat(first) <= datetime.fromisoformat(time).date() <= date.fromisoformat(last))
--- expect
300
50
--- tests
[["2026-03-01T00:00:00", 100], ["2026-03-15T10:00:00", 200], ["2026-04-01T00:00:00", 7]], "2026-03-01", "2026-03-31"
[["2026-03-31T14:05:00", 50]], "2026-03-31", "2026-03-31"
[["2026-02-28T23:59:59", 5], ["2026-03-01T00:00:00", 6]], "2026-02-01", "2026-02-28"
[], "2026-01-01", "2026-12-31"
[[f"2026-03-{d:02}T{h:02}:30:00", c] for d, h, c in zip(i(1, 32, 40), i(0, 24, 40), i(1, 900, 40))], "2026-03-05", "2026-03-20"
=== The Second Customer Sees the First | medium | Forward Deployed, Debugging, Python | import_files(files: list) -> list
An import for several customers. With one customer, everything is right, and that's how it was tested. Since the second one came, they have been getting rows that aren't theirs.

Each file is a list of rows `[id, name]`. For each file, the function should return its rows as texts such as `"7: Ann"`. Rows without a name are left out. Find the mistake and repair it.
--- notes
`result=[]` is made *once*, when Python reads the function, and not again with each call. All calls without this argument share the same list, which grows and grows.

Use `None`, and make the list inside. Linters know this mistake: in Ruff, it is the rule `B006`. Switching such a rule on for all of the code finds its brothers, too.

It only shows with the second call in the same process. Tests with a single customer, or with a fresh process for each, never see it.
--- broken
def read_rows(rows, result=[]):
    for id, name in rows:
        if name:
            result.append(f"{id}: {name}")
    return result

def import_files(files):
    return [list(read_rows(rows)) for rows in files]
--- numpy
def read_rows(rows, result=None):
    if result is None: result = []
    for id, name in rows:
        if name:
            result.append(f"{id}: {name}")
    return result

def import_files(files):
    return [list(read_rows(rows)) for rows in files]
--- check
def import_files(files):
    return [[str(row[0]) + ": " + row[1] for row in rows if row[1] != ""] for rows in files]
--- expect
[["7: Ann"]]
[["1: Ann"], ["1: Bob"]]
--- tests
[[[7, "Ann"], [8, ""]]]
[[[1, "Ann"]], [[1, "Bob"]]]
[[], [], []]
[[], [[3, "Cleo"]], []]
[[[int(v), a] for v, a in zip(i(0, 99, 6), pick(["Ann", "Bob", "", "Dan"], 6))] for _ in range(5)]
=== Some of Them Won't Go Away | easy | Forward Deployed, Debugging, Python | keep_active(users: list, today: int) -> list
A job removes users who haven't logged in for 90 days. "It works", says the customer, "but we have to run it three or four times."

Each user is `[name, day of the last login]`. The function should return the names of all users whose last login was at most 90 days before `today`, in the same order. Find the mistake and repair it.
--- notes
When `remove` takes an entry out, everything after it moves one place forward, while the loop goes on to the next place. So the one right behind a removed user is never looked at. It only shows if two inactive users are neighbors, which is why each run finds some more.

Don't change a list while you go through it. Make a new one, which is shorter as well. `remove` has a second problem: it removes the first entry that is *equal*, and has to look for it from the beginning each time.

"We have to run it several times" is a description worth gold. Write down the words of the customer before you translate them.
--- broken
def keep_active(users, today):
    for user in users:
        if today - user[1] > 90:
            users.remove(user)
    return [name for name, _ in users]
--- numpy
def keep_active(users, today):
    return [name for name, last in users if today - last <= 90]
--- check
def keep_active(users, today):
    result = []
    for user in users:
        if not user[1] < today - 90: result.append(user[0])
    return result
--- expect
["ann", "cleo"]
["dan"]
--- tests
[["ann", 100], ["bob", 5], ["cleo", 10]], 100
[["ann", 1], ["bob", 2], ["cleo", 3], ["dan", 300]], 300
[], 50
[["a", 0], ["b", 0]], 91
[["u" + str(j), v] for j, v in enumerate(i(0, 365, 50))], 365
=== Version 10 Is Older Than 9 | easy | Forward Deployed, Debugging, String | needs_update(installed: dict, newest: str) -> list
This function lists the customers whose version is older than the newest one. It worked for two years. Since the release of 1.10.0, nobody has to update any more.

`installed` has the version of each customer, which has one to four numbers with points between them. Missing numbers at the end count as 0, so `1.2` and `1.2.0` are the same. Return the sorted names of those with an older version. Find the mistake and repair it.
--- notes
As texts, `"1.9.0"` is larger than `"1.10.0"`, because `9` comes after `1`. So compare lists of numbers. The same happens with files (`report10.pdf` before `report2.pdf`) and with ids that are saved as text.

Lists of different lengths need the zeros at the end: `[1, 2] < [1, 2, 0]` is true in Python.

Real versions also have endings such as `1.10.0-rc.1`. For these, use a library such as `packaging`.
--- broken
def needs_update(installed, newest):
    return sorted(name for name, version in installed.items() if version < newest)
--- numpy
def needs_update(installed, newest):
    numbers = lambda version: ([int(part) for part in version.split(".")] + [0] * 3)[:4]
    return sorted(name for name, version in installed.items() if numbers(version) < numbers(newest))
--- check
def needs_update(installed, newest):
    def older(a, b):
        for x, y in itertools.zip_longest(a.split("."), b.split("."), fillvalue="0"):
            if int(x) != int(y): return int(x) < int(y)
        return False
    return sorted(name for name in installed if older(installed[name], newest))
--- expect
["acme"]
["acme", "bank"]
--- tests
{"acme": "1.8.2", "bank": "1.9.0"}, "1.9.0"
{"acme": "1.9.0", "bank": "1.2", "shop": "1.10.0"}, "1.10.0"
{"a": "2.0", "b": "2", "c": "1.99.9.9"}, "2.0.0"
{}, "1.0"
{"c" + str(j): ".".join(map(str, v)) for j, v in enumerate(i(0, 13, 20, 3))}, "9.11.3"
=== A Cent Is Gone | medium | Forward Deployed, Debugging, Math | split_invoice(cents: int, shares: list) -> list
An invoice is split between departments. Each gets its part, rounded, and the parts don't add up to the invoice: sometimes a cent is missing, and sometimes there is one too many. The accounting system refuses these.

`shares` are whole numbers, such as `[1, 1, 1]` for three equal parts, and at least one is larger than 0. Repair the function like this: first, each part is rounded **down**. Then the cents that are left go one by one to those parts that have lost the most by it. If two have lost equally much, the one that comes first gets it.
--- notes
This is the *largest remainder method*, which some countries also use to turn votes into seats. The sum is always right, and no part is off by a full cent or more.

Use whole numbers, and compare the remainders `cents * share % total`. With floating point numbers, `0.1 + 0.2` isn't `0.3`, and two equal remainders may look different.

Another common way is to give the last part whatever is left. That also adds up, but the last department pays for the rounding of all the others.
--- broken
def split_invoice(cents, shares):
    total = sum(shares)
    return [round(cents * share / total) for share in shares]
--- numpy
def split_invoice(cents, shares):
    total = sum(shares)
    parts = [cents * share // total for share in shares]
    order = sorted(range(len(shares)), key=lambda i: -(cents * shares[i] % total))
    for i in order[:cents - sum(parts)]: parts[i] += 1
    return parts
--- check
def split_invoice(cents, shares):
    from fractions import Fraction
    exact = [Fraction(cents * share, sum(shares)) for share in shares]
    parts = [math.floor(value) for value in exact]
    while sum(parts) < cents:
        lost = [value - part for value, part in zip(exact, parts)]
        parts[lost.index(max(lost))] += 1
    return parts
--- expect
[50, 50]
[34, 33, 33]
--- tests
100, [1, 1]
100, [1, 1, 1]
101, [1, 1]
5, [1, 0, 1, 1, 1, 1, 1, 1]
99999, i(0, 40, 17)
123457, i(1, 9, 30)
=== A Discount of Zero | easy | Forward Deployed, Debugging, Python | final_prices(orders: list, settings: dict) -> list
Each customer can have a discount of their own, and all others get the usual one. One of them has agreed on 0 percent and a fixed price instead. "We still get 10 percent off. We won't complain, but you should know."

An order is `[customer, cents]`. `settings["discounts"]` has the discount of some customers in percent, and `settings["usual"]` the one for everybody else. Return the price of each order after the discount, rounded down to whole cents. Find the mistake and repair it.
--- notes
`0 or 10` is 10, since Python treats `0`, `""`, `[]` and `False` like "nothing". Here, 0 is an answer that somebody has given, and only a missing entry is nothing.

`get(customer, usual)` says exactly this. In JavaScript, `||` has the same problem, and `??` is the solution.

Look for the same pattern elsewhere: a limit of 0, a port of 0, a delay of 0. Mistakes come in families.
--- broken
def final_prices(orders, settings):
    prices = []
    for customer, cents in orders:
        discount = settings["discounts"].get(customer) or settings["usual"]
        prices.append(cents * (100 - discount) // 100)
    return prices
--- numpy
def final_prices(orders, settings):
    prices = []
    for customer, cents in orders:
        discount = settings["discounts"].get(customer, settings["usual"])
        prices.append(cents * (100 - discount) // 100)
    return prices
--- check
def final_prices(orders, settings):
    own, usual = settings["discounts"], settings["usual"]
    return [cents - math.ceil(cents * (own[name] if name in own else usual) / 100) for name, cents in orders]
--- expect
[80, 90]
[100, 90]
--- tests
[["acme", 100], ["bank", 100]], {"discounts": {"acme": 20}, "usual": 10}
[["acme", 100], ["bank", 100]], {"discounts": {"acme": 0}, "usual": 10}
[["x", 999]], {"discounts": {}, "usual": 0}
[["x", 999], ["y", 1]], {"discounts": {"y": 100}, "usual": 33}
[["c" + str(v), c] for v, c in zip(i(0, 8, 30), i(1, 5000, 30))], {"discounts": {"c0": 0, "c1": 5, "c3": 50, "c6": 0}, "usual": 12}
=== Somebody Else's Report | hard | Forward Deployed, Debugging, Security, Caching | serve_reports(requests: list, data: dict, seconds: int) -> list
Reports are slow, so somebody has added a cache. Since then, two things have happened: a bank saw the numbers of another bank, and some reports stay old for hours, as long as people keep looking at them.

Each request is `[time, customer, report]`, in the order of time. `data[customer][report]` is a list of `[time, value]`, in the order of time as well: the value from this moment on. Making a report takes the newest value at the time of the request, or `None` if there is none yet.

A report may come from the cache if it was **made** less than `seconds` ago, for the same customer. Return the answer to each request. There are two mistakes. Find and repair both.
--- notes
**The key.** It must have everything that the answer depends on: here the customer, and elsewhere the language or the role. A cache that forgets the customer is a data leak, and has to be reported as one, even if only one person saw it. In tests with one customer, it can't be noticed.

**The age.** Each read wrote a new time, so a popular report never got old. An entry has to keep the time at which it was *made*.

Repairing the first and closing the ticket would be easy, since it is the loud one. The customer has described two things, so check both at the end.
--- broken
def serve_reports(requests, data, seconds):
    def make(customer, report, now):
        values = [value for time, value in data[customer].get(report, []) if time <= now]
        return values[-1] if values else None

    cache, answers = {}, []
    for now, customer, report in requests:
        if report in cache and now - cache[report][0] < seconds:
            value = cache[report][1]
        else:
            value = make(customer, report, now)
        cache[report] = (now, value)
        answers.append(value)
    return answers
--- numpy
def serve_reports(requests, data, seconds):
    def make(customer, report, now):
        values = [value for time, value in data[customer].get(report, []) if time <= now]
        return values[-1] if values else None

    cache, answers = {}, []
    for now, customer, report in requests:
        key = (customer, report)
        if key not in cache or now - cache[key][0] >= seconds:
            cache[key] = (now, make(customer, report, now))
        answers.append(cache[key][1])
    return answers
--- check
def serve_reports(requests, data, seconds):
    answers = [None] * len(requests)
    for key in {(request[1], request[2]) for request in requests}:
        made = None
        for j, (now, customer, report) in enumerate(requests):
            if (customer, report) != key: continue
            if made is None or now >= made + seconds: made = now
            answers[j] = max(((time, k, value) for k, (time, value) in enumerate(data[customer].get(report, [])) if time <= made), default=(0, 0, None))[2]
    return answers
--- expect
[5, 5]
[1, 2]
--- tests
[[10, "a", "sales"], [12, "a", "sales"]], {"a": {"sales": [[0, 5], [11, 6]]}}, 60
[[0, "a", "sales"], [1, "b", "sales"]], {"a": {"sales": [[0, 1]]}, "b": {"sales": [[0, 2]]}}, 60
[[0, "a", "s"], [6, "a", "s"], [12, "a", "s"], [18, "a", "s"]], {"a": {"s": [[0, "old"], [1, "new"]]}}, 10
[[5, "a", "x"], [9, "a", "y"]], {"a": {"x": [[7, 1]]}}, 3
[[t, c, r] for t, c, r in zip(sorted(i(0, 200, 50)), pick(["a", "b", "c"], 50), pick(["x", "y"], 50))], {c: {r: [[t, c + r + str(t)] for t in range(0, 200, 13)] for r in "xy"} for c in "abc"}, 25
=== One Change, Forty Customers | medium | Forward Deployed, Debugging, Python | build_settings(usual: dict, changes: list) -> list
All customers start with the usual settings, and then get changes of their own. Yesterday, one customer switched off the emails, and now nobody gets any.

`usual` has sections, each with names and values. Each change is `[customer, section, name, value]`, and all sections exist. Return `[customer, settings]` for each customer with a change, sorted by customer, where the settings are `[section, name, value]`, sorted by section and name. Find the mistake and repair it.
--- notes
`dict(usual)` makes a new outer dictionary, but the sections in it are still the *same* objects for everybody. This is a shallow copy. `copy.deepcopy` copies what is inside as well.

Better still is never to change what is shared: make a new section with `{**section, name: value}`. Then it doesn't matter who else has it.

With one customer, or changes that don't overlap, the result looks right. So test with two customers, of which the second changes nothing in the section of the first.
--- broken
def build_settings(usual, changes):
    settings = {}
    for customer, section, name, value in changes:
        if customer not in settings:
            settings[customer] = dict(usual)
        settings[customer][section][name] = value
    return [[customer, sorted([section, name, value] for section, values in sections.items() for name, value in values.items())]
            for customer, sections in sorted(settings.items())]
--- numpy
def build_settings(usual, changes):
    settings = {}
    for customer, section, name, value in changes:
        own = settings.setdefault(customer, dict(usual))
        own[section] = {**own[section], name: value}
    return [[customer, sorted([section, name, value] for section, values in sections.items() for name, value in values.items())]
            for customer, sections in sorted(settings.items())]
--- check
def build_settings(usual, changes):
    result = []
    for customer in sorted({change[0] for change in changes}):
        flat = {(section, name): value for section in usual for name, value in usual[section].items()}
        flat.update({(section, name): value for who, section, name, value in changes if who == customer})
        result.append([customer, [[*key, flat[key]] for key in sorted(flat)]])
    return result
--- expect
[["acme", [["mail", "on", false]]]]
[["acme", [["mail", "on", false], ["ui", "dark", false]]], ["bank", [["mail", "on", true], ["ui", "dark", true]]]]
--- tests
{"mail": {"on": True}}, [["acme", "mail", "on", False]]
{"mail": {"on": True}, "ui": {"dark": False}}, [["acme", "mail", "on", False], ["bank", "ui", "dark", True]]
{"a": {}}, []
{"a": {"x": 1}, "b": {}}, [["p", "b", "y", 2], ["q", "a", "x", 3], ["p", "a", "x", 4]]
{"s": {"p": 0, "q": 0}, "t": {"r": 0}}, [["c" + str(v), s, n_, j] for j, (v, s, n_) in enumerate(zip(i(0, 5, 20), pick(["s", "t"], 20), pick(["p", "q", "r"], 20)))]
=== Two Equal Payments, One Booked | medium | Forward Deployed, Debugging, Integration | book_payments(messages: list) -> list
Payments come through a queue that sometimes delivers a message twice. So somebody has added a check for doubles. Now a bakery complains: "We buy flour for 80 euros twice a day, and you only book one."

Each message is `[id, account, cents, day]`. A message that is delivered again has the same id. Return `[account, cents]` with the sum for each account, sorted by account. Find the mistake and repair it.
--- notes
Equal content doesn't mean that it is the same payment. Only who sends it knows that, and says so with the id. Guessing from amount, account and day works until somebody buys the same thing twice.

If there is no id, ask for one. Often, there is something like it: the number of the receipt, or a position in the file. And if a caller sends again after a timeout, they have to use the *same* id as the first time, which is called an idempotency key.

What has happened to the payments that were lost since the release? Repairing the code is half of the work. The other half is a list of these, and a mail to the bakery.
--- broken
def book_payments(messages):
    seen, sums = set(), {}
    for id, account, cents, day in messages:
        if (account, cents, day) in seen:
            continue
        seen.add((account, cents, day))
        sums[account] = sums.get(account, 0) + cents
    return [[account, sums[account]] for account in sorted(sums)]
--- numpy
def book_payments(messages):
    seen, sums = set(), {}
    for id, account, cents, day in messages:
        if id in seen:
            continue
        seen.add(id)
        sums[account] = sums.get(account, 0) + cents
    return [[account, sums[account]] for account in sorted(sums)]
--- check
def book_payments(messages):
    once = {message[0]: message for message in messages}.values()
    return [[account, sum(m[2] for m in once if m[1] == account)] for account in sorted({m[1] for m in once})]
--- expect
[["bakery", 8000]]
[["bakery", 16000]]
--- tests
[["m1", "bakery", 8000, "2026-03-01"], ["m1", "bakery", 8000, "2026-03-01"]]
[["m1", "bakery", 8000, "2026-03-01"], ["m2", "bakery", 8000, "2026-03-01"]]
[]
[["m1", "a", 5, "d1"], ["m2", "b", 5, "d1"], ["m3", "a", 5, "d2"], ["m2", "b", 5, "d1"]]
[["m" + str(v), "a" + str(v % 4), 100 * (v % 3 + 1), "d" + str(v % 2)] for v in i(0, 40, 70)]
=== Midnight Somewhere Else | medium | Forward Deployed, Debugging, Dates | logins_per_day(times: list) -> list
A customer with offices in Tokyo, Berlin and New York counts logins per day, in UTC. Around midnight, our numbers don't match theirs. Only the office in London has never complained in winter.

Each time has its offset from UTC, such as `"2026-03-01T00:30:00+01:00"`, which is 23:30 on February 28 in UTC. Return `[day, logins]` for each day in UTC that has any, sorted by day. Find the mistake and repair it.
--- notes
The first ten characters are the day *in that office*. Turn the time into UTC first, and then take the day.

The hint was London, whose clocks show UTC in winter. Who isn't affected often says more than who is.

Save times in UTC, and only turn them into local ones for showing them. "Per day" always needs the question *whose day?* A shift in Tokyo wants the Japanese one, and the answer belongs in the contract, not in the code.
--- broken
from datetime import datetime, timezone

def logins_per_day(times):
    days = {}
    for time in times:
        day = datetime.fromisoformat(time).strftime("%Y-%m-%d")
        days[day] = days.get(day, 0) + 1
    return [[day, days[day]] for day in sorted(days)]
--- numpy
from datetime import datetime, timezone

def logins_per_day(times):
    days = {}
    for time in times:
        day = datetime.fromisoformat(time).astimezone(timezone.utc).strftime("%Y-%m-%d")
        days[day] = days.get(day, 0) + 1
    return [[day, days[day]] for day in sorted(days)]
--- check
def logins_per_day(times):
    from datetime import date, timedelta
    days = collections.Counter()
    for time in times:
        minutes = int(time[11:13]) * 60 + int(time[14:16])
        offset = (int(time[20:22]) * 60 + int(time[23:25])) * (-1 if time[19] == "-" else 1)
        days[str(date.fromisoformat(time[:10]) + timedelta(days=(minutes - offset) // 1440))] += 1
    return [list(item) for item in sorted(days.items())]
--- expect
[["2026-03-01", 2]]
[["2026-02-28", 1], ["2026-03-01", 1]]
--- tests
["2026-03-01T12:00:00+00:00", "2026-03-01T15:00:00+09:00"]
["2026-03-01T00:30:00+01:00", "2026-03-01T00:30:00+00:00"]
["2025-12-31T20:00:00-05:00"]
[]
[f"2026-03-{d:02}T{h:02}:{m:02}:00{z}" for d, h, m, z in zip(i(1, 5, 50), i(0, 24, 50), i(0, 60, 50), pick(["+09:00", "+01:00", "-05:00", "+00:00", "+05:30"], 50))]
