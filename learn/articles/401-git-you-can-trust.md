# Git: Know What It Does
Software engineering
With three pictures in your head, you never have to copy the folder "just in case" again.
quiz: what-a-branch-is, merge-or-rebase, undo-what-others-already-have, the-lost-commit
---
## 1. A commit is a picture of everything

It has all files, a message, and the id of the commit before. A **branch** is only a name that points to a commit. That's why making one costs nothing.

```mermaid
gitGraph
  commit id: "A"
  commit id: "B"
  branch feature
  commit id: "C"
  commit id: "D"
  checkout main
  commit id: "E"
  merge feature id: "M"
```

## 2. Three places

Your **files** → `git add` → the **index** (what goes into the next commit) → `git commit` → the **history**. `git diff` compares files and index, `git diff --staged` compares index and history.

## 3. Merge or rebase

A **merge** connects two histories, and keeps both as they were. A **rebase** writes your commits again on top of the others, so the history is one line. The rule: rebase only what nobody else has yet.

## Undo, from harmless to dangerous

| You want to | Command |
|---|---|
| Throw away changes in a file | `git restore file` (they are gone) |
| Take a file out of the index | `git restore --staged file` |
| Change the last commit, not pushed yet | `git commit --amend` |
| Take back a commit that others have | `git revert id` |
| Move your branch back, keep the files | `git reset --soft id` |
| Get a lost commit back | `git reflog`, then `git branch rescue id` |

What was committed is hard to lose. What wasn't is easy to lose. So commit often, and tidy up before you push.

## Conflicts

They aren't errors. Two people changed the same lines, and Git doesn't guess. Look at both, ask what each was **for**, and run the tests after it. Small branches that live for a day or two rarely have any.

## A commit worth reading

One change, one commit. The title says what it does ("Stop double bookings when two people press at once"), the text says *why*. In a year, `git blame` leads somebody here, and that somebody is probably you.

## Who broke it?

`git bisect` halves the history: you say "good" or "bad", and it takes 10 tries for 1,000 commits. It only works if each commit runs.
