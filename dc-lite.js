/*
 * dc-lite.js — tiny standalone runtime for the exported Playtest Club mockup.
 *
 * Each page keeps its markup inside <template id="dc-template"> and its logic in
 * <script type="text/x-dc" data-dc-script> (a `class Component extends DCLogic`).
 * Supported template syntax:
 *   {{ name }} / {{ a.b }}        value from renderVals() (text or attribute)
 *   <sc-for list="{{ xs }}" as="x">  repeat children per item
 *   <sc-if value="{{ flag }}">       render children only when truthy
 *   onClick="{{ fn }}" etc.          event handler from renderVals()
 *
 * You normally don't need to touch this file: edit the markup / inline styles /
 * <style> block in each page.
 */
(function () {
  'use strict';
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  var ONLY = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  var comp = null, root = null, tpl = null, pending = false;

  function DCLogic() { this.props = {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    var next = typeof p === 'function' ? p(this.state || {}) : p;
    this.state = Object.assign({}, this.state || {}, next || {});
    schedule();
  };
  window.DCLogic = DCLogic;

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; render(); });
  }

  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    if (/^(['"]).*\1$/.test(path)) return path.slice(1, -1);
    var v = scope, parts = path.split('.');
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    var m = str.match(ONLY);
    if (m) return lookup(m[1], scope);
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }

  // Build a fresh DOM fragment from the template for the current values.
  function build(node, scope, out) {
    if (node.nodeType === 3) {
      var t = node.data.indexOf('{{') >= 0 ? interp(node.data, scope) : node.data;
      out.appendChild(document.createTextNode(t == null ? '' : String(t)));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-for') {
      var list = interp(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      Array.prototype.forEach.call(list, function (it, i) {
        var s = Object.create(scope); s[as] = it; s.index = i;
        node.childNodes.forEach(function (c) { build(c, s, out); });
      });
      return;
    }
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) node.childNodes.forEach(function (c) { build(c, scope, out); });
      return;
    }
    var el = document.createElementNS(node.namespaceURI, node.localName);
    el._dc = {};
    Array.prototype.forEach.call(node.attributes, function (a) {
      if (a.name.indexOf('hint-') === 0) return;
      var raw = a.value;
      if (/^on/i.test(a.name) && raw.indexOf('{{') >= 0) {
        var fn = interp(raw, scope);
        if (typeof fn === 'function') el._dc[a.name.slice(2).toLowerCase()] = fn;
        return;
      }
      var v = raw.indexOf('{{') >= 0 ? interp(raw, scope) : raw;
      if (v === false || v == null) return;
      el.setAttribute(a.name, String(v));
    });
    var kids = node.content ? node.content.childNodes : node.childNodes;
    kids.forEach(function (c) { build(c, scope, el); });
    out.appendChild(el);
  }

  // Event handlers: one real listener per type, dispatching to the latest fn.
  function syncEvents(el, handlers) {
    el._dcH = handlers || {};
    el._dcL = el._dcL || {};
    Object.keys(el._dcH).forEach(function (type) {
      if (el._dcL[type]) return;
      el._dcL[type] = function (e) { var f = el._dcH[type]; if (f) return f(e); };
      el.addEventListener(type, el._dcL[type]);
    });
  }

  // Minimal in-place DOM patch so inputs, scroll and CSS animations survive re-renders.
  function patch(oldN, newN) {
    if (oldN.nodeType !== newN.nodeType || oldN.nodeName !== newN.nodeName) {
      oldN.parentNode.replaceChild(newN, oldN);
      if (newN.nodeType === 1) wire(newN);
      return;
    }
    if (oldN.nodeType === 3) { if (oldN.data !== newN.data) oldN.data = newN.data; return; }
    if (oldN.nodeType !== 1) return;
    var i;
    for (i = oldN.attributes.length - 1; i >= 0; i--) {
      var n = oldN.attributes[i].name;
      if (!newN.hasAttribute(n) && !(n === 'open' && oldN.localName === 'details')) oldN.removeAttribute(n);
    }
    for (i = 0; i < newN.attributes.length; i++) {
      var a = newN.attributes[i];
      if (oldN.getAttribute(a.name) !== a.value) oldN.setAttribute(a.name, a.value);
    }
    syncEvents(oldN, newN._dc);
    patchChildren(oldN, newN);
  }
  function patchChildren(oldP, newP) {
    var o = Array.prototype.slice.call(oldP.childNodes);
    var n = Array.prototype.slice.call(newP.childNodes);
    for (var i = 0; i < n.length; i++) {
      if (i < o.length) patch(o[i], n[i]);
      else { oldP.appendChild(n[i]); if (n[i].nodeType === 1) wire(n[i]); }
    }
    for (var j = n.length; j < o.length; j++) oldP.removeChild(o[j]);
  }
  function wire(el) {
    syncEvents(el, el._dc);
    Array.prototype.forEach.call(el.children, wire);
  }

  function render() {
    var vals = (comp.renderVals && comp.renderVals()) || {};
    window.DCVals = vals; // לכלי הבדיקות (ptc-test.js)
    var holder = document.createElement('div');
    tpl.content.childNodes.forEach(function (c) { build(c, vals, holder); });
    patchChildren(root, holder);
  }

  function boot() {
    tpl = document.getElementById('dc-template');
    var scr = document.querySelector('script[data-dc-script]');
    root = document.getElementById('dc-root');
    var props = {};
    try {
      var decl = JSON.parse(scr.getAttribute('data-props') || '{}');
      Object.keys(decl).forEach(function (k) { if (k[0] !== '$' && decl[k] && 'default' in decl[k]) props[k] = decl[k].default; });
    } catch (e) {}
    var Cls = new Function('DCLogic', scr.textContent + '\n;return Component;')(DCLogic);
    comp = new Cls();
    window.DCPage = comp; // לכלי הבדיקות ולנתונים שמגיעים אחרי הטעינה (ptc-test.js)
    comp.props = props;
    comp.state = comp.state || {};
    render();
    if (comp.componentDidMount) comp.componentDidMount();
    window.addEventListener('beforeunload', function () { if (comp.componentWillUnmount) comp.componentWillUnmount(); });
  }
  // Wait for the page's web fonts (from its Google Fonts link) before the first
  // render, so splash screens and display headings never flash in a fallback font.
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fams = [];
    document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]').forEach(function (l) {
      (l.getAttribute('href').match(/family=[^&]+/g) || []).forEach(function (f) {
        fams.push(decodeURIComponent(f.slice(7).split(':')[0].replace(/\+/g, ' ')));
      });
    });
    var loads = [];
    fams.forEach(function (f) {
      ['400', '700'].forEach(function (w) { loads.push(document.fonts.load(w + ' 1em "' + f + '"').catch(function () {})); });
    });
    return Promise.race([Promise.all(loads), new Promise(function (r) { setTimeout(r, 2500); })]);
  }
  function start() { fontsReady().then(boot, boot); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
