/*!
 * Lampa Time Machine — v1.0.0
 * Полноценный кинематографический плагин «Машина времени» для Lampa
 *
 * Возможности:
 * - Кнопка «Машина времени» в главном меню Lampa с анимацией и эффектом свечения
 * - Полноэкранный экран выбора года (1950–2026) с анимированными цифрами, временной шкалой и ручным вводом
 * - 5-этапная программная кинематографическая анимация путешествия во времени (5–8 сек, Canvas 2D + SVG + CSS3, без WebGL)
 * - 7 уникальных визуальных концепций эпох (1950–1960, 1970, 1980, 1990, 2000, 2010, 2020–2026)
 * - Кинозал выбранного года с 10 реальными категориями TMDB (премьеры, популярные, лучшие, жанры, мультфильмы, сериалы)
 * - Открытие оригинальной карточки фильма/сериала Lampa (component: 'full')
 * - Процедурный звуковой движок (Web Audio API) для всех этапов путешествия
 * - Полная адаптация под пульт ТВ (D-Pad), мышь и сенсорные экраны
 * - Автоматическая адаптация под слабые устройства и полноценная секция настроек
 *
 * Совместимость: ES5 (Smart TV WebOS / Tizen / Android TV / Desktop / Mobile)
 * Лицензия: MIT
 */
