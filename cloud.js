// ---------- login + API ----------
// Login uses Firebase Auth. All data goes through the Python API on Cloud Run (main.py).

var firebaseConfig = {
  apiKey: 'AIzaSyDGjIzRauIc_yFS5bI5KT7dcKJmrNApW-o',
  authDomain: 'spendly-d801e.firebaseapp.com',
  projectId: 'spendly-d801e',
  appId: '1:580022931060:web:c445146821456f85e50b21'
};

var RUN_URL = 'https://spendly-580022931060.asia-northeast3.run.app';
var API = /\.run\.app$/.test(location.hostname) || location.port === '8080' ? '' : RUN_URL;

var Cloud = {
  ready: false,
  user: null,

  start: function (onUser) {
    if (typeof firebase === 'undefined') return false;
    firebase.initializeApp(firebaseConfig);
    this.auth = firebase.auth();
    this.ready = true;
    var self = this;
    this.auth.onAuthStateChanged(function (user) {
      self.user = user;
      onUser(user);
    });
    return true;
  },

  signUp: function (email, pw) { return this.auth.createUserWithEmailAndPassword(email, pw); },
  logIn: function (email, pw) { return this.auth.signInWithEmailAndPassword(email, pw); },
  logOut: function () { return this.ready ? this.auth.signOut() : Promise.resolve(); },

  // every API call sends the Firebase login token
  call: function (method, path, payload, raw) {
    if (!this.user) return Promise.reject(new Error('Please log in.'));
    return this.user.getIdToken().then(function (token) {
      var opts = { method: method, headers: { Authorization: 'Bearer ' + token } };
      if (payload) {
        opts.headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(payload);
      }
      return fetch(API + path, opts);
    }).then(function (res) {
      if (res.ok) return raw ? res.blob() : res.json();
      return res.json().catch(function () { return {}; }).then(function (j) {
        throw new Error(j.error || 'Server error (' + res.status + ').');
      });
    });
  },

  load: function () { return this.call('GET', '/api/data'); },
  save: function (data, since) { return this.call('PUT', '/api/data', { data: data, since: since || 0 }); },
  parse: function (text) { return this.call('POST', '/api/parse', { text: text }); },
  csv: function (month) { return this.call('GET', '/api/export?month=' + month, null, true); },

  removeAccount: function () {
    var user = this.user;
    return this.call('DELETE', '/api/data').then(function () { return user.delete(); });
  },

  shortcutUrl: function () { return (API || location.origin) + '/api/shortcut'; },

  errorText: function (err) {
    var code = (err && err.code) || '';
    if (code.indexOf('email-already-in-use') >= 0) return 'This email already has an account. Log in instead.';
    if (code.indexOf('invalid-email') >= 0) return 'Check the email address.';
    if (code.indexOf('weak-password') >= 0) return 'Use at least 8 characters.';
    if (code.indexOf('invalid-credential') >= 0 || code.indexOf('wrong-password') >= 0 || code.indexOf('user-not-found') >= 0) return 'Email or password is wrong.';
    if (code.indexOf('too-many-requests') >= 0) return 'Too many tries. Wait a minute and try again.';
    if (code.indexOf('network') >= 0) return 'No internet connection.';
    if (code.indexOf('operation-not-allowed') >= 0) return 'Email login is not turned on in Firebase yet.';
    return (err && err.message) || 'Something went wrong. Try again.';
  }
};
