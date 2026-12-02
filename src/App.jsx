import React, { useEffect } from 'react';
import Header from './components/Header.jsx';
import ChaiCursor from './components/ChaiCursor.jsx';
import BrewStory from './components/BrewStory.jsx';
import TeaCollection from './components/TeaCollection.jsx';
import BlendBuilder from './components/BlendBuilder.jsx';
import Footer from './components/Footer.jsx';
import ShopDialog from './components/ShopDialog.jsx';
import { startShop } from './shop.js';

export default function App() {
  useEffect(() => { startShop(); }, []);
  return (
    <>
      <ChaiCursor />
      <Header />
      <BrewStory />
      <TeaCollection />
      <BlendBuilder />
      <Footer />
      <ShopDialog />
    </>
  );
}
