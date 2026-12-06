// ---------- template renderer ----------
// Turns the <template id="ui"> markup into Preact nodes.
// {{name}} reads a value, <sc-if value="{{x}}"> shows a block, <sc-for list="{{xs}}" as="x"> repeats it.

(function () {
  var h = preact.h;
  var TEXT_INPUTS = { text: 1, email: 1, password: 1, search: 1, tel: 1, number: 1, date: 1, url: 1 };

  function lookup(scope, path) {
    var parts = path.trim().split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function fill(str, scope) {
    var whole = str.match(/^\{\{([^}]+)\}\}$/);
    if (whole) {
      var key = whole[1].trim();
      if (key === 'true') return true;
      if (key === 'false') return false;
      return lookup(scope, key);
    }
    return str.replace(/\{\{([^}]+)\}\}/g, function (m, key) {
      var v = lookup(scope, key);
      return v == null ? '' : v;
    });
  }

  function child(scope, name, value) {
    var s = Object.create(scope);
    s[name] = value;
    return s;
  }

  function props(el, scope) {
    var out = {};
    var tag = el.tagName.toLowerCase();
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      var name = a.name;
      if (name.indexOf('hint-') === 0) continue;
      var val = fill(a.value, scope);
      if (name === 'onchange' && (tag === 'textarea' || (tag === 'input' && TEXT_INPUTS[fill(el.getAttribute('type') || 'text', scope)]))) name = 'oninput';
      if (name === 'class') name = 'className';
      if (name === 'for') name = 'htmlFor';
      if (name.indexOf('on') === 0 && typeof val !== 'function') continue;
      if ((name === 'disabled' || name === 'selected' || name === 'checked') && typeof val === 'string') val = val === 'true';
      out[name] = val;
    }
    return out;
  }

  function build(nodes, scope) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) {
        var t = n.nodeValue.indexOf('{{') >= 0 ? fill(n.nodeValue, scope) : n.nodeValue;
        out.push(t == null ? '' : String(t));
        continue;
      }
      if (n.nodeType !== 1) continue;
      var tag = n.tagName.toLowerCase();

      if (tag === 'sc-if') {
        if (fill(n.getAttribute('value'), scope)) out.push.apply(out, build(n.childNodes, scope));
        continue;
      }
      if (tag === 'sc-for') {
        var list = fill(n.getAttribute('list'), scope) || [];
        var as = n.getAttribute('as');
        for (var j = 0; j < list.length; j++) out.push.apply(out, build(n.childNodes, child(scope, as, list[j])));
        continue;
      }

      var p = props(n, scope);
      // select options come from a list: <select options="{{list}}"> with items {code, label, on}
      if (tag === 'select' && p.options) {
        var opts = p.options;
        delete p.options;
        out.push(h('select', p, opts.map(function (o) { return h('option', { value: o.code, selected: !!o.on }, o.label); })));
        continue;
      }
      out.push(h(tag, p, build(n.content ? n.content.childNodes : n.childNodes, scope)));
    }
    return out;
  }

  // ---------- base screen ----------
  // Every setState updates this.state right away, then asks Preact to redraw.
  function Screen(props) {
    preact.Component.call(this, props);
  }
  Screen.prototype = Object.create(preact.Component.prototype);
  Screen.prototype.constructor = Screen;

  Screen.prototype.setState = function (patch) {
    if (typeof patch === 'function') patch = patch(this.state);
    var next = Object.assign({}, this.state, patch);
    this.state = next;
    if (this.onSave) this.onSave();
    preact.Component.prototype.setState.call(this, next);
  };

  Screen.prototype.render = function () {
    if (!Screen.ui) Screen.ui = document.getElementById('ui').content.childNodes;
    var nodes = build(Screen.ui, this.renderVals());
    return nodes.length === 1 ? nodes[0] : h(preact.Fragment, null, nodes);
  };

  window.Screen = Screen;
})();
