// Our own solutions of problems about tables that have too few published ones: { slug: { language: code } }
module.exports = {
    'first-letter-capitalization-ii': {
        // One letter after another. The first of a word or of a part of it is a capital one
        MYSQL: `
WITH RECURSIVE steps AS (
    SELECT content_id, content_text, 0 AS place, CAST('' AS CHAR(2000)) AS converted FROM user_content
    UNION ALL
    SELECT content_id, content_text, place + 1, CONCAT(converted, IF(place = 0 OR SUBSTRING(content_text, place, 1) IN (' ', '-'),
        UPPER(SUBSTRING(content_text, place + 1, 1)), LOWER(SUBSTRING(content_text, place + 1, 1))))
    FROM steps WHERE place < CHAR_LENGTH(content_text)
)
SELECT content_id, content_text AS original_text, converted AS converted_text FROM steps WHERE place = CHAR_LENGTH(content_text);`
    },
    'find-product-recommendation-pairs': {
        PANDAS: `
import pandas as pd

def find_product_recommendation_pairs(product_purchases, product_info):
    pairs = product_purchases.merge(product_purchases, on="user_id", suffixes=("1", "2"))
    pairs = pairs[pairs["product_id1"] < pairs["product_id2"]]
    counts = pairs.groupby(["product_id1", "product_id2"])["user_id"].nunique().reset_index(name="customer_count")
    counts = counts[counts["customer_count"] >= 3].rename(columns={"product_id1": "product1_id", "product_id2": "product2_id"})
    category = product_info.set_index("product_id")["category"]
    counts["product1_category"] = counts["product1_id"].map(category)
    counts["product2_category"] = counts["product2_id"].map(category)
    counts = counts.sort_values(["customer_count", "product1_id", "product2_id"], ascending=[False, True, True])
    return counts[["product1_id", "product2_id", "product1_category", "product2_category", "customer_count"]]
`
    },
    'students-report-by-geography': {
        // The place of a name is how many students of the same continent come before it
        PANDAS: `
import pandas as pd

def geography_report(student):
    names = {name: sorted(student[student["continent"] == name]["name"]) for name in ["America", "Asia", "Europe"]}
    size = max(map(len, names.values()), default=0)
    return pd.DataFrame({name: list(items) + [None] * (size - len(items)) for name, items in names.items()})
`
    },
    'active-businesses': {
        MYSQL: `
SELECT e.business_id FROM Events e
WHERE e.occurrences > (SELECT AVG(o.occurrences) FROM Events o WHERE o.event_type = e.event_type)
GROUP BY e.business_id HAVING COUNT(*) > 1;`
    },
    // The published ones are no valid MySQL, or don't spend exactly 70000
    'the-number-of-seniors-and-juniors-to-join-the-company': {
        MYSQL: `
WITH sums AS (
    SELECT *, SUM(salary) OVER (PARTITION BY experience ORDER BY salary, employee_id ROWS UNBOUNDED PRECEDING) AS total FROM Candidates
), seniors AS (
    SELECT * FROM sums WHERE experience = 'Senior' AND total <= 70000
), juniors AS (
    SELECT * FROM sums WHERE experience = 'Junior' AND total <= 70000 - (SELECT IFNULL(MAX(total), 0) FROM seniors)
)
SELECT 'Senior' AS experience, COUNT(*) AS accepted_candidates FROM seniors
UNION ALL
SELECT 'Junior', COUNT(*) FROM juniors;`,
        PANDAS: `
import pandas as pd

def count_seniors_and_juniors(candidates):
    rest, taken = 70000, {}
    for experience in ["Senior", "Junior"]:
        group = candidates[candidates["experience"] == experience].sort_values(["salary", "employee_id"])
        taken[experience] = group[group["salary"].cumsum() <= rest]
        rest -= taken[experience]["salary"].sum()
    return pd.DataFrame({"experience": list(taken), "accepted_candidates": [len(group) for group in taken.values()]})
`
    },
    'the-number-of-seniors-and-juniors-to-join-the-company-ii': {
        MYSQL: `
WITH sums AS (
    SELECT *, SUM(salary) OVER (PARTITION BY experience ORDER BY salary, employee_id ROWS UNBOUNDED PRECEDING) AS total FROM Candidates
), seniors AS (
    SELECT * FROM sums WHERE experience = 'Senior' AND total <= 70000
), juniors AS (
    SELECT * FROM sums WHERE experience = 'Junior' AND total <= 70000 - (SELECT IFNULL(MAX(total), 0) FROM seniors)
)
SELECT employee_id FROM seniors
UNION ALL
SELECT employee_id FROM juniors;`,
        PANDAS: `
import pandas as pd

def number_of_joiners(candidates):
    rest, taken = 70000, {}
    for experience in ["Senior", "Junior"]:
        group = candidates[candidates["experience"] == experience].sort_values(["salary", "employee_id"])
        taken[experience] = group[group["salary"].cumsum() <= rest]
        rest -= taken[experience]["salary"].sum()
    return pd.concat(taken.values())[["employee_id"]]
`
    },
    'finding-the-topic-of-each-post': {
        PANDAS: `
import pandas as pd

def find_topic(keywords, posts):
    def topics(content):
        words = set(content.lower().split(" "))
        found = sorted({topic for topic, word in zip(keywords["topic_id"], keywords["word"]) if word.lower() in words})
        return ",".join(map(str, found)) or "Ambiguous!"
    return pd.DataFrame({"post_id": posts["post_id"], "topic": [topics(content) for content in posts["content"]]})
`
    },
    'find-top-scoring-students-ii': {
        PANDAS: `
import pandas as pd

def find_top_scoring_students(students, courses, enrollments):
    grades = {}
    for student, course, grade in zip(enrollments["student_id"], enrollments["course_id"], enrollments["grade"]):
        grades.setdefault(student, {})[course] = grade
    average = enrollments.groupby("student_id")["GPA"].mean()
    found = []
    for student, major in zip(students["student_id"], students["major"]):
        own = courses[courses["major"] == major]
        taken = grades.get(student, {})
        needed = own[own["mandatory"] == "yes"]["course_id"]
        others = [taken[course] for course in own[own["mandatory"] == "no"]["course_id"] if course in taken]
        if taken and all(taken.get(course) == "A" for course in needed) and len(others) >= 2 and all(grade in "AB" for grade in others) and average[student] >= 2.5:
            found.append(student)
    return pd.DataFrame({"student_id": sorted(found)}, dtype="int64")
`
    }
};
