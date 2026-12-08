/* Small page enhancements: fade-ins, count-up numbers, the hive calendar,
   bee facts and the gallery lightbox. Every page works without this file. */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canObserve = 'IntersectionObserver' in window;

    /* ---------- Fade sections in as they scroll into view ---------- */
    var revealEls = document.querySelectorAll('.reveal');
    if (!canObserve || reduceMotion) {
        revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
        var revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    revealObserver.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -10% 0px' });
        revealEls.forEach(function (el) { revealObserver.observe(el); });
    }

    /* ---------- Numbers that count up ---------- */
    function countUp(el) {
        var target = Number(el.getAttribute('data-count'));
        var start = Number(el.getAttribute('data-from') || 0);
        var format = function (n) { return Math.round(n).toLocaleString('en-GB'); };
        if (reduceMotion) { el.textContent = format(target); return; }

        var duration = 1600;
        var t0 = performance.now();
        function tick(t) {
            var p = Math.min(1, (t - t0) / duration);
            var eased = 1 - Math.pow(1 - p, 3);
            el.textContent = format(start + (target - start) * eased);
            if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    var counters = document.querySelectorAll('[data-count]');
    if (counters.length) {
        if (!canObserve) {
            counters.forEach(countUp);
        } else {
            counters.forEach(function (el) {
                el.textContent = Number(el.getAttribute('data-from') || 0).toLocaleString('en-GB');
            });
            var countObserver = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        countUp(entry.target);
                        countObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.6 });
            counters.forEach(function (el) { countObserver.observe(el); });
        }
    }

    /* ---------- A year at the hive: highlight this month ---------- */
    var strip = document.querySelector('.year-strip');
    if (strip) {
        var monthIndex = new Date().getMonth();
        var months = strip.querySelectorAll('.month');
        var current = months[monthIndex];
        if (current) {
            current.classList.add('is-now');
            current.setAttribute('aria-current', 'date');

            var nowLine = document.querySelector('[data-year-now]');
            if (nowLine) {
                var name = current.querySelector('.month-name').textContent;
                var title = current.querySelector('h3').textContent;
                nowLine.innerHTML = '';
                var strong = document.createElement('strong');
                strong.textContent = 'Right now (' + name + '):';
                nowLine.appendChild(strong);
                nowLine.appendChild(document.createTextNode(' ' + title.charAt(0).toLowerCase() + title.slice(1) + '.'));
                nowLine.hidden = false;
            }

            // Scroll the strip (not the page) so this month is in view.
            strip.scrollLeft = Math.max(0, current.offsetLeft - strip.offsetLeft - 8);
        }
    }

    /* ---------- Did you know? ---------- */
    var FACTS = [
        'A worker bee makes about one twelfth of a teaspoon of honey in her whole life.',
        'Bees tell each other where to find flowers by dancing. The angle of the “waggle dance” points the way.',
        'All worker bees are female. The males, called drones, don’t sting and don’t gather food.',
        'In high summer a queen can lay up to 2,000 eggs a day.',
        'A bee’s wings beat over 200 times a second. That’s what makes the buzz.',
        'Bees have five eyes: two big compound eyes and three small ones on top of the head.',
        'Bees fan their wings to dry nectar out until it is only about 18% water. Then it’s honey.',
        'Summer worker bees live for about six weeks. Winter bees can live for several months.',
        'In winter bees huddle in a ball and shiver their flight muscles to keep the queen warm.',
        'Honey crystallising is natural, not a fault. Stand the jar in warm water to make it runny again.',
        'Sealed honey keeps for years and years, because it is too sugary for germs to grow in.',
        'A single colony can hold 40,000 to 60,000 bees in summer.'
    ];

    var factText = document.querySelector('[data-fact]');
    var factButton = document.querySelector('[data-fact-next]');
    if (factText && factButton) {
        var factIndex = Math.floor(Math.random() * FACTS.length);
        var showFact = function (animate) {
            if (!animate || reduceMotion) {
                factText.textContent = FACTS[factIndex];
                return;
            }
            factText.classList.add('is-changing');
            setTimeout(function () {
                factText.textContent = FACTS[factIndex];
                factText.classList.remove('is-changing');
            }, 250);
        };
        showFact(false);
        factButton.hidden = false;
        factButton.addEventListener('click', function () {
            factIndex = (factIndex + 1) % FACTS.length;
            showFact(true);
        });
    }

    /* ---------- Gallery lightbox ---------- */
    var lightbox = document.getElementById('lightbox');
    var tiles = Array.prototype.slice.call(document.querySelectorAll('a.hex'));
    if (lightbox && tiles.length && typeof lightbox.showModal === 'function') {
        var lbImg = lightbox.querySelector('img');
        var lbText = lightbox.querySelector('[data-lightbox-caption]');
        var lbCount = lightbox.querySelector('[data-lightbox-count]');
        var active = 0;

        var show = function (i) {
            active = (i + tiles.length) % tiles.length;
            var tile = tiles[active];
            var thumb = tile.querySelector('img');
            lbImg.src = tile.getAttribute('href');
            lbImg.alt = thumb.alt;
            lbText.textContent = tile.getAttribute('data-caption') || thumb.alt;
            lbCount.textContent = (active + 1) + ' of ' + tiles.length;
        };

        tiles.forEach(function (tile, i) {
            tile.addEventListener('click', function (e) {
                e.preventDefault();
                show(i);
                lightbox.showModal();
            });
        });

        lightbox.querySelector('.lightbox-prev').addEventListener('click', function () { show(active - 1); });
        lightbox.querySelector('.lightbox-next').addEventListener('click', function () { show(active + 1); });
        lightbox.querySelector('.lightbox-close').addEventListener('click', function () { lightbox.close(); });

        // Click the dark backdrop to close.
        lightbox.addEventListener('click', function (e) {
            if (e.target === lightbox) lightbox.close();
        });

        lightbox.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); show(active - 1); }
            if (e.key === 'ArrowRight') { e.preventDefault(); show(active + 1); }
        });

        lightbox.addEventListener('close', function () {
            if (tiles[active]) tiles[active].focus();
        });
    }
})();
