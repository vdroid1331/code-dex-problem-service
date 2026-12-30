# json-deep-equal
Write a function that says whether two values that came out of `JSON.parse` are the same all the way down.

- Numbers, strings, booleans and `null` are the same if `===` says so.
- Two arrays are the same if they are equally long and the values at each index are the same.
- Two objects are the same if they have the same keys, in any order, and the values of each key are the same.
- An array and an object are never the same.

Don't use a library for it, such as the `isEqual` of lodash.
! Nothing is nested deeper than 1000 levels
# curry
Write a function `curry` that takes a function `fn` and returns a curried version of it.

The curried version can get its arguments in as many calls as one likes. As long as it has fewer arguments than `fn` has parameters, it returns a function that waits for the rest. Once it has all of them, it returns what `fn` returns for them. So for a function with three parameters, `c(1)(2)(3)`, `c(1, 2)(3)` and `c()(1, 2, 3)` all give the same.

In the input, each item of `inputs` has the arguments of one call, one call after the other.
! All parameters of `fn` are written out, and `inputs` has exactly one argument for each
! If `fn` has no parameters, there is one call without arguments
# convert-object-to-json-string
Write a function that turns a value into JSON, without `JSON.stringify`. The value is a string, a number, a boolean, `null`, an array or an object, and those can be nested.

Leave out all spaces that aren't part of a string, and keep the keys of an object in the order of `Object.keys`.
! All strings have only letters and digits
! Nothing is nested deeper than 1000 levels
# promise-pool
Some work has to be done, but only a few things at a time. `functions` is a list of functions that each start something and return a promise for it, and `n` is how many of those promises may be pending at once.

Write a function `promisePool` that calls them in the order of the list, always as early as the limit allows: when one of the promises resolves, the next function is called right away. Return a promise that resolves, with any value, when all of them are done.

The output has the times in milliseconds at which each function was done, and then the time at which your promise resolved.
! No promise is ever rejected
! `n` is at least 1
# array-of-objects-to-matrix
Write a function that turns a list of nested values into a table, as for a spreadsheet.

Each item of `arr` is an object or an array, and becomes one row. Each number, string, boolean or `null` in it belongs into the column whose name is the way to it: all keys and indices from the outside to the inside, with a `.` between them. In `{"a": [7]}`, for example, the 7 belongs into the column `a.0`.

The first row of the result has the names of all columns, in the order that `sort()` gives them. The other rows have the values, and an empty string where the item has nothing for a column. Empty objects and arrays add no column.
! `arr` has at least one item
# throttle
Write a function `throttle` that takes a function `fn` and a time `t` in milliseconds, and returns a version of it that doesn't run too often.

- The first call runs `fn` at once, and starts a break of `t` milliseconds.
- Calls during a break don't run `fn`. Only the arguments of the latest one are kept.
- If there are kept arguments when a break ends, `fn` runs with them right then, and the next break starts. If not, the next call runs at once again.

In the input, each of the `calls` has the time `t` at which your function is called, and its arguments. The output has the times and arguments with which `fn` was called.
! The calls are in the order of their time, and no two come at the same time
# infinite-method-object
Write a function that returns an object on which any method can be called, whatever its name is. Each of them returns its own name as a string, so `obj.hello()` returns `"hello"`.
# immutability-helper
Write a class `ImmutableHelper` that makes changed copies of an object, while the code for the changes looks as if it changes the object itself.

- The constructor gets `obj`, an object or an array that came out of `JSON.parse`.
- `produce(mutator)` calls `mutator` with a stand-in for `obj`, and returns a copy of `obj` with all changes that `mutator` made to the stand-in. The original stays the same, so every call starts from it again.

What `mutator` reads from the stand-in includes the changes that it made before. It only reads and assigns keys: it never deletes any, never calls methods of the stand-in, never assigns objects or arrays, and returns nothing.

