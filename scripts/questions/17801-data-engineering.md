# Rows or Columns
easy | Data Engineering, Storage
A table has 200 columns. Most queries read 3 of them, for many millions of rows. Which kind of file fits best?
+ One that stores values by column, such as Parquet
- One that stores values by row, such as Avro
- JSON with one object in each line
- CSV, compressed as a whole
> A format by column reads only the 3 columns that are needed, and similar values next to each other also take less space. Avro is good for writing and reading whole rows, as in a message queue.

# Why Avro for Messages
medium | Data Engineering, Storage
Single events are sent through a queue, one at a time. Why is Avro a better choice here than Parquet?
+ It writes one row at once, and a schema goes with the data
- It compresses single values better than any other format
- It can be read by people without a tool
- It sorts the events by their time
> Parquet collects many rows and writes them column by column, which makes no sense for one event. Avro writes whole rows in a compact form, and readers can handle older and newer versions of the schema.

# What a Partition Is For
easy | Data Engineering, Storage
A table with events is partitioned by day. Which query gets faster by this?
+ The number of events on March 3
- The number of events of user 42 in all years
- The largest event that was ever stored
- A join with the table of users on the user
> Each day has its own folder, so a query for one day reads only that one. A condition that says nothing about the day still has to read everything.

# Partition by User?
medium | Data Engineering, Storage
Somebody partitions a table by `user_id`, and there are 5 million users. What happens?
+ Millions of tiny files, which are slow to read
- Queries for one day become faster
- The table takes half the space
- Nothing, since partitions are only names
> A partition should have at least some hundred megabytes. For columns with many different values, sort or cluster the data by them, or use a fixed number of buckets.

# How Many Partitions?
easy | Data Engineering, Storage
A table is partitioned by day and by country. It has 2 years with 365 days each, and 40 countries, all with data on each day. How many partitions are there?
= 29200 partitions
> 2 · 365 · 40 = 29,200. With one small file in each, that is already a lot. Often the day alone is the better choice.

# Load Before You Transform
easy | Data Engineering, Pipelines
What is the main difference between ETL and ELT?
+ In ELT, raw data is loaded before it is transformed
- In ELT, data is never transformed
- ETL works with streams, ELT only with files
- ELT needs no storage for raw data
> Warehouses are strong enough to transform the data themselves. The raw data stays there, so a mistake in a transformation can be repaired without asking the source again.

# The Same Job Twice
easy | Data Engineering, Pipelines
A job is idempotent. What does this mean?
+ Running it twice has the same result as running it once
- It never fails
- It runs only once each day
- Two copies of it can't run at the same time
> Jobs fail in the middle and are started again, so this is one of the most important properties. Replacing a whole partition is idempotent, adding rows to it is not.

# Which Load Can Be Repeated?
medium | Data Engineering, Pipelines
A job loads the sales of one day. It failed after some of the rows, and will be started again. Which way of writing is safe?
+ Delete the rows of this day and insert all, in one transaction
- Insert all rows
- Insert all rows, and delete doubles once a month
- Insert only the rows after the last `id`, which the job had written to a log before it began
> With delete and insert together, the table either has the old state or the complete new one, however often the job runs.

# Facts and Dimensions
easy | Data Engineering, Data Modelling
In a star schema, what belongs into the fact table?
+ One row for each sale, with its amount and keys to product, shop and day
- One row for each product, with its name and category
- One row for each shop, with its address
- One row for each day, with its month and whether it is a holiday
> Facts are events that are measured. They are many rows with few columns. Dimensions describe who, what, where and when, with fewer rows and more columns.

# The First Question About a Fact Table
medium | Data Engineering, Data Modelling
What should be decided first when a fact table is designed?
+ What exactly one row stands for
- The names of its columns
- How it is compressed
- Which tool shows it
> "One row for each product in an order" and "one row for each order" are different tables. If the grain isn't clear, somebody will add up numbers that are there several times.

# A Star or a Snowflake
medium | Data Engineering, Data Modelling
In a snowflake schema, dimensions are split further, such as products into products and categories. What is a good reason not to do this in a warehouse?
+ Each query needs more joins
- The results would be wrong
- Fact tables couldn't have keys any more
- Warehouses don't allow joins between dimensions
> Dimensions are small compared with facts, so storing the name of a category many times costs little. Simple queries are worth more.

# Last Year's Address
easy | Data Engineering, Data Modelling
A customer moved. Reports about last year should still show the old city for the old orders. Which kind of slowly changing dimension is needed?
+ Type 2: add a row, with dates when each is valid
- Type 1: overwrite the address
- Type 0: never change the address
- None, since the fact table has the amount
> Type 1 would move all old orders to the new city. Type 2 keeps each version, and an order points to the one that was valid at its time.

