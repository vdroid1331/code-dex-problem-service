# Back, and Back Again
easy | Navigation, Stack
class Navigator(string home)
go(string screen) int
back() bool
backTo(string screen) int
restart(string screen) void
current() string

Write what an app has under its back button: the stack of screens. It begins with `home`.

- `go(screen)`: opens the screen on top of the others, and returns how many there are. If this screen is already on top, nothing happens, as somebody has only tapped twice.
- `back()`: closes the top screen. Return `false`, and keep it, if it's the last one: then the app itself would close.
- `backTo(screen)`: closes screens until this one is on top, and returns how many were closed. If it isn't there, change nothing and return `-1`. If it's there several times, go to the nearest.
- `restart(screen)`: removes all screens, and begins with this one. Apps do this after a login, so that the back button doesn't lead to it again.
- `current()`: the screen on top.

## Sample
["feed"]
go profile
go photo
go photo
backTo feed
back
restart login
current

## Checklist
- A second tap on the same button doesn't open the screen twice
- After a login or a purchase, the back button doesn't go back into it
- The last screen stays, and the system decides what happens then

## Design
It is a stack, and the rules are in the exceptions. Android calls them `launchSingleTop` and `popUpTo`, and iOS has `popToViewController` and `setViewControllers`.

Write the decision *what is on the stack* in one place. If each screen opens the next one by itself, nobody knows after a year which ways there are through the app.

## Kotlin
```kotlin
class Navigator(home: String) {
    private val screens = mutableListOf(home)

    fun go(screen: String): Int {
        if (screen != current()) screens.add(screen)
        return screens.size
    }

    fun back(): Boolean {
        if (screens.size == 1) return false
        screens.removeAt(screens.lastIndex)
        return true
    }

    fun backTo(screen: String): Int {
        val at = screens.lastIndexOf(screen)
        if (at < 0) return -1
        val closed = screens.lastIndex - at
        repeat(closed) { screens.removeAt(screens.lastIndex) }
        return closed
    }

    fun restart(screen: String) {
        screens.clear()
        screens.add(screen)
    }

    fun current(): String = screens.last()
}
```

## Python
```python
class Navigator:
    def __init__(self, home):
        self.screens = [home]

    def go(self, screen):
        if self.screens[-1] != screen:
            self.screens.append(screen)
        return len(self.screens)

    def back(self):
        if len(self.screens) == 1:
            return False
        self.screens.pop()
        return True

    def backTo(self, screen):
        for closed, other in enumerate(reversed(self.screens)):
            if other == screen:
                self.screens = self.screens[:len(self.screens) - closed]
                return closed
        return -1

    def restart(self, screen):
        self.screens = [screen]

    def current(self):
        return self.screens[-1]
```

## Tests
```js
const screen = () => r.pick(['home', 'feed', 'photo', 'chat', 'login']);
return [30, 100, 400].map(count => [['home'], callsOf(r, count, [[6, () => `go ${screen()}`], [2, () => 'back'], [2, () => `backTo ${screen()}`], [1, () => r.chance(0.3) ? `restart ${screen()}` : null], [2, () => 'current']])]);
```
=====
# A Link Opens the App
medium | Navigation, Parsing
class DeepLinks(string domain)
add(string pattern, string screen) void
open(string link) string

Somebody taps a link in a mail, and the app opens at the right place.

- `add(pattern, screen)`: a pattern has parts with `/` between them, such as `users/:id/photos`. A part with `:` stands for any one part, and its name is what follows.
- `open(link)`: which screen it leads to. Links look like `https://shop.test/users/7/photos?from=mail`. The screen is followed by what was found for each name, in the order of the pattern, as in `gallery(id=7)`. Without names, it's only `gallery()`.

The domain has to be exactly ours, and the link has to begin with `https://`, or the answer is `browser`. What comes after `?` is ignored, and so is a `/` at the end. The home page without any parts is the empty pattern, which is written as `/`.

If several patterns fit, take the one that has a fixed part where the other has a name, looking from left to right. No two are the same in this. If none fits, the answer is `home()`.

## Sample
["shop.test"]
add users/:id profile
add users/new signup
add / start
open https://shop.test/users/7?from=mail
open https://shop.test/users/new
open https://shop.test.evil.test/users/7
open https://shop.test/
open https://shop.test/cart

## Checklist
- Compares the whole domain, and not only its beginning
- An unknown link opens a useful screen, and never crashes
- What comes from a link is only text from outside: the next screen still checks whether the user may see it

## Design
`startsWith("https://shop.test")` also fits `https://shop.test.evil.test`. So cut the link into its parts first, and compare each as a whole.

Sorting by *fixed before variable* makes the order of `add` unimportant. Otherwise, `users/new` would be a user with the name "new", depending on which team wrote its line first.

Real links only open the app without a question if the website confirms that it belongs to it: with `assetlinks.json` on Android, and `apple-app-site-association` on iOS. A scheme of your own such as `shop://` could be taken by any other app.

## Kotlin
```kotlin
class DeepLinks(private val domain: String) {
    private class Route(val parts: List<String>, val screen: String)

    private val routes = mutableListOf<Route>()

    private fun partsOf(path: String) = path.split("/").filter { it.isNotEmpty() }

    fun add(pattern: String, screen: String) {
        routes.add(Route(partsOf(pattern), screen))
        // Fixed parts first, from left to right
        routes.sortBy { route -> route.parts.joinToString("") { if (it.startsWith(":")) "1" else "0" } }
    }

    fun open(link: String): String {
        if (!link.startsWith("https://")) return "browser"
        val address = link.removePrefix("https://").substringBefore("?")
        if (address.substringBefore("/") != domain) return "browser"
        val parts = partsOf(address.substringAfter("/", ""))
        val route = routes.firstOrNull { it.parts.size == parts.size && it.parts.zip(parts).all { (a, b) -> a.startsWith(":") || a == b } }
            ?: return "home()"
        val found = route.parts.zip(parts).filter { (name, _) -> name.startsWith(":") }
        return route.screen + found.joinToString(",", "(", ")") { (name, value) -> "${name.drop(1)}=$value" }
    }
}
```

## Python
```python
class DeepLinks:
    def __init__(self, domain):
        self.start = f"https://{domain}"
        self.routes = []

    def add(self, pattern, screen):
        self.routes.append(([part for part in pattern.split("/") if part], screen))

    def open(self, link):
        link = link.split("?")[0]
        if link != self.start and not link.startswith(self.start + "/"):
            return "browser"
        parts = [part for part in link[len(self.start):].split("/") if part]
        best = None
        for pattern, screen in self.routes:
            if len(pattern) != len(parts) or any(a[0] != ":" and a != b for a, b in zip(pattern, parts)):
                continue
            rank = [a[0] == ":" for a in pattern]
            if best is None or rank < best[0]:
                best = (rank, screen, [f"{a[1:]}={b}" for a, b in zip(pattern, parts) if a[0] == ":"])
        return f"{best[1]}({','.join(best[2])})" if best else "home()"
```

## Tests
```js
const PATTERNS = ['/', 'users/:id', 'users/new', 'users/:id/photos', 'users/:id/:album', 'users/me/:album', ':shop/sale', ':page', 'cart', 'orders/:year/:month/:day'];
const part = () => r.pick(['users', 'me', 'new', 'photos', 'cart', 'sale', '7', 'orders', 'x']);
const link = () => r.pick(['https://', 'https://', 'https://', 'https://', 'https://', 'http://', 'shop://']) + r.pick(['app.test', 'app.test', 'app.test', 'app.test', 'app.test', 'app.test.evil.test', 'my.app.test']) + r.pick(['', '/', '/users/', '/orders/1/2/3', '/']) + r.many(r.int(0, 2), part).join('/') + r.pick(['', '/', '?a=b', '?next=/users/7']);
return [30, 120, 300].map(count => [['app.test'], [...r.shuffle(PATTERNS).flatMap((pattern, i) => [`add ${pattern} s${i}`, `open ${link()}`]), ...callsOf(r, count, [[1, () => `open ${link()}`]])]]);
```
=====
# Turned Sideways
easy | Life Cycle, State
class ScreenState()
set(string store, string name, string value) void
get(string store, string name) string
rotate() void
killed() void
closed() void

Somebody has typed half a message, turns the phone, and the text is gone. Write what an app can use against this.

There are four stores, and `set(store, name, value)` writes into one:

| Store | What it is | Survives `rotate` | `killed` | `closed` |
|---|---|---|---|---|
| `view` | A variable of the screen | no | no | no |
| `model` | An object that outlives the screen, as a *view model* does | yes | no | no |
| `saved` | A small package that the system keeps | yes | yes | no |
| `disk` | A database or a file | yes | yes | yes |

- `rotate()`: the system makes the screen again, in another size.
- `killed()`: the app was in the background, and the system needed its memory. When the user comes back, they expect everything to be as before.
- `closed()`: the user has closed the screen themselves.
- `get(store, name)`: the value, or `none`.

## Sample
[]
set view draft Hi
set model draft Hi
set saved draft Hi
rotate
get view draft
get model draft
killed
get model draft
get saved draft

## Checklist
- Knows that being killed in the background is normal, and not a crash
- Keeps what somebody has typed in the saved package, and large lists in the model
- Tests it: on Android with "Don't keep activities", or by stopping the app in the background

## Design
Each event empties some of the stores. With a table of *what survives*, the code is two lines, and a new store is one more.

The package of the system is small, and it goes through the memory of another process: on Android, more than about a megabyte crashes the app. So put the id of a photo into it, and not the photo.

Most such bugs are only found by users, since developers rarely leave their own app in the background for an hour.

## Kotlin
```kotlin
class ScreenState {
    private enum class Event { ROTATE, KILL, CLOSE }

    private val survives = mapOf(
        "view" to setOf(),
        "model" to setOf(Event.ROTATE),
        "saved" to setOf(Event.ROTATE, Event.KILL),
        "disk" to Event.entries.toSet()
    )
    private val stores = survives.mapValues { mutableMapOf<String, String>() }

    private fun on(event: Event) = stores.forEach { (name, values) -> if (event !in survives.getValue(name)) values.clear() }

    fun set(store: String, name: String, value: String) { stores.getValue(store)[name] = value }
    fun get(store: String, name: String): String = stores.getValue(store)[name] ?: "none"
    fun rotate() = on(Event.ROTATE)
    fun killed() = on(Event.KILL)
    fun closed() = on(Event.CLOSE)
}
```

## Python
```python
class ScreenState:
    def __init__(self):
        self.stores = {name: {} for name in ("view", "model", "saved", "disk")}

    def set(self, store, name, value):
        self.stores[store][name] = value

    def get(self, store, name):
        return self.stores[store].get(name, "none")

    def rotate(self):
        self.stores["view"] = {}

    def killed(self):
        self.stores["view"], self.stores["model"] = {}, {}

    def closed(self):
        self.killed()
        self.stores["saved"] = {}
```

## Tests
```js
const at = () => `${r.pick(['view', 'model', 'saved', 'disk'])} ${r.pick(['draft', 'page', 'name'])}`;
return [40, 120, 400].map(count => [[], callsOf(r, count, [[4, () => `set ${at()} v${r.int(0, 99)}`], [6, () => `get ${at()}`], [1, () => r.pick(['rotate', 'killed', 'closed'])]])]);
```
=====
# The Life of a Screen
medium | Life Cycle, State Machine
class LifeCycle()
event(string name) string[]
state() string

An operating system tells a screen what happens to it, always step by step. A screen is in one of four states, and moves only between neighbors:

`gone` ↔ `made` ↔ `visible` ↔ `active`

Up, the steps are called `create`, `start` and `resume`. Down, they are `pause`, `stop` and `destroy`.

`event(name)` returns the steps in their order, or `["nothing"]` if there are none:

- `open`: the screen becomes active, from wherever it is.
- `dialog`: something covers a part of it. An active screen becomes visible only. In any other state, nothing happens.
- `home`: the user goes to another app, so a visible or active screen ends up as `made`.
- `close`: the screen ends up as `gone`.
- `rotate`: the screen goes down to `gone`, and then up again to the state that it had.

