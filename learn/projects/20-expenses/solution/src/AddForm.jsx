import { useRef, useState } from "react";

import { CATEGORIES } from "./categories.js";
import { toCents } from "./money.js";

const EMPTY = { what: "", amount: "" };

export default function AddForm({ onAdd }) {
  const [draft, setDraft] = useState(EMPTY);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [errors, setErrors] = useState({});
  const first = useRef(null);

  const add = (event) => {
    event.preventDefault();
    const what = draft.what.trim();
    const cents = toCents(draft.amount);
    const errors = { ...(!what && { what: "Write what it was for" }), ...(cents === null && { amount: "Write an amount such as 12.50" }) };
    setErrors(errors);
    if (Object.keys(errors).length > 0) return;
    onAdd({ what, cents, category });
    setDraft(EMPTY);
    first.current.focus();
  };
  const field = (name) => ({
    value: draft[name],
    onChange: (event) => setDraft({ ...draft, [name]: event.target.value }),
    "aria-invalid": name in errors,
    "aria-describedby": `${name}-error`,
  });
  return (
    <form onSubmit={add} noValidate>
      <label>
        What for <input ref={first} {...field("what")} />
      </label>
      <p id="what-error" className="error">
        {errors.what}
      </p>
      <label>
        Amount <input inputMode="decimal" {...field("amount")} />
      </label>
      <p id="amount-error" className="error">
        {errors.amount}
      </p>
      <label>
        Category{" "}
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          {CATEGORIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <button>Add</button>
    </form>
  );
}
