import React from 'react';

export default function BrewStory() {
  return (
    <section id="ritual" aria-label="How doodh patti is made">
    <div className="film" aria-hidden="true">
      <img src="/visuals/brew-empty.webp" alt="" fetchPriority="high" />
      <img src="/visuals/brew-2.webp" alt="" />
      <img src="/visuals/brew-3.webp" alt="" />
      <img src="/visuals/brew-4.webp" alt="" />
    </div>
    <div className="chapters">
      <article className="chapter"><p className="eyebrow">THE DOODH PATTI RITUAL</p><h1>It starts<br />with <em>milk.</em></h1><p>Fresh milk hits a warm pot over a low flame.</p><a href="#leaves">Follow the brew</a></article>
      <article className="chapter" id="leaves"><p className="eyebrow">BLACK TEA & CARDAMOM</p><h2>In go<br />the leaves.</h2><p>Loose black tea gives the milk its body. Cracked cardamom adds a warm, floral note.</p></article>
      <article className="chapter"><p className="eyebrow">OVER THE FLAME</p><h2>Let it<br /><em>simmer.</em></h2><p>The milk rises and settles as the tea deepens to caramel brown.</p></article>
      <article className="chapter"><p className="eyebrow">OFF THE HEAT</p><h2>Through<br />the strainer.</h2><p>A fine mesh catches the spent leaves as the hot chai falls into the glass.</p></article>
      <article className="chapter"><p className="eyebrow">FRESH FROM THE STOVE</p><h2>Serve it<br /><em>hot.</em></h2><p>Steam curls above the glass.</p></article>
      <article className="chapter"><h2>Chai is<br /><em>ready.</em></h2><a href="#collection">Explore the teas</a></article>
    </div>
  </section>
  );
}
