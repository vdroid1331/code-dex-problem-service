// The problems of LeetCode's "Introduction to Pandas", with statements of our own.
// `make` gives the rows of each table for a size, `end` is what runs the solution if it isn't just a call.
// `queries` has the same for a database, where that isn't just a query either: what users start with, their solutions and what runs them.
const NAMES = ['Ava', 'Ben', 'Chloe', 'Dev', 'Elena', 'Farid', 'Grace', 'Hugo', 'Ines', 'Jonas', 'Kavya', 'Liam', 'Mira', 'Noah', 'Olga', 'Priya'];
const CITIES = ['Delhi', 'Lagos', 'Lima', 'Oslo', 'Quito', 'Seoul', 'Tunis'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PRODUCTS = ['Backpack', 'Camera', 'Desk', 'Headphones', 'Kettle', 'Lamp', 'Notebook', 'Umbrella'];

const EMPLOYEES = { name: 'object', salary: 'int' };
const STUDENTS = { student_id: 'int', name: 'object', age: 'int' };
const employees = (random, size) => ({ employees: random.many(size, () => [random.pick(NAMES), random.int(300, 99999)]) });
const people = (random, size, ids = random.distinct(size, 1, 999)) => ids.map(id => [id, random.pick(NAMES), random.int(5, 25)]);
const mail = (random, count) => random.distinctTexts(count, 4, 8).map(name => `${name}@example.com`);
/** Rows of which some lack a value, but not the first, so that every example shows both. */
const withGaps = (random, rows, at) => rows.map((row, i) => i === 1 || (i > 0 && random.chance(0.3)) ? row.with(at, null) : row);

module.exports = [
    {
        slug: 'create-a-dataframe-from-list', call: 'createDataframe', parameters: 'student_data: list[list[int]]', isOrdered: true,
        tables: { student_data: { student_id: 'int', age: 'int' } },
        text: 'You get the rows above as a list of lists, `student_data`, with the id and the age of one student each: `[[1, 15], [2, 11]]`.\n\nMake a DataFrame of it with the columns `student_id` and `age`. Keep the order of the list.',
        end: 'return createDataframe([[int(value) for value in row] for row in student_data.to_numpy()])',
        make: (random, size) => ({ student_data: random.distinct(size, 1, 999).map(id => [id, random.int(5, 25)]) }),
        solution: 'import pandas as pd\n\ndef createDataframe(student_data):\n    return pd.DataFrame({"student_id": [row[0] for row in student_data], "age": [row[1] for row in student_data]})\n'
    },
    {
        slug: 'get-the-size-of-a-dataframe', call: 'getDataframeSize', returns: 'list[int]',
        tables: { players: { player_id: 'int', name: 'object', age: 'int', position: 'object', team: 'object' } },
        text: 'Return a list with two numbers: how many rows `players` has, and how many columns.\n\nThe output shows these two numbers as `rows` and `columns`.',
        end: 'size = getDataframeSize(players)\nif not isinstance(size, (list, tuple)) or len(size) != 2: raise TypeError("getDataframeSize has to return a list of two numbers")\nreturn pd.DataFrame({"rows": [size[0]], "columns": [size[1]]})',
        make: (random, size) => ({ players: random.distinct(size, 1, 999).map(id => [id, random.pick(NAMES), random.int(17, 38), random.pick(['Goalkeeper', 'Defender', 'Midfielder', 'Striker']), random.pick(CITIES)]) }),
        solution: 'import pandas as pd\n\ndef getDataframeSize(players):\n    return [len(players), len(players.columns)]\n'
    },
    {
        slug: 'display-the-first-three-rows', call: 'selectFirstRows', isOrdered: true,
        tables: { employees: { employee_id: 'int', name: 'object', department: 'object', salary: 'int' } },
        text: 'Return the **first three** rows of `employees`, or all of them if there are fewer.',
        make: (random, size) => ({ employees: random.distinct(size, 1, 999).map(id => [id, random.pick(NAMES), random.pick(['Sales', 'Finance', 'Support', 'Research']), random.int(300, 99999)]) }),
        solution: 'import pandas as pd\n\ndef selectFirstRows(employees):\n    return employees.iloc[:3]\n'
    },
    {
        slug: 'select-data', call: 'selectData', tables: { students: STUDENTS },
        text: 'Return the `name` and the `age` of the student whose `student_id` is `101`. No two students have the same id.',
        make: (random, size) => ({ students: people(random, size, random.shuffle([101, ...random.distinct(size - 1, 102, 999)])) }),
        solution: 'import pandas as pd\n\ndef selectData(students):\n    return students.query("student_id == 101").drop(columns="student_id")\n'
    },
    {
        slug: 'create-a-new-column', call: 'createBonusColumn', tables: { employees: EMPLOYEES }, make: employees,
        text: 'Everybody gets a bonus of twice their salary. Add a column `bonus` to `employees` that says how much it is, and return the DataFrame.',
        solution: 'import pandas as pd\n\ndef createBonusColumn(employees):\n    return employees.assign(bonus=employees.salary + employees.salary)\n'
    },
    {
        slug: 'drop-duplicate-rows', call: 'dropDuplicateEmails', tables: { customers: { customer_id: 'int', name: 'object', email: 'object' } },
        text: 'Some customers have the same `email`. Of these rows keep only the one that comes **first**, and return the DataFrame.',
        make: (random, size) => {
            const mails = mail(random, Math.ceil(size * 0.6));
            return { customers: random.distinct(size, 1, 999).map((id, i) => [id, random.pick(NAMES), mails[i < 2 ? 0 : i % mails.length]]) };
        },
        solution: 'import pandas as pd\n\ndef dropDuplicateEmails(customers):\n    return customers[~customers.duplicated("email")]\n'
    },
    {
        slug: 'drop-missing-data', call: 'dropMissingData', tables: { students: STUDENTS },
        text: 'Some rows have no `name`. Leave them out, and return the others.',
        make: (random, size) => ({ students: withGaps(random, people(random, size), 1) }),
        solution: 'import pandas as pd\n\ndef dropMissingData(students):\n    return students[students.name.notna()]\n'
    },
    {
        slug: 'modify-columns', call: 'modifySalaryColumn', tables: { employees: EMPLOYEES }, make: employees,
        text: 'All salaries are doubled. Change the column `salary` accordingly, and return the DataFrame.',
        solution: 'import pandas as pd\n\ndef modifySalaryColumn(employees):\n    return employees.assign(salary=employees.salary + employees.salary)\n'
    },
    {
        slug: 'rename-columns', call: 'renameColumns', tables: { students: { id: 'int', first: 'object', last: 'object', age: 'int' } },
        text: 'Give the columns of `students` better names, and return the DataFrame:\n\n- `id` becomes `student_id`\n- `first` becomes `first_name`\n- `last` becomes `last_name`\n- `age` becomes `age_in_years`',
        make: (random, size) => ({ students: people(random, size).map(([id, name, age]) => [id, name, random.pick(['Silva', 'Khan', 'Moreau', 'Tanaka', 'Weber']), age]) }),
        solution: 'import pandas as pd\n\ndef renameColumns(students):\n    return students.set_axis(["student_id", "first_name", "last_name", "age_in_years"], axis=1)\n'
    },
    {
        slug: 'change-data-type', call: 'changeDatatype', tables: { students: { student_id: 'int', name: 'object', age: 'int', grade: 'float' } },
        text: 'The column `grade` holds floats by mistake, such as `73.0`. Make it a column of **integers**, and return the DataFrame. The output names the type of the column, too.',
        end: 'result = changeDatatype(students)\nif result is None: return result\nreturn result.assign(grade_type="integer" if pd.api.types.is_integer_dtype(result["grade"]) else str(result["grade"].dtype))',
        make: (random, size) => ({ students: people(random, size).map(row => [...row, random.int(0, 100)]) }),
        solution: 'import pandas as pd\n\ndef changeDatatype(students):\n    return students.assign(grade=pd.to_numeric(students.grade, downcast="integer"))\n'
    },
    {
        slug: 'fill-missing-data', call: 'fillMissingValues', tables: { products: { name: 'object', quantity: 'int', price: 'int' } },
        text: 'Some rows have no `quantity`. Put a `0` there, and return the DataFrame.\n\nCodeDex has Pandas 3, where `products["quantity"].fillna(0, inplace=True)` no longer changes `products`: assign the result instead.',
        make: (random, size) => ({ products: withGaps(random, random.many(size, () => [random.pick(PRODUCTS), random.int(1, 999), random.int(5, 9999)]), 1) }),
        solution: 'import pandas as pd\n\ndef fillMissingValues(products):\n    return products.assign(quantity=products.quantity.where(products.quantity.notna(), 0))\n',
        // This one was written for Pandas 2
        leftOut: 'walkccc'
    },
    {
        slug: 'reshape-data-concatenate', call: 'concatenateTables', tables: { df1: STUDENTS, df2: STUDENTS }, isOrdered: true,
        text: 'Both DataFrames have the same columns. Put them into one: first all rows of `df1`, then all rows of `df2`.',
        make: (random, size) => {
            const rows = people(random, size + 2);
            const half = random.int(1, size + 1);
            return { df1: rows.slice(0, half), df2: rows.slice(half) };
        },
        solution: 'import pandas as pd\n\ndef concatenateTables(df1, df2):\n    return pd.DataFrame([*df1.itertuples(index=False), *df2.itertuples(index=False)], columns=df1.columns)\n'
    },
    {
        slug: 'reshape-data-pivot', call: 'pivotTable', tables: { weather: { city: 'object', month: 'object', temperature: 'int' } },
        text: 'Each row is the temperature of one city in one month. **Pivot** the data: the result has one row per `month`, and a column for each city with its temperature. Every city has a temperature for every month that occurs.\n\n`month` can be the index of the result or a column.',
        end: 'result = pivotTable(weather)\nif isinstance(result, pd.DataFrame) and "month" not in result.columns: result = result.rename_axis("month").reset_index()\nreturn result',
        make: (random, size) => {
            const cities = random.shuffle(CITIES).slice(0, Math.min(7, Math.max(2, Math.floor(size / 8))));
            const months = random.shuffle(MONTHS).slice(0, Math.min(12, Math.max(1, Math.ceil(size / 2))));
            return { weather: cities.flatMap(city => months.map(month => [city, month, random.int(-20, 45)])) };
        },
        solution: 'import pandas as pd\n\ndef pivotTable(weather):\n    return weather.set_index(["month", "city"]).temperature.unstack()\n'
    },
    {
        slug: 'reshape-data-melt', call: 'meltTable', tables: { report: { product: 'object', quarter_1: 'int', quarter_2: 'int', quarter_3: 'int', quarter_4: 'int' } },
        text: 'Each row has the sales of a product in all four quarters. Turn this into **long** data: a row for each product and quarter, with the columns `product`, `quarter` (the name of the old column, such as `quarter_1`) and `sales`.',
        make: (random, size) => ({ report: random.many(Math.max(1, Math.ceil(size / 2)), i => [size > 14 ? `${random.pick(PRODUCTS)} ${i + 1}` : PRODUCTS[i], ...random.ints(4, 0, 999)]) }),
        solution: 'import pandas as pd\n\ndef meltTable(report):\n    parts = [pd.DataFrame({"product": report["product"], "quarter": name, "sales": report[name]}) for name in report.columns[1:]]\n    return pd.concat(parts)\n'
    },
    {
        slug: 'method-chaining', call: 'findHeavyAnimals', tables: { animals: { name: 'object', species: 'object', age: 'int', weight: 'int' } }, isOrdered: true,
        text: 'Find the animals that weigh **more than** `100` kilograms. Return a DataFrame with only their `name`, the heaviest animal first. No two animals weigh the same.\n\nWith Pandas this can be done in one line, by chaining methods.',
        make: (random, size) => ({ animals: random.distinct(size, 1, 600).map((weight, i) => [random.pick(NAMES), random.pick(['Bear', 'Lion', 'Otter', 'Panda', 'Zebra']), random.int(1, 30), i === 0 ? 100 + weight : i === 1 ? 100 : weight > 100 ? weight + 700 : weight]) }),
        solution: 'import pandas as pd\n\ndef findHeavyAnimals(animals):\n    heavy = [(-weight, name) for name, weight in zip(animals.name, animals.weight) if weight > 100]\n    return pd.DataFrame({"name": [name for _, name in sorted(heavy)]})\n'
    },
    {
        slug: 'nth-highest-salary', call: 'nth_highest_salary', parameters: 'employee: pd.DataFrame, N: int', difficulty: 'medium', tags: ['Database'], sizes: [1, 1, 2, 3, 4, 6, 10, 15, 25, 40, 60, 100],
        tables: { Employee: { id: 'int', salary: 'int' }, Input: { N: 'int' } },
        text: 'Each row of `Employee` has the salary of one employee, and all have a different `id`. Find the `N`-th highest salary, where equal salaries count as one. If there are fewer than `N` different salaries, the answer is `null`, or `None` in Pandas.\n\nWrite a function that gets `N`. The table `Input` only shows its value, and CodeDex passes it to your function.',
        end: 'result = nth_highest_salary(Employee, int(Input.N[0]))\nif len(result.columns) != 1: raise TypeError("nth_highest_salary has to return one column")\nreturn result.set_axis(["getNthHighestSalary"], axis=1)',
        make: (random, size) => ({
            Employee: random.many(size, i => [i + 1, 100 * random.int(1, Math.ceil(size * 0.8) + 1)]),
            Input: [[size === 5 ? 2 : random.int(1, Math.min(size + 1, 12))]]
        }),
        solution: 'import pandas as pd\n\ndef nth_highest_salary(employee, N):\n    ranked = employee.salary.drop_duplicates().nlargest(N)\n    return pd.DataFrame({"salary": [ranked.iloc[-1] if len(ranked) == N else None]})\n',
        queries: {
            MYSQL: {
                stub: 'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT\nBEGIN\n    RETURN (\n        # Write your query here\n\n    );\nEND',
                end: '\n;\nSELECT getNthHighestSalary((SELECT N FROM Input)) AS getNthHighestSalary;',
                solutions: ['CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT\nBEGIN\n    RETURN (\n        SELECT MAX(a.salary) FROM Employee a WHERE (SELECT COUNT(DISTINCT b.salary) FROM Employee b WHERE b.salary > a.salary) = N - 1\n    );\nEND'],
                wrong: 'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT\nBEGIN\n    RETURN (\n        SELECT MAX(salary) FROM Employee\n    );\nEND'
            },
            SQL: {
                stub: 'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT AS $$\nBEGIN\n    RETURN (\n        -- Write your query here\n\n    );\nEND;\n$$ LANGUAGE plpgsql',
                end: '\n;\nSELECT getNthHighestSalary((SELECT N FROM Input)) AS "getNthHighestSalary";',
                solutions: [
                    'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT AS $$\nBEGIN\n    RETURN (\n        SELECT DISTINCT salary FROM Employee ORDER BY salary DESC LIMIT 1 OFFSET N - 1\n    );\nEND;\n$$ LANGUAGE plpgsql',
                    'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT AS $$\n    SELECT MAX(salary) FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS place FROM Employee) ranked WHERE place = N\n$$ LANGUAGE sql'
                ],
                wrong: 'CREATE FUNCTION getNthHighestSalary(N INT) RETURNS INT AS $$\n    SELECT MAX(salary) FROM Employee\n$$ LANGUAGE sql'
            }
        }
    }
];