`state()` returns the state. At first, it is `gone`.

## Sample
[]
event open
event dialog
event rotate
state
event home
event open
event close

## Checklist
- The camera is released in `pause` or `stop`, and not only in `destroy`, which may never come
- What begins in one step ends in its partner: `start` with `stop`, `resume` with `pause`
- Nothing slow happens in `pause`, since the next screen waits for it

## Design
With the states as numbers from 0 to 3, each event is only a goal, and the steps follow from the way there. Without this, you would write a table of all pairs, and forget one.

On Android, these are `onCreate`, `onStart`, `onResume` and their partners. iOS has `viewWillAppear`, `viewDidAppear` and others, and doesn't destroy a screen when it's turned.

## Kotlin
```kotlin
class LifeCycle {
    private val states = listOf("gone", "made", "visible", "active")
    private val up = listOf("create", "start", "resume")
    private val down = listOf("destroy", "stop", "pause")
    private var now = 0

    private fun moveTo(goal: Int): List<String> {
        val steps = if (goal > now) up.subList(now, goal) else down.subList(goal, now).reversed()
        now = goal
        return steps
    }

    fun event(name: String): List<String> {
        val before = now
        val steps = when (name) {
            "open" -> moveTo(3)
            "dialog" -> moveTo(minOf(now, 2))
            "home" -> moveTo(minOf(now, 1))
            "close" -> moveTo(0)
            else -> moveTo(0) + moveTo(before)
        }
        return steps.ifEmpty { listOf("nothing") }
    }

    fun state(): String = states[now]
}
```

## Python
```python
class LifeCycle:
    UP = {"gone": ("create", "made"), "made": ("start", "visible"), "visible": ("resume", "active")}
    DOWN = {"active": ("pause", "visible"), "visible": ("stop", "made"), "made": ("destroy", "gone")}
    ORDER = ["gone", "made", "visible", "active"]

    def __init__(self):
        self.now = "gone"

    def walk(self, goal):
        steps = []
        while self.now != goal:
            way = self.UP if self.ORDER.index(goal) > self.ORDER.index(self.now) else self.DOWN
            step, self.now = way[self.now]
            steps.append(step)
        return steps

    def event(self, name):
        before = self.now
        if name == "open":
            steps = self.walk("active")
        elif name == "dialog":
            steps = self.walk("visible") if before == "active" else []
        elif name == "home":
            steps = self.walk("made") if before in ("visible", "active") else []
        elif name == "close":
            steps = self.walk("gone")
        else:
            steps = self.walk("gone") + self.walk(before)
        return steps or ["nothing"]

    def state(self):
        return self.now
```

## Tests
```js
return [20, 80, 300].map(count => [[], callsOf(r, count, [[5, () => `event ${r.pick(['open', 'open', 'dialog', 'home', 'close', 'rotate'])}`], [1, () => 'state']])]);
```
=====
# Only What Can Be Seen
medium | Lists, Binary Search, Performance
class VisibleRows(int height, int extra)
rows(int[] heights) void
scroll(int by) int[]
made() int

A list with 10,000 messages would need 10,000 rows on the screen, of which 12 can be seen. So a list only makes those, and uses each row again when it leaves the screen.

The screen is `height` pixels high. A row belongs to the *window* if at least one of its pixels can be seen, and so do the `extra` rows before and after these, as far as they exist.

- `rows(heights)`: the list now has rows with these heights, at least one, and all are above 0. It begins at the top again. Rows that were made before stay in stock.
- `scroll(by)`: moves the list by so many pixels, down if positive. It stops at the beginning, and at the end, where the last row touches the lower edge. If everything fits, it doesn't move. Returns the first and the last number of the window, from 0.
- `made()`: how many rows were ever made. A window takes them from the stock, and makes new ones only if there aren't enough.

`scroll` is always called after `rows`, and only then is there a window.

## Sample
[100, 1]
rows [40,40,40,40,40,40]
scroll 0
scroll 50
made
scroll 999
scroll -999
made

## Checklist
- The number of rows that are made depends on the screen, and not on the list
- A row that is used again is filled completely, or it shows an old picture
- Binds quickly: no reading of files, and no large pictures in full size

## Design
Sums of the heights from the top turn the question *which row is at pixel y* into a binary search. Adding up the heights with each move of the finger would take as long as the list is.

Real lists have another problem: heights are only known once a row was shown. So they estimate, and correct it later. This is why the scrollbar sometimes jumps.

`RecyclerView` and `LazyColumn` on Android, `UITableView` on iOS, `ListView.builder` in Flutter and `FlatList` in React Native all do this.

## Kotlin
```kotlin
class VisibleRows(private val height: Int, private val extra: Int) {
    private var ends = intArrayOf()
    private var top = 0
    private var made = 0

    fun rows(heights: List<Int>) {
        var sum = 0
        ends = IntArray(heights.size) { sum += heights[it]; sum }
        top = 0
    }

    /** The row that this pixel belongs to. */
    private fun rowAt(y: Int): Int {
        var low = 0
        var high = ends.lastIndex
        while (low < high) {
            val middle = (low + high) / 2
            if (ends[middle] > y) high = middle else low = middle + 1
        }
        return low
    }

    fun scroll(by: Int): List<Int> {
        top = (top + by).coerceIn(0, maxOf(0, ends.last() - height))
        val first = maxOf(0, rowAt(top) - extra)
        val last = minOf(ends.lastIndex, rowAt(minOf(top + height, ends.last()) - 1) + extra)
        made = maxOf(made, last - first + 1)
        return listOf(first, last)
    }

    fun made(): Int = made
}
```

## Python
```python
from bisect import bisect_right
from itertools import accumulate

class VisibleRows:
    def __init__(self, height, extra):
        self.height, self.extra = height, extra
        self.most = 0

    def rows(self, heights):
        self.ends = list(accumulate(heights))
        self.top = 0

    def scroll(self, by):
        total = self.ends[-1]
        self.top = max(0, min(self.top + by, total - self.height))
        first = bisect_right(self.ends, self.top)
        last = bisect_right(self.ends, min(self.top + self.height, total) - 1)
        window = [max(0, first - self.extra), min(len(self.ends) - 1, last + self.extra)]
        self.most = max(self.most, window[1] - window[0] + 1)
        return window

    def made(self):
        return self.most
```

## Tests
```js
return [[300, 2, 40, 20, 90], [500, 0, 200, 5, 200], [90, 3, 10, 30, 60]].map(([height, extra, size, low, high]) => [[height, extra], r.many(4, () => [`rows [${r.ints(r.int(1, size), low, high)}]`, 'scroll 0', ...callsOf(r, 30, [[5, () => `scroll ${r.int(-height, height * 2)}`], [1, () => `scroll ${r.pick([99999, -99999])}`], [1, () => 'made']])]).flat()]);
```
=====
# Which Rows Have Changed?
hard | Lists, Dynamic Programming
class ListDiff()
show(string[] rows) string[]

A list on the screen gets new data. If everything is drawn again, it flickers, and the scroll position is lost. Better: find the fewest changes, and animate them.

`show(rows)` gets what the list should look like now. Each row is `id:text`, and no id is there twice. Return the changes from the rows before to these. At first, the list is empty.

1. Keep as many ids as possible that are in both, in the same order. If there are several ways, go through both lists from the beginning: if the next ids are the same, keep this one. Otherwise, remove the next old row if this still allows the best result, or else insert the next new one.
2. The changes are in the order of this walk: `-id` for a removed row, `+id` for an inserted one, and `~id` for one that is kept, but has another text. A row that is in both, but not kept, is removed and inserted.

If nothing has changed, return `["same"]`.

## Sample
[]
show [a:Ann,b:Bob,c:Cleo]
show [a:Ann,c:Cleopatra,d:Dan]
show [a:Ann,c:Cleopatra,d:Dan]
show [d:Dan,a:Ann,c:Cleopatra]

## Checklist
- Compares ids to find out whether it is the same row, and the content to see whether to draw it again
- Calculates it outside of the main thread if the list is long
- Gives each row an id that stays, and not its position

## Design
What is kept is the *longest common subsequence*, the same as in `git diff`. The table takes time and memory for each pair of rows: fine for a few hundred, and too slow for 10,000. Android's `DiffUtil` uses the algorithm of Myers, which is fast if little has changed.

Two questions have to stay apart: *is it the same row?* (the id) and *does it look the same?* (the content). With only the second, a corrected letter would throw the row out and push a new one in.

## Kotlin
```kotlin
class ListDiff {
    private var old = listOf<Pair<String, String>>()

    fun show(rows: List<String>): List<String> {
        val new = rows.map { it.substringBefore(":") to it.substringAfter(":") }
        // How many can be kept from here on
        val best = Array(old.size + 1) { IntArray(new.size + 1) }
        for (i in old.indices.reversed()) for (j in new.indices.reversed()) {
            best[i][j] = if (old[i].first == new[j].first) best[i + 1][j + 1] + 1 else maxOf(best[i + 1][j], best[i][j + 1])
        }
        val changes = mutableListOf<String>()
        var (i, j) = 0 to 0
        while (i < old.size || j < new.size) {
            if (i < old.size && j < new.size && old[i].first == new[j].first) {
                if (old[i].second != new[j].second) changes.add("~${old[i].first}")
                i++
                j++
            } else if (i < old.size && best[i + 1][j] == best[i][j]) {
                changes.add("-${old[i++].first}")
            } else {
                changes.add("+${new[j++].first}")
            }
        }
        old = new
        return changes.ifEmpty { listOf("same") }
    }
}
```

## Python
```python
from functools import lru_cache

class ListDiff:
    def __init__(self):
        self.old = []

    def show(self, rows):
        old, new = self.old, [row.split(":") for row in rows]
        self.old = new

        @lru_cache(None)
        def kept(i, j):
            if i == len(old) or j == len(new):
                return 0
            if old[i][0] == new[j][0]:
                return 1 + kept(i + 1, j + 1)
            return max(kept(i + 1, j), kept(i, j + 1))

        changes, i, j = [], 0, 0
        while i < len(old) or j < len(new):
            if i < len(old) and j < len(new) and old[i][0] == new[j][0]:
                if old[i][1] != new[j][1]:
                    changes.append("~" + old[i][0])
                i, j = i + 1, j + 1
            elif i < len(old) and kept(i + 1, j) == kept(i, j):
                changes.append("-" + old[i][0])
                i += 1
            else:
                changes.append("+" + new[j][0])
                j += 1
        return changes or ["same"]
```

## Tests
```js
return [[12, 6], [20, 12], [6, 40]].map(([size, count]) => {
    let rows = r.distinct(size, 0, 60).map(id => [id, 0]);
    return [[], r.many(count, () => {
        const before = `show [${rows.map(([id, text]) => `r${id}:t${text}`)}]`;
        if(r.chance(0.8)) rows = rows.filter(() => r.chance(0.8) || rows.length < 3).map(([id, text]) => [id, r.chance(0.2) ? text + 1 : text]);
        if(r.chance(0.3)) rows = r.shuffle(rows);
        for(const id of r.distinct(r.int(0, 3), 0, 60)) if(!rows.some(([other]) => other === id)) rows.splice(r.int(0, rows.length), 0, [id, 0]);
        return before;
    })];
});
```
=====
# Pictures in Little Memory
medium | Caching, Memory
class PictureCache(int kilobytes)
put(string name, int width, int height) string[]
get(string name) bool
used() int
pressure(string level) int

Pictures are the largest thing that an app keeps in memory. A photo of 2 MB on the disk takes 48 MB on the screen, as each pixel needs 4 bytes, however well the file was compressed.

Keep the pictures that were used last, as long as they fit into `kilobytes`.

- `put(name, width, height)`: saves a picture, with its size in pixels. It takes `width * height * 4 / 1024` kilobytes, rounded up. An older one with this name is replaced, without being in the answer. If it is too much then, remove the ones that haven't been used for longest, and return their names in this order, or `["none"]`. A picture that is larger than the whole cache isn't saved: then return `["too-large"]`, and change nothing, apart from removing an older one with this name.
- `get(name)`: whether it's there. If so, it counts as used now.
- `used()`: the kilobytes that are in use.
- `pressure(level)`: the system needs memory. With `low`, remove the ones not used for longest until at most half of the limit is in use. With `critical`, remove all. Return how many were removed.

