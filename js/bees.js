/*
 * Flying bees.
 * A few small bees wander around the page. One of them is a "lazy" bee:
 * now and then it notices the pointer (or a tap), drifts over and hovers
 * beside it for a few seconds, then gets bored and wanders off again.
 *
 * Bees stay off when the visitor's device asks for reduced motion, and the
 * "Shoo the bees" button in the footer turns them off (remembered per browser).
 */
(function () {
    'use strict';

    var STORAGE_KEY = 'bee-chanan:bees';
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var toggle = document.querySelector('[data-bee-toggle]');

    var sky = null;
    var bees = [];
    var frame = 0;
    var lastTime = 0;
    var pointer = { x: 0, y: 0, seenAt: -Infinity };

    function readPref() {
        try { return localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) { return true; }
    }

    function writePref(on) {
        try { localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off'); } catch (e) { /* ignore */ }
    }

    function rand(min, max) {
        return min + Math.random() * (max - min);
    }

    function beeSvg(id) {
        // Facing right. Stripes are clipped to the body shape.
        return (
            '<svg viewBox="0 0 40 32" aria-hidden="true" focusable="false">' +
                '<defs><clipPath id="bee-body-' + id + '"><ellipse cx="19" cy="20" rx="12" ry="8.5"/></clipPath></defs>' +
                '<ellipse class="wing wing-back" cx="16" cy="8" rx="6" ry="8.5" fill="#fff" fill-opacity="0.75" stroke="#A18A5F" stroke-opacity="0.5" stroke-width="0.8"/>' +
                '<path d="M7.5 20 L3 21.5 L7.5 23 Z" fill="#403F2B"/>' +
                '<ellipse cx="19" cy="20" rx="12" ry="8.5" fill="#E2B04A"/>' +
                '<g clip-path="url(#bee-body-' + id + ')" fill="#403F2B">' +
                    '<rect x="10" y="8" width="3.6" height="24"/>' +
                    '<rect x="17" y="8" width="3.6" height="24"/>' +
                    '<rect x="24" y="8" width="3" height="24"/>' +
                '</g>' +
                '<circle cx="31.5" cy="17.5" r="5.5" fill="#403F2B"/>' +
                '<circle cx="33.4" cy="16.2" r="1.3" fill="#FEFAF0"/>' +
                '<path d="M31 12.5 Q32 7.5 35.5 6.5 M33 12.8 Q35.5 9 38.5 9.5" fill="none" stroke="#403F2B" stroke-width="1.1" stroke-linecap="round"/>' +
                '<ellipse class="wing wing-front" cx="21" cy="9" rx="6.5" ry="9" fill="#fff" fill-opacity="0.85" stroke="#A18A5F" stroke-opacity="0.55" stroke-width="0.8"/>' +
            '</svg>'
        );
    }

    function pickWanderTarget(bee, now) {
        var w = window.innerWidth;
        var h = window.innerHeight;

        if (Math.random() < 0.18) {
            // Pause and hover in place for a moment.
            bee.tx = bee.x + rand(-20, 20);
            bee.ty = bee.y + rand(-20, 20);
            bee.speed = 25;
            bee.retargetAt = now + rand(1.2, 2.4);
            return;
        }

        // Sometimes head a little way off-screen, then come back.
        var margin = Math.random() < 0.15 ? 80 : -40;
        bee.tx = rand(-margin, w + margin);
        bee.ty = rand(Math.max(-margin, 70), h + margin);
        bee.speed = bee.cruise * rand(0.8, 1.2);
        bee.retargetAt = now + rand(2.5, 5.5);
    }

    function makeBee(i, lazy) {
        var el = document.createElement('div');
        el.className = 'bee' + (lazy ? ' bee-lazy' : '');
        el.innerHTML = beeSvg(i);
        sky.appendChild(el);

        var fromLeft = i % 2 === 0;
        var bee = {
            el: el,
            lazy: lazy,
            x: fromLeft ? -40 : window.innerWidth + 40,
            y: rand(120, Math.max(160, window.innerHeight * 0.7)),
            vx: 0,
            vy: 0,
            tx: 0,
            ty: 0,
            cruise: lazy ? 70 : rand(95, 140),
            speed: 100,
            retargetAt: 0,
            phase: rand(0, Math.PI * 2),
            facing: fromLeft ? 1 : -1,
            mode: 'wander',
            followUntil: 0,
            boredUntil: 3 // don't chase the pointer in the first few seconds
        };
        pickWanderTarget(bee, 0);
        return bee;
    }

    function notice(now, force) {
        bees.forEach(function (bee) {
            if (!bee.lazy || bee.mode === 'follow' || now < bee.boredUntil) return;
            var dx = pointer.x - bee.x;
            var dy = pointer.y - bee.y;
            var near = dx * dx + dy * dy < 360 * 360;
            if (force || near || Math.random() < 0.004) {
                bee.mode = 'follow';
                bee.followUntil = now + rand(4, 7);
            }
        });
    }

    function step(time) {
        var now = time / 1000;
        var dt = Math.min(0.05, now - (lastTime || now));
        lastTime = now;

        bees.forEach(function (bee) {
            if (bee.mode === 'follow') {
                if (now > bee.followUntil || now - pointer.seenAt > 6) {
                    // Bored now. Drift away and ignore the pointer for a while.
                    bee.mode = 'wander';
                    bee.boredUntil = now + rand(9, 15);
                    pickWanderTarget(bee, now);
                } else {
                    // Lazy hover: a slow loop just above and beside the pointer.
                    bee.tx = pointer.x + Math.cos(now * 1.3 + bee.phase) * 42;
                    bee.ty = pointer.y - 34 + Math.sin(now * 2.1 + bee.phase) * 18;
                    bee.speed = 65;
                }
            } else if (now > bee.retargetAt ||
                       Math.abs(bee.tx - bee.x) + Math.abs(bee.ty - bee.y) < 30) {
                pickWanderTarget(bee, now);
            }

            var dx = bee.tx - bee.x;
            var dy = bee.ty - bee.y;
            var dist = Math.sqrt(dx * dx + dy * dy) || 1;
            // Slow down on arrival so hovering looks relaxed rather than jittery.
            var speed = bee.speed * Math.min(1, dist / 90 + 0.15);
            var wantX = (dx / dist) * speed;
            var wantY = (dy / dist) * speed;

            var turn = Math.min(1, dt * (bee.mode === 'follow' ? 1.6 : 2.4));
            bee.vx += (wantX - bee.vx) * turn;
            bee.vy += (wantY - bee.vy) * turn;

            // A little sideways zig-zag, like a real bee.
            var wiggle = Math.sin(now * 5 + bee.phase) * 22;
            bee.x += bee.vx * dt + (-dy / dist) * wiggle * dt;
            bee.y += bee.vy * dt + (dx / dist) * wiggle * dt;

            if (bee.vx > 12) bee.facing = 1;
            else if (bee.vx < -12) bee.facing = -1;

            var bob = Math.sin(now * 7 + bee.phase) * 2.5;
            var tilt = Math.max(-22, Math.min(22, (bee.vy / 140) * 22)) * bee.facing;

            bee.el.style.transform =
                'translate3d(' + bee.x.toFixed(1) + 'px,' + (bee.y + bob).toFixed(1) + 'px,0)' +
                ' scaleX(' + bee.facing + ') rotate(' + tilt.toFixed(1) + 'deg)';
        });

        frame = requestAnimationFrame(step);
    }

    function onPointerMove(e) {
        if (e.pointerType === 'touch') return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.seenAt = performance.now() / 1000;
        notice(pointer.seenAt, false);
    }

    function onPointerDown(e) {
        // On phones a tap invites the lazy bee over.
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.seenAt = performance.now() / 1000;
        notice(pointer.seenAt, e.pointerType === 'touch');
    }

    function start() {
        if (sky) return;
        sky = document.createElement('div');
        sky.className = 'bee-sky';
        sky.setAttribute('aria-hidden', 'true');
        document.body.appendChild(sky);

        var count = window.innerWidth < 700 ? 2 : 3;
        for (var i = 0; i < count; i++) {
            bees.push(makeBee(i, i === 0));
        }

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerdown', onPointerDown, { passive: true });
        lastTime = 0;
        frame = requestAnimationFrame(step);
    }

    function stop() {
        if (!sky) return;
        cancelAnimationFrame(frame);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        sky.remove();
        sky = null;
        bees = [];
    }

    function updateToggle(on) {
        if (!toggle) return;
        toggle.hidden = reduceMotion.matches;
        toggle.textContent = on ? 'Shoo the bees' : 'Bring the bees back';
        toggle.setAttribute('aria-pressed', on ? 'false' : 'true');
    }

    function sync() {
        var on = readPref() && !reduceMotion.matches;
        if (on) start(); else stop();
        updateToggle(readPref());
    }

    if (toggle) {
        toggle.addEventListener('click', function () {
            writePref(!readPref());
            sync();
        });
    }

    if (reduceMotion.addEventListener) {
        reduceMotion.addEventListener('change', sync);
    }

    sync();
})();
