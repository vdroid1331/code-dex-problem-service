# Data Engineer
10 weeks
Data that arrives, is right, and can be computed again.

## SQL first
### sql: SQL that counts right
read: sql-that-counts
plan: Data Engineer / Warm up with SQL: 4
plan: Data Engineer / Joins that lie: 2
Half of each interview is SQL. Practise until a window function needs no more thought.
### loads: SQL for loads
plan: Data Engineer / SQL for loads: 6
read: databases
Doubles, changes, gaps, sessions: what comes up in real loads.

## Pipelines
### pipelines: Pipelines you can repeat
after: loads
read: pipelines-you-can-repeat
plan: Data Engineer / Pipelines that can be repeated: 8
The word that should come up in each answer is *idempotent*.
### models: Modelling
after: sql
read: star-schemas
plan: Data Engineer / Modelling: 6
Begin each time with the sentence: "One row is …"

## Large amounts
### files: Files and storage
after: pipelines
read: memory
plan: Data Engineer / Files and storage: 8
Columns, partitions, and why ten thousand small files are slow.
### many: Many machines
after: models
read: more-data-than-one-machine
plan: Data Engineer / Many machines: 6
A shuffle is expensive, and one key has most of the rows.
### streams: Streams
after: pipelines
read: queues-and-failure
plan: Data Engineer / Streams: 7
When did it happen, and when did it arrive?

## Trust
### warehouses: Warehouses
after: files, many
plan: Data Engineer / Warehouses and databases: 5
Pay only for what you read.
### quality: Data you can trust
after: many, streams
read: tests-you-can-trust
plan: Data Engineer / Data you can trust: 4
build: pipeline-with-checks
The worst mistake is the one that nobody notices.

## The interview
### design: Design whole systems
after: warehouses, quality
read: system-design-step-by-step
plan: Data Engineer / Design whole systems: 3
From the event in the app to the number on the board, with everything that can fail in between.

## Ready
### interview: Ready
after: design
read: stories-for-hr, how-to-solve-it-aloud
plan: Data Engineer / About you: 1
solve: pair-with-target-sum, combine-booked-times
Python is asked as well: maps, lists, and reading files.
