# A Tiny Git
track: Software engineering
level: medium
hours: 20
skills: hashing, files, graphs, command line
Save, compare and branch the files of a folder. After that, Git has no more secrets.
---
Git is a folder full of files whose names are made from their contents, and a few pointers. You build that core: about 500 lines in any language.

```mermaid
flowchart TB
  B[branch main] --> C2[commit 2] --> C1[commit 1]
  C2 --> T[tree] --> F1[file a]
  T --> F2[file b]
```

**Not part of it:** the network, packing, and being compatible with the real one.

**In an interview, you can talk about** why equal files are stored once, what a branch really is, and how two branches find where they parted.
## objects: Save contents by their hash
read: arrays-and-hashing, git-you-can-trust
`init` makes a folder, and `add` stores files below the hash of what is in them.
- [ ] The same content is stored only once, whatever the files are called
- [ ] An object that was stored can be printed again, byte for byte
- [ ] It works with pictures, too, and not only with text
> hint: Use the first two letters of the hash as a folder. A folder with 100,000 files is slow.
## commits: Commits
solve: only-a-pointer
A commit knows a tree of files, its parent, an author and a message.
- [ ] `commit` saves the state, and `log` goes back through all parents
- [ ] `status` tells new, changed and deleted files apart
- [ ] `checkout` of an older commit brings back exactly those files, and refuses if changes would be lost
> hint: Write to a new file first and rename it then. If the computer goes off, either the old or the new one is there.
## branches: Branches
read: graphs
solve: where-the-ways-part
- [ ] A new branch only writes one small file
- [ ] The commit at which two branches parted is found, also after a merge
- [ ] If nothing has happened on the other branch, a merge only moves the pointer
## diff: Compare
read: dynamic-programming
solve: red-and-green-lines, two-people-one-file
- [ ] `diff` shows the lines that were added and removed
- [ ] A merge puts changes at different places together by itself
- [ ] If both changed the same line, both versions are marked in the file, and nobody's work is lost
> hint: The longest common subsequence gives you the lines that stayed.
## ready: Use it
read: tests-you-can-trust
- [ ] Tests make a folder, run commands and look at the files
- [ ] You have kept this project in itself for a week
- [ ] The README explains with one picture what is in the folder