## Sample
[4000]
put cat 500 500
put dog 1000 500
get cat
put sun 500 1000
get dog
used
pressure low
put sky 4000 3000

## Checklist
- Calculates the memory from pixels, and not from the size of the file
- Loads a picture in the size in which it is shown
- Reacts when the system needs memory, before the app is killed

## Design
A hash table in the order of use does all of it: take out and put in again means *used now*, and the oldest are in front.

The most important part comes before the cache: a small preview doesn't need 4,000 × 3,000 pixels. Loaded with 400 × 300, it takes a hundredth, and a hundred previews fit where one did before.

Libraries such as Coil, Glide and Kingfisher have a second cache on the disk, for the files as they came from the network. A picture that fell out of memory is then there after milliseconds.

## Kotlin
```kotlin
class PictureCache(private val kilobytes: Int) {
    /** In the order of use, the oldest first. */
    private val sizes = LinkedHashMap<String, Int>()
    private var used = 0

    private fun remove(name: String) { used -= sizes.remove(name) ?: 0 }

    private fun shrinkTo(limit: Int): List<String> {
        val removed = mutableListOf<String>()
        while (used > limit) {
            val oldest = sizes.keys.first()
            remove(oldest)
            removed.add(oldest)
        }
        return removed
    }

    fun put(name: String, width: Int, height: Int): List<String> {
        remove(name)
        val size = ((width.toLong() * height * 4 + 1023) / 1024).toInt()
        if (size > kilobytes) return listOf("too-large")
        sizes[name] = size
        used += size
        return shrinkTo(kilobytes).ifEmpty { listOf("none") }
    }

    fun get(name: String): Boolean {
        val size = sizes.remove(name) ?: return false
        sizes[name] = size
        return true
    }

    fun used(): Int = used
    fun pressure(level: String): Int = shrinkTo(if (level == "low") kilobytes / 2 else 0).size
}
```

## Python
```python
from collections import OrderedDict

class PictureCache:
    def __init__(self, kilobytes):
        self.limit = kilobytes
        self.pictures = OrderedDict()

    def put(self, name, width, height):
        self.pictures.pop(name, None)
        size = -(-width * height * 4 // 1024)
        if size > self.limit:
            return ["too-large"]
        self.pictures[name] = size
        return self.shrink(self.limit) or ["none"]

    def shrink(self, limit):
        removed = []
        while self.used() > limit:
            removed.append(self.pictures.popitem(last=False)[0])
        return removed

    def get(self, name):
        if name not in self.pictures:
            return False
        self.pictures.move_to_end(name)
        return True

    def used(self):
        return sum(self.pictures.values())

    def pressure(self, level):
        return len(self.shrink(self.limit // 2 if level == "low" else 0))
```

## Tests
```js
return [[8001, 40], [20000, 150], [60000, 400]].map(([limit, count]) => [[limit], callsOf(r, count, [[5, () => `put p${r.int(0, 15)} ${r.int(100, 1300)} ${r.int(100, 1300)}`], [5, () => `get p${r.int(0, 15)}`], [1, () => 'used'], [1, () => r.chance(0.5) ? `pressure ${r.pick(['low', 'low', 'critical'])}` : `put big ${r.int(3000, 30000)} 4000`]])]);
```
=====
# One Download for Ten Rows
medium | Networking, Lists
class PictureLoader()
bind(int row, string url) bool
done(string url) int[]
failed(string url) int[]

Ten rows show the same avatar, and the app loads it ten times. And when somebody scrolls fast, a row shows the face of another person for a moment, as it is used again while the old picture is still on its way.

- `bind(row, url)`: this row should show this picture from now on. Whatever it was waiting for doesn't matter any more. Returns whether a download has to begin: not if the picture is already there, or on its way.
- `done(url)`: the download has ended, and the picture stays there. Returns the rows that are waiting for it, sorted.
- `failed(url)`: it didn't work. Returns the rows that are waiting for it, sorted, which then show a symbol instead and wait no longer. Whoever binds this picture later begins a new download.

`done` and `failed` are only called for downloads that are on their way. A download isn't stopped if nobody waits for it any more.

## Sample
[]
bind 1 a.jpg
bind 2 a.jpg
bind 1 b.jpg
done a.jpg
bind 3 a.jpg
failed b.jpg
bind 1 b.jpg

## Checklist
- Checks when a picture arrives whether the row still wants it
- Begins each download once, however many are waiting
- A failure isn't remembered for ever

## Design
Two tables: what each row wants, and which downloads are on their way. When a picture arrives, the first one is asked, and not the row that began the download. This is the whole trick against wrong pictures.

With libraries, it looks like `AsyncImage(url)`, and both problems are solved. In interviews, people ask for it anyway, because it shows whether you think of *what has happened in the meantime* with each answer from the network.

## Kotlin
```kotlin
class PictureLoader {
    private val wanted = mutableMapOf<Int, String>()
    private val loading = mutableSetOf<String>()
    private val loaded = mutableSetOf<String>()

    fun bind(row: Int, url: String): Boolean {
        if (url in loaded) {
            wanted.remove(row)
            return false
        }
        wanted[row] = url
        return loading.add(url)
    }

    private fun end(url: String): List<Int> {
        loading.remove(url)
        val rows = wanted.filterValues { it == url }.keys.sorted()
        wanted.keys.removeAll(rows.toSet())
        return rows
    }

    fun done(url: String): List<Int> {
        loaded.add(url)
        return end(url)
    }

    fun failed(url: String): List<Int> = end(url)
}
```

## Python
```python
class PictureLoader:
    def __init__(self):
        self.waiting = {}
        self.ready = set()

    def bind(self, row, url):
        for rows in self.waiting.values():
            rows.discard(row)
        if url in self.ready:
            return False
        begins = url not in self.waiting
        self.waiting.setdefault(url, set()).add(row)
        return begins

    def done(self, url):
        self.ready.add(url)
        return self.failed(url)

    def failed(self, url):
        return sorted(self.waiting.pop(url))
```

## Tests
```js
return [[8, 60], [30, 200], [15, 500]].map(([pictures, count]) => {
    const [loading, loaded] = [new Set(), new Set()];
    return [[], r.many(count, () => {
        if(loading.size > 0 && r.chance(0.3)) {
            const url = r.pick([...loading]);
            loading.delete(url);
            const isDone = r.chance(0.3);
            if(isDone) loaded.add(url);
            return `${isDone ? 'done' : 'failed'} ${url}`;
        }
        const url = `p${r.int(1, pictures)}`;
        if(!loaded.has(url)) loading.add(url);
        return `bind ${r.int(1, 12)} ${url}`;
    })];
});
```
=====
# The Next Page Is Already There
medium | Paging, Lists
class Pager(int size, int ahead)
seen(int index) int
loaded(int page, int count) int
failed(int page) void
refresh() int
total() int

A list without an end: before somebody reaches the last row, the next page should be there. Pages have `size` rows, and are numbered from 0.

- `seen(index)`: the row with this number is on the screen now, from 0. If there are fewer than `ahead` rows loaded after it, return the number of the next page to load. Return `-1` if there are enough, if a page is on its way, or if the end was reached.
- `loaded(page, count)`: this page has arrived with so many rows. If there are fewer than `size`, it was the last one. Returns how many rows there are now. If nobody waits for this page, ignore it.
- `failed(page)`: it didn't arrive. The next `seen` may try again. If nobody waits for it, ignore it.
- `refresh()`: the user has pulled the list down. Forget all rows, and load page 0, which is the return value. Answers that are still on their way don't count any more.
- `total()`: how many rows are there.

At first, page 0 is on its way. After `refresh`, pages have new numbers, so that old answers can be told apart: the first one is 1000, then 2000, and so on, and the ones after it follow it: 1001, 1002. So `refresh` returns 1000 the first time.

## Sample
[20, 5]
loaded 0 20
seen 10
seen 15
seen 16
failed 1
seen 17
refresh
loaded 1 20
loaded 1000 7
seen 6

## Checklist
- Never loads the same page twice at the same time
- An answer from before the refresh doesn't end up in the new list
- After a failure, it goes on by scrolling or with a button, and not in an endless loop

## Design
The state is small: how many rows, which page is on its way, and whether the end was reached. Everything else follows from it, so there is nothing that could contradict itself.

Numbers for each refresh are one way to recognize late answers. In Kotlin and Swift, you would cancel the running task instead. But a canceled request can already have arrived, so the check is worth it anyway.

With page numbers, a new entry at the top shifts all others, and one of them is shown twice. So servers should rather give a cursor: "20 more after this one". The client then looks the same.

## Kotlin
```kotlin
class Pager(private val size: Int, private val ahead: Int) {
    private var rows = 0
    private var next = 0
    private var waiting: Int? = 0
    private var hasMore = true
    private var refreshes = 0

    fun seen(index: Int): Int {
        if (waiting != null || !hasMore || rows - 1 - index >= ahead) return -1
        waiting = next
        return next
    }

    fun loaded(page: Int, count: Int): Int {
        if (page == waiting) {
            waiting = null
            next = page + 1
            rows += count
            hasMore = count == size
        }
        return rows
    }

    fun failed(page: Int) {
        if (page == waiting) waiting = null
    }

    fun refresh(): Int {
        rows = 0
        hasMore = true
        next = ++refreshes * 1000
        waiting = next
        return next
    }

    fun total(): Int = rows
}
```

## Python
```python
class Pager:
    def __init__(self, size, ahead):
        self.size, self.ahead = size, ahead
        self.start = 0
        self.pages = []
        self.busy = True

    def expected(self):
        return self.start + len(self.pages)

    def total(self):
        return sum(self.pages)

    def seen(self, index):
        ended = self.pages and self.pages[-1] < self.size
        if self.busy or ended or self.total() - index - 1 >= self.ahead:
            return -1
        self.busy = True
        return self.expected()

    def loaded(self, page, count):
        if self.busy and page == self.expected():
            self.pages.append(count)
            self.busy = False
        return self.total()

    def failed(self, page):
        if self.busy and page == self.expected():
            self.busy = False

    def refresh(self):
        self.start += 1000
        self.pages, self.busy = [], True
        return self.start
```

## Tests
```js
return [[10, 4, 60], [20, 10, 200], [5, 8, 400]].map(([size, ahead, count]) => {
    let [start, next, rows] = [0, 0, 0];
    return [[size, ahead], r.many(count, () => {
        const kind = r.next();
        if(kind < 0.4) {
            const page = r.chance(0.8) ? start + next : start + r.int(-1, 1) * 1000 + r.int(0, 3);
            const got = r.chance(0.85) ? size : r.int(0, size - 1);
            if(page === start + next) { next++; rows += got; }
            return `loaded ${Math.max(0, page)} ${got}`;
        }
        if(kind < 0.5) return `failed ${start + next}`;
        if(kind < 0.53) { [start, next, rows] = [start + 1000, 0, 0]; return 'refresh'; }
        if(kind < 0.6) return 'total';
        return `seen ${r.int(0, Math.max(1, rows - 1))}`;
    })];
});
```
=====
# The Old Answer Comes Last
easy | Networking, Time
class SearchBox(int pause)
type(int time, string text) void
tick(int time) string
answer(string text, string result) bool
shown() string

Somebody types "phone" into a search box. Without care, this is five requests, and if the answer for "pho" arrives last, it stays on the screen.

- `type(time, text)`: at this millisecond, the box has this text.
- `tick(time)`: returns the text to ask the server for, if nothing was typed for at least `pause` milliseconds, or `none`. Each text is asked for once. If the box has the text that was last asked for again, there is nothing to ask either. The text `-` stands for an empty box: for this, nothing is asked, and `shown` is emptied as soon as it's typed.
- `answer(text, result)`: an answer from the server. Return whether it is shown: only if it is for the text that the box has now.
- `shown()`: what is on the screen, or `none`. Old results stay there until new ones come, or the box is empty.

