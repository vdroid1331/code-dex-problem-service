import { CATEGORIES } from "./categories.js";
import { format, sumOf } from "./money.js";

export default function Chart({ expenses }) {
  const rows = CATEGORIES.map((name) => ({ name, cents: sumOf(expenses.filter(({ category }) => category === name)) }))
    .filter(({ cents }) => cents > 0)
    .sort((a, b) => b.cents - a.cents);
  if (rows.length === 0) return null;
  return (
    <section aria-label="By category">
      <h2>By category</h2>
      <ul className="chart">
        {rows.map(({ name, cents }) => (
          <li key={name}>
            {name} <b>{format(cents)}</b>
            <div>
              <div className="bar" style={{ width: `${(cents / rows[0].cents) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
