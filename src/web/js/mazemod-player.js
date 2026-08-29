/**
 * Mazemod's in-page player. Replaces the retired MzMd_Fier.swf.
 *
 * Loads playlists as JSON (see the playlist-feed capability), plays tracks
 * through a plain <audio> element, and exposes the mazemod:* DOM CustomEvent
 * contract documented in specs/web-player/spec.md.
 */
(function () {
  'use strict';

  var PALETTE = ['FC5654', '54FE54', 'FCFE54', '5456FC', 'FC56FC', '54FEFC'];
  var BLINK_INTERVAL_MS = 375;
  var LOAD_COLOR_INTERVAL_MS = 250;
  var PROGRESS_COLOR_INTERVAL_MS = 42;
  var MARQUEE_SPEED_PX_MS = 72 / 1000;

  function shuffle(list) {
    var result = list.slice();
    for (var i = result.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = result[i];
      result[i] = result[j];
      result[j] = tmp;
    }
    return result;
  }

  function MazemodPlayer(root) {
    this.root = root;
    this.styleBaseUrl = root.dataset.styleBaseUrl || '';

    this.audio = root.querySelector('[data-role="audio"]');
    this.titleEl = root.querySelector('[data-role="title"]');
    this.loadBarEl = root.querySelector('[data-role="loadbar"]');
    this.progressBarEl = root.querySelector('[data-role="progressbar"]');
    this.onAirEl = root.querySelector('.mp-onair');

    this.tracks = [];
    this.index = -1;
    this.savedPosition = 0;
    this.blinking = false;

    this._lastTick = null;
    this._blinkAccum = 0;
    this._blinkOn = true;
    this._loadColorAccum = 0;
    this._loadColorIndex = 0;
    this._progressColorAccum = 0;
    this._progressColorIndex = 0;
    this._marqueeX = 0;
    this._marqueeForward = true;

    this._wireControls();
    this._wireStyles();
    this._wireAudio();
    this._wireExternalEvents();

    requestAnimationFrame(this._tick.bind(this));
  }

  MazemodPlayer.prototype._wireControls = function () {
    var self = this;
    this.root.querySelectorAll('.mp-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self[btn.dataset.action]();
      });
    });
  };

  MazemodPlayer.prototype._wireStyles = function () {
    var self = this;
    this.root.querySelectorAll('.mp-style').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.loadStyle(btn.dataset.style);
      });
    });
  };

  MazemodPlayer.prototype._wireAudio = function () {
    var self = this;
    this.audio.addEventListener('ended', function () {
      self.next();
    });
  };

  MazemodPlayer.prototype._wireExternalEvents = function () {
    var self = this;
    window.addEventListener('mazemod:load-playlist', function (evt) {
      var url = evt.detail && evt.detail.url;
      if (url) {
        self.loadPlaylist(url);
      }
    });
  };

  MazemodPlayer.prototype.loadStyle = function (style) {
    this.loadPlaylist(this.styleBaseUrl + style, style === 'random');
  };

  MazemodPlayer.prototype.loadPlaylist = function (url, shuffleTracks) {
    var self = this;
    return fetch(url)
      .then(function (response) { return response.json(); })
      .then(function (tracks) {
        self.tracks = shuffleTracks ? shuffle(tracks) : tracks;
        self.index = -1;
        self.next();
      });
  };

  MazemodPlayer.prototype.prev = function () {
    if (!this.tracks.length) {
      return;
    }
    this.index = (this.index - 1 + this.tracks.length) % this.tracks.length;
    this._playCurrent();
  };

  MazemodPlayer.prototype.next = function () {
    if (!this.tracks.length) {
      return;
    }
    this.index = (this.index + 1) % this.tracks.length;
    this._playCurrent();
  };

  MazemodPlayer.prototype._playCurrent = function () {
    var track = this.tracks[this.index];
    if (!track) {
      return;
    }
    this.audio.src = track.url;
    this.audio.currentTime = 0;
    this.savedPosition = 0;
    this.audio.play();
    this.blinking = true;
    this._setTitle(track.title.toUpperCase() + ' - ' + track.artist.toUpperCase());
    this._dispatch('mazemod:trackchange', track);
    this._dispatch('mazemod:play');
  };

  MazemodPlayer.prototype.play = function () {
    if (this.index === -1) {
      this.next();
      return;
    }
    if (!this.tracks.length) {
      return;
    }
    this.audio.currentTime = this.savedPosition;
    this.audio.play();
    this.blinking = true;
    this._dispatch('mazemod:play');
  };

  MazemodPlayer.prototype.stop = function () {
    this.savedPosition = this.audio.currentTime;
    this.audio.pause();
    this.blinking = false;
    this._setTitle('PRESS PLAY ON TAPE');
    this._dispatch('mazemod:stop');
  };

  MazemodPlayer.prototype._setTitle = function (text) {
    this.titleEl.textContent = text;
    this._marqueeX = 0;
    this._marqueeForward = true;
  };

  MazemodPlayer.prototype._dispatch = function (name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail: detail }));
  };

  MazemodPlayer.prototype._tick = function (now) {
    if (this._lastTick === null) {
      this._lastTick = now;
    }
    var dt = now - this._lastTick;
    this._lastTick = now;

    this._updateBlink(dt);
    this._updateBarColors(dt);
    this._updateMarquee(dt);
    this._updateProgress();

    requestAnimationFrame(this._tick.bind(this));
  };

  MazemodPlayer.prototype._updateBlink = function (dt) {
    if (!this.blinking) {
      this.onAirEl.style.color = '#FFFFFF';
      return;
    }
    this._blinkAccum += dt;
    if (this._blinkAccum >= BLINK_INTERVAL_MS) {
      this._blinkAccum = 0;
      this._blinkOn = !this._blinkOn;
      this.onAirEl.style.color = this._blinkOn ? '#' + PALETTE[2] : '#FFFFFF';
    }
  };

  MazemodPlayer.prototype._updateBarColors = function (dt) {
    this._loadColorAccum += dt;
    if (this._loadColorAccum >= LOAD_COLOR_INTERVAL_MS) {
      this._loadColorAccum = 0;
      this._loadColorIndex = (this._loadColorIndex + 1) % PALETTE.length;
      this.loadBarEl.style.background = '#' + PALETTE[this._loadColorIndex];
    }

    this._progressColorAccum += dt;
    if (this._progressColorAccum >= PROGRESS_COLOR_INTERVAL_MS) {
      this._progressColorAccum = 0;
      this._progressColorIndex = (this._progressColorIndex + 1) % PALETTE.length;
      this.progressBarEl.style.background = '#' + PALETTE[this._progressColorIndex];
    }
  };

  MazemodPlayer.prototype._updateMarquee = function (dt) {
    var container = this.titleEl.parentElement;
    var containerWidth = container.clientWidth;
    var textWidth = this.titleEl.scrollWidth;

    if (textWidth <= containerWidth) {
      this.titleEl.style.transform = 'translateX(' + Math.round((containerWidth - textWidth) / 2) + 'px)';
      return;
    }

    var minX = containerWidth - textWidth;
    this._marqueeX += MARQUEE_SPEED_PX_MS * dt * (this._marqueeForward ? 1 : -1);

    if (this._marqueeX <= minX) {
      this._marqueeX = minX;
      this._marqueeForward = false;
    }
    if (this._marqueeX >= 0) {
      this._marqueeX = 0;
      this._marqueeForward = true;
    }

    this.titleEl.style.transform = 'translateX(' + Math.round(this._marqueeX) + 'px)';
  };

  MazemodPlayer.prototype._updateProgress = function () {
    var duration = this.audio.duration || 0;

    var loaded = 0;
    if (duration && this.audio.buffered && this.audio.buffered.length) {
      loaded = this.audio.buffered.end(this.audio.buffered.length - 1) / duration;
    }
    this.loadBarEl.style.width = Math.min(loaded, 1) * 100 + '%';

    var played = duration ? this.audio.currentTime / duration : 0;
    this.progressBarEl.style.width = Math.min(played, 1) * 100 + '%';
  };

  function init() {
    document.querySelectorAll('.mazemod-player').forEach(function (root) {
      new MazemodPlayer(root);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
