// For the inputs of problems about tables. They are SQL that PostgreSQL, MySQL and SQLite all understand
const rows = (...lines) => lines.join('\n');

/** Inserts rows that are made from each number i up to `count`. */
const insertMany = (table, count, columns, condition = '') =>
    `INSERT INTO ${table} WITH RECURSIVE numbers (i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM numbers WHERE i < ${count}) SELECT ${columns} FROM numbers${condition};`;

module.exports = { insertMany, rows };
