import React from 'react';

export default function BlendBuilder() {
  return (
    <main id="builder">
    <section className="stage" aria-label="Tea preparation preview">
      <div id="scene"></div>
      <div className="stage-footer"><div><strong id="scene-name">Doodh Patti</strong><p id="phase" aria-live="polite">Ready to brew</p></div><button id="brew" className="ghost">Play brew</button></div>
      <progress id="progress" max="1" value={0} aria-label="Brewing progress"></progress>
      <div id="brew-details"></div>
    </section>
    <section className="config"><p className="eyebrow">CHAI MADE TO ORDER</p><h2>Build your blend</h2><p>Choose a tea, make it yours, and see how it brews.</p>
      <form id="blend">
        <fieldset><legend>Tea base</legend><div id="bases"></div></fieldset>
        <fieldset><legend>Extra spices <small>PKR 75 each</small></legend><div id="spices"></div></fieldset>
        <fieldset><legend><label htmlFor="sweet">Sweetness</label></legend><select id="sweet"></select></fieldset>
        <fieldset><legend><label htmlFor="cadence">Delivery preference</label></legend><select id="cadence"></select><small>Pay on delivery. Recurring preferences are saved with your order.</small></fieldset>
        <div className="buy"><strong id="price"></strong><button className="primary">Add blend to bag</button></div>
        <p id="availability" role="status"></p>
      </form>
    </section>
  </main>
  );
}
