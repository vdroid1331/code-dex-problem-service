const test = require('node:test');
const assert = require('node:assert');

const { areRight } = require('./build');
const { Random } = require('./random');
const { checker, makeTables, readExamples, readTables, toMarkdownTables, toSql } = require('./tables');

const HTML = `<p>Table: <code>Teams</code></p><pre>
+-------------+------+
| Column Name | Type |
+-------------+------+
| id          | int  |
| state       | enum |
+-------------+------+
id is the primary key (column with unique values) for this table.
state is an ENUM (category) type of (&#39;on&#39;, &#39;off&#39;).</pre>
<p>Table: <code>Games</code></p><pre>
+-------------+---------+
| Column Name | Type    |
+-------------+---------+
| teamId      | int     |
| day         | date    |
| note        | varchar |
+-------------+---------+
(teamId, day) is the primary key for this table.</pre>
<p><strong>Example 1:</strong></p><pre><strong>Input:</strong>
Teams table:
+----+-------+
| id | state |
+----+-------+
| 1  | on    |
| 2  | on    |
+----+-------+
Games table:
+--------+----------+------+
| teamId | day      | note |
+--------+----------+------+
| 1      | 2024-7-1 | it's |
| 2      | 2024-7-2 | Null |
+--------+----------+------+
<strong>Output:</strong>
+----+------+
| id | note |
+----+------+
| 1  | a, b |
| 2  | null |
+----+------+</pre>`;

test('reads tables and examples, and writes them as SQL', () => {
    const tables = readTables(HTML);
    assert.deepStrictEqual(tables, [
        { name: 'Teams', key: ['id'], columns: [{ name: 'id', type: 'int' }, { name: 'state', type: 'enum', values: ['on', 'off'] }] },
        { name: 'Games', key: ['teamId', 'day'], columns: [{ name: 'teamId', type: 'int' }, { name: 'day', type: 'date' }, { name: 'note', type: 'varchar' }] }
    ]);
    const [example] = readExamples(HTML, tables);
    assert.strictEqual(example.output, 'id,note\n1,"a, b"\n2,NULL');
    assert.strictEqual(toSql(tables, { ...example.tables, Teams: [] }), `CREATE TABLE Teams (id int, state varchar(1000), PRIMARY KEY (id));
CREATE TABLE Games (teamId int, day date, note varchar(1000), PRIMARY KEY (teamId, day));
INSERT INTO Games VALUES
(1, '2024-07-01', 'it''s'),
(2, '2024-07-02', NULL);`);
});

test('makes tables that keep their keys and references', () => {
    const tables = readTables(HTML);
    const examples = readExamples(HTML, tables);
    const make = seed => makeTables(new Random(seed), { tables, examples, rules: { refs: { 'Games.teamId': 'Teams' } } }, 20);
    assert.deepStrictEqual(make('a'), make('a'));
    for(let i = 0; i < 50; i++) {
        const { Teams, Games } = make(`seed ${i}`);
        const ids = Teams.map(([id]) => id);
        assert.strictEqual(new Set(ids).size, ids.length);
        assert.ok(Teams.every(([, state]) => ['on', 'off'].includes(state)));
        assert.ok(Games.every(([teamId]) => ids.includes(teamId)));
        assert.strictEqual(new Set(Games.map(row => row.slice(0, 2).join())).size, Games.length);
    }
    assert.strictEqual(makeTables(new Random('a'), { tables, examples, rules: { holds: () => false } }, 5), undefined);
});

test('compares results like LeetCode', () => {
    const cases = [
        // [is ordered, expected, actual, is right]
        [false, 'firstName,x\nAnn,1.50\nBob,NULL', 'firstname,x\nBob,NULL\nAnn,1.5', true],
        [true, 'firstName,x\nAnn,1.50\nBob,NULL', 'firstname,x\nBob,NULL\nAnn,1.5', false],
        [true, 'a,b\n1,2', 'b,a\n2,1', true],
        [false, 'a,b\n1,2', 'b,a\n1,2', false],
        [false, 'a\n0.33', 'a\n0.3333333', false],
        [false, 'a\n0.3333', 'a\n0.3333333333', true],
        [false, 'a\n1\n1\n2', 'a\n1\n2\n2', false],
        [false, 'a\n1', 'a\n1\n1', false],
        [false, 'a\nann', 'a\nAnn', false],
        [false, 'a\n1\n0', 'a\nt\nf', true],
        [false, 'a\n2024-01-01', 'a\n2024-01-01 00:00:00', true],
        [false, 'a\n007', 'a\n7', false],
        [false, 'a\n"x, y"', 'a\n"x, y"', true],
        [false, 'a', 'a', true],
        [false, 'a', '', false],
        [false, 'a\nNULL', 'a', false]
    ];
    assert.deepStrictEqual(areRight(cases.map(([isOrdered, expected, actual]) => [checker(isOrdered), '', expected, actual])), cases.map(item => item[3]));
});

test('draws the tables of a statement', () => {
    const drawn = ['Queue table:  ', '+----+------+  ', '| id | name |  ', '+----+------+  ', '| 1 | Bob |  ', '| 2 | Eve | (last)  ', '+----+------+  ', 'Bob is first.'].join('\n');
    assert.equal(toMarkdownTables(drawn), 'Queue table:  \n\n| id | name |  |\n| --- | --- | --- |\n| 1 | Bob |  |\n| 2 | Eve | (last) |\n\nBob is first.');
    assert.equal(toMarkdownTables('a | b + c'), 'a | b + c');
});
