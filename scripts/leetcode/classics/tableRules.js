// What the statements of the problems about tables promise, so that the tables that are made keep to it.
// refs: columns that hold the key of another table, or of their own. pools: more values for a column.
// keys, types, values: those of a table or column, where the statement has wrong ones. columns: more of a table, which it forgot.
// output: that of the example, where the statement leaves something out.
// results: how many there can be, where that is less than 4.
// fix: changes the rows, which are objects here. holds: whether the tables can be used at all.
const DAY = 86400000;
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

/** Only the first row with each value of these columns. */
const unique = (rows, ...names) => {
    const seen = new Set();
    return rows.filter(row => {
        const id = JSON.stringify(names.map(name => row[name]));
        return !seen.has(id) && seen.add(id);
    });
};
const numbered = (rows, ...names) => rows.map((row, i) => ({ ...row, ...Object.fromEntries(names.map(name => [name, String(i + 1)])) }));
const ids = (from, count) => Array.from({ length: count }, (_, i) => String(from + i));
const groupBy = (rows, name) => Object.values(Object.groupBy(rows, row => row[name]));
/** Names that nobody else has: Ann, Ann 2, Ann 3. */
const withOwnNames = (rows, name) => {
    const counts = {};
    return rows.map(row => {
        const count = counts[row[name]] = (counts[row[name]] ?? 0) + 1;
        return count > 1 ? { ...row, [name]: `${row[name]} ${count}` } : row;
    });
};
const hasOneMost = items => {
    const counts = Object.values(Object.groupBy(items, item => item)).map(group => group.length).sort((a, b) => b - a);
    return counts.length > 0 && counts[0] !== counts[1];
};
/** Each row but the first is below one that comes before it. */
const asTree = (rows, id, parent, random) => rows.map((row, i) => ({ ...row, [parent]: i === 0 ? null : rows[random.int(Math.max(0, i - 6), i - 1)][id] }));

/** Who heard which of five songs on two days, and who are friends. */
function listeners(random) {
    const users = ids(1, random.int(3, 7));
    const share = random.pick([0.5, 0.7]);
    const Listens = users.flatMap(user => ['2021-03-15', '2021-03-16'].flatMap(day => ids(10, 5).filter(() => random.chance(share)).map(song => ({ user_id: user, song_id: song, day }))));
    if(Listens.length > 0) Listens.push(random.pick(Listens));
    const Friendship = users.flatMap((user, i) => users.slice(i + 1).map(other => ({ user1_id: user, user2_id: other }))).filter(() => random.chance(0.5));
    return { Listens: random.shuffle(Listens), Friendship };
}

