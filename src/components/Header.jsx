import React from 'react';

export default function Header() {
  return (
    <header><a className="brand" href="#">Chai <i>&</i> Co.</a><nav><a href="#ritual">The brew</a><a href="#collection">Shop chai</a><button id="account">Account</button><button id="bag">Bag <span id="count">0</span></button></nav></header>
  );
}
