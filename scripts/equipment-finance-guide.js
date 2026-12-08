// Calculators and checklist for /blog/equipment-finance-guide-for-mca-brokers.
// Formulas, slider ranges, steps and defaults follow the source field guide.
(function () {
  const root = document.querySelector('.efg');
  if (!root) return;
  const $ = (id) => document.getElementById(id);
  const usd = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  const state = {};

  function controls(target, defs) {
    for (const [id, label, min, max, step, value, format] of defs) {
      state[id] = value;
      const wrap = document.createElement('div');
      wrap.className = 'efg-control';
      const lab = document.createElement('label');
      lab.htmlFor = id;
      const text = document.createElement('span');
      text.textContent = label;
      const out = document.createElement('output');
      out.htmlFor = id;
      out.setAttribute('aria-hidden', 'true');
      out.textContent = format(value);
      lab.append(text, out);
      const input = document.createElement('input');
      Object.assign(input, { type: 'range', id, min, max, step, value });
      input.setAttribute('aria-valuetext', format(value));
      input.addEventListener('input', () => {
        state[id] = Number(input.value);
        out.textContent = format(state[id]);
        input.setAttribute('aria-valuetext', format(state[id]));
        update();
      });
      wrap.append(lab, input);
      $(target).append(wrap);
    }
  }

  const pct = (n) => n + '%';
  const months = (n) => n + ' months';
  const factor = (n) => n.toFixed(2);
  const ratio = (n) => n.toFixed(2) + 'x';

  controls('priceControls', [
    ['price', 'Equipment purchase price', 5000, 500000, 1000, 50000, usd],
    ['down', 'Merchant contribution', 0, 40, 1, 0, pct],
  ]);
  controls('loanControls', [
    ['rate', 'Annual interest rate', 6, 35, 0.5, 12, pct],
    ['term', 'Loan term', 12, 84, 12, 60, months],
  ]);
  controls('mcaControls', [
    ['factor', 'Factor rate', 1.1, 1.6, 0.01, 1.35, factor],
    ['duration', 'Estimated duration', 3, 18, 1, 9, months],
  ]);
  controls('ltvControls', [
    ['asking', 'Purchase price', 5000, 250000, 1000, 100000, usd],
    ['valuation', 'Verified equipment value', 5000, 250000, 1000, 85000, usd],
    ['ltv', 'Maximum LTV', 40, 100, 5, 85, pct],
  ]);
  controls('dscrControls', [
    ['cashflow', 'Annual cash flow available for debt service', 10000, 1000000, 10000, 200000, usd],
    ['existing', 'Existing annual debt payments', 0, 500000, 5000, 100000, usd],
    ['proposed', 'Proposed annual debt payments', 0, 250000, 5000, 30000, usd],
    ['target', 'Target DSCR', 1, 2, 0.05, 1.25, ratio],
  ]);
  controls('slbControls', [
    ['asset', 'Verified equipment value', 10000, 500000, 1000, 100000, usd],
    ['payoff', 'Existing loan payoff', 0, 250000, 1000, 20000, usd],
    ['advance', 'Illustrative advance rate', 40, 90, 5, 75, pct],
    ['fees', 'Estimated fees', 0, 10000, 500, 1000, usd],
  ]);

  const pay = (p, r, t) => p * (r / 1200) / (1 - Math.pow(1 + r / 1200, -t));
  function put(id, v) { $(id).textContent = v; }
  function width(id, v) { $(id).style.width = v + '%'; }

  function update() {
    const s = state;
    const f = s.price * (1 - s.down / 100);
    const p = pay(f, s.rate, s.term);
    const m = f * s.factor / s.duration;
    put('financed', usd(f) + ' (down payment ' + usd(s.price - f) + ')');
    put('loanPayment', usd(p));
    put('loanCost', usd(p * s.term - f));
    put('loanTotal', usd(p * s.term));
    put('mcaPayment', usd(m));
    put('mcaCost', usd(f * (s.factor - 1)));
    put('mcaTotal', usd(f * s.factor));
    width('loanBar', 100 * p / Math.max(p, m));
    width('mcaBar', 100 * m / Math.max(p, m));
    put('loanBarLabel', usd(p));
    put('mcaBarLabel', usd(m));
    put('paymentGap', usd(Math.abs(p - m)));
    put('gapLabel', p <= m ? 'Lower monthly commitment with equipment finance' : 'Lower average monthly commitment with MCA');

    const a = Math.min(s.asking, s.valuation * s.ltv / 100);
    put('ltvAdvance', usd(a));
    put('ltvEquity', usd(s.asking - a));
    width('ltvBar', 100 * a / s.asking);
    width('equityBar', 100 * (1 - a / s.asking));

    const debt = s.existing + s.proposed;
    const d = debt ? s.cashflow / debt : Infinity;
    const cap = Math.max(0, s.cashflow / s.target - s.existing);
    put('dscrValue', debt ? ratio(d) : 'N/A');
    put('dscrStatus', !debt ? 'No debt payments entered' : d >= s.target ? 'Meets illustrative target' : 'Below illustrative target');
    put('dscrCapacity', usd(cap / 12));
    put('dscrRemaining', usd(Math.max(0, cap - s.proposed) / 12));

    const gross = s.asset * s.advance / 100;
    const net = gross - s.payoff - s.fees;
    put('slbGross', usd(gross));
    put('slbDeductions', usd(s.payoff + s.fees));
    put('slbNet', usd(Math.max(0, net)));
    put('slbShortfall', net < 0 ? 'Additional cash required: ' + usd(-net) : '');

    const c = pay(110000, 12, 60);
    put('combinedLoan', usd(c));
    put('combinedTotal', usd(c + 6000));
    width('combinedBar', 100 * (c + 6000) / 22500);
  }

  // Checklist: the questions are in the page markup so they read without the script.
  const boxes = () => document.querySelectorAll('#questions input[type="checkbox"]');
  function check() {
    const n = document.querySelectorAll('#questions input:checked').length;
    put('count', n + ' / 19');
    $('progress').value = n;
  }
  boxes().forEach((i) => i.addEventListener('change', check));
  $('reset').onclick = () => {
    boxes().forEach((x) => { x.checked = false; });
    check();
    put('copyStatus', 'Checklist reset.');
  };
  $('copy').onclick = async () => {
    const text = [...$('questions').children]
      .map((g) => g.querySelector('h3').textContent.trim() + '\n' + [...g.querySelectorAll('label')]
        .map((l) => (l.querySelector('input').checked ? '[x] ' : '[ ] ') + l.textContent.trim())
        .join('\n'))
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      put('copyStatus', 'Checklist copied.');
    } catch (e) {
      const t = document.createElement('textarea');
      t.value = text;
      document.body.append(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      put('copyStatus', ok ? 'Checklist copied.' : 'Clipboard unavailable.');
    }
  };

  update();
  check();
  root.classList.add('efg--ready');
})();
