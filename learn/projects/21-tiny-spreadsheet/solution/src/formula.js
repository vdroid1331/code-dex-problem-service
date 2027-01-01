const PIECE = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)|(SUM)|([-+*/():]))/y;

/** "2*A1" becomes [{ number: 2 }, { sign: "*" }, { cell: "A1" }]. */
function cut(text) {
  const pieces = [];
  const wanted = text.trimEnd().toUpperCase();
  for (PIECE.lastIndex = 0; PIECE.lastIndex < wanted.length; ) {
    const [found, number, cell, name, sign] = PIECE.exec(wanted) ?? [];
    if (found === undefined) throw new Error("#ERROR");
    pieces.push(number !== undefined ? { number: Number(number) } : cell ? { cell } : { sign: name ?? sign });
  }
  return pieces;
}

/** All cells from one corner to the other. */
function cellsBetween(from, to) {
  const [[c1, r1], [c2, r2]] = [from, to].map((cell) => [cell.charCodeAt(0), Number(cell.slice(1))]);
  const cells = [];
  for (let column = Math.min(c1, c2); column <= Math.max(c1, c2); column++) {
    for (let row = Math.min(r1, r2); row <= Math.max(r1, r2); row++) cells.push(String.fromCharCode(column) + row);
  }
  return cells;
}

/** The number that a formula such as "2*(A1+3)" gives. `get("A1")` is the number of a cell. */
export function evaluate(text, get) {
  const pieces = cut(text);
  let at = 0;
  const has = (...signs) => signs.includes(pieces[at]?.sign);
  const take = (kind) => {
    const piece = pieces[at++];
    if (piece?.[kind] === undefined) throw new Error("#ERROR");
    return piece[kind];
  };
  const expect = (sign) => {
    if (take("sign") !== sign) throw new Error("#ERROR");
  };

  function sum() {
    let value = product();
    while (has("+", "-")) value = take("sign") === "+" ? value + product() : value - product();
    return value;
  }
  function product() {
    let value = single();
    while (has("*", "/")) {
      if (take("sign") === "*") value *= single();
      else {
        const by = single();
        if (by === 0) throw new Error("#DIV/0");
        value /= by;
      }
    }
    return value;
  }
  function single() {
    if (has("-")) {
      at++;
      return -single();
    }
    if (has("(")) {
      at++;
      const value = sum();
      expect(")");
      return value;
    }
    if (has("SUM")) {
      at++;
      expect("(");
      const from = take("cell");
      expect(":");
      const to = take("cell");
      expect(")");
      return cellsBetween(from, to).reduce((total, cell) => total + get(cell), 0);
    }
    return pieces[at]?.cell ? get(take("cell")) : take("number");
  }

  const value = sum();
  if (at < pieces.length) throw new Error("#ERROR");
  return value;
}