(function () {
    'use strict';

    if (window.lampa_time_machine_ready) return;
    window.lampa_time_machine_ready = true;

    var PLUGIN_ID = 'lampa_time_machine';
    var PLUGIN_VERSION = '1.0.0';
    var MIN_YEAR = 1950;
    var MAX_YEAR = 2026;
    var DEFAULT_YEAR = 1998;

    var STORAGE_KEYS = {
        sound: 'ltm_sound',
        quality: 'ltm_quality',
        lite: 'ltm_lite_mode',
        fx: 'ltm_visual_fx',
        duration: 'ltm_duration',
        remember: 'ltm_remember_year',
        lastYear: 'ltm_last_year'
    };

    /* ========================================================================
     * КОНФИГУРАЦИЯ 7 ЭПОХ (УНИКАЛЬНЫЕ ВИЗУАЛЬНЫЕ КОНЦЕПЦИИ)
     * ======================================================================== */
    var ERAS = [
        {
            id: 'era-50s',
            min: 1950,
            max: 1969,
            decadeLabel: '1950–1960-е',
            title: 'Золотой век кинотеатров',
            subtitle: 'Плёночный проектор • Классика кинематографа',
            badge: '35MM FILM',
            accent: '#e2b568',
            accent2: '#b65e3a',
            bg1: '#1a120b',
            bg2: '#2d1c10',
            tunnelColors: ['#f3cf8a', '#d88c4a', '#8c3b20', '#fff2d6']
        },
        {
            id: 'era-70s',
            min: 1970,
            max: 1979,
            decadeLabel: '1970-е',
            title: 'Винтажное кино 70-х',
            subtitle: 'Тёплая плёнка • Новый Голливуд и авторское кино',
            badge: 'KODACHROME',
            accent: '#f09336',
            accent2: '#c94c24',
            bg1: '#1b140d',
            bg2: '#332011',
            tunnelColors: ['#ffae42', '#e05a2b', '#879b44', '#ffe4b5']
        },
        {
            id: 'era-80s',
            min: 1980,
            max: 1989,
            decadeLabel: '1980-е',
            title: 'Эпоха VHS и неона',
            subtitle: 'ЭЛТ-экраны • Синтвейв • Культовые блокбастеры',
            badge: 'VHS • SP',
            accent: '#ff2e97',
            accent2: '#00e5ff',
            bg1: '#0d061f',
            bg2: '#210b3b',
            tunnelColors: ['#ff2e97', '#00e5ff', '#a855f7', '#ffe600']
        },
        {
            id: 'era-90s',
            min: 1990,
            max: 1999,
            decadeLabel: '1990-е',
            title: 'Эпоха видеосалонов',
            subtitle: 'VHS-кассеты • Культовые постеры • Кино 90-х',
            badge: 'HI-FI STEREO',
            accent: '#ffc82c',
            accent2: '#e63946',
            bg1: '#0b1024',
            bg2: '#1b1f3b',
            tunnelColors: ['#ffc82c', '#e63946', '#38bdf8', '#f8fafc']
        },
        {
            id: 'era-00s',
            min: 2000,
            max: 2009,
            decadeLabel: '2000-е',
            title: 'Эра DVD-меню',
            subtitle: 'Цифровой глянец • Серебристый металл • Dolby Digital',
            badge: 'DVD-VIDEO',
            accent: '#5bc0ff',
            accent2: '#c8d6e5',
            bg1: '#0b1626',
            bg2: '#1a2f4b',
            tunnelColors: ['#5bc0ff', '#dbeafe', '#38bdf8', '#94a3b8']
        },
        {
            id: 'era-10s',
            min: 2010,
            max: 2019,
            decadeLabel: '2010-е',
            title: 'Первые стриминги',
            subtitle: 'Глянцевые градиенты • HD-кино и золотая эра сериалов',
            badge: 'FULL HD',
            accent: '#2dd4bf',
            accent2: '#3b82f6',
            bg1: '#09141c',
            bg2: '#0f2537',
            tunnelColors: ['#2dd4bf', '#3b82f6', '#818cf8', '#e0f2fe']
        },
        {
            id: 'era-20s',
            min: 2020,
            max: 2026,
            decadeLabel: '2020–2026',
            title: 'Современный кинозал',
            subtitle: '4K HDR • Кинематографические премьеры нового поколения',
            badge: '4K ULTRA HD',
            accent: '#a78bfa',
            accent2: '#f59e0b',
            bg1: '#090910',
            bg2: '#17142b',
            tunnelColors: ['#a78bfa', '#f59e0b', '#38bdf8', '#ffffff']
        }
    ];

    /* ========================================================================
     * 10 КАТЕГОРИЙ КИНОЗАЛА ВЫБРАННОГО ГОДА (РЕАЛЬНЫЕ ЗАПРОСЫ TMDB)
     * ======================================================================== */
    var CATEGORIES = [
        { id: 'premieres', title: 'Главные премьеры года', type: 'movie', mode: 'premieres' },
        { id: 'popular', title: 'Самые популярные фильмы', type: 'movie', mode: 'popular' },
        { id: 'best', title: 'Лучшие фильмы года', type: 'movie', mode: 'best' },
        { id: 'action', title: 'Боевики', type: 'movie', genre: 28 },
        { id: 'comedy', title: 'Комедии', type: 'movie', genre: 35 },
        { id: 'scifi', title: 'Фантастика', type: 'movie', genre: 878 },
        { id: 'horror', title: 'Ужасы', type: 'movie', genre: 27 },
        { id: 'drama', title: 'Драмы', type: 'movie', genre: 18 },
        { id: 'animation', title: 'Мультфильмы', type: 'movie', genre: 16 },
        { id: 'tv', title: 'Сериалы', type: 'tv', mode: 'tv' }
    ];

    /* ========================================================================
     * ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ, ХРАНИЛИЩЕ И ОПРЕДЕЛЕНИЕ ПРОИЗВОДИТЕЛЬНОСТИ
     * ======================================================================== */
    function clampYear(y) {
        var n = parseInt(y, 10);
        if (isNaN(n)) return DEFAULT_YEAR;
        if (n < MIN_YEAR) return MIN_YEAR;
        if (n > MAX_YEAR) return MAX_YEAR;
        return n;
    }

    function getEraByYear(year) {
        var y = clampYear(year);
        for (var i = 0; i < ERAS.length; i++) {
            if (y >= ERAS[i].min && y <= ERAS[i].max) return ERAS[i];
        }
        return ERAS[ERAS.length - 1];
    }

    function storageGet(key, fallback) {
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.get) {
                var val = Lampa.Storage.get(key, '__ltm_unset__');
                if (val !== '__ltm_unset__' && val !== null && typeof val !== 'undefined') {
                    return val;
                }
            }
        } catch (e) {}
        return fallback;
    }

    function storageSet(key, val) {
        try {
            if (window.Lampa && Lampa.Storage && Lampa.Storage.set) {
                Lampa.Storage.set(key, val);
            }
        } catch (e) {}
    }

    function getBoolSetting(key, fallback) {
        var v = storageGet(key, fallback);
        if (typeof v === 'boolean') return v;
        if (v === 'true' || v === 1 || v === '1') return true;
        if (v === 'false' || v === 0 || v === '0') return false;
        return fallback;
    }

    function detectWeakDevice() {
        try {
            var cores = navigator.hardwareConcurrency || 4;
            var mem = navigator.deviceMemory || 4;
            var isOldTV = false;
            if (window.Lampa && Lampa.Platform && Lampa.Platform.is) {
                isOldTV = !!(Lampa.Platform.is('tizen') || Lampa.Platform.is('webos') || Lampa.Platform.is('orsay') || Lampa.Platform.is('netcast'));
            }
            if (cores <= 2 || mem <= 2 || isOldTV) return true;
        } catch (e) {}
        return false;
    }

    function getConfig() {
        var lite = getBoolSetting(STORAGE_KEYS.lite, false);
        var quality = String(storageGet(STORAGE_KEYS.quality, 'auto') || 'auto');
        var effectiveQuality = quality;
        if (lite) {
            effectiveQuality = 'low';
        } else if (quality === 'auto') {
            effectiveQuality = detectWeakDevice() ? 'medium' : 'high';
        }
        var durRaw = parseFloat(storageGet(STORAGE_KEYS.duration, '6.5'));
        if (isNaN(durRaw) || durRaw < 4 || durRaw > 10) durRaw = 6.5;
        return {
            sound: getBoolSetting(STORAGE_KEYS.sound, true),
            quality: effectiveQuality,
            lite: lite,
            fx: lite ? false : getBoolSetting(STORAGE_KEYS.fx, true),
            durationMs: Math.round(durRaw * 1000),
            rememberYear: getBoolSetting(STORAGE_KEYS.remember, true)
        };
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function getPosterUrl(path, size) {
        if (!path) return '';
        var sz = size || 'w342';
        try {
            if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.image === 'function') {
                return Lampa.TMDB.image('t/p/' + sz + path);
            }
            if (window.Lampa && Lampa.Api && typeof Lampa.Api.img === 'function') {
                return Lampa.Api.img(path, sz);
            }
        } catch (e) {}
        return 'https://image.tmdb.org/t/p/' + sz + path;
    }

    function getBackdropUrl(path) {
        return getPosterUrl(path, 'w780');
    }

    function getTmdbLang() {
        var lang = String(storageGet('language', 'ru') || 'ru').toLowerCase();
        if (lang === 'uk' || lang === 'ua') return 'uk-UA';
        if (lang === 'en') return 'en-US';
        return 'ru-RU';
    }

    function ensureDefaults() {
        var defs = {};
        defs[STORAGE_KEYS.sound] = true;
        defs[STORAGE_KEYS.quality] = 'auto';
        defs[STORAGE_KEYS.lite] = false;
        defs[STORAGE_KEYS.fx] = true;
        defs[STORAGE_KEYS.duration] = '6.5';
        defs[STORAGE_KEYS.remember] = true;
        defs[STORAGE_KEYS.lastYear] = DEFAULT_YEAR;
        for (var k in defs) {
            if (Object.prototype.hasOwnProperty.call(defs, k)) {
                var cur = storageGet(k, '__ltm_unset__');
                if (cur === '__ltm_unset__') storageSet(k, defs[k]);
            }
        }
    }

    /* ========================================================================
     * ПРОЦЕДУРНЫЙ ЗВУКОВОЙ ДВИЖОК (WEB AUDIO API — 100% ОРИГИНАЛЬНЫЙ СИНТЕЗ)
     * ======================================================================== */
    function SoundEngine() {
        this.ctx = null;
        this.master = null;
        this.nodes = [];
        this.timers = [];
        this.active = false;
    }

    SoundEngine.prototype.init = function () {
        if (this.ctx) {
            try {
                if (this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
            } catch (e) {}
            return true;
        }
        try {
            var AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return false;
            this.ctx = new AudioCtx();
            this.master = this.ctx.createGain();
            this.master.gain.value = 0.28;
            this.master.connect(this.ctx.destination);
            return true;
        } catch (e) {
            return false;
        }
    };

    SoundEngine.prototype.trackNode = function (node) {
        this.nodes.push(node);
        return node;
    };

    SoundEngine.prototype.playClick = function () {
        if (!getConfig().sound) return;
        if (!this.init()) return;
        try {
            var now = this.ctx.currentTime;
            var osc = this.ctx.createOscillator();
            var gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
            osc.connect(gain);
            gain.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.065);
        } catch (e) {}
    };

    SoundEngine.prototype.playClockTick = function (pitch, vol) {
        if (!this.ctx || !this.active) return;
        try {
            var now = this.ctx.currentTime;
            var osc = this.ctx.createOscillator();
            var gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(pitch || 1200, now);
            osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);
            gain.gain.setValueAtTime(vol || 0.16, now);
            gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
            osc.connect(gain);
            gain.connect(this.master);
            osc.start(now);
            osc.stop(now + 0.035);
        } catch (e) {}
    };

    SoundEngine.prototype.createNoiseBuffer = function (durationSec) {
        var sampleRate = this.ctx.sampleRate;
        var length = Math.floor(sampleRate * durationSec);
        var buffer = this.ctx.createBuffer(1, length, sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        return buffer;
    };

    SoundEngine.prototype.playJourney = function (durationMs) {
        this.stopAll();
        if (!getConfig().sound) return;
        if (!this.init()) return;
        this.active = true;

        var self = this;
        var durSec = durationMs / 1000;
        var now = this.ctx.currentTime;

        try {
            // 1. Запуск машины времени: глубокий суб-бас + нарастающий резонанс
            var sub = this.trackNode(this.ctx.createOscillator());
            var subGain = this.trackNode(this.ctx.createGain());
            sub.type = 'sine';
            sub.frequency.setValueAtTime(42, now);
            sub.frequency.exponentialRampToValueAtTime(88, now + durSec * 0.42);
            sub.frequency.exponentialRampToValueAtTime(145, now + durSec * 0.72);
            sub.frequency.exponentialRampToValueAtTime(52, now + durSec * 0.92);
            subGain.gain.setValueAtTime(0.001, now);
            subGain.gain.linearRampToValueAtTime(0.32, now + durSec * 0.18);
            subGain.gain.linearRampToValueAtTime(0.42, now + durSec * 0.65);
            subGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.96);
            sub.connect(subGain);
            subGain.connect(this.master);
            sub.start(now);
            sub.stop(now + durSec);

            // 2. Портальный гармонический дрон (два расстроенных осциллятора через Lowpass)
            var portalFilter = this.trackNode(this.ctx.createBiquadFilter());
            portalFilter.type = 'lowpass';
            portalFilter.Q.value = 5.5;
            portalFilter.frequency.setValueAtTime(180, now);
            portalFilter.frequency.exponentialRampToValueAtTime(1400, now + durSec * 0.40);
            portalFilter.frequency.exponentialRampToValueAtTime(3400, now + durSec * 0.68);
            portalFilter.frequency.exponentialRampToValueAtTime(320, now + durSec * 0.90);

            var portalGain = this.trackNode(this.ctx.createGain());
            portalGain.gain.setValueAtTime(0.001, now);
            portalGain.gain.linearRampToValueAtTime(0.18, now + durSec * 0.25);
            portalGain.gain.linearRampToValueAtTime(0.24, now + durSec * 0.65);
            portalGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.92);
            portalFilter.connect(portalGain);
            portalGain.connect(this.master);

            var freqs = [110, 164.81, 220.6];
            for (var f = 0; f < freqs.length; f++) {
                var o = this.trackNode(this.ctx.createOscillator());
                o.type = f === 0 ? 'sawtooth' : 'triangle';
                o.frequency.setValueAtTime(freqs[f], now);
                o.frequency.exponentialRampToValueAtTime(freqs[f] * 1.48, now + durSec * 0.68);
                o.frequency.exponentialRampToValueAtTime(freqs[f] * 1.0, now + durSec * 0.88);
                o.connect(portalFilter);
                o.start(now);
                o.stop(now + durSec * 0.94);
            }

            // 3. Звук перемещения через временной тоннель (шумовой поток через bandpass)
            var noise = this.trackNode(this.ctx.createBufferSource());
            noise.buffer = this.createNoiseBuffer(durSec);
            var bp = this.trackNode(this.ctx.createBiquadFilter());
            bp.type = 'bandpass';
            bp.Q.value = 3.2;
            bp.frequency.setValueAtTime(260, now + durSec * 0.28);
            bp.frequency.exponentialRampToValueAtTime(2600, now + durSec * 0.64);
            bp.frequency.exponentialRampToValueAtTime(420, now + durSec * 0.86);

            var noiseGain = this.trackNode(this.ctx.createGain());
            noiseGain.gain.setValueAtTime(0.0001, now);
            noiseGain.gain.setValueAtTime(0.0001, now + durSec * 0.26);
            noiseGain.gain.linearRampToValueAtTime(0.26, now + durSec * 0.52);
            noiseGain.gain.linearRampToValueAtTime(0.32, now + durSec * 0.68);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + durSec * 0.88);

            noise.connect(bp);
            bp.connect(noiseGain);
            noiseGain.connect(this.master);
            noise.start(now);
            noise.stop(now + durSec * 0.92);

            // 4. Механические часы (ускоряющееся тиканье в Этапах 1–2)
            var tickAt = 0;
            var tickInterval = 280;
            var tickEnd = durationMs * 0.44;
            var toggle = false;
            while (tickAt < tickEnd) {
                (function (delay, hi) {
                    var tid = setTimeout(function () {
                        self.playClockTick(hi ? 1560 : 1120, 0.14);
                    }, delay);
                    self.timers.push(tid);
                })(tickAt, toggle);
                toggle = !toggle;
                tickAt += tickInterval;
                tickInterval = Math.max(58, tickInterval * 0.87);
            }

            // 5. Прибытие (Этап 4): кинематографический удар + кристальный аккорд
            var arrivalTime = now + durSec * 0.77;
            var boom = this.trackNode(this.ctx.createOscillator());
            var boomGain = this.trackNode(this.ctx.createGain());
            boom.type = 'sine';
            boom.frequency.setValueAtTime(125, arrivalTime);
            boom.frequency.exponentialRampToValueAtTime(34, arrivalTime + 0.85);
            boomGain.gain.setValueAtTime(0.001, arrivalTime - 0.01);
            boomGain.gain.linearRampToValueAtTime(0.48, arrivalTime + 0.02);
            boomGain.gain.exponentialRampToValueAtTime(0.001, arrivalTime + 1.1);
            boom.connect(boomGain);
            boomGain.connect(this.master);
            boom.start(arrivalTime);
            boom.stop(arrivalTime + 1.15);

            var chimeNotes = [523.25, 659.25, 783.99, 1046.5];
            for (var c = 0; c < chimeNotes.length; c++) {
                var ch = this.trackNode(this.ctx.createOscillator());
                var chGain = this.trackNode(this.ctx.createGain());
                ch.type = 'sine';
                ch.frequency.setValueAtTime(chimeNotes[c], arrivalTime + c * 0.045);
                chGain.gain.setValueAtTime(0.001, arrivalTime + c * 0.045);
                chGain.gain.linearRampToValueAtTime(0.11, arrivalTime + c * 0.045 + 0.03);
                chGain.gain.exponentialRampToValueAtTime(0.0008, arrivalTime + c * 0.045 + 1.35);
                ch.connect(chGain);
                chGain.connect(this.master);
                ch.start(arrivalTime + c * 0.045);
                ch.stop(arrivalTime + c * 0.045 + 1.4);
            }
        } catch (e) {}
    };

    SoundEngine.prototype.stopAll = function () {
        this.active = false;
        for (var i = 0; i < this.timers.length; i++) {
            clearTimeout(this.timers[i]);
        }
        this.timers = [];
        for (var j = 0; j < this.nodes.length; j++) {
            try {
                if (this.nodes[j].stop) this.nodes[j].stop();
                if (this.nodes[j].disconnect) this.nodes[j].disconnect();
            } catch (e) {}
        }
        this.nodes = [];
    };

    SoundEngine.prototype.destroy = function () {
        this.stopAll();
        if (this.ctx && this.ctx.close) {
            try { this.ctx.close(); } catch (e) {}
        }
        this.ctx = null;
        this.master = null;
    };

    /* ========================================================================
     * TMDB-СЕРВИС ЧЕРЕЗ РЕАЛЬНЫЕ МЕХАНИЗМЫ LAMPA (БЕЗ ВЫМЫШЛЕННЫХ ФИЛЬМОВ)
     * ======================================================================== */
    function TmdbYearService() {
        this.network = new Lampa.Reguest();
        this.cache = {};
    }

    TmdbYearService.prototype.clear = function () {
        try { this.network.clear(); } catch (e) {}
    };

    TmdbYearService.prototype.requestEndpoint = function (endpoint, onSuccess, onError) {
        var self = this;
        var hasTmdbSource = !!(window.Lampa && Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb && typeof Lampa.Api.sources.tmdb.get === 'function');

        if (hasTmdbSource) {
            try {
                Lampa.Api.sources.tmdb.get(endpoint, {}, function (json) {
                    if (json && json.results) {
                        onSuccess(json);
                    } else {
                        self.requestDirect(endpoint, onSuccess, onError);
                    }
                }, function () {
                    self.requestDirect(endpoint, onSuccess, onError);
                });
                return;
            } catch (e) {}
        }
        this.requestDirect(endpoint, onSuccess, onError);
    };

    TmdbYearService.prototype.requestDirect = function (endpoint, onSuccess, onError) {
        var url = '';
        var lang = getTmdbLang();
        try {
            if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.api === 'function') {
                var sep = endpoint.indexOf('?') >= 0 ? '&' : '?';
                var key = typeof Lampa.TMDB.key === 'function' ? Lampa.TMDB.key() : '';
                url = Lampa.TMDB.api(endpoint + sep + 'language=' + encodeURIComponent(lang) + (key ? '&api_key=' + encodeURIComponent(key) : ''));
            }
        } catch (e) {}

        if (!url) {
            onError('TMDB API недоступен');
            return;
        }

        this.network.timeout(12000);
        this.network.silent(url, function (json) {
            if (typeof json === 'string') {
                try { json = JSON.parse(json); } catch (e) { json = null; }
            }
            if (json && json.results) onSuccess(json);
            else onError('Пустой ответ TMDB');
        }, function () {
            onError('Ошибка загрузки данных TMDB');
        });
    };

    TmdbYearService.prototype.buildCategoryUrl = function (cat, year) {
        var minVotes = year < 1970 ? 25 : year < 1990 ? 60 : 120;
        if (cat.type === 'tv') {
            return 'discover/tv?first_air_date_year=' + year + '&sort_by=popularity.desc&page=1';
        }
        if (cat.mode === 'premieres') {
            var sortMode = year >= 1975 ? 'revenue.desc' : 'popularity.desc';
            return 'discover/movie?primary_release_year=' + year + '&sort_by=' + sortMode + '&vote_count.gte=15&page=1';
        }
        if (cat.mode === 'popular') {
            return 'discover/movie?primary_release_year=' + year + '&sort_by=popularity.desc&page=1';
        }
        if (cat.mode === 'best') {
            return 'discover/movie?primary_release_year=' + year + '&sort_by=vote_average.desc&vote_count.gte=' + minVotes + '&page=1';
        }
        return 'discover/movie?primary_release_year=' + year + '&with_genres=' + cat.genre + '&sort_by=popularity.desc&page=1';
    };

    TmdbYearService.prototype.normalizeItems = function (results, isTv) {
        var out = [];
        if (!results || !results.length) return out;
        for (var i = 0; i < results.length; i++) {
            var r = results[i];
            if (!r || !r.id) continue;
            var item = {};
            for (var k in r) {
                if (Object.prototype.hasOwnProperty.call(r, k)) item[k] = r[k];
            }
            item.source = 'tmdb';
            item._ltm_media = isTv ? 'tv' : 'movie';
            if (isTv) {
                item.name = item.name || item.title || 'Без названия';
                item.original_name = item.original_name || item.original_title || item.name;
            } else {
                item.title = item.title || item.name || 'Без названия';
                item.original_title = item.original_title || item.original_name || item.title;
            }
            out.push(item);
        }
        return out;
    };

    TmdbYearService.prototype.loadYear = function (year, onCategoryReady, onAllDone) {
        var self = this;
        var y = clampYear(year);

        if (this.cache[y]) {
            var cached = this.cache[y];
            for (var c = 0; c < cached.categories.length; c++) {
                onCategoryReady(cached.categories[c]);
            }
            onAllDone(cached);
            return;
        }

        var completed = 0;
        var total = CATEGORIES.length;
        var collected = [];
        var uniqueIds = {};
        var totalUnique = 0;
        var totalApiAvailable = 0;
        var errorCount = 0;

        for (var i = 0; i < total; i++) {
            (function (cat, idx) {
                var url = self.buildCategoryUrl(cat, y);
                self.requestEndpoint(url, function (json) {
                    var list = self.normalizeItems(json.results || [], cat.type === 'tv');
                    if (cat.mode === 'premieres' && list.length < 4) {
                        // Если для ранних лет revenue.desc вернул мало фильмов, дополняем по vote_count.desc
                        self.requestEndpoint('discover/movie?primary_release_year=' + y + '&sort_by=vote_count.desc&page=1', function (fb) {
                            finishCat(cat, idx, self.normalizeItems(fb.results || [], false), fb.total_results || 0, false);
                        }, function () {
                            finishCat(cat, idx, list, json.total_results || list.length, false);
                        });
                        return;
                    }
                    finishCat(cat, idx, list, json.total_results || list.length, false);
                }, function () {
                    errorCount++;
                    finishCat(cat, idx, [], 0, true);
                });
            })(CATEGORIES[i], i);
        }

        function finishCat(cat, idx, items, apiTotal, failed) {
            var payload = {
                index: idx,
                id: cat.id,
                title: cat.title,
                type: cat.type,
                items: items,
                apiTotal: apiTotal,
                failed: failed
            };
            collected[idx] = payload;
            for (var j = 0; j < items.length; j++) {
                var uid = cat.type + '_' + items[j].id;
                if (!uniqueIds[uid]) {
                    uniqueIds[uid] = true;
                    totalUnique++;
                }
            }
            if (cat.id === 'popular' || cat.id === 'tv') {
                totalApiAvailable += apiTotal || 0;
            }
            onCategoryReady(payload);
            completed++;
            if (completed >= total) {
                var summary = {
                    year: y,
                    categories: collected,
                    uniqueCount: totalUnique,
                    apiTotal: Math.max(totalApiAvailable, totalUnique),
                    allFailed: errorCount >= total
                };
                if (!summary.allFailed && totalUnique > 0) {
                    self.cache[y] = summary;
                }
                onAllDone(summary);
            }
        }
    };

    /* ========================================================================
     * КИНЕМАТОГРАФИЧЕСКАЯ 5-ЭТАПНАЯ АНИМАЦИЯ ПУТЕШЕСТВИЯ ВО ВРЕМЕНИ
     * (Canvas 2D + SVG Clockwork + CSS3 Transforms/Filters, без WebGL)
     * ======================================================================== */
    function TimeWarpEngine(container, soundEngine) {
        this.container = container;
        this.sound = soundEngine;
        this.rafId = null;
        this.running = false;
        this.canvas = null;
        this.ctx = null;
        this.particles = [];
        this.flyingYears = [];
        this.resizeHandler = null;
    }

    TimeWarpEngine.prototype.buildMarkup = function (fromYear, toYear, era) {
        var html = '' +
            '<div class="ltm-warp" data-era="' + era.id + '">' +
                '<canvas class="ltm-warp__canvas"></canvas>' +
                '<div class="ltm-warp__vignette"></div>' +
                '<div class="ltm-warp__portal-wrap">' +
                    '<svg class="ltm-warp__clock-svg" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">' +
                        '<defs>' +
                            '<radialGradient id="ltmCoreGlow" cx="50%" cy="50%" r="50%">' +
                                '<stop offset="0%" stop-color="' + era.accent + '" stop-opacity="0.9"/>' +
                                '<stop offset="45%" stop-color="' + era.accent2 + '" stop-opacity="0.35"/>' +
                                '<stop offset="100%" stop-color="#000000" stop-opacity="0"/>' +
                            '</radialGradient>' +
                        '</defs>' +
                        '<circle cx="300" cy="300" r="270" fill="url(#ltmCoreGlow)" class="ltm-svg-core"/>' +
                        '<g class="ltm-ring ltm-ring--outer">' +
                            '<circle cx="300" cy="300" r="256" fill="none" stroke="' + era.accent + '" stroke-width="2" stroke-dasharray="14 10" opacity="0.75"/>' +
                            '<circle cx="300" cy="300" r="240" fill="none" stroke="' + era.accent2 + '" stroke-width="1.2" opacity="0.5"/>' +
                            this.buildDialTicksSvg(300, 300, 246, 258, 60, era.accent) +
                        '</g>' +
                        '<g class="ltm-ring ltm-ring--mid">' +
                            '<circle cx="300" cy="300" r="196" fill="none" stroke="' + era.accent2 + '" stroke-width="3" stroke-dasharray="40 16 8 16" opacity="0.85"/>' +
                            '<circle cx="300" cy="300" r="176" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="4 12" opacity="0.55"/>' +
                            this.buildGearTeethSvg(300, 300, 184, 194, 24, era.accent) +
                        '</g>' +
                        '<g class="ltm-ring ltm-ring--inner">' +
                            '<circle cx="300" cy="300" r="126" fill="none" stroke="' + era.accent + '" stroke-width="2.5" stroke-dasharray="24 8" opacity="0.9"/>' +
                            '<circle cx="300" cy="300" r="96" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.6"/>' +
                            this.buildGearTeethSvg(300, 300, 100, 114, 16, era.accent2) +
                        '</g>' +
                        '<g class="ltm-clock-hands">' +
                            '<line x1="300" y1="300" x2="300" y2="155" stroke="#ffffff" stroke-width="4" stroke-linecap="round" class="ltm-hand-min"/>' +
                            '<line x1="300" y1="300" x2="385" y2="300" stroke="' + era.accent + '" stroke-width="6" stroke-linecap="round" class="ltm-hand-hour"/>' +
                            '<circle cx="300" cy="300" r="10" fill="#ffffff"/>' +
                        '</g>' +
                    '</svg>' +
                '</div>' +
                '<div class="ltm-warp__hud">' +
                    '<div class="ltm-warp__stage-label">АКТИВАЦИЯ ХРОНОПОРТАЛА</div>' +
                    '<div class="ltm-warp__counter">' + fromYear + '</div>' +
                    '<div class="ltm-warp__route">' + fromYear + ' ⟶ ' + toYear + '</div>' +
                '</div>' +
                '<div class="ltm-warp__arrival">' +
                    '<div class="ltm-warp__arrival-year">' + toYear + '</div>' +
                    '<div class="ltm-warp__arrival-text">ВЫ ПРИБЫЛИ В ' + toYear + ' ГОД</div>' +
                    '<div class="ltm-warp__arrival-era">' + escapeHtml(era.title) + '</div>' +
                '</div>' +
                '<div class="ltm-warp__flash"></div>' +
            '</div>';
        return html;
    };

    TimeWarpEngine.prototype.buildDialTicksSvg = function (cx, cy, r1, r2, count, color) {
        var s = '';
        for (var i = 0; i < count; i++) {
            var a = (i / count) * Math.PI * 2;
            var major = i % 5 === 0;
            var inner = major ? r1 - 8 : r1;
            var x1 = (cx + Math.cos(a) * inner).toFixed(1);
            var y1 = (cy + Math.sin(a) * inner).toFixed(1);
            var x2 = (cx + Math.cos(a) * r2).toFixed(1);
            var y2 = (cy + Math.sin(a) * r2).toFixed(1);
            s += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (major ? '#ffffff' : color) + '" stroke-width="' + (major ? '2.5' : '1') + '" opacity="' + (major ? '0.9' : '0.45') + '"/>';
        }
        return s;
    };

    TimeWarpEngine.prototype.buildGearTeethSvg = function (cx, cy, r1, r2, count, color) {
        var s = '';
        for (var i = 0; i < count; i++) {
            var a = (i / count) * Math.PI * 2;
            var x1 = (cx + Math.cos(a) * r1).toFixed(1);
            var y1 = (cy + Math.sin(a) * r1).toFixed(1);
            var x2 = (cx + Math.cos(a) * r2).toFixed(1);
            var y2 = (cy + Math.sin(a) * r2).toFixed(1);
            s += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" stroke-width="5" stroke-linecap="butt" opacity="0.72"/>';
        }
        return s;
    };

    TimeWarpEngine.prototype.start = function (fromYear, toYear, onComplete) {
        this.stop();
        var self = this;
        var cfg = getConfig();
        var era = getEraByYear(toYear);
        var duration = cfg.durationMs;

        this.running = true;
        this.container.html(this.buildMarkup(fromYear, toYear, era));

        var warpEl = this.container.find('.ltm-warp')[0];
        var portalWrap = this.container.find('.ltm-warp__portal-wrap')[0];
        var ringOuter = this.container.find('.ltm-ring--outer')[0];
        var ringMid = this.container.find('.ltm-ring--mid')[0];
        var ringInner = this.container.find('.ltm-ring--inner')[0];
        var handMin = this.container.find('.ltm-hand-min')[0];
        var handHour = this.container.find('.ltm-hand-hour')[0];
        var hudEl = this.container.find('.ltm-warp__hud')[0];
        var stageLabel = this.container.find('.ltm-warp__stage-label')[0];
        var counterEl = this.container.find('.ltm-warp__counter')[0];
        var arrivalEl = this.container.find('.ltm-warp__arrival')[0];
        var flashEl = this.container.find('.ltm-warp__flash')[0];

        this.canvas = this.container.find('.ltm-warp__canvas')[0];
        this.ctx = this.canvas.getContext('2d');

        var dpr = cfg.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 1.75) : 1;
        var w = 0, h = 0, cx = 0, cy = 0;

        function resize() {
            if (!self.canvas) return;
            w = window.innerWidth || 1280;
            h = window.innerHeight || 720;
            self.canvas.width = Math.floor(w * dpr);
            self.canvas.height = Math.floor(h * dpr);
            self.canvas.style.width = w + 'px';
            self.canvas.style.height = h + 'px';
            self.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            cx = w * 0.5;
            cy = h * 0.5;
        }
        resize();
        this.resizeHandler = resize;
        window.addEventListener('resize', resize);

        var particleCount = cfg.quality === 'high' ? 190 : (cfg.quality === 'medium' ? 110 : 55);
        this.particles = [];
        for (var i = 0; i < particleCount; i++) {
            this.particles.push({
                angle: Math.random() * Math.PI * 2,
                radius: 40 + Math.random() * 520,
                z: 0.1 + Math.random() * 1.0,
                speed: 0.4 + Math.random() * 1.1,
                size: 1 + Math.random() * 2.5,
                color: era.tunnelColors[i % era.tunnelColors.length]
            });
        }

        // Пролетающие годы-вехи в 3D-тоннеле
        this.flyingYears = [];
        var span = Math.abs(fromYear - toYear);
        var flyCount = cfg.quality === 'low' ? 6 : 14;
        for (var fy = 0; fy < flyCount; fy++) {
            var frac = (fy + 1) / (flyCount + 1);
            var yr = Math.round(fromYear + (toYear - fromYear) * frac);
            if (span === 0) yr = toYear;
            var ang = (fy * 2.39996) % (Math.PI * 2);
            this.flyingYears.push({
                year: yr,
                angle: ang,
                dist: 0.25 + (fy % 4) * 0.16,
                z: (fy / flyCount)
            });
        }

        this.sound.playJourney(duration);

        var startTs = Date.now();
        var prevTs = startTs;
        var rotOuter = 0;
        var rotMid = 0;
        var rotInner = 0;
        var handAngle = 0;

        function easeInOutCubic(t) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function frame() {
            if (!self.running) return;
            var now = Date.now();
            var dt = Math.min(0.05, (now - prevTs) / 1000);
            prevTs = now;
            var p = Math.min(1, (now - startTs) / duration);

            var ctx = self.ctx;
            // Эффект Motion Blur через полупрозрачное затухание кадра в фазе перемещения
            var trailAlpha = p >= 0.36 && p <= 0.78 ? (cfg.quality === 'low' ? 0.38 : 0.2) : 0.42;
            ctx.fillStyle = 'rgba(5, 6, 14, ' + trailAlpha + ')';
            ctx.fillRect(0, 0, w, h);

            // Вычисляем текущую фазу и скорость
            var warpSpeed = 0.2;
            if (p < 0.18) {
                // ЭТАП 1: АКТИВАЦИЯ
                var t1 = p / 0.18;
                warpSpeed = 0.18 + t1 * 0.35;
                stageLabel.textContent = 'ЭТАП I • АКТИВАЦИЯ МАШИНЫ ВРЕМЕНИ';
                portalWrap.style.opacity = String(0.15 + t1 * 0.85);
                portalWrap.style.transform = 'translate3d(-50%, -50%, 0) scale(' + (0.45 + t1 * 0.55).toFixed(3) + ')';
                hudEl.style.opacity = String(t1);
            } else if (p < 0.38) {
                // ЭТАП 2: ЗАПУСК ПОРТАЛА
                var t2 = (p - 0.18) / 0.20;
                warpSpeed = 0.55 + t2 * 1.8;
                stageLabel.textContent = 'ЭТАП II • ОТКРЫТИЕ ВРЕМЕННОГО ПОРТАЛА';
                var zoom2 = 1.0 + t2 * 0.85;
                portalWrap.style.opacity = '1';
                portalWrap.style.transform = 'translate3d(-50%, -50%, 0) scale(' + zoom2.toFixed(3) + ')';
                hudEl.style.opacity = '1';
            } else if (p < 0.76) {
                // ЭТАП 3: ПЕРЕМЕЩЕНИЕ СКВОЗЬ ВРЕМЕННОЙ ТОННЕЛЬ
                var t3 = (p - 0.38) / 0.38;
                var bell = Math.sin(t3 * Math.PI);
                warpSpeed = 1.4 + bell * 5.2;
                stageLabel.textContent = fromYear >= toYear ? 'ЭТАП III • ПЕРЕМЕЩЕНИЕ В ПРОШЛОЕ' : 'ЭТАП III • ПЕРЕМЕЩЕНИЕ В БУДУЩЕЕ';
                var easedYear = Math.round(fromYear + (toYear - fromYear) * easeInOutCubic(t3));
                counterEl.textContent = String(easedYear);
                var portalScale3 = 1.85 + t3 * 2.2;
                portalWrap.style.opacity = String(Math.max(0.08, 1 - t3 * 1.15).toFixed(3));
                portalWrap.style.transform = 'translate3d(-50%, -50%, 0) scale(' + portalScale3.toFixed(3) + ')';
                hudEl.style.opacity = String(Math.max(0.1, 1 - Math.max(0, t3 - 0.75) * 4).toFixed(3));
            } else if (p < 0.94) {
                // ЭТАП 4: ПРИБЫТИЕ + ВСПЫШКА
                var t4 = (p - 0.76) / 0.18;
                warpSpeed = Math.max(0.08, (1 - t4) * 1.5);
                counterEl.textContent = String(toYear);
                portalWrap.style.opacity = '0';
                hudEl.style.opacity = '0';
                arrivalEl.style.opacity = String(Math.min(1, t4 * 2.4).toFixed(3));
                var arrScale = 1.35 - Math.min(1, t4 * 1.6) * 0.35;
                arrivalEl.style.transform = 'translate3d(-50%, -50%, 0) scale(' + arrScale.toFixed(3) + ')';
                // Пик вспышки на t4 = 0.72
                var flashOp = t4 > 0.45 ? Math.sin(((t4 - 0.45) / 0.55) * Math.PI) : 0;
                flashEl.style.opacity = String(Math.max(0, Math.min(0.95, flashOp)).toFixed(3));
            } else {
                // ЭТАП 5: ПЛАВНОЕ ПОГРУЖЕНИЕ В ЭПОХУ
                var t5 = (p - 0.94) / 0.06;
                warpSpeed = 0.05;
                arrivalEl.style.opacity = String(Math.max(0, 1 - t5).toFixed(3));
                flashEl.style.opacity = String(Math.max(0, (1 - t5) * 0.35).toFixed(3));
                warpEl.style.opacity = String(Math.max(0, 1 - t5).toFixed(3));
            }

            // Вращение концентрических колец и часовых стрелок
            rotOuter += dt * (24 + warpSpeed * 32);
            rotMid -= dt * (38 + warpSpeed * 54);
            rotInner += dt * (62 + warpSpeed * 78);
            handAngle += dt * (110 + warpSpeed * 280) * (fromYear >= toYear ? -1 : 1);

            ringOuter.setAttribute('transform', 'rotate(' + (rotOuter % 360).toFixed(1) + ' 300 300)');
            ringMid.setAttribute('transform', 'rotate(' + (rotMid % 360).toFixed(1) + ' 300 300)');
            ringInner.setAttribute('transform', 'rotate(' + (rotInner % 360).toFixed(1) + ' 300 300)');
            handMin.setAttribute('transform', 'rotate(' + (handAngle % 360).toFixed(1) + ' 300 300)');
            handHour.setAttribute('transform', 'rotate(' + ((handAngle * 0.18) % 360).toFixed(1) + ' 300 300)');

            // Рисуем энергетические линии и тоннельные кольца на Canvas
            if (p < 0.86) {
                var ringCount = cfg.quality === 'low' ? 6 : 12;
                ctx.save();
                for (var r = 0; r < ringCount; r++) {
                    var rz = ((r / ringCount) + (now * 0.00045 * warpSpeed)) % 1;
                    var rad = Math.pow(rz, 2.2) * Math.max(w, h) * 0.72;
                    var alpha = Math.sin(rz * Math.PI) * (p > 0.35 ? 0.42 : 0.2);
                    ctx.beginPath();
                    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
                    ctx.strokeStyle = era.tunnelColors[r % era.tunnelColors.length];
                    ctx.globalAlpha = Math.max(0, alpha);
                    ctx.lineWidth = 1 + rz * 3.2;
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Рисуем частицы света / звёздные лучи тоннеля
            ctx.save();
            for (var k = 0; k < self.particles.length; k++) {
                var pt = self.particles[k];
                var prevZ = pt.z;
                pt.z -= dt * 0.42 * pt.speed * warpSpeed;
                if (pt.z <= 0.03) {
                    pt.z = 1.0;
                    prevZ = 1.0;
                    pt.angle = Math.random() * Math.PI * 2;
                }
                var scaleCur = 1 / pt.z;
                var scalePrev = 1 / Math.min(1.05, prevZ + 0.03 * warpSpeed);
                var x1 = cx + Math.cos(pt.angle) * pt.radius * scalePrev * 0.28;
                var y1 = cy + Math.sin(pt.angle) * pt.radius * scalePrev * 0.28;
                var x2 = cx + Math.cos(pt.angle) * pt.radius * scaleCur * 0.28;
                var y2 = cy + Math.sin(pt.angle) * pt.radius * scaleCur * 0.28;

                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.strokeStyle = pt.color;
                ctx.globalAlpha = Math.min(0.95, (1 - pt.z) * 1.15);
                ctx.lineWidth = Math.max(1, pt.size * (1.2 - pt.z));
                ctx.stroke();
            }
            ctx.restore();

            // Пролетающие мимо камеры годы (Этап 3)
            if (p >= 0.36 && p <= 0.78) {
                var tFly = (p - 0.36) / 0.42;
                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                for (var f = 0; f < self.flyingYears.length; f++) {
                    var item = self.flyingYears[f];
                    item.z -= dt * 0.58 * Math.max(0.7, warpSpeed * 0.35);
                    if (item.z <= 0.04) item.z = 1.0;
                    var depth = 1 - item.z;
                    var fontSize = Math.floor(14 + Math.pow(depth, 2.1) * 96);
                    var spread = Math.pow(depth, 1.7) * Math.min(w, h) * 0.58;
                    var fx = cx + Math.cos(item.angle) * spread * (0.65 + item.dist);
                    var fyPos = cy + Math.sin(item.angle) * spread * (0.55 + item.dist);
                    var op = Math.sin(depth * Math.PI) * Math.sin(tFly * Math.PI) * 0.9;
                    if (op > 0.02) {
                        ctx.font = '700 ' + fontSize + 'px "Segoe UI", Arial, sans-serif';
                        ctx.fillStyle = f % 2 === 0 ? '#ffffff' : era.accent;
                        ctx.globalAlpha = op;
                        ctx.fillText(String(item.year), fx, fyPos);
                    }
                }
                ctx.restore();
            }

            if (p >= 1) {
                self.stop();
                if (typeof onComplete === 'function') onComplete();
            } else {
                self.rafId = window.requestAnimationFrame(frame);
            }
        }

        this.rafId = window.requestAnimationFrame(frame);
    };

    TimeWarpEngine.prototype.stop = function () {
        this.running = false;
        if (this.rafId) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.resizeHandler) {
            window.removeEventListener('resize', this.resizeHandler);
            this.resizeHandler = null;
        }
        if (this.sound) this.sound.stopAll();
        this.particles = [];
        this.flyingYears = [];
    };

    /* ========================================================================
     * CSS-СТИЛИ ПЛАГИНА (КНОПКА МЕНЮ + ВЫБОР ГОДА + ПОРТАЛ + 7 СТИЛЕЙ ЭПОХ)
     * ======================================================================== */
    function injectStyles() {
        if (document.getElementById('ltm-plugin-styles')) return;
        var css = '' +
        /* --- Кнопка «Машина времени» в главном меню Lampa --- */
        '.ltm-menu-btn{position:relative;overflow:hidden;border-radius:0.55em;transition:transform .28s cubic-bezier(.22,1,.36,1),box-shadow .3s ease,background .3s ease;}' +
        '.ltm-menu-btn .menu__ico svg{transition:transform .6s cubic-bezier(.22,1,.36,1),filter .3s ease;}' +
        '.ltm-menu-btn.focus,.ltm-menu-btn:hover{background:linear-gradient(115deg,rgba(124,58,237,.38),rgba(56,189,248,.32)) !important;box-shadow:0 0 18px rgba(139,92,246,.55),inset 0 0 10px rgba(255,255,255,.18);transform:scale(1.03);}' +
        '.ltm-menu-btn.focus .menu__ico svg,.ltm-menu-btn:hover .menu__ico svg{transform:rotate(180deg) scale(1.1);filter:drop-shadow(0 0 8px #38bdf8);}' +
        '.ltm-menu-btn.focus .menu__text,.ltm-menu-btn:hover .menu__text{color:#ffffff !important;text-shadow:0 0 10px rgba(56,189,248,.7);}' +

        /* --- Корневой полноэкранный контейнер плагина --- */
        '.ltm-root{position:fixed;top:0;left:0;right:0;bottom:0;z-index:25;overflow:hidden;color:#f8fafc;font-family:"Segoe UI",-apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;background:#070810;transition:background .6s ease;}' +
        '.ltm-root *{box-sizing:border-box;}' +
        '.ltm-root.ltm-no-fx .ltm-era-fx,.ltm-root.ltm-no-fx .ltm-hall__backdrop{display:none !important;}' +

        /* --- ЭКРАН ВЫБОРА ГОДА --- */
        '.ltm-picker{position:relative;width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:2.2em 3.2em 2.4em;background:radial-gradient(circle at 50% 40%,var(--ltm-bg2,#1b1f3b) 0%,var(--ltm-bg1,#090a14) 72%);animation:ltmFadeIn .45s ease both;}' +
        '.ltm-picker__ambient{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 45%,var(--ltm-accent-glow,rgba(255,200,44,.16)) 0%,transparent 58%);transition:background .5s ease;}' +
        '.ltm-picker__top{position:relative;z-index:2;width:100%;max-width:74em;display:flex;align-items:center;justify-content:space-between;}' +
        '.ltm-brand{display:flex;align-items:center;gap:.8em;}' +
        '.ltm-brand__icon{width:2.5em;height:2.5em;color:var(--ltm-accent,#ffc82c);filter:drop-shadow(0 0 12px var(--ltm-accent,#ffc82c));animation:ltmSlowSpin 18s linear infinite;}' +
        '.ltm-brand__title{font-size:1.35em;font-weight:700;letter-spacing:.14em;text-transform:uppercase;}' +
        '.ltm-brand__sub{font-size:.82em;opacity:.68;letter-spacing:.08em;margin-top:.15em;}' +
        '.ltm-top-actions{display:flex;gap:.7em;}' +
        '.ltm-pill-btn{display:inline-flex;align-items:center;gap:.45em;padding:.6em 1.15em;border-radius:999px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);color:#fff;font-size:.92em;cursor:pointer;transition:transform .2s ease,background .25s ease,box-shadow .25s ease,border-color .25s ease;}' +
        '.ltm-pill-btn.focus,.ltm-pill-btn:hover{background:var(--ltm-accent,#ffc82c);color:#090910;border-color:#fff;transform:scale(1.06);box-shadow:0 0 20px var(--ltm-accent,#ffc82c);}' +

        '.ltm-picker__center{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;width:100%;max-width:68em;}' +
        '.ltm-era-chip{display:inline-flex;align-items:center;gap:.6em;padding:.4em 1.1em;border-radius:999px;border:1px solid var(--ltm-accent,#ffc82c);background:rgba(0,0,0,.35);color:var(--ltm-accent,#ffc82c);font-size:.88em;letter-spacing:.14em;text-transform:uppercase;margin-bottom:.7em;transition:all .35s ease;}' +
        '.ltm-year-stage{display:flex;align-items:center;justify-content:center;gap:.12em;perspective:700px;margin:.05em 0 .12em;}' +
        '.ltm-digit{display:inline-block;font-size:7.6em;font-weight:900;line-height:1;letter-spacing:.04em;color:#ffffff;text-shadow:0 10px 42px var(--ltm-accent-glow,rgba(255,200,44,.45)),0 0 2px rgba(255,255,255,.8);transition:transform .28s cubic-bezier(.22,1,.36,1),opacity .22s ease;}' +
        '.ltm-digit.ltm-flip-up{animation:ltmDigitUp .34s cubic-bezier(.22,1,.36,1);}' +
        '.ltm-digit.ltm-flip-down{animation:ltmDigitDown .34s cubic-bezier(.22,1,.36,1);}' +
        '.ltm-era-caption{font-size:1.15em;opacity:.82;letter-spacing:.04em;margin-bottom:1.35em;min-height:1.4em;transition:opacity .3s ease;}' +

        '.ltm-controls-row{display:flex;align-items:center;justify-content:center;gap:1em;margin-bottom:1.35em;flex-wrap:wrap;}' +
        '.ltm-ctrl-btn{display:inline-flex;align-items:center;gap:.55em;padding:.78em 1.5em;border-radius:.75em;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.18);color:#fff;font-size:1.02em;font-weight:600;cursor:pointer;transition:transform .22s cubic-bezier(.22,1,.36,1),background .25s ease,box-shadow .25s ease;}' +
        '.ltm-ctrl-btn.focus,.ltm-ctrl-btn:hover{background:#ffffff;color:#0b0d18;transform:translateY(-2px) scale(1.06);box-shadow:0 8px 26px rgba(255,255,255,.28);}' +

        /* Временная шкала / ползунок */
        '.ltm-timeline-wrap{width:100%;max-width:54em;padding:.95em 1.4em 1.1em;border-radius:1em;background:rgba(0,0,0,.32);border:1px solid rgba(255,255,255,.14);margin-bottom:1.3em;transition:border-color .25s ease,box-shadow .25s ease,transform .2s ease;}' +
        '.ltm-timeline-wrap.focus{border-color:var(--ltm-accent,#ffc82c);box-shadow:0 0 24px var(--ltm-accent-glow,rgba(255,200,44,.38));transform:scale(1.015);}' +
        '.ltm-timeline__hint{display:flex;justify-content:space-between;font-size:.78em;opacity:.7;margin-bottom:.65em;letter-spacing:.05em;}' +
        '.ltm-timeline__track{position:relative;height:.55em;border-radius:999px;background:rgba(255,255,255,.16);cursor:pointer;}' +
        '.ltm-timeline__fill{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,var(--ltm-accent2,#e63946),var(--ltm-accent,#ffc82c));box-shadow:0 0 12px var(--ltm-accent,#ffc82c);}' +
        '.ltm-timeline__thumb{position:absolute;top:50%;width:1.45em;height:1.45em;border-radius:50%;background:#fff;border:3px solid var(--ltm-accent,#ffc82c);transform:translate(-50%,-50%);box-shadow:0 0 16px var(--ltm-accent,#ffc82c);transition:transform .2s ease;}' +
        '.ltm-timeline-wrap.focus .ltm-timeline__thumb{transform:translate(-50%,-50%) scale(1.22);}' +
        '.ltm-timeline__ticks{display:flex;justify-content:space-between;margin-top:.6em;font-size:.78em;opacity:.65;}' +

        /* Десятилетия для быстрого перехода */
        '.ltm-decades{display:flex;gap:.55em;flex-wrap:wrap;justify-content:center;margin-bottom:1.4em;}' +
        '.ltm-decade-pill{padding:.42em .95em;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);font-size:.86em;color:rgba(255,255,255,.82);cursor:pointer;transition:all .2s ease;}' +
        '.ltm-decade-pill.is-active{border-color:var(--ltm-accent,#ffc82c);color:var(--ltm-accent,#ffc82c);background:rgba(255,255,255,.12);}' +
        '.ltm-decade-pill.focus,.ltm-decade-pill:hover{background:var(--ltm-accent,#ffc82c);color:#0a0b12;transform:scale(1.08);border-color:#fff;}' +

        /* Главная кнопка запуска путешествия */
        '.ltm-launch-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:.75em;padding:1.02em 2.8em;border-radius:999px;background:linear-gradient(120deg,var(--ltm-accent2,#e63946),var(--ltm-accent,#ffc82c));color:#090910;font-size:1.18em;font-weight:800;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;border:2px solid rgba(255,255,255,.45);box-shadow:0 10px 36px var(--ltm-accent-glow,rgba(255,200,44,.42));transition:transform .25s cubic-bezier(.22,1,.36,1),box-shadow .3s ease;}' +
        '.ltm-launch-btn::after{content:"";position:absolute;top:0;left:-120%;width:70%;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-24deg);animation:ltmShimmer 3.2s infinite;}' +
        '.ltm-launch-btn.focus,.ltm-launch-btn:hover{transform:scale(1.08);box-shadow:0 0 42px var(--ltm-accent,#ffc82c),0 0 14px #fff;border-color:#fff;}' +

        '.ltm-picker__footer{position:relative;z-index:2;font-size:.82em;opacity:.55;letter-spacing:.04em;}' +

        /* --- ЭКРАН АНИМАЦИИ ПУТЕШЕСТВИЯ --- */
        '.ltm-warp{position:fixed;inset:0;z-index:40;background:#04050c;overflow:hidden;transition:opacity .45s ease;}' +
        '.ltm-warp__canvas{position:absolute;inset:0;width:100%;height:100%;display:block;}' +
        '.ltm-warp__vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at center,transparent 35%,rgba(0,0,0,.78) 100%);}' +
        '.ltm-warp__portal-wrap{position:absolute;top:50%;left:50%;width:min(68vh,68vw);height:min(68vh,68vw);transform:translate3d(-50%,-50%,0) scale(.5);opacity:0;pointer-events:none;will-change:transform,opacity;}' +
        '.ltm-warp__clock-svg{width:100%;height:100%;filter:drop-shadow(0 0 18px rgba(255,255,255,.35));}' +
        '.ltm-warp__hud{position:absolute;top:50%;left:50%;transform:translate3d(-50%,-50%,0);text-align:center;pointer-events:none;opacity:0;}' +
        '.ltm-warp__stage-label{font-size:.86em;letter-spacing:.26em;text-transform:uppercase;color:rgba(255,255,255,.8);margin-bottom:.45em;text-shadow:0 0 12px rgba(0,0,0,.9);}' +
        '.ltm-warp__counter{font-size:5.4em;font-weight:900;letter-spacing:.08em;color:#fff;text-shadow:0 0 36px rgba(255,255,255,.85),0 0 70px var(--ltm-accent,#38bdf8);line-height:1;}' +
        '.ltm-warp__route{margin-top:.5em;font-size:1em;letter-spacing:.22em;opacity:.78;}' +
        '.ltm-warp__arrival{position:absolute;top:50%;left:50%;transform:translate3d(-50%,-50%,0) scale(1.3);text-align:center;pointer-events:none;opacity:0;will-change:transform,opacity;}' +
        '.ltm-warp__arrival-year{font-size:8.8em;font-weight:900;line-height:.95;letter-spacing:.06em;color:#fff;text-shadow:0 0 40px var(--ltm-accent,#ffc82c),0 0 90px var(--ltm-accent2,#e63946);}' +
        '.ltm-warp__arrival-text{margin-top:.45em;font-size:1.55em;font-weight:700;letter-spacing:.26em;text-transform:uppercase;color:#fff;}' +
        '.ltm-warp__arrival-era{margin-top:.45em;font-size:1.05em;letter-spacing:.12em;color:var(--ltm-accent,#ffc82c);}' +
        '.ltm-warp__flash{position:absolute;inset:0;background:radial-gradient(circle at center,#ffffff 0%,var(--ltm-accent,#ffc82c) 65%,rgba(255,255,255,.9) 100%);opacity:0;pointer-events:none;}' +

        /* --- КИНОЗАЛ ВЫБРАННОГО ГОДА --- */
        '.ltm-hall{position:relative;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;animation:ltmHallEnter .65s cubic-bezier(.22,1,.36,1) both;}' +
        '.ltm-hall__backdrop{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.18;filter:blur(14px) saturate(1.15);transform:scale(1.06);transition:background-image .6s ease,opacity .5s ease;pointer-events:none;z-index:0;}' +
        '.ltm-era-fx{position:absolute;inset:0;pointer-events:none;z-index:3;}' +
        '.ltm-hall__header{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;padding:1.25em 2.4em .95em;gap:1.2em;flex-shrink:0;}' +
        '.ltm-hall__title-group{display:flex;align-items:baseline;gap:1em;flex-wrap:wrap;}' +
        '.ltm-hall__year{font-size:2.9em;font-weight:900;line-height:1;letter-spacing:.05em;animation:ltmTitleGlow 3.6s ease-in-out infinite alternate;}' +
        '.ltm-hall__meta{display:flex;flex-direction:column;gap:.18em;}' +
        '.ltm-hall__era-name{font-size:1.1em;font-weight:700;letter-spacing:.06em;text-transform:uppercase;}' +
        '.ltm-hall__count{font-size:.86em;opacity:.76;}' +
        '.ltm-hall__actions{display:flex;align-items:center;gap:.7em;flex-shrink:0;}' +

        /* Панель превью сфокусированного фильма */
        '.ltm-spotlight{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:1.2em;margin:0 2.4em .7em;padding:.65em 1.15em;border-radius:.65em;background:rgba(0,0,0,.38);border:1px solid rgba(255,255,255,.12);min-height:3.2em;flex-shrink:0;}' +
        '.ltm-spotlight__info{flex:1;min-width:0;}' +
        '.ltm-spotlight__title{font-size:1.05em;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
        '.ltm-spotlight__desc{font-size:.84em;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:.15em;}' +
        '.ltm-spotlight__badge{padding:.3em .75em;border-radius:.45em;font-size:.85em;font-weight:700;background:var(--ltm-accent,#ffc82c);color:#090910;white-space:nowrap;}' +

        /* Прокручиваемое тело с 10 категориями */
        '.ltm-hall__body{position:relative;z-index:4;flex:1;overflow-y:auto;overflow-x:hidden;padding:.4em 2.4em 3.5em;scroll-behavior:smooth;}' +
        '.ltm-hall__body::-webkit-scrollbar{width:6px;}' +
        '.ltm-hall__body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.22);border-radius:3px;}' +

        '.ltm-cat{margin-bottom:1.85em;animation:ltmRowIn .45s ease both;}' +
        '.ltm-cat__head{display:flex;align-items:center;justify-content:space-between;margin-bottom:.75em;}' +
        '.ltm-cat__title{font-size:1.24em;font-weight:700;letter-spacing:.03em;display:flex;align-items:center;gap:.55em;}' +
        '.ltm-cat__badge{font-size:.66em;padding:.22em .62em;border-radius:999px;background:rgba(255,255,255,.12);font-weight:600;letter-spacing:.08em;text-transform:uppercase;}' +
        '.ltm-cat__rail{display:flex;gap:1.05em;overflow-x:auto;overflow-y:visible;padding:.55em .35em 1em;scroll-behavior:smooth;}' +
        '.ltm-cat__rail::-webkit-scrollbar{height:5px;}' +
        '.ltm-cat__rail::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:3px;}' +

        /* Карточка фильма */
        '.ltm-card{position:relative;flex:0 0 11.2em;width:11.2em;cursor:pointer;border-radius:.65em;transition:transform .26s cubic-bezier(.22,1,.36,1),box-shadow .26s ease,border-color .25s ease;outline:none;}' +
        '.ltm-card__poster{position:relative;width:100%;padding-top:148%;border-radius:.6em;overflow:hidden;background:rgba(255,255,255,.07);border:2px solid transparent;transition:border-color .25s ease,box-shadow .25s ease;}' +
        '.ltm-card__img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .42s ease,transform .4s ease;}' +
        '.ltm-card__img.is-loaded{opacity:1;}' +
        '.ltm-card__noimg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:.8em;text-align:center;font-size:.85em;opacity:.65;background:linear-gradient(145deg,rgba(255,255,255,.08),rgba(0,0,0,.4));}' +
        '.ltm-card__rate{position:absolute;top:.45em;right:.45em;padding:.18em .48em;border-radius:.35em;background:rgba(0,0,0,.76);color:#ffd166;font-size:.78em;font-weight:800;backdrop-filter:blur(4px);}' +
        '.ltm-card__tag{position:absolute;bottom:.45em;left:.45em;padding:.15em .45em;border-radius:.3em;background:rgba(0,0,0,.74);color:#fff;font-size:.66em;letter-spacing:.08em;text-transform:uppercase;}' +
        '.ltm-card__title{margin-top:.5em;font-size:.9em;font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}' +
        '.ltm-card__sub{font-size:.76em;opacity:.62;margin-top:.15em;}' +
        '.ltm-card.focus,.ltm-card:hover{transform:translateY(-6px) scale(1.06);z-index:6;}' +
        '.ltm-card.focus .ltm-card__poster,.ltm-card:hover .ltm-card__poster{border-color:var(--ltm-accent,#ffc82c);box-shadow:0 12px 28px rgba(0,0,0,.65),0 0 22px var(--ltm-accent-glow,rgba(255,200,44,.5));}' +
        '.ltm-card.focus .ltm-card__img,.ltm-card:hover .ltm-card__img{transform:scale(1.04);}' +

        /* Скелетон загрузки и пустые состояния */
        '.ltm-skel{flex:0 0 11.2em;width:11.2em;height:16.6em;border-radius:.6em;background:linear-gradient(110deg,rgba(255,255,255,.05) 25%,rgba(255,255,255,.14) 50%,rgba(255,255,255,.05) 75%);background-size:200% 100%;animation:ltmSkel 1.4s infinite linear;}' +
        '.ltm-empty{padding:1.6em 1.2em;border-radius:.8em;background:rgba(255,255,255,.05);border:1px dashed rgba(255,255,255,.2);text-align:center;opacity:.85;}' +
        '.ltm-error-box{margin:2em auto;max-width:34em;padding:2em;border-radius:1em;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);text-align:center;}' +

        /* ====================================================================
         * 7 УНИКАЛЬНЫХ ВИЗУАЛЬНЫХ КОНЦЕПЦИЙ ЭПОХ
         * ==================================================================== */

        /* 1. 1950–1960: Ретро-кинотеатр, тёплая плёнка, перфорация, классическая типографика */
        '.ltm-hall.era-50s{background:linear-gradient(180deg,#1a1109 0%,#2b1a0e 48%,#140c06 100%);font-family:Georgia,"Times New Roman",serif;color:#f5e6cc;}' +
        '.ltm-hall.era-50s .ltm-era-fx{background-image:repeating-linear-gradient(90deg,transparent 0 28px,rgba(226,181,104,.22) 28px 42px),radial-gradient(circle at 50% 0%,rgba(255,220,150,.14),transparent 65%);background-size:100% 12px,100% 100%;background-repeat:repeat-x,no-repeat;box-shadow:inset 0 0 120px rgba(0,0,0,.82);}' +
        '.ltm-hall.era-50s .ltm-hall__header{border-bottom:2px double rgba(226,181,104,.55);background:linear-gradient(180deg,rgba(46,24,10,.92),rgba(26,17,9,.65));}' +
        '.ltm-hall.era-50s .ltm-hall__year{color:#e2b568;text-shadow:0 2px 18px rgba(226,181,104,.45);}' +
        '.ltm-hall.era-50s .ltm-card__poster{border-radius:.2em;box-shadow:inset 0 0 0 2px rgba(226,181,104,.28);filter:sepia(.16) contrast(1.05);}' +
        '.ltm-hall.era-50s .ltm-cat__title{border-left:4px solid #e2b568;padding-left:.55em;letter-spacing:.08em;text-transform:uppercase;}' +

        /* 2. 1970: Винтажная эстетика, тёплая палитра, плёночное зерно, атмосфера старого кино */
        '.ltm-hall.era-70s{background:radial-gradient(circle at 20% 0%,#462511 0%,#1f140c 58%,#130c08 100%);color:#fcebd2;}' +
        '.ltm-hall.era-70s .ltm-era-fx{background:repeating-radial-gradient(circle at 18% 30%,rgba(255,214,153,.03) 0 1px,transparent 1px 4px);box-shadow:inset 0 0 110px rgba(20,8,0,.78);}' +
        '.ltm-hall.era-70s .ltm-hall__header{border-bottom:4px solid #f09336;box-shadow:0 4px 0 #c94c24;background:rgba(32,18,9,.85);}' +
        '.ltm-hall.era-70s .ltm-hall__year{color:#f09336;font-style:italic;text-shadow:3px 3px 0 #7a2810;}' +
        '.ltm-hall.era-70s .ltm-card__poster{border-radius:.95em;filter:contrast(1.04) saturate(1.1) sepia(.08);}' +
        '.ltm-hall.era-70s .ltm-cat__badge{background:#c94c24;color:#fff;}' +

        /* 3. 1980: VHS-эстетика, CRT-сканлайны, неон, лёгкие аналоговые помехи */
        '.ltm-hall.era-80s{background:linear-gradient(180deg,#090318 0%,#1a0736 52%,#0b031d 100%);color:#f5f0ff;}' +
        '.ltm-hall.era-80s .ltm-era-fx{background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 3px),linear-gradient(180deg,transparent 75%,rgba(255,46,151,.12) 100%);animation:ltmCrtFlicker 6s infinite;}' +
        '.ltm-hall.era-80s .ltm-hall__header{border-bottom:2px solid #00e5ff;box-shadow:0 0 24px rgba(0,229,255,.35);background:rgba(12,4,30,.85);}' +
        '.ltm-hall.era-80s .ltm-hall__year{color:#00e5ff;font-family:"Courier New",monospace;text-shadow:0 0 18px #00e5ff,3px 0 #ff2e97,-2px 0 #a855f7;}' +
        '.ltm-hall.era-80s .ltm-hall__era-name{color:#ff2e97;font-family:"Courier New",monospace;}' +
        '.ltm-hall.era-80s .ltm-card__poster{border-radius:.25em;border:1px solid rgba(0,229,255,.35);}' +
        '.ltm-hall.era-80s .ltm-card.focus .ltm-card__poster{border-color:#ff2e97;box-shadow:0 0 24px rgba(255,46,151,.75),0 0 12px rgba(0,229,255,.7);}' +
        '.ltm-hall.era-80s .ltm-cat__title{color:#00e5ff;text-shadow:0 0 10px rgba(0,229,255,.5);font-family:"Courier New",monospace;text-transform:uppercase;}' +

        /* 4. 1990: Атмосфера видеосалонов, VHS-кассеты, старые телевизоры, постеры 90-х */
        '.ltm-hall.era-90s{background:linear-gradient(145deg,#0a1026 0%,#161c3d 55%,#120d21 100%);color:#f8fafc;}' +
        '.ltm-hall.era-90s .ltm-era-fx{background:repeating-linear-gradient(0deg,rgba(0,0,0,.12) 0 2px,transparent 2px 5px);box-shadow:inset 0 0 95px rgba(0,0,0,.72);}' +
        '.ltm-hall.era-90s .ltm-hall__header{border-bottom:3px solid #ffc82c;background:linear-gradient(90deg,#11183a,#24112b);}' +
        '.ltm-hall.era-90s .ltm-hall__year{color:#ffc82c;text-shadow:4px 4px 0 #e63946;letter-spacing:.08em;}' +
        '.ltm-hall.era-90s .ltm-card{background:rgba(10,14,32,.72);padding:.35em;border-radius:.45em;border:1px solid rgba(255,200,44,.22);}' +
        '.ltm-hall.era-90s .ltm-card__tag{background:#ffc82c;color:#0a1026;font-weight:800;}' +
        '.ltm-hall.era-90s .ltm-cat__title{background:linear-gradient(90deg,rgba(230,57,70,.28),transparent);padding:.22em .7em;border-left:4px solid #ffc82c;border-radius:.2em;}' +

        /* 5. 2000: DVD-меню, серебристые элементы, глянец, ранний цифровой интерфейс */
        '.ltm-hall.era-00s{background:linear-gradient(180deg,#0c1c30 0%,#162e4a 45%,#091320 100%);color:#eef6ff;}' +
        '.ltm-hall.era-00s .ltm-era-fx{background:linear-gradient(135deg,rgba(255,255,255,.07) 0%,transparent 36%,rgba(91,192,255,.06) 100%);}' +
        '.ltm-hall.era-00s .ltm-hall__header{background:linear-gradient(180deg,rgba(220,235,252,.22) 0%,rgba(95,130,170,.16) 50%,rgba(22,42,68,.85) 100%);border-bottom:1px solid rgba(210,230,255,.45);box-shadow:0 4px 20px rgba(0,0,0,.4);}' +
        '.ltm-hall.era-00s .ltm-hall__year{background:linear-gradient(180deg,#ffffff 0%,#a9c6e8 55%,#5bc0ff 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 2px 10px rgba(91,192,255,.45));}' +
        '.ltm-hall.era-00s .ltm-pill-btn,.ltm-hall.era-00s .ltm-spotlight{background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,.06));border-color:rgba(200,224,255,.35);}' +
        '.ltm-hall.era-00s .ltm-card__poster{border-radius:.55em;box-shadow:0 6px 18px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.45);}' +

        /* 6. 2010: Глянцевый дизайн, градиенты, минимализм первых стримингов */
        '.ltm-hall.era-10s{background:linear-gradient(135deg,#07131a 0%,#0d2233 55%,#091622 100%);color:#f1f5f9;}' +
        '.ltm-hall.era-10s .ltm-era-fx{background:radial-gradient(ellipse at 85% 10%,rgba(45,212,191,.13),transparent 52%);}' +
        '.ltm-hall.era-10s .ltm-hall__header{background:rgba(7,19,26,.78);backdrop-filter:blur(10px);border-bottom:1px solid rgba(45,212,191,.28);}' +
        '.ltm-hall.era-10s .ltm-hall__year{color:#2dd4bf;font-weight:800;}' +
        '.ltm-hall.era-10s .ltm-card__poster{border-radius:.75em;}' +

        /* 7. 2020–2026: Современный кинематографический интерфейс, крупные постеры, мягкие градиенты */
        '.ltm-hall.era-20s{background:radial-gradient(circle at 80% 0%,#1f183d 0%,#0a0a12 58%,#06060b 100%);color:#ffffff;}' +
        '.ltm-hall.era-20s .ltm-era-fx{background:radial-gradient(circle at 12% 88%,rgba(167,139,250,.12),transparent 50%);}' +
        '.ltm-hall.era-20s .ltm-hall__header{background:linear-gradient(180deg,rgba(10,10,18,.9),rgba(10,10,18,.45));backdrop-filter:blur(14px);}' +
        '.ltm-hall.era-20s .ltm-hall__year{background:linear-gradient(90deg,#ffffff,#c4b5fd,#f59e0b);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}' +
        '.ltm-hall.era-20s .ltm-card{flex:0 0 12.6em;width:12.6em;}' +
        '.ltm-hall.era-20s .ltm-card__poster{border-radius:.95em;box-shadow:0 12px 26px rgba(0,0,0,.48);}' +

        /* --- Анимации Keyframes --- */
        '@keyframes ltmFadeIn{from{opacity:0;transform:scale(1.02);}to{opacity:1;transform:scale(1);}}' +
        '@keyframes ltmHallEnter{from{opacity:0;transform:scale(1.03);}to{opacity:1;transform:scale(1);}}' +
        '@keyframes ltmRowIn{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}' +
        '@keyframes ltmDigitUp{0%{opacity:0;transform:translateY(24px) rotateX(-40deg) scale(.86);}100%{opacity:1;transform:translateY(0) rotateX(0) scale(1);}}' +
        '@keyframes ltmDigitDown{0%{opacity:0;transform:translateY(-24px) rotateX(40deg) scale(.86);}100%{opacity:1;transform:translateY(0) rotateX(0) scale(1);}}' +
        '@keyframes ltmSlowSpin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}' +
        '@keyframes ltmShimmer{0%{left:-120%;}45%{left:140%;}100%{left:140%;}}' +
        '@keyframes ltmSkel{0%{background-position:200% 0;}100%{background-position:-200% 0;}}' +
        '@keyframes ltmTitleGlow{from{filter:brightness(1);}to{filter:brightness(1.18);}}' +
        '@keyframes ltmCrtFlicker{0%,96%,100%{opacity:.95;}97%{opacity:.82;}98%{opacity:1;}}' +

        /* --- Адаптивность для мобильных и малых экранов --- */
        '@media screen and (max-width: 720px){' +
            '.ltm-picker{padding:1.2em 1.1em 1.4em;}' +
            '.ltm-digit{font-size:4.6em;}' +
            '.ltm-launch-btn{padding:.85em 1.7em;font-size:1em;}' +
            '.ltm-hall__header{padding:.9em 1.1em;flex-wrap:wrap;}' +
            '.ltm-hall__year{font-size:2.1em;}' +
            '.ltm-spotlight{margin:0 1.1em .6em;}' +
            '.ltm-hall__body{padding:.4em 1.1em 3em;}' +
            '.ltm-card,.ltm-hall.era-20s .ltm-card{flex:0 0 8.8em;width:8.8em;}' +
            '.ltm-warp__counter{font-size:3.4em;}' +
            '.ltm-warp__arrival-year{font-size:5.2em;}' +
            '.ltm-warp__arrival-text{font-size:1.05em;letter-spacing:.14em;}' +
        '}';

        var style = document.createElement('style');
        style.id = 'ltm-plugin-styles';
        style.type = 'text/css';
        style.appendChild(document.createTextNode(css));
        document.head.appendChild(style);
    }

    /* ========================================================================
     * SVG-ИКОНКА ВРЕМЕННОГО ПОРТАЛА / ЧАСОВ
     * ======================================================================== */
    var PORTAL_ICON_SVG = '' +
        '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 2.2"/>' +
            '<circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="1.4" opacity="0.75"/>' +
            '<path d="M12 7.2V12L15.4 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<circle cx="12" cy="12" r="1.4" fill="currentColor"/>' +
        '</svg>';

    /* ========================================================================
     * ОСНОВНОЙ КОМПОНЕНТ LAMPA: LAMPA TIME MACHINE
     * ======================================================================== */
    function TimeMachineComponent(object) {
        var self = this;
        var root = $('<div class="ltm-root"></div>');
        var sound = new SoundEngine();
        var tmdb = new TmdbYearService();
        var warp = new TimeWarpEngine(root, sound);

        var cfg = getConfig();
        var initialYear = (object && object.year)
            ? clampYear(object.year)
            : (cfg.rememberYear ? clampYear(storageGet(STORAGE_KEYS.lastYear, DEFAULT_YEAR)) : DEFAULT_YEAR);

        var state = {
            mode: (object && object.startInHall) ? 'hall' : 'picker', // 'picker' | 'travel' | 'hall'
            year: initialYear,
            lastFocusedEl: null,
            hallData: null,
            destroyed: false,
            timers: []
        };

        function addTimer(fn, ms) {
            var id = setTimeout(function () {
                if (!state.destroyed) fn();
            }, ms);
            state.timers.push(id);
            return id;
        }

        function clearTimers() {
            for (var i = 0; i < state.timers.length; i++) {
                clearTimeout(state.timers[i]);
            }
            state.timers = [];
        }

        function applyEraCssVars(era) {
            var el = root[0];
            if (!el) return;
            el.style.setProperty('--ltm-accent', era.accent);
            el.style.setProperty('--ltm-accent2', era.accent2);
            el.style.setProperty('--ltm-bg1', era.bg1);
            el.style.setProperty('--ltm-bg2', era.bg2);
            el.style.setProperty('--ltm-accent-glow', era.accent + '66');
        }

        function syncFxClass() {
            var c = getConfig();
            if (c.fx) root.removeClass('ltm-no-fx');
            else root.addClass('ltm-no-fx');
        }

        function openSettingsModal() {
            var c = getConfig();
            var items = [
                {
                    title: 'Звуковое сопровождение: ' + (c.sound ? 'Вкл' : 'Выкл'),
                    action: 'toggle_sound'
                },
                {
                    title: 'Качество анимации: ' + (storageGet(STORAGE_KEYS.quality, 'auto') === 'auto' ? 'Авто' : c.quality.toUpperCase()),
                    action: 'cycle_quality'
                },
                {
                    title: 'Упрощённый режим (слабые ТВ): ' + (c.lite ? 'Вкл' : 'Выкл'),
                    action: 'toggle_lite'
                },
                {
                    title: 'Визуальные эффекты эпох: ' + (getBoolSetting(STORAGE_KEYS.fx, true) ? 'Вкл' : 'Выкл'),
                    action: 'toggle_fx'
                },
                {
                    title: 'Длительность путешествия: ' + (c.durationMs / 1000).toFixed(1) + ' сек',
                    action: 'cycle_duration'
                },
                {
                    title: 'Запоминать последний год: ' + (c.rememberYear ? 'Вкл' : 'Выкл'),
                    action: 'toggle_remember'
                }
            ];

            if (window.Lampa && Lampa.Select && Lampa.Select.show) {
                Lampa.Select.show({
                    title: 'Настройки Машины времени',
                    items: items,
                    onSelect: function (a) {
                        if (a.action === 'toggle_sound') storageSet(STORAGE_KEYS.sound, !c.sound);
                        if (a.action === 'toggle_lite') storageSet(STORAGE_KEYS.lite, !c.lite);
                        if (a.action === 'toggle_fx') storageSet(STORAGE_KEYS.fx, !getBoolSetting(STORAGE_KEYS.fx, true));
                        if (a.action === 'toggle_remember') storageSet(STORAGE_KEYS.remember, !c.rememberYear);
                        if (a.action === 'cycle_quality') {
                            var order = ['auto', 'high', 'medium', 'low'];
                            var cur = String(storageGet(STORAGE_KEYS.quality, 'auto'));
                            var next = order[(order.indexOf(cur) + 1) % order.length];
                            storageSet(STORAGE_KEYS.quality, next);
                        }
                        if (a.action === 'cycle_duration') {
                            var durs = ['5', '6.5', '8'];
                            var curD = String(storageGet(STORAGE_KEYS.duration, '6.5'));
                            var nextD = durs[(durs.indexOf(curD) + 1) % durs.length];
                            storageSet(STORAGE_KEYS.duration, nextD);
                        }
                        syncFxClass();
                        if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Настройка обновлена');
                        bindController();
                    },
                    onBack: function () {
                        bindController();
                    }
                });
            }
        }

        function openManualYearInput() {
            if (window.Lampa && Lampa.Input && typeof Lampa.Input.edit === 'function') {
                Lampa.Input.edit({
                    title: 'Введите год (' + MIN_YEAR + '–' + MAX_YEAR + ')',
                    value: String(state.year),
                    free: true,
                    nosave: true
                }, function (val) {
                    if (val) {
                        var parsed = parseInt(String(val).replace(/[^\d]/g, ''), 10);
                        if (!isNaN(parsed)) {
                            updatePickerYear(clampYear(parsed));
                        }
                    }
                    bindController();
                });
            } else if (window.Lampa && Lampa.Select && Lampa.Select.show) {
                var list = [];
                for (var y = MAX_YEAR; y >= MIN_YEAR; y--) {
                    list.push({ title: String(y) + ' — ' + getEraByYear(y).decadeLabel, year: y, selected: y === state.year });
                }
                Lampa.Select.show({
                    title: 'Выберите год',
                    items: list,
                    onSelect: function (item) {
                        updatePickerYear(item.year);
                        bindController();
                    },
                    onBack: function () {
                        bindController();
                    }
                });
            }
        }

        /* --------------------------------------------------------------------
         * ЭКРАН 1: ВЫБОР ГОДА (1950–2026)
         * -------------------------------------------------------------------- */
        function renderPicker() {
            state.mode = 'picker';
            warp.stop();
            syncFxClass();
            var era = getEraByYear(state.year);
            applyEraCssVars(era);

            var digits = String(state.year).split('');
            var pct = ((state.year - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;

            var decadesHtml = '';
            var decadeSamples = [
                { label: '1950-е', year: 1958 },
                { label: '1960-е', year: 1966 },
                { label: '1970-е', year: 1975 },
                { label: '1980-е', year: 1985 },
                { label: '1990-е', year: 1998 },
                { label: '2000-е', year: 2005 },
                { label: '2010-е', year: 2014 },
                { label: '2020-е', year: 2024 }
            ];
            for (var d = 0; d < decadeSamples.length; d++) {
                var ds = decadeSamples[d];
                var activeCls = (Math.floor(state.year / 10) === Math.floor(ds.year / 10)) ? ' is-active' : '';
                decadesHtml += '<div class="ltm-decade-pill selector' + activeCls + '" data-jump-year="' + ds.year + '">' + ds.label + '</div>';
            }

            var html = '' +
                '<div class="ltm-picker">' +
                    '<div class="ltm-picker__ambient"></div>' +
                    '<div class="ltm-picker__top">' +
                        '<div class="ltm-brand">' +
                            '<div class="ltm-brand__icon">' + PORTAL_ICON_SVG + '</div>' +
                            '<div>' +
                                '<div class="ltm-brand__title">Lampa Time Machine</div>' +
                                '<div class="ltm-brand__sub">Кинематографическое путешествие во времени</div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="ltm-top-actions">' +
                            '<div class="ltm-pill-btn selector ltm-btn-settings">⚙ Настройки</div>' +
                            '<div class="ltm-pill-btn selector ltm-btn-exit">✕ Выход</div>' +
                        '</div>' +
                    '</div>' +

                    '<div class="ltm-picker__center">' +
                        '<div class="ltm-era-chip">' +
                            '<span class="ltm-era-chip__badge">' + escapeHtml(era.badge) + '</span>' +
                            '<span>•</span>' +
                            '<span class="ltm-era-chip__name">' + escapeHtml(era.title) + '</span>' +
                        '</div>' +

                        '<div class="ltm-year-stage" aria-label="Выбранный год">' +
                            '<span class="ltm-digit" data-pos="0">' + digits[0] + '</span>' +
                            '<span class="ltm-digit" data-pos="1">' + digits[1] + '</span>' +
                            '<span class="ltm-digit" data-pos="2">' + digits[2] + '</span>' +
                            '<span class="ltm-digit" data-pos="3">' + digits[3] + '</span>' +
                        '</div>' +

                        '<div class="ltm-era-caption">' + escapeHtml(era.subtitle) + '</div>' +

                        '<div class="ltm-controls-row">' +
                            '<div class="ltm-ctrl-btn selector ltm-btn-prev">◀ Предыдущий год</div>' +
                            '<div class="ltm-ctrl-btn selector ltm-btn-manual">⌨ Выбрать год вручную</div>' +
                            '<div class="ltm-ctrl-btn selector ltm-btn-next">Следующий год ▶</div>' +
                        '</div>' +

                        '<div class="ltm-timeline-wrap selector ltm-timeline" tabindex="0">' +
                            '<div class="ltm-timeline__hint">' +
                                '<span>ВРЕМЕННАЯ ШКАЛА (' + MIN_YEAR + '–' + MAX_YEAR + ')</span>' +
                                '<span>◀ / ▶ на пульте или клик по шкале</span>' +
                            '</div>' +
                            '<div class="ltm-timeline__track">' +
                                '<div class="ltm-timeline__fill" style="width:' + pct.toFixed(2) + '%"></div>' +
                                '<div class="ltm-timeline__thumb" style="left:' + pct.toFixed(2) + '%"></div>' +
                            '</div>' +
                            '<div class="ltm-timeline__ticks">' +
                                '<span>1950</span><span>1965</span><span>1980</span><span>1995</span><span>2010</span><span>2026</span>' +
                            '</div>' +
                        '</div>' +

                        '<div class="ltm-decades">' + decadesHtml + '</div>' +

                        '<div class="ltm-launch-btn selector ltm-btn-launch">' +
                            '<span>✦ ОТПРАВИТЬСЯ В ПУТЕШЕСТВИЕ ✦</span>' +
                        '</div>' +
                    '</div>' +

                    '<div class="ltm-picker__footer">Выберите год от 1950 до 2026 • Нажмите «Отправиться в путешествие», чтобы активировать портал</div>' +
                '</div>';

            root.html(html);

            // Привязка обработчиков (пульт hover:enter + мышь/тач)
            root.find('.ltm-btn-prev').on('hover:enter', function () {
                sound.playClick();
                updatePickerYear(state.year - 1);
            });
            root.find('.ltm-btn-next').on('hover:enter', function () {
                sound.playClick();
                updatePickerYear(state.year + 1);
            });
            root.find('.ltm-btn-manual').on('hover:enter', function () {
                sound.playClick();
                openManualYearInput();
            });
            root.find('.ltm-btn-settings').on('hover:enter', function () {
                sound.playClick();
                openSettingsModal();
            });
            root.find('.ltm-btn-exit').on('hover:enter', function () {
                self.back();
            });
            root.find('.ltm-btn-launch').on('hover:enter', function () {
                startJourney(state.year);
            });
            root.find('.ltm-decade-pill').on('hover:enter', function () {
                var jy = parseInt($(this).attr('data-jump-year'), 10);
                sound.playClick();
                updatePickerYear(jy);
            });

            // Интерактивный клик/перетаскивание по временной шкале (мышь/сенсор)
            var track = root.find('.ltm-timeline__track');
            var dragging = false;
            function pickFromClientX(clientX) {
                var rect = track[0].getBoundingClientRect();
                if (!rect || rect.width <= 0) return;
                var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
                var nextY = Math.round(MIN_YEAR + ratio * (MAX_YEAR - MIN_YEAR));
                if (nextY !== state.year) updatePickerYear(nextY);
            }
            track.on('mousedown', function (e) {
                dragging = true;
                pickFromClientX(e.clientX);
            });
            track.on('touchstart', function (e) {
                if (e.originalEvent && e.originalEvent.touches && e.originalEvent.touches[0]) {
                    pickFromClientX(e.originalEvent.touches[0].clientX);
                }
            });
            track.on('touchmove', function (e) {
                if (e.originalEvent && e.originalEvent.touches && e.originalEvent.touches[0]) {
                    pickFromClientX(e.originalEvent.touches[0].clientX);
                }
            });
            root.find('.ltm-picker').on('mousemove', function (e) {
                if (dragging) pickFromClientX(e.clientX);
            }).on('mouseup mouseleave', function () {
                dragging = false;
            });

            // Отслеживание фокуса для контроллера
            root.find('.selector').on('hover:focus', function (e) {
                state.lastFocusedEl = e.currentTarget;
            });

            state.lastFocusedEl = root.find('.ltm-btn-launch')[0];
            bindController();
        }

        function updatePickerYear(newYear) {
            var target = clampYear(newYear);
            if (target === state.year) return;
            var dir = target > state.year ? 'up' : 'down';
            var oldStr = String(state.year);
            var newStr = String(target);
            state.year = target;

            if (getConfig().rememberYear) {
                storageSet(STORAGE_KEYS.lastYear, target);
            }

            var era = getEraByYear(target);
            applyEraCssVars(era);

            var digits = root.find('.ltm-digit');
            for (var i = 0; i < 4; i++) {
                if (oldStr.charAt(i) !== newStr.charAt(i)) {
                    var dEl = digits.eq(i);
                    dEl.removeClass('ltm-flip-up ltm-flip-down');
                    if (dEl[0]) void dEl[0].offsetWidth;
                    dEl.text(newStr.charAt(i)).addClass(dir === 'up' ? 'ltm-flip-up' : 'ltm-flip-down');
                }
            }

            root.find('.ltm-era-chip__badge').text(era.badge);
            root.find('.ltm-era-chip__name').text(era.title);
            root.find('.ltm-era-caption').text(era.subtitle);

            var pct = ((target - MIN_YEAR) / (MAX_YEAR - MIN_YEAR)) * 100;
            root.find('.ltm-timeline__fill').css('width', pct.toFixed(2) + '%');
            root.find('.ltm-timeline__thumb').css('left', pct.toFixed(2) + '%');

            var activeDecade = Math.floor(target / 10);
            root.find('.ltm-decade-pill').each(function () {
                var jy = parseInt($(this).attr('data-jump-year'), 10);
                if (Math.floor(jy / 10) === activeDecade) $(this).addClass('is-active');
                else $(this).removeClass('is-active');
            });
        }

        /* --------------------------------------------------------------------
         * ЭКРАН 2: ПУТЕШЕСТВИЕ ВО ВРЕМЕНИ (5–8 СЕКУНД) + ПРЕДЗАГРУЗКА TMDB
         * -------------------------------------------------------------------- */
        function startJourney(targetYear) {
            var y = clampYear(targetYear);
            state.year = y;
            state.mode = 'travel';
            if (getConfig().rememberYear) storageSet(STORAGE_KEYS.lastYear, y);

            var era = getEraByYear(y);
            applyEraCssVars(era);

            // Предзагрузка данных выбранного года параллельно с анимацией путешествия!
            var preloaded = {
                categories: [],
                summary: null
            };
            tmdb.clear();
            tmdb.loadYear(y, function (catData) {
                preloaded.categories[catData.index] = catData;
            }, function (summary) {
                preloaded.summary = summary;
            });

            var fromYear = new Date().getFullYear();
            if (fromYear < MAX_YEAR) fromYear = MAX_YEAR;
            if (fromYear === y) fromYear = MIN_YEAR;

            bindController();
            warp.start(fromYear, y, function () {
                if (state.destroyed || state.mode !== 'travel') return;
                renderHall(y, preloaded);
            });
        }

        /* --------------------------------------------------------------------
         * ЭКРАН 3: КИНОЗАЛ ВЫБРАННОГО ГОДА (7 СТИЛЕЙ ЭПОХ + 10 КАТЕГОРИЙ)
         * -------------------------------------------------------------------- */
        function openLampaCard(item) {
            if (!item || !item.id) return;
            var isTv = item._ltm_media === 'tv' || (!item.title && !!item.name);
            try {
                Lampa.Activity.push({
                    url: '',
                    component: 'full',
                    id: item.id,
                    method: isTv ? 'tv' : 'movie',
                    card: item,
                    source: 'tmdb'
                });
            } catch (e) {
                if (Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Не удалось открыть карточку фильма');
                }
            }
        }

        function createMovieCardEl(item, era) {
            var isTv = item._ltm_media === 'tv';
            var title = isTv ? (item.name || item.original_name) : (item.title || item.original_title);
            var dateStr = isTv ? (item.first_air_date || '') : (item.release_date || '');
            var releaseYear = dateStr ? dateStr.slice(0, 4) : String(state.year);
            var vote = item.vote_average ? Number(item.vote_average).toFixed(1) : '';
            var posterUrl = getPosterUrl(item.poster_path, 'w342');

            var card = $(
                '<div class="ltm-card selector" tabindex="0">' +
                    '<div class="ltm-card__poster">' +
                        (posterUrl
                            ? '<img class="ltm-card__img" alt=""/>'
                            : '<div class="ltm-card__noimg">' + escapeHtml(title) + '</div>') +
                        (vote && vote !== '0.0' ? '<div class="ltm-card__rate">★ ' + vote + '</div>' : '') +
                        '<div class="ltm-card__tag">' + (isTv ? 'СЕРИАЛ' : escapeHtml(era.badge)) + '</div>' +
                    '</div>' +
                    '<div class="ltm-card__title">' + escapeHtml(title) + '</div>' +
                    '<div class="ltm-card__sub">' + escapeHtml(releaseYear) + (isTv ? ' • ТВ' : ' • Кино') + '</div>' +
                '</div>'
            );

            if (posterUrl) {
                var img = card.find('.ltm-card__img')[0];
                img.onload = function () {
                    img.className += ' is-loaded';
                };
                img.onerror = function () {
                    $(img).replaceWith('<div class="ltm-card__noimg">' + escapeHtml(title) + '</div>');
                };
                img.src = posterUrl;
            }

            card.on('hover:focus', function (e) {
                state.lastFocusedEl = e.currentTarget;
                updateSpotlight(item);
                scrollCardIntoView(e.currentTarget);
            });

            card.on('hover:enter', function () {
                sound.playClick();
                openLampaCard(item);
            });

            return card;
        }

        function updateSpotlight(item) {
            if (!item) return;
            var isTv = item._ltm_media === 'tv';
            var title = isTv ? (item.name || item.original_name) : (item.title || item.original_title);
            var desc = item.overview ? item.overview : 'Нажмите OK, чтобы открыть полную карточку Lampa, трейлеры и источники просмотра.';
            var rate = item.vote_average ? '★ ' + Number(item.vote_average).toFixed(1) : (isTv ? 'СЕРИАЛ' : String(state.year));

            root.find('.ltm-spotlight__title').text(title);
            root.find('.ltm-spotlight__desc').text(desc);
            root.find('.ltm-spotlight__badge').text(rate);

            if (getConfig().fx && item.backdrop_path) {
                var bgUrl = getBackdropUrl(item.backdrop_path);
                if (bgUrl) {
                    root.find('.ltm-hall__backdrop').css('background-image', 'url("' + bgUrl + '")');
                }
            }
        }

        function scrollCardIntoView(el) {
            try {
                var body = root.find('.ltm-hall__body')[0];
                var rail = $(el).closest('.ltm-cat__rail')[0];
                if (rail) {
                    var targetLeft = el.offsetLeft - (rail.clientWidth * 0.5) + (el.clientWidth * 0.5);
                    rail.scrollLeft = Math.max(0, targetLeft);
                }
                if (body) {
                    var catEl = $(el).closest('.ltm-cat')[0];
                    if (catEl) {
                        var targetTop = catEl.offsetTop - 28;
                        body.scrollTop = Math.max(0, targetTop);
                    }
                }
            } catch (e) {}
        }

        function renderHall(year, preloaded) {
            state.mode = 'hall';
            state.year = clampYear(year);
            syncFxClass();
            var era = getEraByYear(state.year);
            applyEraCssVars(era);

            var catsSkeletonHtml = '';
            for (var i = 0; i < CATEGORIES.length; i++) {
                var cat = CATEGORIES[i];
                catsSkeletonHtml += '' +
                    '<div class="ltm-cat" data-cat-id="' + cat.id + '">' +
                        '<div class="ltm-cat__head">' +
                            '<div class="ltm-cat__title">' + escapeHtml(cat.title) + ' <span class="ltm-cat__badge">загрузка…</span></div>' +
                        '</div>' +
                        '<div class="ltm-cat__rail">' +
                            '<div class="ltm-skel"></div><div class="ltm-skel"></div><div class="ltm-skel"></div><div class="ltm-skel"></div><div class="ltm-skel"></div>' +
                        '</div>' +
                    '</div>';
            }

            var html = '' +
                '<div class="ltm-hall ' + era.id + '">' +
                    '<div class="ltm-hall__backdrop"></div>' +
                    '<div class="ltm-era-fx"></div>' +
                    '<div class="ltm-hall__header">' +
                        '<div class="ltm-hall__title-group">' +
                            '<div class="ltm-hall__year">' + state.year + '</div>' +
                            '<div class="ltm-hall__meta">' +
                                '<div class="ltm-hall__era-name">' + escapeHtml(era.title) + ' • ' + escapeHtml(era.badge) + '</div>' +
                                '<div class="ltm-hall__count">Загрузка каталога ' + state.year + ' года…</div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="ltm-hall__actions">' +
                            '<div class="ltm-pill-btn selector ltm-btn-back-picker">◀ Выбрать другой год</div>' +
                            '<div class="ltm-pill-btn selector ltm-btn-hall-settings">⚙</div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="ltm-spotlight">' +
                        '<div class="ltm-spotlight__info">' +
                            '<div class="ltm-spotlight__title">Кинозал ' + state.year + ' года</div>' +
                            '<div class="ltm-spotlight__desc">' + escapeHtml(era.subtitle) + '</div>' +
                        '</div>' +
                        '<div class="ltm-spotlight__badge">' + escapeHtml(era.decadeLabel) + '</div>' +
                    '</div>' +
                    '<div class="ltm-hall__body">' + catsSkeletonHtml + '</div>' +
                '</div>';

            root.html(html);

            root.find('.ltm-btn-back-picker').on('hover:enter', function () {
                sound.playClick();
                tmdb.clear();
                renderPicker();
            });
            root.find('.ltm-btn-hall-settings').on('hover:enter', function () {
                sound.playClick();
                openSettingsModal();
            });
            root.find('.ltm-pill-btn').on('hover:focus', function (e) {
                state.lastFocusedEl = e.currentTarget;
            });

            var firstCardFocused = false;

            function populateCategory(catData) {
                if (state.destroyed || state.mode !== 'hall') return;
                var catEl = root.find('.ltm-cat[data-cat-id="' + catData.id + '"]');
                if (!catEl.length) return;
                var rail = catEl.find('.ltm-cat__rail').empty();
                var badge = catEl.find('.ltm-cat__badge');

                if (catData.items && catData.items.length) {
                    badge.text(catData.items.length + ' шт.');
                    for (var j = 0; j < catData.items.length; j++) {
                        var cardEl = createMovieCardEl(catData.items[j], era);
                        rail.append(cardEl);
                        if (!firstCardFocused && j === 0) {
                            firstCardFocused = true;
                            state.lastFocusedEl = cardEl[0];
                            updateSpotlight(catData.items[0]);
                        }
                    }
                } else {
                    badge.text('0');
                    rail.append('<div class="ltm-empty">В ' + state.year + ' году по категории «' + escapeHtml(catData.title) + '» данные TMDB отсутствуют.</div>');
                }
                refreshCollection();
            }

            function finishSummary(summary) {
                if (state.destroyed || state.mode !== 'hall') return;
                state.hallData = summary;
                if (summary.allFailed) {
                    root.find('.ltm-hall__count').text('Не удалось связаться с TMDB');
                    var body = root.find('.ltm-hall__body').empty();
                    var errBox = $(
                        '<div class="ltm-error-box">' +
                            '<div style="font-size:1.35em;font-weight:700;margin-bottom:.5em;">Не удалось загрузить каталог ' + state.year + ' года</div>' +
                            '<div style="opacity:.78;margin-bottom:1.2em;">Проверьте доступность TMDB или включите проксирование TMDB в настройках Lampa.</div>' +
                            '<div class="ltm-ctrl-btn selector ltm-btn-retry">↻ Повторить загрузку</div>' +
                        '</div>'
                    );
                    errBox.find('.ltm-btn-retry').on('hover:enter', function () {
                        renderHall(state.year, null);
                    });
                    body.append(errBox);
                    state.lastFocusedEl = errBox.find('.ltm-btn-retry')[0];
                    bindController();
                } else {
                    root.find('.ltm-hall__count').text(
                        'В подборке: ' + summary.uniqueCount + ' фильмов и сериалов (всего в архиве TMDB: ~' + summary.apiTotal + ')'
                    );
                    if (!firstCardFocused) {
                        state.lastFocusedEl = root.find('.ltm-btn-back-picker')[0];
                    }
                    refreshCollection();
                }
            }

            // Используем предзагруженные во время анимации данные или запускаем загрузку
            if (preloaded && preloaded.summary) {
                for (var c = 0; c < preloaded.summary.categories.length; c++) {
                    if (preloaded.summary.categories[c]) populateCategory(preloaded.summary.categories[c]);
                }
                finishSummary(preloaded.summary);
            } else if (preloaded && preloaded.categories.length) {
                for (var p = 0; p < preloaded.categories.length; p++) {
                    if (preloaded.categories[p]) populateCategory(preloaded.categories[p]);
                }
                // Дожидаемся оставшихся категорий
                var poll = setInterval(function () {
                    if (state.destroyed || state.mode !== 'hall') {
                        clearInterval(poll);
                        return;
                    }
                    for (var q = 0; q < preloaded.categories.length; q++) {
                        var cd = preloaded.categories[q];
                        if (cd && !cd._rendered) {
                            cd._rendered = true;
                            populateCategory(cd);
                        }
                    }
                    if (preloaded.summary) {
                        clearInterval(poll);
                        finishSummary(preloaded.summary);
                    }
                }, 150);
                state.timers.push(poll);
            } else {
                tmdb.loadYear(state.year, populateCategory, finishSummary);
            }

            state.lastFocusedEl = root.find('.ltm-btn-back-picker')[0];
            bindController();
        }

        /* --------------------------------------------------------------------
         * НАВИГАЦИЯ LAMPA CONTROLLER (ПУЛЬТ ТВ D-PAD + МЫШЬ + КЛАВИАТУРА)
         * -------------------------------------------------------------------- */
        function refreshCollection() {
            if (state.destroyed) return;
            try {
                if (Lampa.Activity.active().activity !== self.activity) return;
                Lampa.Controller.collectionSet(root);
                if (state.lastFocusedEl && $.contains(document.documentElement, state.lastFocusedEl)) {
                    Lampa.Controller.collectionFocus(state.lastFocusedEl, root);
                }
            } catch (e) {}
        }

        function bindController() {
            if (state.destroyed) return;
            Lampa.Controller.add('content', {
                toggle: function () {
                    Lampa.Controller.collectionSet(root);
                    var target = (state.lastFocusedEl && $.contains(document.documentElement, state.lastFocusedEl))
                        ? state.lastFocusedEl
                        : false;
                    Lampa.Controller.collectionFocus(target, root);
                },
                left: function () {
                    if (state.mode === 'travel') return;
                    if (state.mode === 'picker' && state.lastFocusedEl && $(state.lastFocusedEl).hasClass('ltm-timeline')) {
                        sound.playClick();
                        updatePickerYear(state.year - 1);
                        return;
                    }
                    if (window.Navigator && Navigator.canmove('left')) Navigator.move('left');
                    else if (state.mode === 'picker') Lampa.Controller.toggle('menu');
                },
                right: function () {
                    if (state.mode === 'travel') return;
                    if (state.mode === 'picker' && state.lastFocusedEl && $(state.lastFocusedEl).hasClass('ltm-timeline')) {
                        sound.playClick();
                        updatePickerYear(state.year + 1);
                        return;
                    }
                    if (window.Navigator && Navigator.canmove('right')) Navigator.move('right');
                },
                up: function () {
                    if (state.mode === 'travel') return;
                    if (window.Navigator && Navigator.canmove('up')) Navigator.move('up');
                },
                down: function () {
                    if (state.mode === 'travel') return;
                    if (window.Navigator && Navigator.canmove('down')) Navigator.move('down');
                },
                back: function () {
                    if (state.mode === 'travel') {
                        warp.stop();
                        tmdb.clear();
                        renderPicker();
                        return;
                    }
                    if (state.mode === 'hall') {
                        tmdb.clear();
                        renderPicker();
                        return;
                    }
                    self.back();
                }
            });
            Lampa.Controller.toggle('content');
        }

        /* --------------------------------------------------------------------
         * ЖИЗНЕННЫЙ ЦИКЛ КОМПОНЕНТА LAMPA
         * -------------------------------------------------------------------- */
        this.create = function () {
            injectStyles();
            if (state.mode === 'hall') {
                renderHall(state.year, null);
            } else {
                renderPicker();
            }
            return this.render();
        };

        this.start = function () {
            if (Lampa.Activity.active().activity !== this.activity) return;
            syncFxClass();
            bindController();
        };

        this.pause = function () {
            warp.stop();
        };

        this.stop = function () {
            warp.stop();
        };

        this.render = function () {
            return root;
        };

        this.back = function () {
            Lampa.Activity.backward();
        };

        this.destroy = function () {
            state.destroyed = true;
            clearTimers();
            warp.stop();
            tmdb.clear();
            sound.destroy();
            root.find('*').off();
            root.off();
            root.remove();
            state.lastFocusedEl = null;
            state.hallData = null;
        };
    }

    /* ========================================================================
     * РЕГИСТРАЦИЯ НАСТРОЕК В LAMPA.SETTINGSAPI
     * ======================================================================== */
    function registerSettings() {
        if (!window.Lampa || !Lampa.SettingsApi) return;
        try {
            Lampa.SettingsApi.addComponent({
                component: PLUGIN_ID,
                name: 'Машина времени',
                icon: PORTAL_ICON_SVG
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: { name: STORAGE_KEYS.sound, type: 'trigger', 'default': true },
                field: { name: 'Звуковое сопровождение', description: 'Процедурные звуки запуска, часов, портала, тоннеля и прибытия' }
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: {
                    name: STORAGE_KEYS.quality,
                    type: 'select',
                    values: { auto: 'Авто', high: 'Высокое', medium: 'Среднее', low: 'Низкое' },
                    'default': 'auto'
                },
                field: { name: 'Качество анимации', description: 'Плотность частиц, размытие в движении и детализация портала' }
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: { name: STORAGE_KEYS.lite, type: 'trigger', 'default': false },
                field: { name: 'Упрощённый режим (слабые устройства)', description: 'Снижает нагрузку на CPU/GPU для старых Smart TV' }
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: { name: STORAGE_KEYS.fx, type: 'trigger', 'default': true },
                field: { name: 'Визуальные эффекты эпох', description: 'CRT-сканлайны, зерно плёнки, фоновые постеры и виньетка' }
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: {
                    name: STORAGE_KEYS.duration,
                    type: 'select',
                    values: { '5': '5 секунд (Быстро)', '6.5': '6.5 секунд (Стандарт)', '8': '8 секунд (Кино)' },
                    'default': '6.5'
                },
                field: { name: 'Продолжительность путешествия', description: 'Длительность 5-этапной анимации перемещения во времени' }
            });

            Lampa.SettingsApi.addParam({
                component: PLUGIN_ID,
                param: { name: STORAGE_KEYS.remember, type: 'trigger', 'default': true },
                field: { name: 'Запоминать последний год', description: 'Открывать выбор года на последней посещённой эпохе' }
            });
        } catch (e) {
            console.log('LampaTimeMachine', 'settings error', e && e.message);
        }
    }

    /* ========================================================================
     * ДОБАВЛЕНИЕ КНОПКИ «МАШИНА ВРЕМЕНИ» В ГЛАВНОЕ МЕНЮ LAMPA
     * ======================================================================== */
    function addMenuButton() {
        var menu = $('.menu .menu__list').eq(0);
        if (!menu.length || $('.ltm-menu-btn').length) return;

        var btn = $(
            '<li class="menu__item selector ltm-menu-btn" data-action="' + PLUGIN_ID + '">' +
                '<div class="menu__ico">' + PORTAL_ICON_SVG + '</div>' +
                '<div class="menu__text">Машина времени</div>' +
            '</li>'
        );

        btn.on('hover:enter', function () {
            Lampa.Activity.push({
                url: '',
                title: 'Машина времени',
                component: PLUGIN_ID,
                page: 1
            });
        });

        menu.append(btn);
    }

    /* ========================================================================
     * РЕГИСТРАЦИЯ МАНИФЕСТА И ИНИЦИАЛИЗАЦИЯ ПЛАГИНА
     * ======================================================================== */
    function registerManifest() {
        var manifest = {
            type: 'other',
            version: PLUGIN_VERSION,
            name: 'Lampa Time Machine',
            description: 'Кинематографическое путешествие во времени по эпохам кино (1950–2026)',
            component: PLUGIN_ID
        };
        try {
            if (!Lampa.Manifest) Lampa.Manifest = {};
            if (Array.isArray(Lampa.Manifest.plugins)) {
                var exists = Lampa.Manifest.plugins.some(function (p) { return p && p.component === PLUGIN_ID; });
                if (!exists) Lampa.Manifest.plugins.push(manifest);
            } else if (typeof Lampa.Manifest.plugins === 'object' && Lampa.Manifest.plugins) {
                Lampa.Manifest.plugins[PLUGIN_ID] = manifest;
            } else {
                Lampa.Manifest.plugins = manifest;
            }
        } catch (e) {}
    }

    function startPlugin() {
        if (window.lampa_time_machine_started) return;
        window.lampa_time_machine_started = true;

        ensureDefaults();
        injectStyles();
        registerManifest();
        if (Lampa.Component && Lampa.Component.add) {
            Lampa.Component.add(PLUGIN_ID, TimeMachineComponent);
        }
        registerSettings();
        addMenuButton();
    }

    function bootstrap() {
        if (typeof window.Lampa === 'undefined') {
            setTimeout(bootstrap, 200);
            return;
        }
        if (window.appready) {
            startPlugin();
        } else if (Lampa.Listener && Lampa.Listener.follow) {
            Lampa.Listener.follow('app', function (e) {
                if (e.type === 'ready') startPlugin();
            });
            setTimeout(function () {
                if (window.appready) startPlugin();
            }, 1200);
        } else {
            startPlugin();
        }
    }

    bootstrap();
})();