Times never go back.

## Sample
[300]
type 0 ph
type 100 phone
tick 350
tick 400
answer ph 2-results
answer phone 9-results
type 500 -
shown

## Checklist
- Waits for a short pause, such as 300 milliseconds
- Drops an answer if the text has changed in the meantime
- Also handles the empty box, and a search without any results

## Design
There are two separate problems. *Debouncing* saves requests, and the check in `answer` prevents wrong results. With only the first, an old answer can still win, since nobody promises that answers arrive in order.

In Kotlin, it is `debounce(300)` and `flatMapLatest` on a flow, in Swift `debounce` from Combine or a canceled `Task`, and in RxJS `debounceTime` and `switchMap`. It is good to know what these words do before using them.

## Kotlin
```kotlin
class SearchBox(private val pause: Int) {
    private var text = "-"
    private var typedAt = 0
    private var asked = "-"
    private var shown = "none"

    fun type(time: Int, text: String) {
        this.text = text
        typedAt = time
        if (text == "-") {
            shown = "none"
            asked = "-"
        }
    }

    fun tick(time: Int): String {
        if (text == asked || time - typedAt < pause) return "none"
        asked = text
        return text
    }

    fun answer(text: String, result: String): Boolean {
        if (text != this.text || text == "-") return false
        shown = result
        return true
    }

    fun shown(): String = shown
}
```

## Python
```python
class SearchBox:
    def __init__(self, pause):
        self.pause = pause
        self.text, self.ready_at = None, 0
        self.last, self.result = None, "none"

    def type(self, time, text):
        self.text, self.ready_at = text, time + self.pause
        if text == "-":
            self.text = self.last = None
            self.result = "none"

    def tick(self, time):
        if self.text is None or self.text == self.last or time < self.ready_at:
            return "none"
        self.last = self.text
        return self.text

    def answer(self, text, result):
        fits = self.text is not None and text == self.text
        if fits:
            self.result = result
        return fits

    def shown(self):
        return self.result
```

## Tests
```js
return [[300, 60], [200, 200], [100, 400]].map(([pause, count]) => {
    let time = 0;
    const word = () => r.pick(['p', 'ph', 'pho', 'phone']);
    return [[pause], r.many(count, i => {
        time += r.int(0, pause);
        return r.pick([() => `type ${time} ${r.chance(0.15) ? '-' : word()}`, () => `tick ${time}`, () => `tick ${time}`, () => `answer ${word()} r${i}`, () => 'shown'])();
    })];
});
```
=====
# Written on the Train
medium | Offline, Queues
class Outbox()
save(int note, string text) void
remove(int note) void
pending() string[]
send() string
result(string outcome) void

Somebody edits notes on a train, without a connection. Everything works at once, and the app sends it later.

Changes wait in a queue, as `id:text`, or `id:-` for a removed note. Texts never are `-`.

- `save(note, text)` and `remove(note)`: put the change at the end. If a change of the same note is waiting already, the new one takes *its place* in the queue, since only the last state matters. A change that is just being sent isn't touched any more: then the new one goes to the end.
- `pending()`: everything that is waiting, in order, with what is being sent first, or `["nothing"]`.
- `send()`: begins to send the first one, and returns it. Returns `none` if there is nothing, or if one is on its way already.
- `result(outcome)`: how it ended. With `ok`, it is done. With `offline`, it is waiting again in front, unless a newer change of the same note is there: then only the newer one stays, in its place. With `refused`, the server will never accept it, so it's dropped. `result` is only called if one is on its way.

## Sample
[]
save 1 milk
save 2 call
save 1 milk,eggs
pending
send
save 1 bread
result offline
pending
send
result ok
pending

## Checklist
- The screen shows the change at once, and the queue survives a restart of the app
- A change that the server refuses doesn't block all others for ever
- Each change has a key, so that sending it twice does no harm

## Design
The change on its way is kept apart from the queue. That answers the hard question by itself: *what if somebody edits a note while its old text is being sent?*

Look at the three results. `offline` says nothing about the change, so it stays. `refused` is about the change itself, and trying again would block the queue. If both are treated alike, either data gets lost or nothing is ever sent again.

And there is a fourth case: the server has saved it, but the answer got lost. The app sends it again, so the server has to recognize the same change by a key.

## Kotlin
```kotlin
class Outbox {
    private class Change(val note: Int, val text: String) {
        override fun toString() = "$note:$text"
    }

    private val waiting = mutableListOf<Change>()
    private var sending: Change? = null

    private fun add(change: Change) {
        val at = waiting.indexOfFirst { it.note == change.note }
        if (at >= 0) waiting[at] = change else waiting.add(change)
    }

    fun save(note: Int, text: String) = add(Change(note, text))
    fun remove(note: Int) = add(Change(note, "-"))

    fun pending(): List<String> = (listOfNotNull(sending) + waiting).map { it.toString() }.ifEmpty { listOf("nothing") }

    fun send(): String {
        if (sending != null || waiting.isEmpty()) return "none"
        return waiting.removeAt(0).also { sending = it }.toString()
    }

    fun result(outcome: String) {
        val change = sending ?: return
        sending = null
        if (outcome == "offline" && waiting.none { it.note == change.note }) waiting.add(0, change)
    }
}
```

## Python
```python
class Outbox:
    def __init__(self):
        self.queue = {}  # remembers the order, also if a value changes
        self.busy = None

    def save(self, note, text):
        self.queue[note] = text

    def remove(self, note):
        self.queue[note] = "-"

    def pending(self):
        both = ([self.busy] if self.busy else []) + list(self.queue.items())
        return [f"{note}:{text}" for note, text in both] or ["nothing"]

    def send(self):
        if self.busy or not self.queue:
            return "none"
        note = next(iter(self.queue))
        self.busy = (note, self.queue.pop(note))
        return f"{note}:{self.busy[1]}"

    def result(self, outcome):
        (note, text), self.busy = self.busy, None
        if outcome == "offline" and note not in self.queue:
            self.queue = {note: text, **self.queue}
```

## Tests
```js
return [40, 150, 400].map(count => {
    let [waiting, sending] = [new Set(), null];
    return [[], r.many(count, i => {
        if(sending !== null && r.chance(0.4)) {
            const outcome = r.pick(['ok', 'offline', 'refused']);
            if(outcome === 'offline' && !waiting.has(sending)) waiting = new Set([sending, ...waiting]);
            sending = null;
            return `result ${outcome}`;
        }
        if(r.chance(0.25)) {
            if(sending === null && waiting.size > 0) { sending = [...waiting][0]; waiting.delete(sending); }
            return 'send';
        }
        if(r.chance(0.3)) return 'pending';
        const note = r.int(1, 6);
        waiting.add(note);
        return r.chance(0.25) ? `remove ${note}` : `save ${note} t${i}`;
    })];
});
```
=====
# Two Phones, One Note
medium | Offline, Integration, Conflicts
class SyncedNote(string title, string body)
edit(string device, string field, string value) void
sync(string device) string
read(string device) string[]

A note has a `title` and a `body`, and somebody edits it on a phone and a tablet, both without a connection for hours.

There is one copy on the server, with a version for each field, which begins at 1. Each device has a copy, too. The first time that a device appears in any call, it gets the note as the server has it now.

- `edit(device, field, value)`: changes the copy of this device only.
- `sync(device)`: brings the device and the server together, field by field, first the title:
  - Changed on the device since its last sync, and not on the server: the server takes it, and the version grows by 1.
  - Changed on the server only: the device takes it.
  - Changed on both: if the values are the same, nothing is wrong, and the version stays. If not, the server keeps its value, the device takes it, and this is a conflict.

  Returns `ok`, or the fields with a conflict, such as `title` or `title+body`.
- `read(device)`: the title and the body on this device.

An edit that sets a field to the value that it already has on this device isn't a change. If a field was changed and then set back to what it was at the last sync, it isn't one either.

## Sample
["List","milk"]
edit phone title Shopping
edit tablet body eggs
sync phone
sync tablet
read tablet
edit phone body bread
edit tablet body fish
sync tablet
sync phone
read phone

## Checklist
- Remembers how the note looked at the last sync, or it can't tell who has changed something
- Works field by field, so that two people who change different things don't disturb each other
- Shows a conflict to the user, and doesn't just throw away their text

## Design
Each device needs three things for each field: its value, the value at the last sync, and the version at that time. *Changed here* compares the first two, and *changed there* compares versions.

Times of the devices would be simpler, and wrong: clocks of phones differ, and users change them. Versions are given by the server, and count.

What is thrown away here should be kept in a real app, such as a note "Conflict of March 3". For texts that several people write at once, there are data types that can always be merged, so-called CRDTs.

## Kotlin
```kotlin
class SyncedNote(title: String, body: String) {
    private data class Field(val value: String, val version: Int)
    private class Copy(var base: Field) { var value = base.value }

    private val server = linkedMapOf("title" to Field(title, 1), "body" to Field(body, 1))
    private val devices = mutableMapOf<String, Map<String, Copy>>()

    private fun copiesOf(device: String) = devices.getOrPut(device) { server.mapValues { Copy(it.value) } }

    fun edit(device: String, field: String, value: String) { copiesOf(device).getValue(field).value = value }

    fun sync(device: String): String {
        val conflicts = mutableListOf<String>()
        for ((name, copy) in copiesOf(device)) {
            val theirs = server.getValue(name)
            val changedHere = copy.value != copy.base.value
            val changedThere = theirs.version != copy.base.version
            if (changedHere && !changedThere) {
                server[name] = Field(copy.value, theirs.version + 1)
            } else if (changedHere && copy.value != theirs.value) {
                conflicts.add(name)
            }
            copy.base = server.getValue(name)
            copy.value = copy.base.value
        }
        return if (conflicts.isEmpty()) "ok" else conflicts.joinToString("+")
    }

    fun read(device: String): List<String> = copiesOf(device).values.map { it.value }
}
```

## Python
```python
class SyncedNote:
    def __init__(self, title, body):
        self.server = {"title": (1, title), "body": (1, body)}
        self.base, self.mine = {}, {}

    def meet(self, device):
        if device not in self.base:
            self.base[device] = dict(self.server)
            self.mine[device] = {name: value for name, (_, value) in self.server.items()}
        return self.base[device], self.mine[device]

    def edit(self, device, field, value):
        self.meet(device)[1][field] = value

    def sync(self, device):
        base, mine = self.meet(device)
        conflicts = []
        for name in ("title", "body"):
            version, value = self.server[name]
            if mine[name] != base[name][1]:
                if version == base[name][0]:
                    self.server[name] = (version + 1, mine[name])
                elif mine[name] != value:
                    conflicts.append(name)
            base[name] = self.server[name]
            mine[name] = self.server[name][1]
        return "+".join(conflicts) or "ok"

    def read(self, device):
        mine = self.meet(device)[1]
        return [mine["title"], mine["body"]]
```

## Tests
```js
const device = () => r.pick(['phone', 'tablet', 'laptop']);
return [40, 120, 400].map(count => [['A', 'B'], callsOf(r, count, [[4, () => `edit ${device()} ${r.pick(['title', 'body'])} ${r.pick(['A', 'B', 'C', 'D', 'E'])}`], [3, () => `sync ${device()}`], [2, () => `read ${device()}`]])]);
```
=====
# First the Heart, Then the Server
medium | State, Networking
class LikeButton(int likes, string mine)
tap() string
answer(string outcome) string
show() string

Somebody taps the heart, and it turns red at once, before the server has answered. Almost always, this is right. Write what happens if it isn't, or if they tap quickly several times.

`mine` is `yes` if the user already likes it. At first, the server has saved exactly this.

- `tap()`: turns the heart around. Returns what to send now, `like` or `unlike`, or `none` if a request is on its way. There is never more than one.
- `answer(outcome)`: how the request has ended, and only called if there is one.
  - With `ok`, the server has saved it. If the heart looks different by now, return what to send next.
  - With `error`, the heart goes back to what the server has saved, whatever was tapped in the meantime, and nothing is sent.

  Returns what to send now, or `none`.
