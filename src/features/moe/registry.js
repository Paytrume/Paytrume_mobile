'use strict';
/* Live element registry. A screen registers what is REALLY on screen:
     registerMoeElement('add-to-cart', { onTap, highlight })
     registerMoeRows([{ id, label, onTap, highlight }, ...])  // visible order
     registerMoeScreen({ scroll, close })
   Each returns an unregister function. Nothing is invented: an element with
   no live registration cannot be tapped or highlighted by voice. Staged
   2026-12-15: Shop and Services register real controls/rows/scroll while
   focused (MoeTarget.tsx); every other screen still does not. */
const elements = new Map(); let rows = []; let screen = {};
function registerMoeElement(id, handlers){ elements.set(id, handlers||{});
  return () => { if (elements.get(id)===handlers) elements.delete(id); }; }
function registerMoeRows(list){ rows = Array.isArray(list)?list:[]; return () => { rows=[]; }; }
function registerMoeScreen(handlers){ screen = handlers||{}; return () => { screen={}; }; }
module.exports = { registerMoeElement, registerMoeRows, registerMoeScreen,
  getElement:(id)=>elements.get(id), getRows:()=>rows, getScreen:()=>screen,
  _clear:()=>{ elements.clear(); rows=[]; screen={}; } };
