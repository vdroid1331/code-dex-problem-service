import { useEffect, useState } from "react";

import AddForm from "./AddForm.jsx";
import { CATEGORIES } from "./categories.js";
import Chart from "./Chart.jsx";
import { format, sumOf } from "./money.js";
import { read, save } from "./storage.js";

export default function App() {
  const [expenses, setExpenses] = useState(read);
  const [before, setBefore] = useState(null); // the list before something was deleted
  const [shown, setShown] = useState("All");
  useEffect(() => save(expenses), [expenses]);

  const change = (next, undo = null) => {
    setExpenses(next);
    setBefore(undo);
  };
  const visible = expenses.filter(({ category }) => shown === "All" || category === shown);
  return (
    <main>
      <h1>Where does the money go?</h1>
      <AddForm onAdd={(expense) => change([...expenses, { ...expense, id: `${Date.now()}-${Math.random()}` }])} />
      <label>
        Show{" "}
        <select value={shown} onChange={(event) => setShown(event.target.value)}>
          {["All", ...CATEGORIES].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <p role="status">Total: {format(sumOf(visible))}</p>
      {before && <button onClick={() => change(before)}>Undo</button>}
      {visible.length === 0 ? (
        <p>Nothing here yet.</p>
      ) : (
        <ul className="expenses">
          {visible.map(({ id, what, cents, category }) => (
            <li key={id}>
              <span className="what">{what}</span>
              <span>{category}</span>
              <span>{format(cents)}</span>
              <button aria-label={`Delete ${what}`} onClick={() => change(expenses.filter((expense) => expense.id !== id), expenses)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <Chart expenses={expenses} />
    </main>
  );
}