- `show()`: what is on the screen: the number of likes, and `yes` or `no`, as in `12:yes`.

## Sample
[11, "no"]
tap
show
tap
tap
tap
show
answer ok
answer error
show

## Checklist
- Shows the result at once, and takes it back if the server refuses
- Many quick taps don't send as many requests, and the last one counts
- The number and the heart can never contradict each other

## Design
Two values are enough: what the server has, and what the user wants. The number on the screen follows from both, so it's calculated, and never counted up or down. Most bugs in such buttons come from a counter that lives its own life.

After an answer, *wanted ≠ saved* says whether something is left to send. Five taps during one request become one more request, or none.

Use this for small things that can be undone. Nobody wants to see "Paid" and then "Sorry, not paid".

## Kotlin
```kotlin
class LikeButton(likes: Int, mine: String) {
    private var saved = mine == "yes"
    private var wanted = saved
    private val others = if (saved) likes - 1 else likes
    private var sending: Boolean? = null

    private fun send(): String {
        if (sending != null || wanted == saved) return "none"
        sending = wanted
        return if (wanted) "like" else "unlike"
    }

    fun tap(): String {
        wanted = !wanted
        return send()
    }

    fun answer(outcome: String): String {
        if (outcome == "ok") saved = sending!! else wanted = saved
        sending = null
        return send()
    }

    fun show(): String = if (wanted) "${others + 1}:yes" else "$others:no"
}
```

## Python
```python
class LikeButton:
    def __init__(self, likes, mine):
        self.saved = self.wanted = mine == "yes"
        self.likes = likes  # with what is saved
        self.request = None

    def tap(self):
        self.wanted = not self.wanted
        if self.request is not None:
            return "none"
        self.request = self.wanted
        return "like" if self.wanted else "unlike"

    def answer(self, outcome):
        request, self.request = self.request, None
        if outcome == "error":
            self.wanted = self.saved
            return "none"
        self.likes += request - self.saved
        self.saved = request
        if self.wanted == self.saved:
            return "none"
        self.request = self.wanted
        return "like" if self.wanted else "unlike"

    def show(self):
        return f"{self.likes + self.wanted - self.saved}:{'yes' if self.wanted else 'no'}"
```

## Tests
```js
return [[5, 'no', 40], [1, 'yes', 120], [900, 'yes', 300]].map(([likes, mine, count]) => {
    let [saved, wanted, sending] = [mine === 'yes', mine === 'yes', null];
    const send = () => { if(sending === null && wanted !== saved) sending = wanted; };
    return [[likes, mine], r.many(count, () => {
        if(r.chance(0.3)) return 'show';
        if(sending !== null && r.chance(0.4)) {
            const isOk = r.chance(0.7);
            if(isOk) saved = sending; else wanted = saved;
            sending = null;
            send();
            return `answer ${isOk ? 'ok' : 'error'}`;
        }
        wanted = !wanted;
        send();
        return 'tap';
    })];
});
```
=====
# From the Disk First
medium | Caching, Offline
class Repository(int fresh, int usable)
save(int time, string name, string value) void
open(int time, string name) string
offline(int time, string name) string

An app that shows a white page with a spinning wheel each time feels slow, even if the network is fast. Show what is there, and load the rest behind it.

- `save(time, name, value)`: an answer of the server has arrived at this second, and is written to the disk.
- `open(time, name)`: what the screen does. It depends on the age of what is saved:
  - Younger than `fresh` seconds: `show:value`
  - Otherwise, younger than `usable`: `show:value+load`, so show it, and load the new one quietly
  - Otherwise, or if there is nothing: `wait+load`

  If a load of this name has begun and no `save` for it has come since, it isn't started again: then `+load` is missing.
- `offline(time, name)`: the screen is opened without a connection. If anything is saved, it's shown however old it is, with its age in seconds, as in `old:value:90`. If it's younger than `fresh`, the answer is `show:value`. If there is nothing, it's `empty`. A load that has begun for this name has failed then.

Times never go back.

## Sample
[60, 3600]
open 0 feed
open 1 feed
save 2 feed news
open 50 feed
open 100 feed
open 101 feed
offline 200 feed
open 5000 feed
offline 5000 chat

## Checklist
- The screen reads only from the disk, and the network only writes to it
- Says how old something is if it couldn't be loaded
- Decides for each kind of data how old it may be: an account balance isn't a profile picture

## Design
The name for it is *stale while revalidate*, and HTTP has it too. In apps, the local database is the *single source of truth*: the screen watches it, and whatever comes from the network goes there first. Then there is one way for data to reach the screen, and offline isn't a special case any more.

`fresh` saves requests, and `usable` protects from nonsense. For a price or a balance, both are small.

## Kotlin
```kotlin
class Repository(private val fresh: Int, private val usable: Int) {
    private class Entry(val value: String, val time: Int)

    private val disk = mutableMapOf<String, Entry>()
    private val loading = mutableSetOf<String>()

    fun save(time: Int, name: String, value: String) {
        disk[name] = Entry(value, time)
        loading.remove(name)
    }

    fun open(time: Int, name: String): String {
        val entry = disk[name]
        val age = if (entry == null) usable else time - entry.time
        if (age < fresh) return "show:${entry!!.value}"
        val load = if (loading.add(name)) "+load" else ""
        return (if (age < usable) "show:${entry!!.value}" else "wait") + load
    }

    fun offline(time: Int, name: String): String {
        loading.remove(name)
        val entry = disk[name] ?: return "empty"
        val age = time - entry.time
        return if (age < fresh) "show:${entry.value}" else "old:${entry.value}:$age"
    }
}
```

## Python
```python
class Repository:
    def __init__(self, fresh, usable):
        self.fresh, self.usable = fresh, usable
        self.values, self.times, self.loading = {}, {}, {}

    def save(self, time, name, value):
        self.values[name], self.times[name], self.loading[name] = value, time, False

    def open(self, time, name):
        age = time - self.times.get(name, -float("inf"))
        if age < self.fresh:
            return "show:" + self.values[name]
        answer = "show:" + self.values[name] if age < self.usable else "wait"
        if not self.loading.get(name):
            self.loading[name] = True
            answer += "+load"
        return answer

    def offline(self, time, name):
        self.loading[name] = False
        if name not in self.values:
            return "empty"
        age = time - self.times[name]
        return f"old:{self.values[name]}:{age}" if age >= self.fresh else "show:" + self.values[name]
```

## Tests
```js
return [[30, 300, 50], [60, 200, 150], [10, 1000, 400]].map(([fresh, usable, count]) => {
    let time = 0;
    const name = () => r.pick(['feed', 'chat', 'me']);
    return [[fresh, usable], r.many(count, i => {
        time += r.chance(0.1) ? r.int(0, usable) : r.int(0, fresh);
        return r.pick([() => `save ${time} ${name()} v${i}`, () => `open ${time} ${name()}`, () => `open ${time} ${name()}`, () => `offline ${time} ${name()}`])();
    })];
});
```
=====
# Upload It When There Is Wi-Fi
hard | Background Work, Scheduling
class WorkQueue(int first, int most)
add(string name, string needs) bool
phone(string net, string power) void
next(int time) string
result(int time, string name, string outcome) string

Photos should be uploaded at night, when the phone is charging and has Wi-Fi. Apps give such work to the system, which runs it once the conditions are right, even if the app was closed.

- `add(name, needs)`: work that waits. `needs` has some of `net`, `wifi` and `power` with `+` between them, or is `nothing`. If there is work with this name that hasn't ended, return `false` and keep the old one.
- `phone(net, power)`: how the phone is now. `net` is `none`, `mobile` or `wifi`, and `power` is `plugged` or `battery`. Any net is enough for `net`. At first, it's `none` and `battery`.
- `next(time)`: returns the work to start at this second: of all that is waiting, whose needs are met and whose pause is over, the one that was added first. Returns `none` if there is none. Several can run at once.
- `result(time, name, outcome)`: work that was running has ended, with `ok`, `retry` or `fail`. After `retry`, it waits again, with a pause of `first` seconds, which doubles with each further `retry` of this work. After `most` tries, it gives up. Returns `done`, `failed`, or `again:` with the second from which on it may run.

## Sample
[30, 3]
add photos wifi+power
add likes net
add photos net
phone mobile battery
next 0
next 1
result 5 likes retry
next 20
next 35
phone wifi plugged
next 36
result 40 photos ok
result 41 likes retry

## Checklist
- The same work isn't planned twice
- The pause doubles, and has an end
- The work can be stopped and repeated at any moment without harm

## Design
Every work is in one of two states, waiting or running, with the time from which on it may run. What has ended is gone, so its name can be used again.

On Android, this is `WorkManager` with *constraints*, *unique work* and *exponential backoff*. On iOS, it's `BGTaskScheduler`, and there the system decides much more by itself: it may run your work at night, or never. So nothing that matters to the user may depend only on it.

A second look at `net`: with mobile data, 200 MB of photos can cost somebody real money. `wifi` is the polite choice for large things.

## Kotlin
```kotlin
class WorkQueue(private val first: Int, private val most: Int) {
    private class Work(val name: String, val needs: List<String>) {
        var tries = 0
        var from = 0
        var isRunning = false
    }

    private val all = mutableListOf<Work>()
    private var offers = setOf("nothing")

    fun add(name: String, needs: String): Boolean {
        if (all.any { it.name == name }) return false
        return all.add(Work(name, needs.split("+")))
    }

    fun phone(net: String, power: String) {
        offers = buildSet {
            add("nothing")
            if (net != "none") add("net")
            if (net == "wifi") add("wifi")
            if (power == "plugged") add("power")
        }
    }

    fun next(time: Int): String {
        val work = all.firstOrNull { !it.isRunning && it.from <= time && offers.containsAll(it.needs) } ?: return "none"
        work.isRunning = true
        work.tries++
        return work.name
    }

    fun result(time: Int, name: String, outcome: String): String {
        val work = all.first { it.name == name }
        if (outcome == "retry" && work.tries < most) {
            work.isRunning = false
            work.from = time + (first shl (work.tries - 1))
            return "again:${work.from}"
        }
        all.remove(work)
        return if (outcome == "ok") "done" else "failed"
    }
}
```

## Python
```python
class WorkQueue:
    def __init__(self, first, most):
        self.first, self.most = first, most
        self.work = {}
        self.net, self.power = "none", "battery"

    def add(self, name, needs):
        if name in self.work:
            return False
        self.work[name] = {"needs": needs, "tries": 0, "from": 0, "pause": self.first, "running": False}
        return True

    def phone(self, net, power):
        self.net, self.power = net, power

    def fits(self, needs):
        checks = {"nothing": True, "net": self.net != "none", "wifi": self.net == "wifi", "power": self.power == "plugged"}
        return all(checks[need] for need in needs.split("+"))

    def next(self, time):
        for name, work in self.work.items():
            if not work["running"] and time >= work["from"] and self.fits(work["needs"]):
                work["running"] = True
                work["tries"] += 1
                return name
        return "none"

    def result(self, time, name, outcome):
        work = self.work[name]
        if outcome != "retry" or work["tries"] == self.most:
            del self.work[name]
            return "done" if outcome == "ok" else "failed"
        work.update({"running": False, "from": time + work["pause"], "pause": work["pause"] * 2})
        return f"again:{work['from']}"
```