# Why Another Key?
medium | Data Engineering, Data Modelling
With a dimension of type 2, a customer has several rows. Why do they get a surrogate key, a number without a meaning?
+ The number of the customer isn't unique any more
- Numbers from the source can't be stored
- It hides the customer from analysts
- Joins aren't possible with other keys
> The number of the customer stays in the table as well, to find all versions. The surrogate key names exactly one of them.

# Can This Be Added Up?
medium | Data Engineering, Data Modelling
Which number may **not** be added up over several days?
+ The stock of a product each evening
- The pieces sold on each day
- The revenue of each day
- The number of returns on each day
> The stock on Monday and on Tuesday are mostly the same pieces. It can be added up over products, but not over time, and is called semi-additive.

# A Fact Without a Number
hard | Data Engineering, Data Modelling
A table has one row for each student who was present in a lesson, with keys for student, lesson and day, and nothing else. What is it?
+ A fact table without measures, whose rows are counted
- A dimension, as it has no number
- A mistake, as each fact table needs a number
- A bridge between two fact tables
> Being present is an event, and events belong into a fact table. The question "how many?" is answered by counting its rows.

# Spark Does Nothing Yet
easy | Data Engineering, Spark
In Spark, `filter` and `select` return at once, even for a huge table. Why?
+ They only describe the work, and it starts when a result is needed
- Spark has loaded the table into memory before
- They only look at the first partition
- Other machines do the work, and the program doesn't wait
> Transformations are lazy. An action such as `count` or `write` starts everything before it, and until then, Spark can find a better plan for all steps together.

# Wide or Narrow
medium | Data Engineering, Spark
Which of these operations needs a shuffle, so that rows are sent between machines?
+ `groupBy("city").count()`
- `filter("amount > 10")`
- `withColumn("double", col("amount") * 2)`
- `select("city")`
> All rows of a city have to come to one place. The others work on each row alone, so every machine can do its part without the rest.

# A Small Table in a Join
medium | Data Engineering, Spark
A table with 2 billion rows is joined with one that has 300 rows. What is usually fastest?
+ Send the small table to all machines
- Sort both tables by the key first
- Send the rows of both tables to machines by their key
- Split the small table into as many parts as the large one
> This is a broadcast join. It avoids moving the large table, which is the most expensive part. It only works if the small table fits into the memory of each machine.

# One Task Never Ends
medium | Data Engineering, Spark
199 of 200 tasks of a join end after a minute, and the last one runs for an hour. What is the most likely reason?
+ One key has most of the rows
- There are too few machines
- The files are compressed too much
- The join has no condition
> This is skew. More machines don't help, because one key stays on one. Split the key by salting, take it out and treat it on its own, or let Spark split large partitions.

# Partitions of a Read
easy | Data Engineering, Spark
Spark reads one file of 10 GB in Parquet, in parts of 128 MB. How many tasks are needed at least? (1 GB = 1024 MB)
= 80 tasks
> 10 · 1024 / 128 = 80. With 20 cores, these run in 4 rounds.

# Less Parts Without a Shuffle
medium | Data Engineering, Spark
After a strong filter, 1000 partitions have only a few rows each. You want to write 10 files. What is the difference between `coalesce(10)` and `repartition(10)`?
+ `coalesce` joins partitions, `repartition` moves all rows
- `coalesce` sorts the rows, `repartition` doesn't
- `repartition` can only raise the number, `coalesce` can only lower it
- There is none, one is the old name of the other
> `coalesce` is cheaper, but the files can have different sizes. It can also make the steps before it run with only 10 tasks, and then `repartition` is the better choice.

# When to Keep a Table in Memory
medium | Data Engineering, Spark
When does `cache()` help in Spark?
+ When the same result is used by several actions
- Always, because memory is faster than a disk
- When a table is read once and written once
- When a table is larger than all memory together
> Without it, each action computes the table from the beginning again. For a single use, it only costs memory that a join or a sort could need.

# Order in Kafka
easy | Data Engineering, Streaming
In which order does a consumer get the messages of a Kafka topic with several partitions?
+ In the order in which they were written, but only within each partition
- In the order in which they were written, in the whole topic
- In the order of their keys
- In no order at all
> Whatever has to stay in order needs the same key, such as all events of one account. Messages with the same key go to the same partition.

# Six Partitions, Eight Consumers
easy | Data Engineering, Streaming
A topic has 6 partitions. A group has 8 consumers. How many of them have nothing to do?
= 2 consumers
> Within a group, each partition is read by exactly one consumer. So 6 of them have one each, and 2 wait until another one fails.

