// ---------- firebase ----------
// Login with Firebase Auth, data saved in Firestore (users/{uid}). Free Spark plan.

var firebaseConfig = {
  apiKey: 'AIzaSyDGjIzRauIc_yFS5bI5KT7dcKJmrNApW-o',
  authDomain: 'spendly-d801e.firebaseapp.com',
  projectId: 'spendly-d801e',
  storageBucket: 'spendly-d801e.firebasestorage.app',
  messagingSenderId: '580022931060',
  appId: '1:580022931060:web:c445146821456f85e50b21'
};

var Cloud = {
  ready: false,
  user: null,
  stop: null,

  start: function (onUser) {
    if (typeof firebase === 'undefined') return false;
    firebase.initializeApp(firebaseConfig);
    this.auth = firebase.auth();
    this.db = firebase.firestore();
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
  logOut: function () { this.unwatch(); return this.ready ? this.auth.signOut() : Promise.resolve(); },

  doc: function () { return this.db.collection('users').doc(this.user.uid); },

  save: function (data) {
    if (!this.user) return Promise.resolve();
    return this.doc().set(data);
  },

  watch: function (onData) {
    this.unwatch();
    this.stop = this.doc().onSnapshot(function (snap) {
      if (snap.metadata.hasPendingWrites) return;
      onData(snap.exists ? snap.data() : null);
    }, function () {});
  },

  unwatch: function () {
    if (this.stop) this.stop();
    if (this.stopInbox) this.stopInbox();
    this.stop = null;
    this.stopInbox = null;
  },

  // expenses sent by an iPhone Shortcut land in users/{uid}/inbox
  watchInbox: function (onItem) {
    if (this.stopInbox) this.stopInbox();
    this.stopInbox = this.doc().collection('inbox').onSnapshot(function (snap) {
      snap.docChanges().forEach(function (ch) {
        if (ch.type === 'added') onItem(ch.doc.id, ch.doc.data(), ch.doc.ref);
      });
    }, function () {});
  },

  inboxUrl: function () {
    return 'https://firestore.googleapis.com/v1/projects/' + firebaseConfig.projectId + '/databases/(default)/documents/users/' + this.user.uid + '/inbox?key=' + firebaseConfig.apiKey;
  },

  removeAccount: function () {
    var user = this.user, ref = this.doc();
    this.unwatch();
    return ref.delete().then(function () { return user.delete(); });
  },

  errorText: function (err) {
    var code = (err && err.code) || '';
    if (code.indexOf('email-already-in-use') >= 0) return 'This email already has an account. Log in instead.';
    if (code.indexOf('invalid-email') >= 0) return 'Check the email address.';
    if (code.indexOf('weak-password') >= 0) return 'Use at least 8 characters.';
    if (code.indexOf('invalid-credential') >= 0 || code.indexOf('wrong-password') >= 0 || code.indexOf('user-not-found') >= 0) return 'Email or password is wrong.';
    if (code.indexOf('too-many-requests') >= 0) return 'Too many tries. Wait a minute and try again.';
    if (code.indexOf('network') >= 0) return 'No internet connection.';
    if (code.indexOf('operation-not-allowed') >= 0) return 'Email login is not turned on in Firebase yet.';
    return 'Something went wrong. Try again.';
  }
};