## Tests
```js
return [[10, 3, 60], [5, 5, 200], [30, 2, 400]].map(([first, most, count]) => {
    let [time, phone] = [0, ['none', 'battery']];
    const works = new Map();
    const fits = needs => needs.every(need => need === 'nothing' || (need === 'net' ? phone[0] !== 'none' : need === 'wifi' ? phone[0] === 'wifi' : phone[1] === 'plugged'));
    return [[first, most], r.many(count, () => {
        time += r.int(0, 6);
        const running = [...works].filter(([, work]) => work.runs);
        const kind = r.next();
        if(running.length > 0 && kind < 0.35) {
            const [name, work] = r.pick(running);
            const outcome = r.pick(['ok', 'retry', 'retry', 'retry', 'fail']);
            if(outcome === 'retry' && work.tries < most) Object.assign(work, { runs: false, from: time + first * 2 ** (work.tries - 1) });
            else works.delete(name);
            return `result ${time} ${name} ${outcome}`;
        }
        if(kind < 0.45) { phone = [r.pick(['none', 'mobile', 'wifi']), r.pick(['plugged', 'battery'])]; return `phone ${phone.join(' ')}`; }
        if(kind < 0.65) {
            const [name, needs] = [`w${r.int(1, 7)}`, r.pick([['nothing'], ['net'], ['wifi'], ['power'], ['wifi', 'power'], ['net', 'power']])];
            if(!works.has(name)) works.set(name, { needs, tries: 0, from: 0, runs: false });
            return `add ${name} ${needs.join('+')}`;
        }
        const found = [...works.values()].find(work => !work.runs && work.from <= time && fits(work.needs));
        if(found) { found.runs = true; found.tries++; }
        return `next ${time}`;
    })];
});
```
=====
# May I Use the Camera?
easy | Permissions, State Machine
class Permissions(int most)
need(string name, string reason) string
answer(string name, string choice) string
settings(string name, string choice) void

An app that asks for the camera, the contacts and the location at its first start gets three times no. Ask when it's needed, and say why.

- `need(name, reason)`: a feature needs this permission now. `reason` is `clear` if everybody understands it, such as the camera for "Scan code", or `unclear`. Returns what the app does:
  - `go`: if it's allowed
  - `explain`: if the reason is unclear or the user has said no before, and it hasn't been explained since their last answer. The app shows a text, and calls `need` again.
  - `ask`: shows the question of the system
  - `open-settings`: if the user has said no `most` times. The system doesn't show the question any more then.
- `answer(name, choice)`: what the user has chosen: `yes`, `once`, or `no`. Returns `go` or `without`: the app goes on without this feature. `once` is enough for this time, and the next `need` has to ask again. It doesn't count as a no.
- `settings(name, choice)`: the user has changed it in the settings of the phone, to `on` or `off`. After `off`, it's as if they had said no `most` times. After `on` it's allowed, and all earlier answers are forgotten.

`answer` is only called after `ask`.

## Sample
[2]
need camera clear
answer camera no
need camera clear
need camera clear
answer camera no
need camera clear
settings camera on
need camera clear
need contacts unclear

## Checklist
- Asks at the moment when the feature is used
- Explains before the system asks, because there are only one or two tries
- The app stays useful without the permission

## Design
For each permission: allowed or not, how often the user has said no, and whether it was explained. Everything else follows.

On iOS, `most` is 1: after the first no, only the settings help. On Android, it is 2. So the explanation *before* the question of the system is worth the work.

Often the best permission is none: the photo picker of the system gives the app exactly the pictures that were chosen, without access to all others.

## Kotlin
```kotlin
class Permissions(private val most: Int) {
    private class State(var isAllowed: Boolean = false, var refused: Int = 0, var isExplained: Boolean = false)

    private val states = mutableMapOf<String, State>()
    private fun stateOf(name: String) = states.getOrPut(name) { State() }

    fun need(name: String, reason: String): String {
        val state = stateOf(name)
        return when {
            state.isAllowed -> "go"
            state.refused >= most -> "open-settings"
            !state.isExplained && (reason == "unclear" || state.refused > 0) -> {
                state.isExplained = true
                "explain"
            }
            else -> "ask"
        }
    }

    fun answer(name: String, choice: String): String {
        val state = stateOf(name)
        state.isExplained = false
        state.isAllowed = choice == "yes"
        if (choice == "no") state.refused++
        return if (choice == "no") "without" else "go"
    }

    fun settings(name: String, choice: String) {
        states[name] = State(isAllowed = choice == "on", refused = if (choice == "on") 0 else most)
    }
}
```

## Python
```python
class Permissions:
    def __init__(self, most):
        self.most = most
        self.allowed, self.explained, self.refused = set(), set(), {}

    def need(self, name, reason):
        refused = self.refused.get(name, 0)
        if name in self.allowed:
            return "go"
        if refused >= self.most:
            return "open-settings"
        if name not in self.explained and (refused or reason == "unclear"):
            self.explained.add(name)
            return "explain"
        return "ask"

    def answer(self, name, choice):
        self.explained.discard(name)
        self.allowed.discard(name)
        if choice == "no":
            self.refused[name] = self.refused.get(name, 0) + 1
            return "without"
        if choice == "yes":
            self.allowed.add(name)
        return "go"

    def settings(self, name, choice):
        self.explained.discard(name)
        self.allowed.discard(name)
        self.refused[name] = self.most
        if choice == "on":
            self.allowed.add(name)
            self.refused[name] = 0
```

## Tests
```js
return [[2, 50], [1, 150], [3, 300]].map(([most, count]) => {
    const states = {};
    const fresh = () => ({ allowed: false, refused: 0, explained: false });
    let asked = null;
    return [[most], r.many(count, () => {
        if(asked) {
            const [name, choice] = [asked, r.pick(['no', 'no', 'no', 'once', 'once', 'yes'])];
            Object.assign(states[name], { explained: false, allowed: choice === 'yes', refused: states[name].refused + (choice === 'no' ? 1 : 0) });
            asked = null;
            return `answer ${name} ${choice}`;
        }
        const name = r.pick(['camera', 'contacts', 'location']);
        const state = states[name] ??= fresh();
        if(r.chance(0.12)) {
            const isOn = r.chance(0.3);
            states[name] = { allowed: isOn, refused: isOn ? 0 : most, explained: false };
            return `settings ${name} ${isOn ? 'on' : 'off'}`;
        }
        const reason = r.pick(['clear', 'unclear']);
        if(!state.allowed && state.refused < most) {
            if(!state.explained && (reason === 'unclear' || state.refused > 0)) state.explained = true;
            else asked = name;
        }
        return `need ${name} ${reason}`;
    })];
});
```
=====
# Saved! Saved! Saved!
easy | State, Life Cycle
class MessageBar(int seconds)
post(int time, string text) void
visible(int time) string
rotate() void
dismiss(int time) void

After saving, a bar says "Saved" for some seconds. Then the user turns the phone, and it says "Saved" again, as the message was kept like any other state, and is shown for each new screen.

Show each message once, one after the other, each for `seconds`.

- `post(time, text)`: a new message. If none is visible, it's shown from now on. Otherwise, it waits behind the others. If the same text is visible or waiting already, ignore it.
- `visible(time)`: the text on the screen at this second, or `none`. A message that is shown from second 10 on for 4 seconds is visible from 10 to 13. At 14, the next one begins, also if nobody asks at that moment.
- `rotate()`: a new screen is made. The message that is visible goes on, and isn't shown from the beginning.
- `dismiss(time)`: the user swipes the visible message away, and the next one begins at once. Without one, nothing happens.

Times never go back.

## Sample
[4]
post 10 saved
post 11 sent
post 11 saved
visible 13
rotate
visible 13
visible 14
dismiss 15
visible 15

## Checklist
- Tells events, which happen once, from state, which is true all the time
- A message belongs to the model and has an end there, so a new screen can't repeat it
- Messages wait for each other instead of covering one another

## Design
The trick is that there is nothing to do in `rotate`. The model knows *when* each message begins, so each new screen only asks "what is visible now?", and time answers it.

Each message gets its beginning once the one before it ends. The waiting ones don't need a timer: `visible` removes whatever is over.

The general rule: *events* such as messages and navigation should be turned into state with an end. Then they survive turning the phone, and can be tested without a screen.

## Kotlin
```kotlin
class MessageBar(private val seconds: Int) {
    private val messages = mutableListOf<String>()
    private var since = 0

    /** Removes all that are over at this time. */
    private fun moveTo(time: Int) {
        while (messages.isNotEmpty() && time >= since + seconds) {
            messages.removeAt(0)
            since += seconds
        }
    }

    fun post(time: Int, text: String) {
        moveTo(time)
        if (text in messages) return
        if (messages.isEmpty()) since = time
        messages.add(text)
    }

    fun visible(time: Int): String {
        moveTo(time)
        return messages.firstOrNull() ?: "none"
    }

    fun rotate() {}

    fun dismiss(time: Int) {
        moveTo(time)
        if (messages.isNotEmpty()) messages.removeAt(0)
        since = time
    }
}
```

## Python
```python
class MessageBar:
    def __init__(self, seconds):
        self.seconds = seconds
        self.plan = []  # [text, begin, end]

    def left(self, time):
        self.plan = [entry for entry in self.plan if entry[2] > time]
        return self.plan

    def post(self, time, text):
        plan = self.left(time)
        if all(entry[0] != text for entry in plan):
            begin = plan[-1][2] if plan else time
            plan.append([text, begin, begin + self.seconds])

    def visible(self, time):
        plan = self.left(time)
        return plan[0][0] if plan else "none"

    def rotate(self):
        pass

    def dismiss(self, time):
        texts = [entry[0] for entry in self.left(time)[1:]]
        self.plan = []
        for i, text in enumerate(texts):
            self.plan.append([text, time + i * self.seconds, time + (i + 1) * self.seconds])
```

## Tests
```js
return [[4, 50], [3, 150], [10, 300]].map(([seconds, count]) => {
    let time = 0;
    return [[seconds], r.many(count, () => {
        time += r.int(0, 3);
        return r.pick([() => `post ${time} ${r.pick(['saved', 'sent', 'error', 'copied'])}`, () => `visible ${time}`, () => `visible ${time}`, () => r.chance(0.5) ? 'rotate' : `dismiss ${time}`])();
    })];
});
```
=====
# Forty Messages in One Minute
medium | Notifications, Time
class Notifier(int start, int end)
open(string chat) void
leave() void
mute(string chat) void
message(int minute, string chat, string sender) string
read(string chat) int

A group chat wakes up at night, and the phone rings forty times. Write what decides about each message.

Minutes count from midnight, from 0 to 1439. It is quiet from minute `start` up to, but not including, minute `end`, and this can go over midnight, as from 1320 to 420. If both are the same, it's never quiet.

- `open(chat)`: the user looks at this chat now, and everything in it is read. `leave()`: they look at none any more.
- `mute(chat)`: this chat is muted, or not any more if it was.
- `message(minute, chat, sender)`: returns the first that fits:
  1. `nothing`, if the chat is open. The message is read then.
  2. `silent:n`, if the chat is muted, or it's quiet now. `n` is the number of unread messages in this chat, with this one.
  3. `sound:sender`, if it's the only unread one
  4. `update:n`, otherwise: the notification that is there gets another number, without a sound.
- `read(chat)`: the user has read it on another device. Returns how many were unread, and the notification disappears.

## Sample
[1320, 420]
message 600 team ann
message 601 team bob
message 1400 mom mom
open team
message 602 team cleo
leave
message 603 team ann
mute team
message 604 team bob
read team

## Checklist
- Groups messages, instead of one notification for each
- Is quiet at night and if the chat is open anyway
- Disappears if it was read on another device

## Design
The order of the rules is the design, and a list of rules is easier to talk about than nested conditions: product managers can read it, too.

Quiet hours over midnight are the classic trap: from 22:00 to 7:00, `start <= now && now < end` is never true. If `start` is larger than `end`, it's *or* instead of *and*.

On Android, each kind of message should have its own *channel*, so that users can silence "Offers" without losing "Messages". If there is only one, they switch off everything.

## Kotlin
```kotlin
class Notifier(private val start: Int, private val end: Int) {
    private val unread = mutableMapOf<String, Int>()
    private val muted = mutableSetOf<String>()
    private var open: String? = null

    private fun isQuiet(minute: Int) = if (start <= end) minute in start until end else minute >= start || minute < end

    fun open(chat: String) {
        open = chat
        unread.remove(chat)
    }

    fun leave() { open = null }
    fun mute(chat: String) { if (!muted.add(chat)) muted.remove(chat) }

    fun message(minute: Int, chat: String, sender: String): String {
        if (chat == open) return "nothing"
        val count = unread.merge(chat, 1, Int::plus)!!
        return when {
            chat in muted || isQuiet(minute) -> "silent:$count"
            count == 1 -> "sound:$sender"
            else -> "update:$count"
        }
    }

    fun read(chat: String): Int = unread.remove(chat) ?: 0
}
```