# Two Groups
easy | Data Engineering, Streaming
Two different consumer groups read the same Kafka topic. What does each group get?
+ All messages
- Half of the messages
- The messages that the other group hasn't read yet
- Only those that were written after the other group had started
> Reading doesn't remove a message. Each group remembers its own place. That is how one topic can feed a warehouse, a search and an alarm.

# At Least Once
medium | Data Engineering, Streaming
A consumer first processes a message, and then commits its offset. It crashes between the two. What happens after the restart?
+ The message is processed again
- The message is lost
- The message goes to another group
- The partition is blocked
> The offset was not written, so the message comes again: at least once. If the offset is committed first, it is lost in the same case, which is at most once.

# Long Ago or Just Now
medium | Data Engineering, Streaming
A phone was offline for 3 hours, and now sends its events. You count events by hour. Which time should decide the hour?
+ The time at which the event happened
- The time at which it arrived
- The time at which it was processed
- The time of the last event before it
> By the time of arrival, the events would all be in one wrong hour, and a second run would give another result. The price is that late events have to be handled, with a watermark for example.

# What a Watermark Says
medium | Data Engineering, Streaming
In a stream, the watermark is at 12:05. What does this mean?
+ No more events from before 12:05 are expected
- All events since 12:05 were processed
- The program was started at 12:05
- Events after 12:05 are dropped
> It is a guess, usually the latest time that was seen minus some minutes. Windows that end before it are closed. Whatever still comes for them is late.

# How Long Kafka Remembers
medium | Data Engineering, Streaming
A topic gets 5 MB of messages in each second and keeps them for 2 days, each on 3 machines. How many GB is that in all? Use 1 GB = 1000 MB.
= 2592 GB
> 5 MB · 86,400 s · 2 days = 864,000 MB = 864 GB, and three copies are 2,592 GB.

# Only the Latest Message for Each Key
medium | Data Engineering, Streaming
What does a compacted topic in Kafka keep?
+ At least the last message of each key
- Only the messages of the last hour
- All messages, but compressed
- One message in all
> It is a table as a log: reading it from the beginning gives the current state of every key. A message with an empty value marks that a key was deleted.

# Changes From a Database
medium | Data Engineering, Pipelines
A job copies all rows whose `updated_at` is later than in the last run. What does it miss that reading the log of the database would find?
+ Rows that were deleted
- Rows that were added
- Rows with a large text
- Rows that were changed twice by now, in their latest state
> A deleted row is gone, so no query can find it. The log has an entry for it. It also has each state between two runs, and not only the last one.

# Write in Two Places
hard | Data Engineering, Pipelines
A service writes an order to its database, and then sends an event to Kafka. Sometimes one of the two fails. What solves this?
+ Save the event in the same transaction, and send it later
- Send the event first, and then write to the database
- Try both again until they work, in memory
- Send the event twice
> This is the outbox pattern. The order and the event are saved together or not at all. The event may be sent more than once, so its readers have to be able to ignore doubles.

# What a DAG Forbids
easy | Data Engineering, Orchestration
Tools such as Airflow describe a pipeline as a DAG, a directed acyclic graph. What is not allowed?
+ That a task depends on itself, directly or through others
- That two tasks run at the same time
- That a task has more than one task before it
- That a task runs more than once a day
> In a circle, no task could ever start. Everything else is normal.

# Yesterday's Run
hard | Data Engineering, Orchestration
An Airflow pipeline runs daily, for the time from midnight to midnight. When does the run for March 3 start?
+ Shortly after March 3 is over
- At the beginning of March 3
- At noon of March 3
- At the end of March 4
> A run is about a stretch of time, and can only start when all of its data is there. So the run started on March 4 has the date of March 3, which confuses most people at first.

# Load the Last Year Again
medium | Data Engineering, Orchestration
A backfill should compute the last 365 days again. What does a task need so that this works?
+ It uses the date of its run, not today's
- It runs at least once every hour
- It sends its results by mail
- It stores its state in memory
> A task with `today()` inside would compute the same day 365 times. It also has to replace the data of its day instead of adding to it.

# Where a Table Comes From
easy | Data Engineering, Data Quality
A number in a report is wrong. What shows which tables and jobs it was made from?
+ The lineage
- The grain
- The partition
- The index
> Lineage is the graph from the sources to the report. It is read backwards to find a cause, and forwards to see who else is affected.

