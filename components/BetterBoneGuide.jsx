'use client';

import { useState } from 'react';

// BetterBone "Find the right BetterBone" guide (Dec 2026, per KT).
// Only rendered once BetterBone GO products exist (see BrandDeepDive.jsx).
// Question 1 picks the hardness, question 2 picks the series (Wishbone or
// GO), then a result bar names the match and its button scrolls to and
// briefly highlights that card. The "% softer than nylon" lines live here
// (one place) instead of repeating on every card.
//
// Deliberately a separate component from HardnessSelector, which the Wild
// Balance page also uses and which must keep behaving exactly as before.
export default function BetterBoneGuide({ heading, sub, playtimeWishbone, playtimeGo, levels }) {
  const [hardness, setHardness] = useState(null); // index into levels
  const [series, setSeries] = useState(null);     // 'wishbone' | 'go'

  const lvl = hardness !== null ? levels[hardness] : null;
  let result = null;
  if (lvl && series) {
    // If the chosen series has no active product at that hardness, fall back
    // to the other series rather than pointing at an "Unavailable" card.
    let s = series;
    let note = null;
    const ok = (x) => (x === 'go' ? lvl.goAvailable : lvl.wishboneAvailable);
    if (!ok(s)) {
      const other = s === 'go' ? 'wishbone' : 'go';
      if (ok(other)) { s = other; note = `Not available in ${series === 'go' ? 'GO' : 'Wishbone'} at the moment, so here is the ${other === 'go' ? 'GO' : 'Wishbone'} pick.`; }
      else s = null;
    }
    if (s) {
      result = {
        title: s === 'go' ? `BetterBone GO · ${lvl.goName}` : `Wishbone · ${lvl.wishboneName}`,
        targetId: s === 'go' ? lvl.goId : lvl.wishboneId,
        button: s === 'go' ? `See GO ${lvl.goName}` : `See Wishbone ${lvl.wishboneName}`,
        note,
      };
    }
  }

  function jump(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('durability-card-highlight');
    window.setTimeout(() => el.classList.remove('durability-card-highlight'), 1800);
  }

  return (
    <div className="bb-guide">
      <h2>{heading}</h2>
      <p className="bb-guide-sub">{sub}</p>

      <div className="bb-guide-q"><span>1.</span> How does your dog chew?</div>
      <div className="bb-guide-options bb-guide-options-3">
        {levels.map((l, i) => (
          <button
            key={l.goName}
            type="button"
            aria-pressed={hardness === i}
            className={`bb-guide-btn${hardness === i ? ' active' : ''}`}
            onClick={() => setHardness(i)}
          >
            <span className="bb-guide-btn-row"><i style={{ background: l.dot }} />{l.caption}</span>
            {l.claim && <span className="bb-guide-claim">{l.claim}</span>}
          </button>
        ))}
      </div>

      <div className="bb-guide-q"><span>2.</span> What does playtime look like?</div>
      <div className="bb-guide-options bb-guide-options-2">
        <button type="button" aria-pressed={series === 'wishbone'} className={`bb-guide-btn${series === 'wishbone' ? ' active' : ''}`} onClick={() => setSeries('wishbone')}>
          <span className="bb-guide-btn-row">{playtimeWishbone}</span>
        </button>
        <button type="button" aria-pressed={series === 'go'} className={`bb-guide-btn${series === 'go' ? ' active' : ''}`} onClick={() => setSeries('go')}>
          <span className="bb-guide-btn-row">{playtimeGo}</span>
        </button>
      </div>

      {result && (
        <div className="bb-guide-result" role="status">
          <div>
            <div className="bb-guide-result-k">We'd suggest</div>
            <div className="bb-guide-result-t">{result.title}</div>
            {lvl.claim && <div className="bb-guide-result-c">{lvl.claim}</div>}
            {result.note && <div className="bb-guide-result-c">{result.note}</div>}
          </div>
          <button type="button" className="btn btn-orange" onClick={() => jump(result.targetId)}><span>{result.button}</span></button>
        </div>
      )}
    </div>
  );
}
