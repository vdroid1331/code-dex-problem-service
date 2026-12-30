/** Lists with the slugs of the sample problems, in an order that makes sense for beginners. */
module.exports = [{
    title: 'First Steps',
    description: 'From simple lookups to dynamic programming. A few a day, and you are through in a week.',
    sections: {
        'Arrays and hashing': ['pair-with-target-sum', 'numbers-in-both-lists', 'average-of-every-window', 'maximum-subarray'],
        'Strings and stacks': ['balanced-brackets', 'longest-stretch-without-repeats', 'rearrange-without-twins'],
        'Lists, trees and grids': ['turn-a-linked-list-around', 'tree-floor-by-floor', 'count-the-islands'],
        'Sorting and dynamic programming': ['combine-booked-times', 'ways-up-the-stairs', 'fewest-edits-between-words'],
        'Databases': ['customers-who-never-ordered', 'best-paid-of-every-team', 'balance-after-every-transaction', 'longest-login-streaks']
    }
}, {
    title: 'SQL from Zero',
    description: 'From a first SELECT to windows and recursion, in PostgreSQL, MySQL or Pandas. Every section uses what the one before has shown.',
    sections: {
        'Select and filter': ['short-or-loved-books', 'parcels-nobody-at-reception-took', 'tidy-up-the-names'],
        'Joins': ['flights-with-city-names', 'customers-who-never-ordered', 'comments-on-every-article', 'faster-than-their-coach', 'busier-than-a-week-ago'],
        'Groups': ['regulars-of-the-cafe', 'how-often-reviewers-say-yes', 'tea-drinkers-only', 'sales-in-every-quarter', 'new-customers-of-every-month'],
        'Windows': ['bills-above-the-usual', 'best-paid-of-every-team', 'second-lowest-price', 'three-best-scores-of-every-game', 'balance-after-every-transaction', 'smooth-the-sensor-readings'],
        'Put it all together': ['median-rent-of-every-district', 'missing-ticket-numbers', 'longest-login-streaks', 'merge-the-shifts-of-every-worker', 'fullest-moment-of-the-car-park', 'everyone-below-the-boss']
    }
}];