# A Contract for Data
medium | Data Engineering, Data Quality
A team renames a column of its events, and five pipelines break. What would a data contract have changed?
+ The change would have been stopped before its release
- The pipelines would repair themselves
- The column couldn't be read by others
- The events would be sent more slowly
> A contract says which fields there are, what they mean, and who is responsible. It is checked automatically, where the data is made.

# Silent Failure
medium | Data Engineering, Data Quality
A job ends without an error each night. But since a week, the source has sent empty files. Which check finds this first?
+ Compare the number of rows with the day before
- Check whether the job ended with an error
- Check whether all ids are unique
- Check that no column is `NULL`
> An empty table has unique ids and no `NULL`. Counting rows and looking at the newest date are the two cheapest checks, and find most problems.

# Bad Rows
medium | Data Engineering, Data Quality
3 of 2 million rows have an amount that can't be read. What is usually the best way to go on?
+ Load the others, and put the 3 aside
- Stop the whole load
- Leave out the 3 rows without a word
- Set the amount of the 3 rows to 0
> Nobody should wait for 3 rows, and nobody should lose them without knowing. A 0 looks like a real amount, and is the worst choice. For payments, stopping may still be right.

# Tables With Transactions in Files
medium | Data Engineering, Lakehouse
What do formats such as Delta Lake and Apache Iceberg add to a folder with Parquet files?
+ A log of which files belong to each version
- A faster way to compress numbers
- A server that keeps all data in memory
- Keys that are always unique
> Readers see one version while another one is written. Old versions can be read again, and the numbers about each file allow to skip many of them. Unique keys aren't checked by most of them.

# Delete One Person
hard | Data Engineering, Lakehouse
A customer wants all their data to be deleted. In an Iceberg or Delta table, you run a `DELETE` for it. Is the data gone?
+ Not yet, older versions still have it
- Yes, all files were changed in place
- Yes, because Parquet overwrites rows
- No, these tables don't support `DELETE`
> A `DELETE` writes new files or marks rows, and the old files stay for earlier versions. They have to be expired and cleaned up, and the copies in other systems count as well.

# Bronze, Silver, Gold
easy | Data Engineering, Lakehouse
Many teams divide their tables into bronze, silver and gold. What is in bronze?
+ The data as it came from the source
- The numbers for reports
- The most valuable customers
- Data that failed the tests
> Silver is cleaned and has one form, gold is made for a purpose, such as a report. Keeping bronze as it came means that everything after it can be made again.

# Merge on Read
hard | Data Engineering, Lakehouse
A table gets many small updates each minute and is read a few times a day. Which way to store updates fits better?
+ Write small extra files, and combine them when reading
- Write each file that is affected anew, at each update
- Write the whole table anew once a minute
- Collect the updates in memory until the next read
> Merge on read makes writing cheap and reading a bit slower. Copy on write is the opposite, and better for tables that are read often and changed rarely. In both cases, files are combined in the background now and then.

# A View That Is Stored
easy | Data Engineering, Warehouses
What is the difference between a view and a materialized view?
+ A materialized view stores its result, a view runs its query each time
- A view stores its result, a materialized view runs its query each time
- A view can only have one table
- A materialized view can't be refreshed
> So a materialized view is fast to read and can be out of date, depending on when it is refreshed.

# Pay for What You Read
medium | Data Engineering, Warehouses
A warehouse stores by column and bills by the data that is read. `SELECT *` with `LIMIT 10` on a huge table without partitions costs as much as without the limit. Why?
+ The limit only cuts the result
- `LIMIT` is ignored
- The ten rows are sorted first
- The result is stored twice
> In BigQuery, for example, a limit doesn't lower the amount that is read for such tables. Naming the columns and a condition on the partition does. For a look at some rows, use the preview.

# What Does the Query Read?
medium | Data Engineering, Warehouses
A table stored by column has 1,000 GB in 50 columns of the same size, and is partitioned into 100 days of the same size. A query needs 5 columns of 10 days. How many GB are read?
= 10 GB
> 1000 GB · 5/50 · 10/100 = 10 GB. Without partitions, it would be 100 GB, and stored by row without partitions, all 1,000 GB.

# Two Worlds of Databases
easy | Data Engineering, Warehouses
Why aren't large reports run directly on the database of the shop?
+ They slow down the queries of the customers
- The database of a shop can't add up numbers
- Reports need another language than SQL
- The data of a shop is never complete
> One is made for many short transactions (OLTP), the other for few queries over many rows (OLAP). A copy for reading is a first step, and a warehouse the next.