`obj` can be large and there can be many calls, so don't copy all of it each time.
# make-object-immutable
Write a function that returns a version of `obj` that can be read as before, but throws when somebody tries to change it, also deep inside of it. `obj` came out of `JSON.parse`.

What is thrown is a string, not an `Error`:

- `Error Modifying: <key>` for assigning a key of an object
- `Error Modifying Index: <index>` for assigning an index of an array
- `Error Calling Method: <name>` for calling one of the methods that change an array: `pop`, `push`, `shift`, `unshift`, `splice`, `sort` and `reverse`

In the input, `fn` gets your version of `obj`. The output has what it returned as `value`, and what was thrown as `error`.
# differences-between-two-objects
Write a function that shows what changed between two values `obj1` and `obj2`, which are objects or arrays that came out of `JSON.parse`.

The result has the keys that both of them have and whose values are different. The indices of an array count as its keys, and the result is always an object.

- If both values of a key are objects, or both are arrays, its value in the result is their differences, found in the same way. Leave the key out if there are none.
- Otherwise its value is the array `[value in obj1, value in obj2]`. That is also so for an array and an object.

Keys that only one of the two has are ignored.
# bind-function-to-context
Give all functions a method `bindPolyfill(obj)`. It returns a function that does the same as the original one, with the same arguments, but in which `this` is always `obj`.

Don't use `Function.prototype.bind` for it.
! `obj` is an object, and not `null`
# deep-merge-of-two-objects
Write a function that merges two values `obj1` and `obj2` that came out of `JSON.parse`.

- If both are objects, the result has all keys of both. For a key that both of them have, merge the two values in the same way.
- If both are arrays, do the same with their indices. So the result is as long as the longer one.
- In all other cases, the result is `obj2`. That is also so for an array and an object.
# query-batching
Asking a server for many keys at once is cheaper than asking for each one alone. Write a class `QueryBatcher` that collects keys for that.

- The constructor gets `queryMultiple`, a function that takes an array of keys and returns a promise for the array of their values, and a time `t` in milliseconds.
- `getValue(key)` returns a promise for the value of this key.

`queryMultiple` may only be called again when `t` milliseconds are over since its last call. If it may be called when `getValue` is called, do so at once with this one key. Otherwise keep the key, and as soon as the time is over, ask for all kept keys in one call, in the order in which they came.

In the input, each of the `calls` has a key, and the time at which `getValue` is called with it. The output has the value of each one, and the time at which its promise resolved.
! All keys are different, and no promise of `queryMultiple` is rejected
# generate-circular-array-values
Write a generator that walks around in the array `arr`, whose last and first item are next to each other.

The first `gen.next()` gives `arr[startIndex]`. Every later call is `gen.next(jump)`: go `jump` items forward from the current one, or backward if `jump` is negative, and give the item you arrive at. Going forward from the last item leads to the first one, and going backward from the first item leads to the last one.

In the input, `steps` has the jumps, one after the other.
! `0 <= startIndex < arr.length`
# next-day
Give all dates a method `nextDay()` that returns the day after this one as text in the form `YYYY-MM-DD`.
! `date` is a valid date in the form `YYYY-MM-DD`
# convert-json-string-to-object
Write a function that reads JSON, without `JSON.parse`. `str` is a string, a number, a boolean, `null`, an array or an object, written as JSON, and those can be nested. Return its value.

There are no spaces outside of strings in `str`, and no escaped characters inside of them.

In the input, `str` is shown without quotes around it.
# array-upper-bound
Give all arrays a method `upperBound(target)`. The array has numbers in ascending order, and some can be there several times. Return the index of the last one that is equal to `target`, or -1 if there is none.

Can you find it without looking at every number?
# undefined-to-null
`JSON.stringify` leaves out keys whose value is `undefined`. To keep them, write a function that returns `obj` with `null` in every place that has `undefined`, also deep inside of it. `obj` is an object or an array.
# convert-callback-based-function-to-promise-based-function
Older functions tell their result to a callback instead of returning a promise. Write a function `promisify` that turns such a function into one that returns a promise.

