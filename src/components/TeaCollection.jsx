import React from 'react';

export default function TeaCollection() {
  return (
    <section className="collection" id="collection" aria-labelledby="collection-title">
    <p className="eyebrow">THE CHAI COUNTER</p><h2 id="collection-title">Find your cup.</h2>
    <p>Choose a tea to see what goes into it and make it yours.</p>
    <div id="tea-cards" className="tea-cards"></div>
  </section>
  );
}
