/* ============================================================
   Interactions et accessibilité — QuizzlyUnivers
   Chargé sur toutes les pages, après script.js.

   - apparition douce des blocs au défilement
   - halo qui suit le pointeur sur les cartes
   - cartes cliquables utilisables au clavier
   - score qui défile et confettis en fin de quiz
   Tout est désactivé si l'utilisateur a demandé à réduire les animations.
   ============================================================ */
(() => {
    'use strict';

    const sobre = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Cartes cliquables : accessibles au clavier ----------
       Les cartes de thème et de difficulté sont des <div onclick>.
       Sans cela, impossible de les atteindre avec Tab ou de les
       activer avec Entrée : le site était inutilisable au clavier. */
    function rendreActivable(racine) {
        racine.querySelectorAll('[onclick]:not(a):not(button)').forEach(el => {
            if (el.dataset.activable) return;
            el.dataset.activable = '1';
            el.setAttribute('tabindex', '0');
            el.setAttribute('role', el.getAttribute('role') || 'button');
            const titre = el.querySelector('h3');
            if (titre && !el.hasAttribute('aria-label')) {
                el.setAttribute('aria-label', titre.textContent.trim());
            }
            el.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    el.click();
                }
            });
        });
    }

    /* ---------- Apparition au défilement ---------- */
    const CIBLES = '.theme-card, .mode, .difficulty-card, .info, .search-wrapper, .themes > h2, .speed-rule';
    let observateur = null;

    function preparerApparitions(racine) {
        if (sobre || !('IntersectionObserver' in window)) return;
        if (!observateur) {
            observateur = new IntersectionObserver(entrees => {
                entrees.forEach(en => {
                    if (!en.isIntersecting) return;
                    en.target.classList.add('apparu');
                    observateur.unobserve(en.target);
                    // Une fois visible, on rend à la carte ses propres effets de survol
                    setTimeout(() => en.target.classList.remove('a-apparaitre', 'apparu'), 1100);
                });
            }, { rootMargin: '0px 0px -40px 0px', threshold: 0.08 });
        }
        // Décalage en cascade entre les éléments d'une même grille
        racine.querySelectorAll(CIBLES).forEach(el => {
            if (el.dataset.vu) return;
            el.dataset.vu = '1';
            const freres = el.parentElement ? [...el.parentElement.children] : [el];
            const rang = Math.max(0, freres.indexOf(el)) % 6;
            el.style.setProperty('--delai', (rang * 60) + 'ms');
            el.classList.add('a-apparaitre');
            observateur.observe(el);
        });
    }

    /* ---------- Halo qui suit le pointeur ---------- */
    function suivrePointeur() {
        if (sobre) return;
        document.addEventListener('pointermove', e => {
            const carte = e.target.closest && e.target.closest('.theme-card, .mode, .difficulty-card');
            if (!carte) return;
            const r = carte.getBoundingClientRect();
            carte.style.setProperty('--mx', (e.clientX - r.left) + 'px');
            carte.style.setProperty('--my', (e.clientY - r.top) + 'px');
            if (e.pointerType !== 'mouse') return;
            // Inclinaison 3D : la carte se penche vers le pointeur
            carte.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1) + 'deg');
            carte.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 12).toFixed(1) + 'deg');
        }, { passive: true });
    }

    /* ---------- Score qui défile + confettis ---------- */
    function animerScore() {
        const el = document.getElementById('score-percentage');
        if (!el) return;
        const options = { childList: true, characterData: true, subtree: true };
        // On cesse d'observer pendant qu'on écrit soi-même le chiffre :
        // sinon chaque écriture relancerait l'animation, en boucle.
        const obs = new MutationObserver(() => {
            const cible = parseInt(el.textContent, 10);
            if (isNaN(cible)) return;
            obs.disconnect();
            const fin = () => {
                el.textContent = cible + '%';
                if (cible >= 70) confettis();
                obs.observe(el, options);
            };
            if (sobre) { fin(); return; }
            const debut = performance.now(), duree = 900;
            const pas = t => {
                const p = Math.min(1, (t - debut) / duree);
                el.textContent = Math.round(cible * (1 - Math.pow(1 - p, 3))) + '%';
                if (p < 1) requestAnimationFrame(pas); else fin();
            };
            requestAnimationFrame(pas);
        });
        obs.observe(el, options);
    }

    function confettis() {
        if (sobre) return;
        const c = document.createElement('canvas');
        c.className = 'confettis';
        c.setAttribute('aria-hidden', 'true');
        document.body.appendChild(c);
        const ctx = c.getContext('2d');
        const W = c.width = innerWidth, H = c.height = innerHeight;
        const couleurs = ['#a78bfa', '#7c3aed', '#c4b5fd', '#22d3ee', '#facc15', '#f472b6'];
        const p = Array.from({ length: 120 }, () => ({
            x: W / 2 + (Math.random() - 0.5) * W * 0.3,
            y: H * 0.35,
            vx: (Math.random() - 0.5) * 12,
            vy: -Math.random() * 13 - 4,
            t: Math.random() * 6 + 4,
            r: Math.random() * Math.PI,
            vr: (Math.random() - 0.5) * 0.3,
            c: couleurs[(Math.random() * couleurs.length) | 0]
        }));
        const debut = performance.now();
        (function boucle(t) {
            ctx.clearRect(0, 0, W, H);
            p.forEach(o => {
                o.vy += 0.32; o.vx *= 0.99; o.x += o.vx; o.y += o.vy; o.r += o.vr;
                ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r);
                ctx.fillStyle = o.c; ctx.fillRect(-o.t / 2, -o.t / 4, o.t, o.t / 2);
                ctx.restore();
            });
            if (t - debut < 2600) requestAnimationFrame(boucle);
            else c.remove();
        })(debut);
    }

    /* ---------- Série de bonnes réponses ---------- */
    function suivreSerie() {
        if (typeof QuizManager === 'undefined' || !document.getElementById('question-container')) return;
        let serie = 0;
        const origine = QuizManager.prototype.showFeedback;
        QuizManager.prototype.showFeedback = function (juste, question) {
            origine.call(this, juste, question);
            if (this.currentQuestion === 0) serie = 0;
            serie = juste ? serie + 1 : 0;
            const zone = document.getElementById('question-container');
            if (!juste) return;
            const bonne = zone.querySelector('.correct');
            if (bonne && !sobre) {
                const plus = document.createElement('span');
                plus.className = 'plus-un';
                plus.textContent = '+1';
                plus.setAttribute('aria-hidden', 'true');
                bonne.appendChild(plus);
                plus.addEventListener('animationend', () => plus.remove());
            }
            if (serie >= 2) {
                const b = document.createElement('div');
                b.className = 'serie' + (serie >= 5 ? ' serie-forte' : '');
                b.textContent = serie + ' bonnes réponses d’affilée';
                zone.prepend(b);
            }
        };
    }

    /* ---------- Contenu ajouté après coup (sous-thèmes, questions) ---------- */
    function surveillerAjouts() {
        new MutationObserver(muts => {
            for (const m of muts) for (const n of m.addedNodes) {
                if (n.nodeType !== 1) continue;
                rendreActivable(n);
                preparerApparitions(n.parentElement || n);
            }
        }).observe(document.body, { childList: true, subtree: true });
    }

    window.lancerConfettis = confettis;

    document.addEventListener('DOMContentLoaded', () => {
        rendreActivable(document);
        preparerApparitions(document);
        suivrePointeur();
        animerScore();
        suivreSerie();
        surveillerAjouts();

        // Libellés manquants pour les lecteurs d'écran
        const rech = document.getElementById('quiz-search');
        if (rech && !rech.getAttribute('aria-label')) rech.setAttribute('aria-label', 'Rechercher un quiz');
        const eff = document.getElementById('search-clear');
        if (eff) eff.setAttribute('aria-label', 'Effacer la recherche');
        const prog = document.getElementById('progress-fill');
        if (prog && prog.parentElement) {
            prog.parentElement.setAttribute('role', 'progressbar');
            prog.parentElement.setAttribute('aria-label', 'Progression du quiz');
        }
        const zoneQ = document.getElementById('question-container');
        if (zoneQ) zoneQ.setAttribute('aria-live', 'polite');
    });
})();
