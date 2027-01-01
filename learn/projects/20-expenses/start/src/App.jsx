import { format } from "./money.js";

export default function App() {
  return (
    <main>
      <h1>Where does the money go?</h1>
      <p>{format(0)}</p>
    </main>
  );
}