# Only Changed Models
medium | Data Engineering, dbt
In dbt, a model is `incremental`. What does that mean for a normal run?
+ Only new or changed rows are processed
- The model runs in small steps, to use less memory
- Each run adds one column
- The table is made from nothing each time
> It saves time and money for large tables, and needs care: a unique key for rows that come again, and a full refresh if the logic changes.

# Table or View in dbt
easy | Data Engineering, dbt
A small model only renames some columns and is used by other models. Which materialization fits?
+ `view`
- `table` with a partition
- `incremental`
- `snapshot`
> A view costs nothing to build and is always up to date. `table` makes sense if a query is slow and read often, and `snapshot` keeps the history of rows that change.

# Two Jobs, One Table
hard | Data Engineering, Pipelines
Two runs of the same job by mistake run at the same time. Each deletes the rows of today and inserts them, in several steps without a transaction. What can happen?
+ Today's rows are there twice
- Nothing, because the job is idempotent
- The rows of yesterday are deleted
- The database refuses the second job
> Both may delete first, and then both insert. Being idempotent only helps if runs come one after the other. Allow only one run at a time, and put both steps into one transaction.

# Twice as Many Machines
medium | Data Engineering, Distributed Systems
A job takes 60 minutes. 48 of them can be divided among machines, and 12 can't. How many minutes does it take at least, with as many machines as you like?
= 12 minutes
> The part that can't be divided stays. With 4 machines, it is 12 + 48/4 = 24 minutes, and with 8 still 18. So at some point, more machines only cost more. This is Amdahl's law.

# Compressed and Still Divisible
hard | Data Engineering, Storage
A CSV file of 50 GB is compressed with gzip. Spark reads it with a single task. Why?
+ gzip can only be read from the beginning
- CSV files are always read by one task
- gzip files need the memory of a whole machine
- The file is smaller than one block
> Parquet compresses small blocks inside of the file, so each can be read alone. For text, use many smaller files, or a compression that can be divided, such as bzip2.

# Time Zones in a Pipeline
medium | Data Engineering, Pipelines
Events come from all over the world. How should their time be stored?
+ In UTC, with the time zone in another column
- In the time of the server
- As a text, in the form of each country
- In the local time of the user, without the zone
> A local time without its zone can't be compared, and an hour in autumn exists twice. Reports can convert from UTC, and decide whose midnight ends a day.

# A Column With a Secret
medium | Data Engineering, Security
Analysts need to count customers by their mail address, but shouldn't see it. What fits best?
+ Replace it by a hash with a secret key
- Replace it by a simple hash such as MD5
- Replace it by `***`
- Move the column to the end of the table
> The same address always has the same hash, so counting and joining work. Without a key, anybody could hash a list of known addresses and compare. With stars, all would be the same.

# Small Files
easy | Data Engineering, Storage
A table has 2 million files of 50 KB each. What is the main problem?
+ Opening so many files takes very long
- Small files can't be compressed
- They take more memory than one table may have
- Rows can be there twice
> Each file needs a request, and its own metadata. Combine them into files of some hundred megabytes, which most table formats can do on their own.

# Which Join Loses Rows?
easy | Data Engineering, SQL
Orders are joined with customers by `INNER JOIN`. Some orders have a `customer_id` that isn't in customers. What happens to the revenue?
+ It is too low, because those orders disappear
- It is right, because orders have the amount
- It is too high, because those orders appear twice
- The query ends with an error
> Nobody gets an error, which makes this dangerous. Use a `LEFT JOIN`, and show such orders under "unknown".

# Which Join Makes Too Many?
medium | Data Engineering, SQL
The sum of all orders is 1,000. After a `LEFT JOIN` with a table of customers, it is 1,300. What is the reason?
+ Some customers are there twice
- Some customers are missing
- Some orders have no customer
- A `LEFT JOIN` rounds amounts
> Each order appears once for each matching customer. Check that the key of a dimension is unique, before and not after the join.

# When to Use a Stream
medium | Data Engineering, Streaming
A manager asks for a report "in real time", and looks at it every morning. What do you suggest?
+ A job each night, or each hour
- A stream, since it is the newer technology
- A stream, since it is cheaper than a job each night
- A query on the database of the shop, each second
> A stream runs all the time, needs care at night, and is harder to correct. It is worth it if somebody or something reacts at once, such as for fraud.

# Cheaper Storage
medium | Data Engineering, Costs
Raw data is read a few times in its first month, and after that almost never, but has to be kept for 7 years. What saves the most?
+ Move it to cheaper storage after a month
- Delete it after a month
- Keep it in the warehouse with more partitions
- Copy it to a second region
> Object storage has classes that cost much less for storing and more for reading. A rule moves files by their age. Know before how long and how expensive it is to get them back.
