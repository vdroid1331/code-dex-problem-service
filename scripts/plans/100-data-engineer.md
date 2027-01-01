# Data Engineer
For everyone who builds pipelines: SQL for loads and histories, problems about streams, files and broken data in Python, and questions about modelling, storage, Spark, Kafka and warehouses. At the end, whole systems and questions about you.

## Warm up with SQL
customers-who-never-ordered
sales-in-every-quarter
three-best-scores-of-every-game
balance-after-every-transaction
missing-ticket-numbers
merge-the-shifts-of-every-worker

## SQL for loads
keep-the-latest-row
a-row-for-every-time-it-was-true
the-price-on-that-day
what-changed-since-yesterday
do-both-sides-agree
the-last-value-we-know
every-setting-in-its-own-column
days-to-load-again
one-record-from-three-sources
rules-that-were-broken

## Joins that lie
which-join-loses-rows
which-join-makes-too-many

## Pipelines that can be repeated
load-before-you-transform
the-same-job-twice
which-load-can-be-repeated
changes-from-a-database
write-in-two-places
what-a-dag-forbids
yesterdays-run
load-the-last-year-again
two-jobs-one-table
time-zones-in-a-pipeline
which-days-are-missing
load-only-what-is-new
replay-a-log-of-changes
what-has-to-run-again

## Modelling
facts-and-dimensions
the-first-question-about-a-fact-table
a-star-or-a-snowflake
last-years-address
why-another-key
can-this-be-added-up
a-fact-without-a-number
only-changed-models
table-or-view-in-dbt

## Files and storage
rows-or-columns
why-avro-for-messages
what-a-partition-is-for
partition-by-user
how-many-partitions
tables-with-transactions-in-files
delete-one-person
bronze-silver-gold
merge-on-read
compressed-and-still-divisible
small-files
cheaper-storage
columns-in-less-space
read-only-the-files-you-need
too-many-small-files

## Streams
order-in-kafka
six-partitions-eight-consumers
two-groups
at-least-once
long-ago-or-just-now
what-a-watermark-says
how-long-kafka-remembers
only-the-latest-message-for-each-key
when-to-use-a-stream
count-each-message-once
who-reads-which-partition
windows-and-late-events

## Many machines
spark-does-nothing-yet
wide-or-narrow
a-small-table-in-a-join
one-task-never-ends
partitions-of-a-read
less-parts-without-a-shuffle
when-to-keep-a-table-in-memory
twice-as-many-machines
one-key-has-most-of-the-rows
share-the-nodes-by-a-ring
count-without-remembering

## Warehouses and databases
a-view-that-is-stored
pay-for-what-you-read
what-does-the-query-read
two-worlds-of-databases
a-column-with-a-secret
how-an-index-works
isolation-levels
b-trees-or-lsm-trees
splitting-a-database

## Data you can trust
where-a-table-comes-from
a-contract-for-data
silent-failure
bad-rows
a-new-column-a-wider-type
flat-columns-from-nested-data

## Design whole systems
design-a-message-queue
design-a-counter-for-ad-clicks
design-a-place-for-all-logs
design-a-system-for-metrics-and-alerts
design-a-job-scheduler

## About you
tell-me-about-yourself
a-conflict-with-a-colleague
