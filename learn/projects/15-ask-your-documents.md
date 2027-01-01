# Ask Your Own Documents
track: AI engineering
level: medium
hours: 25
skills: search, embeddings, prompts, evaluation
Questions about your own notes or manuals, with an answer that names its source, and with "I don't know" if there is none.
---
It can run for free: with a small model on your own computer, or within the free limit of a provider. Only use documents that you may send there.

```mermaid
flowchart TB
  D[Documents] --> C[Chunks] --> I[(Index)]
  Q[Question] --> I --> T[Best chunks] --> M[Model] --> A[Answer with sources]
```

**Not part of it:** a framework that does all of it. You write the steps yourself, as they are short.

**In an interview, you can talk about** how you know whether the search or the model was wrong, and what you do against instructions hidden in a document.
## test: First the questions
read: is-the-model-any-good
solve: did-the-search-find-it
- [ ] There are 30 questions with the place where the answer is, written before any code
- [ ] Five of them have no answer in the documents
- [ ] One command measures how often the right place is among the first five
## search: Find it
read: text-into-numbers
solve: cut-where-the-text-allows-it, a-chunk-knows-its-headlines, bm25-search
- [ ] Search by words works, with its result
- [ ] Search by meaning works, with its result
- [ ] You know which one is better for which questions
> hint: Look at ten bad results yourself before you change anything. Often, the chunks are cut at the wrong place.
## answer: Answer
read: answers-from-your-own-documents
solve: put-the-pieces-together, is-there-a-source-for-it
- [ ] Each answer names its source, and a click leads there
- [ ] The questions without an answer get "I don't know"
- [ ] A program checks that the sources it names were really given to it
## better: Better
solve: combine-search-results, small-to-find-large-to-read
- [ ] Both searches are combined, and you measured what it brings
- [ ] Each change is in a table, with its result on all 30 questions
- [ ] You know what one question costs, and how long it takes
## safe: Safe to use
read: caching
solve: only-what-you-may-see, orders-hidden-in-a-document
- [ ] Somebody only gets answers from documents they may see, and that is decided before the model
- [ ] An order hidden in a document isn't followed, and there is a test for it
- [ ] Changing one document only computes that one again
