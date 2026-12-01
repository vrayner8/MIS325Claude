// Pure money math for the bill splitter. All internal amounts are in cents
// so rounding never makes the shares add up to more or less than the bill.

export function toCents(value) {
  const n = parseFloat(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

export function formatMoney(cents) {
  return (cents / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });
}

// Split `total` cents across `weights` proportionally, so the parts always
// sum exactly to `total` (largest-remainder method).
export function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  const w = sum > 0 ? weights : weights.map(() => 1);
  const wSum = sum > 0 ? sum : weights.length;

  const raw = w.map((x) => (total * x) / wSum);
  const parts = raw.map(Math.floor);
  let leftover = total - parts.reduce((a, b) => a + b, 0);

  const order = raw
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; leftover > 0; k = (k + 1) % order.length, leftover--) {
    parts[order[k].i] += 1;
  }
  return parts;
}

/**
 * @param {object} bill
 * @param {{id:string,name:string}[]} bill.people
 * @param {"even"|"items"} bill.mode
 * @param {string} bill.subtotal          used in "even" mode
 * @param {{id:string,name:string,price:string,sharedBy:string[]}[]} bill.items
 * @param {"percent"|"amount"} bill.taxType
 * @param {string} bill.tax
 * @param {string} bill.tipPercent
 */
export function computeSplit(bill) {
  const { people, mode, items } = bill;
  const ids = people.map((p) => p.id);
  const base = Object.fromEntries(ids.map((id) => [id, 0]));
  let unassignedCents = 0;

  let subtotalCents;
  if (mode === "even") {
    subtotalCents = toCents(bill.subtotal);
    allocate(subtotalCents, ids.map(() => 1)).forEach((c, i) => {
      base[ids[i]] += c;
    });
  } else {
    subtotalCents = 0;
    for (const item of items) {
      const price = toCents(item.price);
      subtotalCents += price;
      let sharers = item.sharedBy.filter((id) => ids.includes(id));
      if (sharers.length === 0) {
        unassignedCents += price;
        sharers = ids; // nobody picked: everyone shares it
      }
      allocate(price, sharers.map(() => 1)).forEach((c, i) => {
        base[sharers[i]] += c;
      });
    }
  }

  const taxCents =
    bill.taxType === "percent"
      ? Math.round((subtotalCents * (parseFloat(bill.tax) || 0)) / 100)
      : toCents(bill.tax);
  const tipCents = Math.round(
    (subtotalCents * (parseFloat(bill.tipPercent) || 0)) / 100
  );

  // Tax and tip are shared in proportion to what each person ordered.
  const weights = ids.map((id) => base[id]);
  const taxParts = allocate(taxCents, weights);
  const tipParts = allocate(tipCents, weights);

  const shares = people.map((p, i) => {
    const sub = base[p.id];
    return {
      id: p.id,
      name: p.name,
      subtotal: sub,
      tax: taxParts[i] ?? 0,
      tip: tipParts[i] ?? 0,
      total: sub + (taxParts[i] ?? 0) + (tipParts[i] ?? 0),
    };
  });

  return {
    subtotalCents,
    taxCents,
    tipCents,
    totalCents: subtotalCents + taxCents + tipCents,
    unassignedCents,
    shares,
  };
}