## Python
```python
class Notifier:
    def __init__(self, start, end):
        self.quiet = set()
        while start != end:
            self.quiet.add(start)
            start = (start + 1) % 1440
        self.counts, self.muted, self.current = {}, set(), None

    def open(self, chat):
        self.current = chat
        self.counts[chat] = 0

    def leave(self):
        self.current = None

    def mute(self, chat):
        self.muted ^= {chat}

    def message(self, minute, chat, sender):
        if chat == self.current:
            return "nothing"
        self.counts[chat] = count = self.counts.get(chat, 0) + 1
        if chat in self.muted or minute in self.quiet:
            return f"silent:{count}"
        return f"sound:{sender}" if count == 1 else f"update:{count}"

    def read(self, chat):
        count, self.counts[chat] = self.counts.get(chat, 0), 0
        return count
```

## Tests
```js
const chat = () => r.pick(['team', 'mom', 'club']);
return [[1320, 420, 60], [600, 840, 200], [300, 300, 200]].map(([from, to, count]) => [[from, to], callsOf(r, count, [[8, () => `message ${r.pick([r.int(0, 1439), from, to, (to + 1439) % 1440])} ${chat()} ${r.pick(['ann', 'bob', 'cleo'])}`], [1, () => `open ${chat()}`], [1, () => 'leave'], [1, () => `mute ${chat()}`], [2, () => `read ${chat()}`]])]);
```
=====
# Steps Since Midnight
medium | Sensors, Life Cycle
class StepCounter()
sensor(int day, int count) int
today(int day) int
best() int

The sensor of a phone counts steps, and never begins anew at midnight: it says how many there were *since the phone was switched on*. After a restart, it begins with 0.

- `sensor(day, count)`: a value of the sensor on this day. Days are numbered, and never go back. Returns the steps of this day so far.
- `today(day)`: the steps that are known for this day, or 0.
- `best()`: the most steps of any day, or 0.

How it is counted:

- The very first value only says where the count stands. There are no steps yet.
- Otherwise, the steps since the last value are the difference. If the value is *smaller* than the last one, the phone was restarted, and the steps are the value itself.
- All of them belong to the day of the new value, as nobody knows when they were made.

## Sample
[]
sensor 1 5000
sensor 1 5600
sensor 2 6000
sensor 2 150
today 1
today 2
best

## Checklist
- Saves the last value, or each start of the app begins at zero
- Recognizes a restart of the phone
- Gets values often enough around midnight, or steps land on the wrong day

## Design
Only the difference between two values means something. So what has to be on the disk is the last value and the sum for each day, and not "the value at midnight", which would be lost with the first restart.

Two restarts between two values, or one after which more steps were made than before, can't be recognized. The time since the last start, which the system knows, helps with this.

In a real app, `Health Connect` on Android and `HealthKit` on iOS count for you, and also know the steps of the watch.

## Kotlin
```kotlin
class StepCounter {
    private val days = mutableMapOf<Int, Int>()
    private var last: Int? = null

    fun sensor(day: Int, count: Int): Int {
        val before = last ?: count
        last = count
        val steps = if (count < before) count else count - before
        return days.merge(day, steps, Int::plus)!!
    }

    fun today(day: Int): Int = days[day] ?: 0
    fun best(): Int = days.values.maxOrNull() ?: 0
}
```

## Python
```python
class StepCounter:
    def __init__(self):
        self.values = []  # (day, steps)
        self.last = None

    def sensor(self, day, count):
        if self.last is None:
            self.last = count
        self.values.append((day, count - self.last if count >= self.last else count))
        self.last = count
        return self.today(day)

    def today(self, day):
        return sum(steps for other, steps in self.values if other == day)

    def best(self):
        return max((self.today(day) for day, _ in self.values), default=0)
```

## Tests
```js
return [30, 100, 300].map(size => {
    let [day, count] = [r.int(1, 9), r.int(0, 9000)];
    return [[], ['best', `today ${day}`, ...r.many(size, () => {
        if(r.chance(0.25)) return 'best';
        if(r.chance(0.3)) return `today ${Math.max(0, day - r.int(0, 2))}`;
        if(r.chance(0.2)) day += r.int(1, 2);
        count = r.chance(0.12) ? r.int(0, 300) : count + r.int(0, 2500);
        return `sensor ${day} ${count}`;
    })]];
});
```
=====
# The Tunnel in the Middle of a Download
medium | Networking, Intervals
class Download(int size, int piece)
next() int[]
got(int start, int bytes) int
missing() int
changed(int size) void

A podcast of 80 MB, and after 70 the train enters a tunnel. Whoever begins again from 0 doesn't understand trains.

A file of `size` bytes is loaded in pieces of `piece` bytes. Only the last one can be shorter.

- `next()`: what to ask for next, as `[first, last]`, both included, as in the HTTP header `Range: bytes=0-999`. This is the first byte that is missing, up to the end of its piece, but only up to the next byte that is already there. Returns `[-1, -1]` if nothing is missing. Calling it again without `got` gives the same answer.
- `got(start, bytes)`: so many bytes have arrived, beginning with `start`. This can be less than asked for if the connection breaks, and it can overlap with what is already there. Returns how many bytes of the file are there, in percent, rounded down.
- `missing()`: the number of bytes that are still missing.
- `changed(size)`: the server says that the file is another one now, with this size. What is there is useless.

## Sample
[2500, 1000]
next
got 0 400
next
got 400 600
got 2000 500
next
got 1000 1000
next
missing

## Checklist
- Saves what has arrived, and goes on there, also after a restart of the app
- Checks with an `ETag` whether the file is still the same
- Only shows 100 percent once everything is there and was checked

## Design
Parts that overlap or touch are joined, so the list of what is there stays short, and the first gap is right after the first part, or at 0.

*Rounded down* is a small courtesy: with normal rounding, a large file says 100% and isn't done yet.

The server has to play along: with `Accept-Ranges: bytes`, and the status `206`. With `If-Range` and the `ETag`, it sends the rest if the file is the same, and otherwise all of it, in one request.

Large downloads belong to the system (`URLSession` in the background, `DownloadManager` or `WorkManager`), so that they go on when the app is closed.

## Kotlin
```kotlin
class Download(private var size: Int, private val piece: Int) {
    /** What is there: from, and the first byte after it. Sorted, and with gaps in between. */
    private var parts = listOf<IntRange>()

    fun next(): List<Int> {
        val from = parts.firstOrNull()?.takeIf { it.first == 0 }?.let { it.last + 1 } ?: 0
        if (from >= size) return listOf(-1, -1)
        val before = parts.firstOrNull { it.first > from }?.first ?: size
        return listOf(from, minOf((from / piece + 1) * piece, before, size) - 1)
    }

    fun got(start: Int, bytes: Int): Int {
        if (bytes > 0) {
            val joined = mutableListOf<IntRange>()
            for (part in (parts + listOf(start..start + bytes - 1)).sortedBy { it.first }) {
                val last = joined.lastOrNull()
                if (last != null && part.first <= last.last + 1) joined[joined.lastIndex] = last.first..maxOf(last.last, part.last)
                else joined.add(part)
            }
            parts = joined
        }
        return ((size - missing()) * 100L / size).toInt()
    }

    fun missing(): Int = size - parts.sumOf { it.last - it.first + 1 }

    fun changed(size: Int) {
        this.size = size
        parts = listOf()
    }
}
```

## Python
```python
class Download:
    def __init__(self, size, piece):
        self.piece = piece
        self.changed(size)

    def changed(self, size):
        self.there = bytearray(size)

    def next(self):
        start = self.there.find(0)
        if start < 0:
            return [-1, -1]
        end = min((start // self.piece + 1) * self.piece, len(self.there))
        taken = self.there.find(1, start, end)
        return [start, (end if taken < 0 else taken) - 1]

    def got(self, start, count):
        self.there[start:start + count] = b"\x01" * count
        return sum(self.there) * 100 // len(self.there)

    def missing(self):
        return self.there.count(0)
```

## Tests
```js
return [[1000, 300, 60], [5003, 500, 150], [777, 50, 250]].map(([start, piece, count]) => {
    let [size, at] = [start, 0];
    return [[size, piece], r.many(count, () => {
        const kind = r.next();
        if(kind < 0.02) { size = r.int(50, start); at = 0; return `changed ${size}`; }
        if(kind < 0.35) return 'next';
        if(kind < 0.45) return 'missing';
        const from = r.chance(0.6) ? Math.min(at, size - 1) : r.int(0, size - 1);
        const bytes = Math.min(size - from, r.chance(0.1) ? 0 : r.int(1, r.pick([20, piece])));
        if(from === at) at += bytes;
        return `got ${from} ${bytes}`;
    })];
});
```
=====
# Who Still Holds the Screen?
medium | Memory, Graphs
class LeakFinder()
hold(string owner, string thing) void
release(string owner, string thing) void
close(string screen) void
leaks() string[]
path(string screen) string[]

A screen was closed, but its memory isn't freed, because something still holds it: a timer, a listener, or a callback. After the tenth time, the app crashes. Write what tools such as LeakCanary do.

Things in memory hold each other. Whatever can be reached from `root` stays, and everything else is cleaned up by the system.

- `hold(owner, thing)`: the owner now holds this thing. Doing it twice changes nothing.
- `release(owner, thing)`: it doesn't any more, if it did.
- `close(screen)`: the user has closed this screen, so nobody should hold it from now on.
- `leaks()`: all closed screens that can still be reached, sorted by name, or `["none"]`.
- `path(screen)`: the shortest way from `root` to this screen, with both ends, or `["none"]`. If there are several, take the one that comes first in the alphabet, compared name by name.

## Sample
[]
hold root app
hold app timer
hold timer profile
hold profile photo
hold photo profile
close profile
leaks
path profile
release app timer
leaks

## Checklist
- Ends what it has begun: listeners, timers and tasks are released when the screen closes
- Long-lived objects don't hold screens
- Knows that on iOS, two objects that hold each other are never freed

## Design
Search breadth-first from `root`, and look at the neighbors in the order of the alphabet: the first way that reaches a thing is then the shortest, and the first in the alphabet among these.

The way is what you need to repair it: `root → app → timer → profile` says that the timer wasn't stopped.

The sample has a circle of `profile` and `photo`. Android's garbage collector looks from the roots, so it frees both. Swift counts references: both have one, so neither is ever freed. That is what `weak` is for.

## Kotlin
```kotlin
class LeakFinder {
    private val held = mutableMapOf<String, TreeSet<String>>()
    private val closed = TreeSet<String>()

    fun hold(owner: String, thing: String) { held.getOrPut(owner) { TreeSet() }.add(thing) }
    fun release(owner: String, thing: String) { held[owner]?.remove(thing) }
    fun close(screen: String) { closed.add(screen) }

    /** Everything that can be reached, and from where. */
    private fun reach(): Map<String, String> {
        val from = linkedMapOf("root" to "")
        val waiting = ArrayDeque(listOf("root"))
        while (waiting.isNotEmpty()) {
            val owner = waiting.removeFirst()
            for (thing in held[owner].orEmpty()) if (from.putIfAbsent(thing, owner) == null) waiting.add(thing)
        }
        return from
    }

    fun leaks(): List<String> {
        val from = reach()
        return closed.filter { it in from }.ifEmpty { listOf("none") }
    }

    fun path(screen: String): List<String> {
        val from = reach()
        if (screen !in from) return listOf("none")
        return generateSequence(screen) { from[it]?.ifEmpty { null } }.toList().reversed()
    }
}
```

