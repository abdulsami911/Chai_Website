import React from 'react';

export default function ShopDialog() {
  return (
    <dialog id="drawer"><div className="dialog-head"><h2 id="dialog-title"></h2><button id="close" aria-label="Close">✕</button></div><div id="panel"></div><p id="message" role="status"></p></dialog>
  );
}
