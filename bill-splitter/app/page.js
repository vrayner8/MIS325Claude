"use client";

import { useMemo, useRef, useState } from "react";
import { computeSplit, formatMoney } from "./split";
import ThemeToggle from "./ThemeToggle";

const TIP_PRESETS = ["0", "15", "18", "20"];

export default function Home() {
  const nextId = useRef(3);
  const newId = () => String(nextId.current++);

  const [people, setPeople] = useState([
    { id: "1", name: "Person 1" },
    { id: "2", name: "Person 2" },
  ]);
  const [mode, setMode] = useState("even");
  const [subtotal, setSubtotal] = useState("");
  const [items, setItems] = useState([]);
  const [taxType, setTaxType] = useState("percent");
  const [tax, setTax] = useState("");
  const [tipPercent, setTipPercent] = useState("18");

  const result = useMemo(
    () =>
      computeSplit({ people, mode, subtotal, items, taxType, tax, tipPercent }),
    [people, mode, subtotal, items, taxType, tax, tipPercent]
  );

  // People
  const addPerson = () =>
    setPeople((ps) => [...ps, { id: newId(), name: `Person ${ps.length + 1}` }]);
  const renamePerson = (id, name) =>
    setPeople((ps) => ps.map((p) => (p.id === id ? { ...p, name } : p)));
  const removePerson = (id) => {
    setPeople((ps) => ps.filter((p) => p.id !== id));
    setItems((its) =>
      its.map((it) => ({ ...it, sharedBy: it.sharedBy.filter((s) => s !== id) }))
    );
  };

  // Items
  const addItem = () =>
    setItems((its) => [
      ...its,
      { id: newId(), name: "", price: "", sharedBy: [] },
    ]);
  const updateItem = (id, patch) =>
    setItems((its) => its.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeItem = (id) => setItems((its) => its.filter((it) => it.id !== id));
  const toggleSharer = (itemId, personId) =>
    setItems((its) =>
      its.map((it) => {
        if (it.id !== itemId) return it;
        const has = it.sharedBy.includes(personId);
        return {
          ...it,
          sharedBy: has
            ? it.sharedBy.filter((s) => s !== personId)
            : [...it.sharedBy, personId],
        };
      })
    );

  const reset = () => {
    setPeople([
      { id: newId(), name: "Person 1" },
      { id: newId(), name: "Person 2" },
    ]);
    setMode("even");
    setSubtotal("");
    setItems([]);
    setTaxType("percent");
    setTax("");
    setTipPercent("18");
  };

  const isPreset = TIP_PRESETS.includes(tipPercent);

  return (
    <main className="container">
      <header className="header">
        <h1>Bill Splitter</h1>
        <div className="header-actions">
          <ThemeToggle />
          <button className="link" onClick={reset}>
            Start over
          </button>
        </div>
      </header>

      <div className="grid">
        <div className="column">
          {/* People */}
          <section className="card">
            <h2>Who&apos;s paying?</h2>
            <ul className="people">
              {people.map((p) => (
                <li key={p.id}>
                  <input
                    aria-label="Person name"
                    value={p.name}
                    onChange={(e) => renamePerson(p.id, e.target.value)}
                  />
                  <button
                    className="icon"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => removePerson(p.id)}
                    disabled={people.length <= 1}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <button className="secondary" onClick={addPerson}>
              + Add person
            </button>
          </section>

          {/* Bill */}
          <section className="card">
            <h2>The bill</h2>
            <div className="toggle" role="tablist">
              <button
                role="tab"
                aria-selected={mode === "even"}
                className={mode === "even" ? "active" : ""}
                onClick={() => setMode("even")}
              >
                Split evenly
              </button>
              <button
                role="tab"
                aria-selected={mode === "items"}
                className={mode === "items" ? "active" : ""}
                onClick={() => {
                  setMode("items");
                  if (items.length === 0) addItem();
                }}
              >
                Split by item
              </button>
            </div>

            {mode === "even" ? (
              <label className="field">
                <span>Subtotal (before tax &amp; tip)</span>
                <MoneyInput value={subtotal} onChange={setSubtotal} />
              </label>
            ) : (
              <div className="items">
                {items.map((it) => (
                  <div className="item" key={it.id}>
                    <div className="item-row">
                      <input
                        placeholder="Item name"
                        aria-label="Item name"
                        value={it.name}
                        onChange={(e) =>
                          updateItem(it.id, { name: e.target.value })
                        }
                      />
                      <MoneyInput
                        value={it.price}
                        onChange={(v) => updateItem(it.id, { price: v })}
                      />
                      <button
                        className="icon"
                        aria-label="Remove item"
                        onClick={() => removeItem(it.id)}
                      >
                        ×
                      </button>
                    </div>
                    <div className="chips">
                      {people.map((p) => (
                        <button
                          key={p.id}
                          className={
                            it.sharedBy.includes(p.id) ? "chip on" : "chip"
                          }
                          aria-pressed={it.sharedBy.includes(p.id)}
                          onClick={() => toggleSharer(it.id, p.id)}
                        >
                          {p.name || "Unnamed"}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <button className="secondary" onClick={addItem}>
                  + Add item
                </button>
              </div>
            )}
          </section>

          {/* Tax & tip */}
          <section className="card">
            <h2>Tax &amp; tip</h2>
            <div className="field">
              <span>Tax</span>
              <div className="inline">
                {taxType === "percent" ? (
                  <PercentInput value={tax} onChange={setTax} />
                ) : (
                  <MoneyInput value={tax} onChange={setTax} />
                )}
                <select
                  aria-label="Tax type"
                  value={taxType}
                  onChange={(e) => {
                    setTaxType(e.target.value);
                    setTax("");
                  }}
                >
                  <option value="percent">%</option>
                  <option value="amount">$</option>
                </select>
              </div>
            </div>

            <div className="field">
              <span>Tip</span>
              <div className="chips">
                {TIP_PRESETS.map((t) => (
                  <button
                    key={t}
                    className={tipPercent === t ? "chip on" : "chip"}
                    aria-pressed={tipPercent === t}
                    onClick={() => setTipPercent(t)}
                  >
                    {t === "0" ? "No tip" : `${t}%`}
                  </button>
                ))}
                <PercentInput
                  value={isPreset ? "" : tipPercent}
                  onChange={(v) => setTipPercent(v)}
                  placeholder="Custom"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Results */}
        <aside className="card summary">
          <h2>Summary</h2>
          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatMoney(result.subtotalCents)}</dd>
            </div>
            <div>
              <dt>Tax</dt>
              <dd>{formatMoney(result.taxCents)}</dd>
            </div>
            <div>
              <dt>Tip</dt>
              <dd>{formatMoney(result.tipCents)}</dd>
            </div>
            <div className="grand">
              <dt>Total</dt>
              <dd>{formatMoney(result.totalCents)}</dd>
            </div>
          </dl>

          {mode === "items" && result.unassignedCents > 0 && (
            <p className="note">
              {formatMoney(result.unassignedCents)} of items have no one
              selected, so they&apos;re split between everyone.
            </p>
          )}

          <h3>Each person pays</h3>
          <ul className="shares">
            {result.shares.map((s) => (
              <li key={s.id}>
                <div className="share-head">
                  <span className="name">{s.name || "Unnamed"}</span>
                  <span className="amount">{formatMoney(s.total)}</span>
                </div>
                {result.totalCents > 0 && (
                  <div className="share-detail">
                    {formatMoney(s.subtotal)} + {formatMoney(s.tax)} tax +{" "}
                    {formatMoney(s.tip)} tip
                  </div>
                )}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}

function MoneyInput({ value, onChange }) {
  return (
    <div className="affix">
      <span>$</span>
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        placeholder="0.00"
        aria-label="Amount in dollars"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function PercentInput({ value, onChange, placeholder = "0" }) {
  return (
    <div className="affix suffix">
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.1"
        placeholder={placeholder}
        aria-label="Percent"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <span>%</span>
    </div>
  );
}