## Python
```python
class LeakFinder:
    def __init__(self):
        self.edges, self.closed = set(), set()

    def hold(self, owner, thing):
        self.edges.add((owner, thing))

    def release(self, owner, thing):
        self.edges.discard((owner, thing))

    def close(self, screen):
        self.closed.add(screen)

    def ways(self):
        ways, layer = {"root": ["root"]}, [["root"]]
        while layer:
            longer = sorted(way + [thing] for way in layer for owner, thing in self.edges if owner == way[-1] and thing not in ways)
            layer = []
            for way in longer:
                if way[-1] not in ways:
                    ways[way[-1]] = way
                    layer.append(way)
        return ways

    def leaks(self):
        ways = self.ways()
        return sorted(screen for screen in self.closed if screen in ways) or ["none"]

    def path(self, screen):
        return self.ways().get(screen, ["none"])
```

## Tests
```js
const NAMES = ['app', 'timer', 'bus', 'cache', 'model', 'feed', 'photo', 'chat', 'login'];
return [40, 120, 300].map(count => {
    const held = [];
    return [[], r.many(count, () => {
        const kind = r.next();
        if(kind < 0.45 || held.length === 0) { held.push([r.pick(['root', ...NAMES]), r.pick(NAMES)]); return `hold ${held.at(-1).join(' ')}`; }
        if(kind < 0.72) return `release ${held.splice(r.int(0, held.length - 1), 1)[0].join(' ')}`;
        if(kind < 0.78) return `close ${r.pick(NAMES.slice(5))}`;
        return kind < 0.88 ? 'leaks' : `path ${r.pick(NAMES)}`;
    })];
});
```
=====
# From Version 3 to Version 9
medium | Databases, Graphs
class Migrations()
step(int before, int after, int cost) bool
plan(int before, int after) int[]

Somebody hasn't updated the app for two years. Their phone has a database of version 3, and the app needs version 9. All their notes have to be there afterwards.

- `step(before, after, cost)`: there is code that brings the database from one version to another, and takes so many milliseconds. If there is a step for this pair already, the new one replaces it, and the answer is `true`, otherwise `false`. Steps always go up, or the answer is `false` and nothing is saved.
- `plan(before, after)`: the versions to go through, with both ends, so that it takes the least time. If several ways take equally long, take the one with the fewest steps, and then the one whose next version is the largest, looking from the beginning. Return `[-1]` if there is no way, and `[before]` if both are the same.

## Sample
[]
step 3 4 10
step 4 9 50
step 3 9 200
step 9 3 1
plan 3 9
step 3 9 60
plan 3 9
plan 5 9
plan 7 7

## Checklist
- Tests each step with a database of the old version, with data in it
- Never deletes the data of users because a step is missing
- Runs a step completely or not at all, in a transaction

## Design
Versions are nodes, and steps are edges that only go up. So going through the versions from the goal downwards is enough, and no queue is needed. Each version remembers its best next one.

Room on Android looks for such a way too, and takes the longest steps first. If there is none, it crashes at the start, unless `fallbackToDestructiveMigration` is set. This one deletes everything, and is meant for apps whose data can be loaded again.

Apps live with *all* versions that were ever released. On a server, you migrate one database, and here a million, each from another starting point, and without anybody watching.

## Kotlin
```kotlin
class Migrations {
    private class Way(val cost: Int, val steps: Int, val next: Int)

    private val costs = TreeMap<Int, MutableMap<Int, Int>>()

    fun step(before: Int, after: Int, cost: Int): Boolean {
        if (after <= before) return false
        return costs.getOrPut(before) { mutableMapOf() }.put(after, cost) != null
    }

    fun plan(before: Int, after: Int): List<Int> {
        val best = mutableMapOf(after to Way(0, 0, after))
        for ((version, steps) in costs.descendingMap()) {
            if (version !in before until after) continue
            steps.mapNotNull { (next, cost) -> best[next]?.let { Way(cost + it.cost, it.steps + 1, next) } }
                .minWithOrNull(compareBy({ it.cost }, { it.steps }, { -it.next }))
                ?.let { best[version] = it }
        }
        if (before !in best) return listOf(-1)
        return generateSequence(before) { if (it == after) null else best.getValue(it).next }.toList()
    }
}
```

## Python
```python
import heapq

class Migrations:
    def __init__(self):
        self.costs = {}

    def step(self, start, end, cost):
        if end <= start:
            return False
        known = (start, end) in self.costs
        self.costs[start, end] = cost
        return known

    def plan(self, start, end):
        # A heap with the whole way. Larger versions come first among equals
        waiting, seen = [(0, 0, [-start])], set()
        while waiting:
            cost, steps, way = heapq.heappop(waiting)
            now = -way[-1]
            if now == end:
                return [-version for version in way]
            if now in seen:
                continue
            seen.add(now)
            for (a, b), more in self.costs.items():
                if a == now and b <= end:
                    heapq.heappush(waiting, (cost + more, steps + 1, way + [-b]))
        return [-1]
```

## Tests
```js
return [[8, 60], [12, 200], [20, 300]].map(([versions, count]) => [[], callsOf(r, count, [[3, () => `step ${r.int(1, versions)} ${r.int(1, versions)} ${r.int(1, 6) * 10}`], [2, () => { const [a, b] = r.ints(2, 1, versions); return `plan ${Math.min(a, b)} ${Math.max(a, b)}`; }]])]);
```
=====
# Deleted, or Not Yet
easy | State, Time
class UndoList(string[] items)
swipe(int time, string item) void
undo(int time) bool
shown(int time) string[]
sent(int time) string[]

Somebody swipes a mail away, and a bar offers "Undo" for 5 seconds. Only then is it really deleted on the server.

- `swipe(time, item)`: the item disappears at once. If another one is still waiting to be deleted, that one is deleted for good now, since there is only one bar. An item that isn't shown is ignored, and then nothing else happens either.
- `undo(time)`: brings the last one back to its old place, if less than 5 seconds have passed. Returns whether there was one.
- `shown(time)`: the items on the screen in their order, or `["empty"]`.
- `sent(time)`: the items that were deleted for good up to this second, in the order in which this happened, or `["none"]`.

An item that was swiped at second 10 is deleted for good at second 15. Times never go back.

## Sample
[["a","b","c"]]
swipe 10 b
shown 11
undo 14
shown 14
swipe 20 a
swipe 22 c
sent 22
undo 27
sent 27

## Checklist
- The item disappears at once, and is deleted later
- It still gets deleted if the user closes the app in these seconds
- "Undo" instead of "Are you sure?", which people click away without reading

## Design
The list itself stays untouched, and only remembers which item is hidden. So bringing it back to its place costs nothing. Who takes it out has to remember where it was, and what if the list has changed since?

*Undo* is better than a question: nine of ten times, people do want to delete it, and the question costs them a tap each time.

The dangerous moment is closing the app within the 5 seconds. So write "to be deleted" to the disk right away, and do it at the next start if necessary.

## Kotlin
```kotlin
class UndoList(items: List<String>) {
    private val items = items.toMutableList()
    private val sent = mutableListOf<String>()
    private var waiting: Pair<String, Int>? = null

    private fun finish() {
        val (item, _) = waiting ?: return
        items.remove(item)
        sent.add(item)
        waiting = null
    }

    private fun moveTo(time: Int) { if ((waiting?.second ?: time) + 5 <= time) finish() }

    fun swipe(time: Int, item: String) {
        moveTo(time)
        if (item !in items || item == waiting?.first) return
        finish()
        waiting = item to time
    }

    fun undo(time: Int): Boolean {
        moveTo(time)
        return (waiting != null).also { waiting = null }
    }

    fun shown(time: Int): List<String> {
        moveTo(time)
        return items.filter { it != waiting?.first }.ifEmpty { listOf("empty") }
    }

    fun sent(time: Int): List<String> {
        moveTo(time)
        return sent.toList().ifEmpty { listOf("none") }
    }
}
```

## Python
```python
class UndoList:
    def __init__(self, items):
        self.items = items
        self.gone = {}  # when each one is deleted for good

    def hidden(self, time):
        return [item for item, end in self.gone.items() if end > time]

    def swipe(self, time, item):
        if item in self.items and item not in self.gone:
            for other in self.hidden(time):
                self.gone[other] = time
            self.gone[item] = time + 5

    def undo(self, time):
        waiting = self.hidden(time)
        for item in waiting:
            del self.gone[item]
        return bool(waiting)

    def shown(self, time):
        return [item for item in self.items if item not in self.gone] or ["empty"]

    def sent(self, time):
        return [item for item, end in self.gone.items() if end <= time] or ["none"]
```

## Tests
```js
return [[5, 30], [12, 60], [30, 150]].map(([size, count]) => {
    const items = r.distinctTexts(size, 2, 4);
    let time = 0;
    return [[items], r.many(count, () => {
        time += r.int(0, 3);
        return r.pick([() => `swipe ${time} ${r.pick(items)}`, () => `undo ${time}`, () => `shown ${time}`, () => `sent ${time}`])();
    })];
});
```
=====
# Sixteen Milliseconds
easy | Performance
class FrameMeter(int rate)
frame(int micros) bool
dropped() int
worst(int count) int
isSmooth(int percent) bool

A screen with 60 pictures per second has 16.7 milliseconds for each. If the app needs longer, the old one stays, and the list stutters.

`rate` is the number of pictures per second. Each has the same time, which is `1000000 / rate` microseconds, rounded down.

- `frame(micros)`: making this picture took so many microseconds. Returns whether it was in time: at most the time for one.
- `dropped()`: how many pictures were missed in total. One that takes more than one period misses one, with more than two periods it misses two, and so on.
- `worst(count)`: the longest time among the last `count` pictures, or among all if there are fewer, or 0.
- `isSmooth(percent)`: whether at least this share of all pictures was in time. Without any, it is smooth.

## Sample
[60]
frame 9000
frame 16666
frame 16667
frame 40000
dropped
worst 2
isSmooth 50
isSmooth 51

## Checklist
- Measures on a slow phone, and with a release build
- Looks at the worst pictures, and not at the average
- Keeps files, databases, JSON and large pictures away from the main thread

## Design
An average of 9 milliseconds looks wonderful, and still has one picture with 200 in it, which everybody sees. So count the misses, and look at the slowest.

With 120 pictures per second, there are 8.3 milliseconds. What was smooth on last year's phone may stutter on a better one.

Real tools are Perfetto and *Macrobenchmark* on Android, Instruments on iOS, and DevTools for Flutter and React Native.

## Kotlin
```kotlin
class FrameMeter(rate: Int) {
    private val period = 1_000_000 / rate
    private val frames = mutableListOf<Int>()

    /** How many pictures were missed while this one was made. */
    private fun missed(micros: Int) = maxOf(0, (micros - 1) / period)

    fun frame(micros: Int): Boolean {
        frames.add(micros)
        return micros <= period
    }

    fun dropped(): Int = frames.sumOf { missed(it) }
    fun worst(count: Int): Int = frames.takeLast(count).maxOrNull() ?: 0
    fun isSmooth(percent: Int): Boolean = frames.count { it <= period } * 100 >= percent * frames.size
}
```

## Python
```python
class FrameMeter:
    def __init__(self, rate):
        self.period = 1000000 // rate
        self.times, self.lost, self.good = [], 0, 0

    def frame(self, micros):
        self.times.append(micros)
        in_time = micros <= self.period
        self.good += in_time
        while micros > self.period:
            micros -= self.period
            self.lost += 1
        return in_time

    def dropped(self):
        return self.lost

    def worst(self, count):
        return max(self.times[-count:], default=0)

    def isSmooth(self, percent):
        return self.good * 100 >= percent * len(self.times)
```

## Tests
```js
return [[60, 50], [120, 150], [90, 400]].map(([rate, count]) => {
    const period = Math.floor(1000000 / rate);
    return [[rate], ['worst 3', 'isSmooth 100', ...callsOf(r, count, [[6, () => `frame ${r.pick([period, period + 1, 2 * period, 2 * period + 1, r.int(1000, period), r.int(1000, period), r.int(period, 5 * period)])}`], [1, () => 'dropped'], [1, () => `worst ${r.int(1, 12)}`], [1, () => `isSmooth ${r.int(30, 80)}`]])]];
});
```