module.exports = {
    'consecutive-numbers': { fix: ({ Logs }, random) => ({ Logs: numbered(Logs.map(row => ({ ...row, num: random.pick(['1', '1', '2']) })), 'id') }) },
    'employees-earning-more-than-their-managers': { refs: { 'Employee.managerId': 'Employee' } },
    'customers-who-never-order': { refs: { 'Orders.customerId': 'Customers' } },
    'department-highest-salary': { refs: { 'Employee.departmentId': 'Department' }, fix: ({ Department, ...rest }) => ({ ...rest, Department: withOwnNames(Department, 'name') }) },
    'department-top-three-salaries': { refs: { 'Employee.departmentId': 'Department' }, fix: ({ Department, ...rest }) => ({ ...rest, Department: withOwnNames(Department, 'name') }) },
    'rising-temperature': { fix: ({ Weather }) => ({ Weather: unique(Weather, 'recordDate') }) },
    'trips-and-users': {
        // Clients and drivers are different people
        fix: ({ Trips, Users }, random) => {
            const users = Users.map((row, i) => ({ ...row, role: i % 2 ? 'driver' : 'client' }));
            const [clients, drivers] = [users.filter(({ role }) => role === 'client'), users.filter(({ role }) => role === 'driver')];
            return { Users: users, Trips: drivers.length === 0 ? [] : Trips.map(row => ({ ...row, client_id: random.pick(clients).users_id, driver_id: random.pick(drivers).users_id })) };
        }
    },
    'managers-with-at-least-5-direct-reports': { refs: { 'Employee.managerId': 'Employee' }, fix: ({ Employee }, random) => ({ Employee: Employee.map((row, i) => i > 2 && random.chance(0.8) ? { ...row, managerId: Employee[random.int(0, 2)].id } : row) }) },
    'employee-bonus': { refs: { 'Bonus.empId': 'Employee' } },
    'customer-placing-the-largest-number-of-orders': { fix: ({ Orders }, random) => {
        const best = random.int(1, 40);
        return { Orders: numbered(Orders.map(row => ({ ...row, customer_number: random.pick([best, best, random.int(1, 40)]) })), 'order_number') };
    }, holds: ({ Orders }) => hasOneMost(Orders.map(row => row.customer_number)) },
    'human-traffic-of-stadium': { fix: ({ Stadium }, random) => {
        let day = 0;
        return { Stadium: numbered(Stadium, 'id').map(row => ({ ...row, visit_date: addDays('2017-01-01', day += random.int(1, 2)), people: random.pick(['99', '100', '145', '188', '1455']) })) };
    } },
    'friend-requests-ii-who-has-the-most-friends': {
        fix: ({ RequestAccepted }) => ({ RequestAccepted: unique(RequestAccepted.filter(row => row.requester_id !== row.accepter_id).map(row => ({ ...row, pair: [row.requester_id, row.accepter_id].sort().join() })), 'pair') }),
        holds: ({ RequestAccepted }) => hasOneMost(RequestAccepted.flatMap(row => [row.requester_id, row.accepter_id]))
    },
    'sales-person': { refs: { 'Orders.com_id': 'Company', 'Orders.sales_id': 'SalesPerson' }, fix: ({ Company, ...rest }) => ({ ...rest, Company: withOwnNames(Company, 'name') }) },
    'tree-node': { fix: ({ Tree }, random) => ({ Tree: asTree(Tree, 'id', 'p_id', random) }) },
    'exchange-seats': { fix: ({ Seat }) => ({ Seat: numbered(Seat, 'id') }) },
    'customers-who-bought-all-products': { refs: { 'Customer.product_key': 'Product' }, fix: ({ Customer, Product }, random) => {
        const products = Product.slice(0, 4);
        const buyers = Customer.map((row, i) => ({ ...row, customer_id: String(1 + i % 12), product_key: random.pick(products).product_key }));
        // Some bought everything
        return { Product: products, Customer: [...buyers, ...products.flatMap(({ product_key }) => [random.int(1, 6), 7].map(id => ({ customer_id: String(id), product_key })))] };
    } },
    'product-sales-analysis-i': { refs: { 'Sales.product_id': 'Product' } },
    'project-employees-i': { refs: { 'Project.employee_id': 'Employee' }, fix: ({ Employee, Project }) => ({ Employee: Employee.map(row => ({ ...row, experience_years: row.experience_years ?? '1' })), Project }) },
    'sales-analysis-iii': { refs: { 'Sales.product_id': 'Product' } },
    'user-activity-for-the-past-30-days-i': { fix: ({ Activity }, random) => ({ Activity: Activity.map(row => ({ ...row, user_id: String(1 + Number(row.session_id) % 5), activity_date: addDays('2019-07-29', -random.int(0, 34)) })) }) },
    'article-views-i': { pools: { author_id: ['5', '9', '12'], viewer_id: ['5', '9', '12', '3'] } },
    'market-analysis-i': { refs: { 'Orders.item_id': 'Items', 'Orders.buyer_id': 'Users', 'Orders.seller_id': 'Users' }, fix: ({ Orders, ...rest }) => ({ ...rest, Orders: Orders.filter(row => row.buyer_id !== row.seller_id) }) },
    'immediate-food-delivery-ii': { fix: ({ Delivery }, random) => ({
        Delivery: unique(Delivery, 'customer_id', 'order_date').map(row => ({ ...row, customer_pref_delivery_date: random.chance(0.4) ? row.order_date : addDays(row.order_date, random.int(1, 4)) }))
    }), holds: ({ Delivery }) => Delivery.length > 0 },
    'group-sold-products-by-the-date': { output: 'sell_date,num_sold,products\n2020-05-30,3,"Basketball,Headphone,T-Shirt"\n2020-06-01,2,"Bible,Pencil"\n2020-06-02,1,Mask' }, // it says T-shirt
    'reformat-department-table': { output: 'id,Jan_Revenue,Feb_Revenue,Mar_Revenue,Apr_Revenue,May_Revenue,Jun_Revenue,Jul_Revenue,Aug_Revenue,Sep_Revenue,Oct_Revenue,Nov_Revenue,Dec_Revenue\n1,8000,7000,6000,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL\n2,9000,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL\n3,NULL,10000,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL' },
    'last-person-to-fit-in-the-bus': { fix: ({ Queue }, random) => {
        const turns = random.shuffle(Queue.map((_, i) => String(i + 1)));
        return { Queue: withOwnNames(numbered(Queue, 'person_id'), 'person_name').map((row, i) => ({ ...row, weight: String(random.int(30, 400)), turn: turns[i] })) };
    }, holds: ({ Queue }) => Queue.length > 0 },
    'queries-quality-and-percentage': { fix: ({ Queries }, random) => ({ Queries: Queries.map(row => ({ ...row, position: String(random.int(1, 500)), rating: String(random.int(1, 5)) })) }) },
    'average-selling-price': { fix: ({ Prices, UnitsSold }, random) => {
        const next = {};
        const prices = Prices.map(row => {
            const start = next[row.product_id] ?? '2019-02-01';
            const end = addDays(start, random.int(0, 20));
            next[row.product_id] = addDays(end, random.int(1, 3));
            return { ...row, start_date: start, end_date: end };
        });
        return { Prices: prices, UnitsSold: UnitsSold.map(row => {
            const { product_id, start_date } = random.pick(prices);
            return { ...row, product_id, purchase_date: addDays(start_date, 0) };
        }) };
    } },
    'students-and-examinations': { refs: { 'Examinations.student_id': 'Students', 'Examinations.subject_name': 'Subjects' } },
    'restaurant-growth': { fix: ({ Customer }, random) => {
        let day = 0;
        return { Customer: unique(withOwnNames(Customer, 'name').map((row, i) => ({ ...row, customer_id: String(i + 1), visited_on: addDays('2019-01-01', i === 0 ? 0 : day += random.pick([0, 1, 1])) })), 'customer_id', 'visited_on') };
    } },
    'list-the-products-ordered-in-a-period': { refs: { 'Orders.product_id': 'Products' }, fix: ({ Products, Orders }) => ({ Products: withOwnNames(Products, 'product_name'), Orders }) },
    'movie-rating': {
        refs: { 'MovieRating.movie_id': 'Movies', 'MovieRating.user_id': 'Users' },
        fix: ({ Movies, Users, MovieRating }) => ({ Movies: withOwnNames(Movies, 'title'), Users: withOwnNames(Users, 'name'), MovieRating }),
        holds: ({ MovieRating }) => MovieRating.some(row => row.created_at.startsWith('2020-02'))
    },
    'capital-gainloss': { fix: ({ Stocks }, random) => ({ Stocks: groupBy(Stocks, 'stock_name').flatMap(group => {
        let day = 0;
        return group.slice(0, group.length - group.length % 2).map((row, i) => ({ ...row, operation: i % 2 ? 'Sell' : 'Buy', operation_day: String(day += random.int(1, 9)) }));
    }) }) },
    'top-travellers': { refs: { 'Rides.user_id': 'Users' }, fix: ({ Users, Rides }) => ({ Users: withOwnNames(Users, 'name'), Rides }) },
    'find-users-with-valid-e-mails': { pools: { mail: ['a@leetcode.com', 'A_b-c.9@leetcode.com', '9a@leetcode.com', '_x@leetcode.com', 'bob@LEETCODE.COM', 'bob@leetcode?com', 'bob@leetcodeXcom', 'x#y@leetcode.com', 'bob@leetcode.com.au', '@leetcode.com', 'z.@leetcode.com', 'a b@leetcode.com'] } },
    'patients-with-a-condition': { pools: { conditions: ['DIAB1', 'DIAB100 ACNE', 'ACNE DIAB1', 'SADIAB100', 'ACNE XDIAB1', 'DIAB200', 'YFEV COUGH DIAB1003', 'DIAB'] } },
    'customer-who-visited-but-did-not-make-any-transactions': { refs: { 'Transactions.visit_id': 'Visits' }, fix: ({ Visits, Transactions }) => ({ Visits, Transactions: unique(Transactions, 'transaction_id') }) },
    'bank-account-summary-ii': { refs: { 'Transactions.account': 'Users' }, pools: { amount: ['10000', '9000', '-1000', '5000', '7000'] }, fix: ({ Users, Transactions }) => ({ Users: withOwnNames(Users, 'name'), Transactions }) },
    'percentage-of-users-attended-a-contest': { refs: { 'Register.user_id': 'Users' } },
    'average-time-of-process-per-machine': { fix: ({ Activity }, random) => ({ Activity: unique(Activity, 'machine_id', 'process_id').flatMap(row => {
        const start = random.int(0, 5000);
        return [['start', start], ['end', start + random.int(0, 3000)]].map(([activity_type, time]) => ({ ...row, activity_type, timestamp: String(time / 1000) }));
    }) }) },
    'fix-names-in-a-table': { pools: { name: ['z', 'Q', 'mARy', 'JOHN', 'anna', 'Eve'] } },
    'invalid-tweets': { pools: { content: ['exactly15 chars', 'exactly 16 chars', 'a', 'Hello World!!!!!!!!!!'] } },
    'the-number-of-employees-which-report-to-each-employee': { refs: { 'Employees.reports_to': 'Employees' } },
    'find-total-time-spent-by-each-employee': { fix: ({ Employees }, random) => {
        const ends = {};
        return { Employees: Employees.map(row => {
            const day = `${row.emp_id} ${row.event_day}`;
            const start = (ends[day] ?? 0) + random.int(1, 40);
            ends[day] = start + random.int(1, 60);
            return { ...row, in_time: String(start), out_time: String(ends[day]) };
        }).filter(row => Number(row.out_time) <= 1440) };
    } },
    'primary-department-for-each-employee': { fix: ({ Employee }) => ({ Employee: groupBy(Employee, 'employee_id').flatMap(group => group.map((row, i) => ({ ...row, primary_flag: group.length > 1 && i === 1 ? 'Y' : 'N' }))) }) },
    'confirmation-rate': { refs: { 'Confirmations.user_id': 'Signups' } },
    'employees-whose-manager-left-the-company': { pools: { manager_id: ['99', '98'], salary: ['29999', '30000', '1000'] } },
    'odd-and-even-transactions': { fix: ({ transactions }) => ({ transactions: numbered(transactions, 'transaction_id') }) },
    'first-letter-capitalization-ii': { pools: { content_text: ['top-rated FR-ONT', 'a b  c', '3d MODEL', 'x-y-z QUICK-brown', 'hello, WORLD!', "don't STOP", 'well-KNOWN e-mail list', 'SQL IS fun', 'mid-year half-OFF 2024'] } },
    'find-valid-emails': { pools: { email: ['a_1@abc.com', 'a.b@abc.com', 'a@@abc.com', 'a@b@c.com', '@abc.com', 'a@.com', 'a@ab1.com', 'A9@XyZ.com', 'a@abc.com.net', 'a@abcxcom', 'a b@abc.com'] } },
    'find-invalid-ip-addresses': { pools: { ip: ['1.2.3.4', '01.2.3.4', '256.1.1.1', '1.1.1', '1.2.3.4.5', '0.0.0.0', '255.255.255.255', '1.1.1.999', '1.00.1.1', '10.20.30.40'] } },
    'find-products-with-valid-serial-numbers': { pools: { description: ['SN1234-5678', 'Has SN1234-56789 inside', 'Has sn1234-5678', 'Has SN123-5678', 'Ends with SN9999-0000', 'SN12345-6789', 'Code (SN0000-1111).', 'nothing', 'SN1234 5678'] } },
    'dna-pattern-recognition': { pools: { dna_sequence: ['ATG', 'ATGTAA', 'ATATAT', 'GGG', 'TTGGGGTGA', 'CATG', 'TAAC', 'ATGATATGGGTAG', 'GGTGG'] } },
    'analyze-organization-hierarchy': { fix: ({ Employees }, random) => ({ Employees: asTree(withOwnNames(Employees, 'employee_name'), 'employee_id', 'manager_id', random) }) },
    'analyze-subscription-conversion': { fix: ({ UserActivity }, random) => {
        const days = {};
        return { UserActivity: UserActivity.map(row => {
            const day = days[row.user_id] = (days[row.user_id] ?? -1) + 1;
            return { ...row, activity_date: addDays('2023-01-01', day), activity_type: day < 3 ? 'free_trial' : random.pick(['paid', 'paid', 'cancelled']) };
        }) };
    } },
    'find-product-recommendation-pairs': { refs: { 'ProductPurchases.product_id': 'ProductInfo' } },
    'find-category-recommendation-pairs': { refs: { 'ProductPurchases.product_id': 'ProductInfo' } },
    'seasonal-sales-analysis': { refs: { 'sales.product_id': 'products' }, fix: ({ sales, products }, random) => ({ products, sales: sales.map(row => ({ ...row, sale_date: addDays('2023-01-01', random.int(0, 364)) })) }) },
    'find-books-with-no-available-copies': { refs: { 'borrowing_records.book_id': 'library_books' }, fix: ({ library_books, borrowing_records }, random) => {
        const left = Object.fromEntries(library_books.map(row => [row.book_id, Number(row.total_copies)]));
        return { library_books: withOwnNames(library_books, 'title'), borrowing_records: borrowing_records.map(row => {
            const isOut = random.chance(0.7) && left[row.book_id]-- > 0;
            return { ...row, return_date: isOut ? null : addDays(row.borrow_date, random.int(1, 20)) };
        }) };
    } },
    'find-consistently-improving-employees': { refs: { 'performance_reviews.employee_id': 'employees' }, fix: ({ employees, performance_reviews }, random) => ({
        employees: withOwnNames(employees, 'name'),
        performance_reviews: unique(performance_reviews.map(row => ({ ...row, review_date: addDays('2023-01-15', 30 * random.int(0, 30)), rating: '1' })), 'employee_id', 'review_date')
            .sort((a, b) => a.review_date < b.review_date ? -1 : 1)
            .map((row, i) => ({ ...row, rating: String(Math.min(5, Math.max(1, Math.floor(i / 6) % 5 + random.int(0, 2)))) }))
    }) },
    'find-covid-recovery-patients': { refs: { 'covid_tests.patient_id': 'patients' }, fix: ({ patients, covid_tests }, random) => ({
        patients: withOwnNames(patients, 'patient_name'),
        covid_tests: unique(covid_tests.map(row => ({ ...row, test_date: addDays('2023-01-01', random.int(0, 40)) })), 'patient_id', 'test_date')
    }) },
    'find-drivers-with-improved-fuel-efficiency': { refs: { 'trips.driver_id': 'drivers' }, fix: ({ drivers, trips }, random) => ({ drivers: withOwnNames(drivers, 'driver_name'), trips: trips.map(row => ({ ...row, trip_date: addDays('2023-01-01', random.int(0, 364)) })) }) },
    'find-overbooked-employees': { refs: { 'meetings.employee_id': 'employees' }, pools: { duration_hours: ['8', '10.5', '12', '15', '20', '21'] }, fix: ({ employees, meetings }, random) => ({ employees: withOwnNames(employees, 'employee_name'), meetings: meetings.map(row => ({ ...row, meeting_date: addDays('2023-06-05', random.int(0, 27)) })) }) },
    'find-students-with-study-spiral-pattern': { fix: ({ students }, random) => {
        const subjects = ['Math', 'Physics', 'Chemistry', 'Biology', 'Algebra'];
        const own = withOwnNames(students, 'student_name');
        const study_sessions = own.flatMap(({ student_id }) => {
            const cycle = random.shuffle(subjects).slice(0, random.int(2, 5));
            const count = cycle.length * random.pick([1, 2, 2, 3]);
            const gapAt = random.chance(0.2) ? random.int(1, count - 1) : -1;
            let day = random.int(0, 9);
            return Array.from({ length: count }, (_, i) => ({ student_id, subject: cycle[i % cycle.length], session_date: addDays('2023-10-01', day += i === gapAt ? 4 : random.int(1, 2)), hours_studied: String(random.int(2, 12) / 2) }));
        });
        return { students: own, study_sessions: numbered(study_sessions, 'session_id') };
    } },
    'find-stores-with-inventory-imbalance': { refs: { 'inventory.store_id': 'stores' }, fix: ({ stores, inventory }) => ({ stores: withOwnNames(stores, 'store_name'), inventory: unique(unique(inventory, 'store_id', 'price'), 'store_id', 'product_name') }) },
    'find-books-with-polarized-opinions': { refs: { 'reading_sessions.book_id': 'books' }, fix: ({ books, reading_sessions }, random) => ({
        books: withOwnNames(books, 'title').slice(0, 5),
        reading_sessions: reading_sessions.map((row, i) => ({ ...row, reader_name: `Reader ${i + 1}`, book_id: random.pick(books.slice(0, 5)).book_id, session_rating: random.pick(['1', '2', '3', '4', '5', '5']) }))
    }) },
    'find-loyal-customers': { fix: ({ customer_transactions }, random) => ({ customer_transactions: customer_transactions.map(row => ({ ...row, customer_id: String(random.int(101, 104)), transaction_date: addDays('2024-01-01', random.int(0, 50)), transaction_type: random.chance(0.15) ? 'refund' : 'purchase' })) }) },
    'find-zombie-sessions': { fix: ({ app_events }, random) => ({ app_events: app_events.map(row => {
        const session = random.int(1, 4);
        const event_type = random.pick(session % 2 ? ['scroll', 'scroll', 'scroll', 'app_open', 'app_close'] : ['scroll', 'scroll', 'scroll', 'click', 'purchase']);
        const minute = random.int(0, session === 3 ? 25 : 59);
        return { ...row, user_id: String(200 + session), session_id: `S00${session}`, event_type, event_timestamp: `2024-03-0${session} 10:${String(minute).padStart(2, '0')}:00`, event_value: ['scroll', 'purchase'].includes(event_type) ? String(random.int(1, 500)) : null };
    }) }) },
    'find-golden-hour-customers': { fix: ({ restaurant_orders }, random) => ({ restaurant_orders: restaurant_orders.map(row => ({
        ...row, customer_id: String(random.int(101, 104)), order_rating: random.pick([null, '3', '4', '5', '5']),
        order_timestamp: `2024-03-${String(random.int(1, 28)).padStart(2, '0')} ${random.pick(['09', '11', '12', '13', '14', '18', '19', '20', '21'])}:15:00`
    })) }) },
    'find-churn-risk-customers': { fix: ({ subscription_events }, random) => {
        const plans = [['basic', '9.99'], ['standard', '19.99'], ['premium', '29.99']];
        const users = {};
        return { subscription_events: numbered(subscription_events, 'event_id').flatMap(row => {
            const id = String(random.int(501, 505));
            const user = users[id];
            if(user?.isDone) return [];
            const plan = user ? Math.min(2, Math.max(0, user.plan + random.pick([-2, -1, -1, 1, 2]))) : random.int(0, 2);
            const type = !user ? 'start' : random.chance(0.1) ? 'cancel' : plan > user.plan ? 'upgrade' : plan < user.plan ? 'downgrade' : undefined;
            if(!type) return [];
            const day = user ? user.day + random.int(10, 50) : random.int(0, 9);
            users[id] = { plan, day, isDone: type === 'cancel' };
            return [{ ...row, user_id: id, event_type: type, event_date: addDays('2024-01-01', day), plan_name: type === 'cancel' ? null : plans[plan][0], monthly_amount: type === 'cancel' ? '0' : plans[plan][1] }];
        }) };
    } },
    'most-common-course-pairs': { fix: ({ course_completions }, random) => {
        const names = ['Python', 'SQL', 'Statistics', 'Docker', 'Go', 'Linux', 'React'];
        return { course_completions: unique(unique(course_completions.map(row => {
            const user = random.int(1, 4);
            const course = random.int(0, 6);
            return { ...row, user_id: String(user), course_id: String(101 + course), course_name: names[course], completion_date: addDays('2024-01-01', random.int(0, 60)), course_rating: String(random.int(user === 4 ? 1 : 3, 5)) };
        }), 'user_id', 'completion_date'), 'user_id', 'course_id') };
    } },
    'find-emotionally-consistent-users': { fix: ({ reactions }, random) => ({ reactions: unique(reactions.map(row => ({ ...row, user_id: String(random.int(1, 4)), content_id: String(random.int(101, 109)), reaction: random.pick(['like', 'like', 'like', 'wow', 'love']) })), 'user_id', 'content_id') }) },
    'find-users-with-persistent-behavior-patterns': { fix: ({ activity }, random) => {
        const days = {};
        const last = {};
        return { activity: unique(activity.map(row => {
            const user = String(random.int(1, 3));
            const day = days[user] = (days[user] ?? 0) + random.pick([0, ...Array(12).fill(1), 2]);
            const action = last[user] = last[user] && random.chance(0.85) ? last[user] : random.pick(['login', 'click', 'purchase', 'view']);
            return { ...row, user_id: user, action_date: addDays('2024-01-01', day), action };
        }), 'user_id', 'action_date', 'action') };
    } },

    // Those that LeetCode sells
    'get-highest-answer-rate-question': { pools: { question_id: ids(101, 9) }, fix: ({ SurveyLog }) => {
        const shown = new Set();
        return { SurveyLog: SurveyLog.map(row => {
            const action = shown.has(row.question_id) ? row.action : 'show';
            shown.add(row.question_id);
            return { ...row, action, answer_id: action === 'answer' ? row.answer_id ?? '124124' : null };
        }) };
    } },
    'shortest-distance-in-a-plane': { fix: ({ Point2D }, random) => {
        const most = random.pick([5, 50, 1000]);
        return { Point2D: unique(Point2D.map(() => ({ x: String(random.int(-most, most)), y: String(random.int(-most, most)) })), 'x', 'y') };
    }, holds: ({ Point2D }) => Point2D.length > 1 },
    'consecutive-available-seats': { fix: ({ Cinema }, random) => ({ Cinema: numbered(Cinema, 'seat_id').map(row => ({ ...row, free: random.chance(0.6) ? '1' : '0' })) }) },
    'shortest-distance-in-a-line': { fix: ({ Point }, random) => {
        const most = random.pick([20, 1000, 1000000]);
        return { Point: unique(Point.map(() => ({ x: String(random.int(-most, most)) })), 'x') };
    }, holds: ({ Point }) => Point.length > 1 },
    'students-report-by-geography': { fix: ({ Student }, random) => {
        const rows = Student.map(row => ({ ...row, name: random.pick(['Ann', 'Bo', 'Cem', 'Dina', 'Eva', 'Finn', 'Gil', 'Hugo', 'Ida', 'Jo', 'Kim', 'Lea']) }));
        const count = name => rows.filter(({ continent }) => continent === name).length;
        while(count('America') < Math.max(count('Asia'), count('Europe'))) rows.find(({ continent }) => continent !== 'America').continent = 'America';
        return { Student: rows };
    } },
    'project-employees-ii': { pools: { project_id: ids(1, 9) } },
    'sales-analysis-i': { pools: { seller_id: ids(1, 9) } },
    'active-businesses': { pools: { business_id: ids(1, 9) } },
    'number-of-accounts-that-did-not-stream': { fix: ({ Subscriptions, Streams }, random) => ({ Subscriptions, Streams: numbered(Subscriptions.map(({ account_id: account, end_date: end }) => ({ account_id: account, stream_date: random.pick([addDays(end, random.int(-200, 30)), `${random.int(2019, 2022)}-0${random.int(1, 9)}-1${random.int(0, 9)}`]) })), 'session_id') }) },
    'reported-posts-ii': { refs: {}, pools: { post_id: ids(1, 9) }, fix: ({ Actions, Removals }, random) => ({
        Actions: Actions.map(row => {
            const action = random.chance(0.6) ? 'report' : row.action;
            return { ...row, action, extra: action === 'report' ? random.pick(['spam', 'spam', 'racism']) : null };
        }), Removals: unique(Removals.map(row => ({ ...row, post_id: String(random.int(1, 9)) })), 'post_id')
    }) },
    'activity-participants': { fix: ({ Friends }, random) => {
        const names = ['Eating', 'Singing', 'Horse Riding', 'Chess', 'Rowing', 'Dancing'].slice(0, random.int(3, 6));
        return { Friends: numbered(Friends, 'id').map(row => ({ ...row, activity: random.pick(names) })), Activities: names.map((name, i) => ({ id: String(i + 1), name })) };
    } },
    'active-users': { fix: (_, random) => {
        const Accounts = random.shuffle(['Winston', 'Jonathan', 'Ann', 'Bo', 'Cem', 'Dina', 'Eva']).slice(0, random.int(2, 7)).map((name, i) => ({ id: String(i + 1), name }));
        const share = random.pick([0.6, 0.8]);
        return { Accounts, Logins: random.shuffle(Accounts.flatMap(({ id }) => Array.from({ length: 12 }, (_, day) => ({ id, login_date: addDays('2020-05-28', day) })).filter(() => random.chance(share)).flatMap(row => random.chance(0.1) ? [row, row] : [row]))) };
    } },
    'sales-by-day-of-the-week': { keys: { Orders: ['order_id', 'item_id'] }, output: 'category,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday\nBook,20,5,0,0,10,0,0\nGlasses,0,0,0,0,5,0,0\nPhone,0,0,5,1,0,0,10\nT-Shirt,0,0,0,0,0,0,0' },
    'friendly-movies-streamed-last-month': { types: { program_date: 'datetime', content_id: 'int' } },
    'number-of-trusted-contacts-of-a-customer': { types: { user_id: 'int' } },
    'count-occurrences-in-text': { keys: { Files: [] }, fix: ({ Files }, random) => ({ Files: Files.map((_, i) => ({
        file_name: `draft${i + 1}.txt`, content: Array.from({ length: random.int(1, 9) }, () => random.pick(['the', 'market', 'bull', 'bear', 'bullet', 'bull.', 'sees', 'a', 'of'])).join(' ')
    })) }) },
    'find-the-missing-ids': { fix: ({ Customers }, random) => {
        const most = random.int(Customers.length, Math.min(100, Customers.length * 2));
        return { Customers: unique(Customers.map(row => ({ ...row, customer_id: String(random.int(1, most)) })), 'customer_id') };
    } },
    'league-statistics': { fix: ({ Teams, Matches }) => ({ Teams: withOwnNames(Teams, 'team_name'), Matches }) },
    'convert-date-format': { fix: ({ Days }, random) => ({ Days: unique(Days.map(() => ({ day: addDays('2019-01-01', random.int(0, 1500)) })), 'day') }) },
    'report-contiguous-dates': { fix: ({ Failed, Succeeded }, random) => {
        const count = Failed.length + Succeeded.length;
        const from = random.int(-10, Math.max(0, 370 - count));
        const change = random.pick([0.2, 0.4]);
        let isGood = random.chance(0.5);
        const days = Array.from({ length: count }, (_, i) => {
            if(random.chance(change)) isGood = !isGood;
            return { day: addDays('2019-01-01', from + i), isGood };
        });
        return { Failed: days.filter(day => !day.isGood).map(({ day }) => ({ fail_date: day })), Succeeded: days.filter(day => day.isGood).map(({ day }) => ({ success_date: day })) };
    } },
    'count-student-number-in-departments': { fix: ({ Student, Department }) => ({ Student, Department: withOwnNames(Department, 'dept_name') }) },
    'products-worth-over-invoices': { fix: ({ Product, Invoice }) => ({ Product: withOwnNames(Product, 'name'), Invoice }) },
    'get-the-second-most-recent-activity': { fix: ({ UserActivity }, random) => {
        const next = {};
        return { UserActivity: random.shuffle(UserActivity.map(row => {
            const username = random.pick(['Alice', 'Bob', 'Cem', 'Dina', 'Eva', 'Finn', 'Gil']);
            const start = (next[username] ?? 0) + random.int(1, 9);
            const end = next[username] = start + random.int(0, 8);
            return { ...row, username, startDate: addDays('2020-02-10', start), endDate: addDays('2020-02-10', end) };
        })) };
    } },
    'leetcodify-similar-friends': { fix: (_, random) => listeners(random) },
    'leetcodify-friends-recommendations': { fix: (_, random) => listeners(random) },
    'the-winner-university': { results: 3, fix: (_, random) => {
        const students = () => ids(1, random.int(1, 9)).map(id => ({ student_id: id, score: String(random.int(84, 95)) }));
        return { NewYork: students(), California: students() };
    } },
    'strong-friendship': { fix: (_, random) => {
        const users = ids(1, random.int(5, 8));
        const share = random.pick([0.6, 0.8]);
        return { Friendship: random.shuffle(users.flatMap((user, i) => users.slice(i + 1).map(other => ({ user1_id: user, user2_id: other }))).filter(() => random.chance(share))) };
    } },
    'finding-the-topic-of-each-post': { fix: ({ Posts }, random) => {
        const words = ['war', 'handball', 'football', 'vaccine', 'ball', 'hand', 'music'];
        const texts = [...words, ...words, 'warning', 'We', 'love', 'the', 'and', 'handballs', 'more', 'today', 'vaccinated', 'stop'];
        const written = word => random.pick([word, word, word.toUpperCase(), word[0].toUpperCase() + word.slice(1)]);
        return {
            Keywords: random.shuffle(words).slice(0, random.int(2, 7)).map(word => ({ topic_id: String(random.int(1, 12)), word: written(word) })),
            Posts: Posts.map(row => ({ ...row, content: Array.from({ length: random.int(1, 9) }, () => written(random.pick(texts))).join(' ') }))
        };
    } },
    'products-with-three-or-more-orders-in-two-consecutive-years': { fix: (_, random) => {
        const bought = ids(1, random.int(1, 5)).flatMap(product => [2019, 2020, 2021, 2022].flatMap(year => Array.from({ length: random.int(0, 5) }, () => ({ product_id: product, quantity: String(random.int(1, 20)), purchase_date: addDays(`${year}-01-01`, random.int(0, 364)) }))));
        return { Orders: numbered(random.shuffle(bought), 'order_id') };
    } },
    'bikes-last-time-used': { types: { bike_number: 'varchar' } },
    'election-results': { keys: { Votes: [] }, fix: (_, random) => {
        const candidates = ['Ryan', 'Christine', 'Kathy', 'Omar', 'Mia'];
        const voters = ['Charles', 'Benjamin', 'Anthony', 'Edward', 'Terry', 'Evelyn', 'Arthur', 'Kathy', 'Ryan'];
        return { Votes: random.shuffle(random.shuffle(voters).slice(0, random.int(1, 9)).flatMap(voter => {
            const chosen = random.chance(0.2) ? [null] : random.shuffle(candidates).slice(0, random.pick([1, 1, 2, 4]));
            return chosen.map(candidate => ({ voter, candidate }));
        })) };
    } },
    'consecutive-transactions-with-increasing-amounts': { fix: (_, random) => {
        const paid = ids(101, random.int(1, 4)).flatMap(customer => {
            let amount = 100;
            return Array.from({ length: 12 }, (_, day) => {
                amount = Math.max(10, amount + random.pick([50, 20, 10, 10, 0, -40]));
                return { customer_id: customer, transaction_date: addDays('2023-05-01', day), amount: String(amount) };
            }).filter(() => random.chance(0.85));
        });
        return { Transactions: numbered(random.shuffle(paid), 'transaction_id') };
    } },
    // With at most 20 claims per state, all ways to count the top 5% agree
    'top-percentile-fraud': { types: { fraud_score: 'decimal' }, holds: ({ Fraud }) => groupBy(Fraud, 'state').every(claims => claims.length <= 20) },
    'invalid-tweets-ii': { fix: ({ Tweets }, random) => ({ Tweets: Tweets.map(row => {
        const texts = ['Great', 'day', 'with', 'friends', 'and', 'a', 'long', 'walk', 'at', 'the', 'wonderful', 'mountains'];
        const marks = ['@Ann', '@Bo', '@Cem', '#Fun', '#Food', '#Work'];
        const share = random.pick([0, 0.2, 0.6]);
        return { ...row, content: Array.from({ length: random.pick([4, 8, 12, 27]) }, () => random.pick(random.chance(share) ? marks : texts)).join(' ') };
    }) }) },
    'server-utilization-time': { fix: (_, random) => ({ Servers: random.shuffle(ids(1, random.int(1, 5)).flatMap(server => {
        const rows = [];
        const at = seconds => new Date(Date.UTC(2023, 10, 1) + seconds * 1000).toISOString().slice(0, 19).replace('T', ' ');
        let time = 0;
        for(let i = random.int(1, 5); i > 0; i--) {
            time += random.int(60, 200000);
            rows.push({ server_id: server, status_time: at(time), session_status: 'start' });
            time += random.int(60, random.pick([20000, 300000]));
            rows.push({ server_id: server, status_time: at(time), session_status: 'stop' });
        }
        return rows;
    })) }) },
    'find-top-scoring-students-ii': { values: { mandatory: ['yes', 'no'] }, fix: ({ students, courses }, random) => ({ students, courses, enrollments: random.shuffle(students.flatMap(student => {
        const grades = random.pick([['A'], ['A', 'A', 'A', 'B'], ['A', 'B', 'C']]);
        const points = { A: '4.0', B: '3.0', C: '1.5' };
        return courses.filter(({ major }) => random.chance(major === student.major ? 0.95 : 0.2)).map(({ course_id: course, mandatory }) => {
            const grade = mandatory === 'yes' && random.chance(0.9) ? 'A' : random.pick(grades);
            return { student_id: student.student_id, course_id: course, semester: random.pick(['Fall 2023', 'Spring 2023']), grade, GPA: points[grade] };
        });
    })) }) },
    'ceo-subordinate-hierarchy': { fix: ({ Employees }, random) => ({ Employees: withOwnNames(Employees, 'employee_name').map((row, i) => ({
        ...row, employee_id: String(i + 1), manager_id: i === 0 ? null : String(random.int(1, i)), salary: String(random.int(30, 200) * 1000)
    })) }) },
    'find-top-performing-driver': { columns: { Vehicles: [{ name: 'vehicle_id', type: 'int' }] }, keys: { Vehicles: ['vehicle_id'], Trips: [] },
        refs: { 'Vehicles.driver_id': 'Drivers', 'Trips.vehicle_id': 'Vehicles' } },
    'find-cities-in-each-state-ii': { output: 'state,cities,matching_letter_count\nPennsylvania,"Philadelphia, Pittsburgh, Pottstown",3\nTexas,"Dallas, Taylor, Temple, Tyler",3\nNew York,"Buffalo, New York City, Newark, Rochester",2' }
};