`fn` gets the callback as its first argument, and then its other arguments. It calls the callback with its result, or with an error as the second argument. The new function gets only the other arguments. Its promise resolves with the result, or is rejected with the error if there is one, no matter what the first argument was then.
# date-range-generator
Write a generator that gives the days from `start` to `end`, including both, in steps of `step` days. So it begins with `start`, and gives `end` only if one of the steps arrives there. All days are text in the form `YYYY-MM-DD`.
! `end` isn't before `start`, and at most 1500 days after it
# create-object-from-two-arrays
Write a function that makes an object from two arrays of the same length: the value of the key `keysArr[i]` is `valuesArr[i]`.

A key that isn't a string is turned into one with `String()`. If a key comes several times, only the first one counts.
# parallel-execution-of-promises-for-individual-results-retrieval
`functions` is a list of functions that each return a promise. Write a function that calls all of them at once, and returns a promise that tells how each one ended.

It resolves when all of them are settled, with an array in the order of `functions`:

- `{ status: "fulfilled", value }` for a promise that resolved with `value`
- `{ status: "rejected", reason }` for a promise that was rejected with `reason`

Don't use `Promise.allSettled` for it. In the output, `t` is the time in milliseconds at which your promise resolved.
# repeat-string
Give all strings a method `replicate(times)` that returns the string `times` times in a row. Don't use `String.prototype.repeat` for it.

Can you do it with only about log(`times`) steps that put two strings together?
# partial-function-with-placeholders
Write a function `partial` that takes a function `fn` and an array `args` with some of its arguments, and returns a function that gets the rest of them later.

An argument `"_"` in `args` only keeps a place free. When the new function is called, its arguments fill these places from left to right, and those that are left over come after all of `args`. Then it returns what `fn` returns for the complete list.

In the input, `restArgs` has the arguments for the new function.
! `restArgs` has at least as many items as there are places to fill
# factorial-generator
Write a generator that gives the factorials 1!, 2!, 3! and so on up to `n`!. The factorial of a number is the product of all numbers from 1 up to it. For `n = 0` it gives only 0!, which is 1.
# array-prototype-foreach
Write your own version of the method `forEach` of arrays. `arr.forEach(callback, context)` calls `callback` for each item from the first to the last, with the item, its index and the whole array. In these calls, `this` is `context`. It returns nothing.

Don't use other methods of arrays for it. The output is the array afterwards, because `callback` can change it.
# custom-interval
Write two functions for an interval that gets slower and slower, or stays as it is.

- `customInterval(fn, delay, period)` calls `fn` again and again. Before the first call it waits `delay` milliseconds, before the second one `delay + period`, before the third one `delay + 2 * period`, and so on. It returns a number that stands for this interval.
- `customClearInterval(id)` stops the interval with this number.

`setTimeout` and `setInterval` return an object in Node.js, not a number. The output has the times at which `fn` was called, until the interval was stopped after `cancelTime` milliseconds.
# delay-the-resolution-of-each-promise
`functions` is a list of functions that each return a promise. Write a function that returns a new list, with a function for each of them that does the same, but whose promise resolves or is rejected `ms` milliseconds later, with the same value or reason.

All functions of your list are called at once. The output has the times in milliseconds at which their promises were settled, together with the value if there is one.
# inversion-of-object
Write a function that swaps the keys and values of `obj`, an object or array whose values are all strings. The indices of an array are its keys, and the result is always an object.

If several keys have the same value, this value gets an array with all of these keys, in their order in `obj`.
# deep-object-filter
Write a function that keeps only a part of `obj`, an object or an array that came out of `JSON.parse`.

`fn` is called with each value inside of it, at any depth, that is neither an object nor an array. Take out all values for which it returns `false`. Then take out all objects and arrays that are empty, also those that only became empty because of that. If nothing is left of `obj` itself, return `undefined`.
