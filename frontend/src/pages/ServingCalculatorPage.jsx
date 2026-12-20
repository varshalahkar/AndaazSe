import { useState } from 'react';
import { Calculator, Users, Scale } from 'lucide-react';

const PER_PERSON_RAW = {
  rice: { amount: 75, unit: 'g' },
  dal: { amount: 45, unit: 'g' },
  flour: { amount: 80, unit: 'g' },
  paneer: { amount: 100, unit: 'g' },
  curry: { amount: 220, unit: 'ml' },
  pasta: { amount: 85, unit: 'g' },
};

export default function ServingCalculatorPage({ t }) {
  const [mode, setMode] = useState('divide');
  const [food, setFood] = useState('rice');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('kg');
  const [people, setPeople] = useState(5);
  const [result, setResult] = useState(null);

  const calculate = (e) => {
    e?.preventDefault();
    const ppl = Math.max(1, Number(people) || 1);

    if (mode === 'divide') {
      const qty = Math.max(0, Number(quantity) || 0);
      const base = unit === 'kg' || unit === 'litres' ? qty * 1000 : qty;
      const baseUnit = unit === 'kg' || unit === 'g' ? 'g' : 'ml';
      const perPerson = base / ppl;
      const formatted =
        perPerson >= 1000
          ? `${(perPerson / 1000).toFixed(2)} ${baseUnit === 'g' ? 'kg' : 'litres'}`
          : `${Math.round(perPerson)} ${baseUnit}`;
      setResult({ label: t.calculator.perPerson, value: formatted });
    } else {
      const spec = PER_PERSON_RAW[food] || PER_PERSON_RAW.rice;
      const total = spec.amount * ppl;
      const formatted =
        total >= 1000
          ? `${(total / 1000).toFixed(2)} ${spec.unit === 'g' ? 'kg' : 'litres'}`
          : `${total} ${spec.unit}`;
      setResult({ label: t.calculator.totalNeeded, value: formatted });
    }
  };

  return (
    <div>
      <header className="hero-header">
        <div className="hero-badge">
          <Calculator size={14} />
          <span>{t.calculator.badge}</span>
        </div>
        <h1>{t.calculator.title}</h1>
        <p>{t.calculator.subtitle}</p>
      </header>

      <div style={{ display: 'flex', gap: 12, marginBottom: 22, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={mode === 'divide' ? 'btn-primary' : 'btn-outline'}
          onClick={() => {
            setMode('divide');
            setResult(null);
          }}
        >
          <Scale size={16} /> {t.calculator.divideMode}
        </button>
        <button
          type="button"
          className={mode === 'required' ? 'btn-primary' : 'btn-outline'}
          onClick={() => {
            setMode('required');
            setResult(null);
          }}
        >
          <Users size={16} /> {t.calculator.requiredMode}
        </button>
      </div>

      <form onSubmit={calculate} className="panel-card" style={{ maxWidth: 680 }}>
        <div className="input-grid" style={{ marginBottom: 18 }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>{t.calculator.foodItem}</label>
            <select
              className="text-area-input"
              style={{ minHeight: 'auto', padding: '10px 12px' }}
              value={food}
              onChange={(e) => setFood(e.target.value)}
            >
              {Object.entries(t.calculator.foods).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>{t.calculator.people}</label>
            <input
              type="number"
              min="1"
              className="text-area-input"
              style={{ minHeight: 'auto', padding: '10px 12px' }}
              value={people}
              onChange={(e) => setPeople(e.target.value)}
            />
          </div>

          {mode === 'divide' && (
            <>
              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>{t.calculator.quantity}</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="text-area-input"
                  style={{ minHeight: 'auto', padding: '10px 12px' }}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>{t.calculator.unit}</label>
                <select
                  className="text-area-input"
                  style={{ minHeight: 'auto', padding: '10px 12px' }}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  <option value="g">g</option>
                  <option value="kg">kg</option>
                  <option value="ml">ml</option>
                  <option value="litres">litres</option>
                </select>
              </div>
            </>
          )}
        </div>

        <button type="submit" className="btn-primary">
          <Calculator size={17} /> {t.calculator.calculate}
        </button>

        {result && (
          <div
            style={{
              marginTop: 22,
              padding: 20,
              borderRadius: 16,
              background: 'var(--mustard-soft)',
              border: '1px solid rgba(212, 160, 36, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {result.label} ({t.calculator.foods[food]})
              </div>
              <div style={{ fontSize: '1.9rem', fontWeight: 700, color: 'var(--terracotta-dark)' }}>
                {result.value}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{t.calculator.adjustServings}:</span>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  const next = Math.max(1, Number(people) - 1);
                  setPeople(next);
                }}
              >
                -
              </button>
              <span style={{ fontWeight: 700 }}>{people}</span>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setPeople(Number(people) + 1)}
              >
                +
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
