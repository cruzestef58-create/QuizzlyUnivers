/* ============================================================
   Accueil vivant — QuizzlyUnivers (chargé sur index.html)
   Illustrations flottantes, particules, mot qui s'écrit,
   compteurs, bandeau des quiz et défi du jour.
   Un bouton permet de tout mettre en pause ; « réduire les
   animations » dans les réglages du système coupe tout d'office.
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
    'use strict';

    const hero = document.querySelector('.hero');
    if (!hero) return;

    const lire = c => { try { return localStorage.getItem(c); } catch (e) { return null; } };
    const ecrire = (c, v) => { try { localStorage.setItem(c, v); } catch (e) { /* stockage bloqué */ } };

    const sobre = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tousLesQuiz = Object.values(categories).flatMap(c => c.quizzes);
    let pause = sobre || lire('qz_pause') === '1';
    let relancer = [];   // fonctions à rappeler quand on sort de la pause

    /* ---------- Illustrations flottantes ---------- */
    const flottants = document.createElement('div');
    flottants.className = 'flottants';
    flottants.setAttribute('aria-hidden', 'true');
    ['lion', 'globe', 'note', 'eclair', 'baleine', 'girafe', 'bouclier', 'aigle'].forEach((nom, i) => {
        const boite = document.createElement('span');
        boite.className = 'flottant f' + (i + 1);
        const img = document.createElement('img');
        img.src = 'img/' + nom + '.png';
        img.alt = '';
        boite.appendChild(img);
        flottants.appendChild(boite);
    });
    hero.prepend(flottants);

    /* ---------- Particules reliées, attirées par la souris ---------- */
    const toile = document.createElement('canvas');
    toile.className = 'particules';
    toile.setAttribute('aria-hidden', 'true');
    hero.prepend(toile);
    const ctx = toile.getContext('2d');
    let L = 0, H = 0, points = [], visible = true, tourne = false;
    const souris = { x: -999, y: -999 };

    function dimensionner() {
        const r = toile.getBoundingClientRect();
        if (r.width === L && r.height === H) return;
        const d = Math.min(devicePixelRatio || 1, 2);
        L = r.width; H = r.height;
        toile.width = L * d; toile.height = H * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
        points = Array.from({ length: Math.min(70, Math.round(L / 16)) }, () => ({
            x: Math.random() * L, y: Math.random() * H,
            vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
            r: Math.random() * 1.6 + 0.6
        }));
        if (!tourne) dessiner();
    }

    function dessiner() {
        ctx.clearRect(0, 0, L, H);
        points.forEach((p, i) => {
            ctx.fillStyle = 'rgba(167,139,250,.55)';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
            const lien = (x, y, max, force) => {
                const d = Math.hypot(p.x - x, p.y - y);
                if (d > max) return;
                ctx.strokeStyle = 'rgba(139,92,246,' + (force * (1 - d / max)).toFixed(3) + ')';
                ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.stroke();
            };
            for (let j = i + 1; j < points.length; j++) lien(points[j].x, points[j].y, 95, 0.28);
            lien(souris.x, souris.y, 170, 0.6);
        });
    }

    function boucle() {
        if (pause || !visible || document.hidden) { tourne = false; return; }
        tourne = true;
        points.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0 || p.x > L) p.vx *= -1;
            if (p.y < 0 || p.y > H) p.vy *= -1;
        });
        dessiner();
        requestAnimationFrame(boucle);
    }
    const reprendre = () => { if (!tourne) boucle(); };
    relancer.push(reprendre);
    document.addEventListener('visibilitychange', reprendre);
    addEventListener('resize', dimensionner);
    new IntersectionObserver(e => {
        visible = e[e.length - 1].isIntersecting;
        reprendre();
    }).observe(hero);
    dimensionner();
    reprendre();

    hero.addEventListener('pointermove', e => {
        if (pause || e.pointerType !== 'mouse') return;
        const r = toile.getBoundingClientRect();
        souris.x = e.clientX - r.left; souris.y = e.clientY - r.top;
        flottants.style.setProperty('--px', (souris.x / r.width - 0.5).toFixed(3));
        flottants.style.setProperty('--py', (souris.y / r.height - 0.5).toFixed(3));
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { souris.x = souris.y = -999; });

    /* ---------- Mot qui s'écrit ---------- */
    const mot = document.getElementById('mot-tournant');
    const mots = ['les félins', 'Harry Potter', 'le rap', 'l’histoire de France', 'Pokémon',
                  'la savane', 'le cinéma', 'les marques', 'Star Wars', 'l’informatique'];
    if (mot) {
        // Le lecteur d'écran garde une phrase fixe au lieu de chaque lettre
        const fixe = document.createElement('span');
        fixe.className = 'lecteur-seul';
        fixe.textContent = mot.textContent;
        mot.before(fixe);
        mot.setAttribute('aria-hidden', 'true');
        let m = 0, n = 0, efface = false, minuteur = null;
        const taper = () => {
            minuteur = null;
            if (pause) { mot.textContent = 'tous les univers'; n = 0; efface = false; return; }
            n += efface ? -1 : 1;
            mot.textContent = mots[m].slice(0, n) || '\u200b';
            let delai = efface ? 35 : 75;
            if (!efface && n >= mots[m].length) { efface = true; delai = 1700; }
            else if (efface && n <= 0) { efface = false; m = (m + 1) % mots.length; delai = 250; }
            minuteur = setTimeout(taper, delai);
        };
        const demarrer = () => { if (!minuteur) minuteur = setTimeout(taper, 1200); };
        relancer.push(demarrer);
        if (!pause) demarrer();
    }

    /* ---------- Compteurs ---------- */
    document.querySelectorAll('[data-compte]').forEach(el => {
        const fin = DEFI_STATS[el.dataset.compte];
        const ecrit = v => { el.textContent = v.toLocaleString('fr-FR'); };
        ecrit(fin);
        if (pause) return;
        new IntersectionObserver((e, obs) => {
            if (!e[0].isIntersecting) return;
            obs.disconnect();
            const debut = performance.now();
            const pas = t => {
                const p = Math.min(1, Math.max(0, (t - debut) / 1400));
                ecrit(Math.round(fin * (1 - Math.pow(1 - p, 4))));
                if (p < 1) requestAnimationFrame(pas);
            };
            requestAnimationFrame(pas);
        }).observe(el);
    });

    /* ---------- Bandeau défilant ---------- */
    const bandeau = document.getElementById('bandeau');
    if (bandeau) {
        const liste = copie => `<ul${copie ? ' aria-hidden="true"' : ''}>` + tousLesQuiz.map(q =>
            `<li><a href="${q.url}"${copie ? ' tabindex="-1"' : ''}>${icone(q.icon)}${escapeHtml(q.title)}</a></li>`
        ).join('') + '</ul>';
        bandeau.innerHTML = `<div class="bandeau-piste">${liste(false)}${liste(true)}</div>`;
        bandeau.hidden = false;
    }

    /* ---------- Défi du jour ---------- */
    const defi = document.getElementById('defi');
    const d = new Date();
    const jour = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    // 37 est premier avec 108 : on change de thème chaque jour sans répétition
    const duJour = (jour * 37) % DEFI_QUESTIONS.length;

    function etatDefi() {
        try { return JSON.parse(lire('qz_defi')) || {}; } catch (e) { return {}; }
    }

    function afficherDefi(numero, bonus) {
        const q = DEFI_QUESTIONS[numero];
        const etat = etatDefi();
        const dejaFait = !bonus && etat.jour === jour;
        const serie = etat.jour >= jour - 1 ? (etat.serie || 0) : 0;
        defi.innerHTML = `
            <div class="defi-tete">
                <span class="defi-image">${icone(q.i)}</span>
                <div>
                    <h2 id="defi-titre">${bonus ? 'Question bonus' : 'Le défi du jour'}</h2>
                    <p>${escapeHtml(q.t)}${serie > 1 ? ` · <strong>${serie} jours de suite</strong>` : ''}</p>
                </div>
            </div>
            <p class="defi-question" tabindex="-1">${escapeHtml(q.q)}</p>
            <div class="defi-choix">${q.o.map((o, i) =>
                `<button type="button" data-choix="${i}">${escapeHtml(o)}</button>`).join('')}</div>
            <div class="defi-suite" aria-live="polite"></div>`;
        const boutons = [...defi.querySelectorAll('[data-choix]')];

        const reveler = (choix, nouveau) => {
            const juste = choix === q.c;
            boutons.forEach((b, i) => {
                b.disabled = true;
                if (i === q.c) b.classList.add('correct');
                else if (i === choix) b.classList.add('incorrect');
            });
            defi.querySelector('.defi-suite').innerHTML = `
                <p><strong>${juste ? 'Bien joué !' : 'Raté, ce sera pour la prochaine.'}</strong> ${escapeHtml(q.e)}</p>
                <div class="defi-actions">
                    <a class="btn btn-primary" href="${q.u}">Jouer à ce quiz</a>
                    <button type="button" class="btn-visite" data-bonus>Une autre question</button>
                </div>`;
            defi.querySelector('[data-bonus]').addEventListener('click', () => {
                let n;
                do { n = Math.floor(Math.random() * DEFI_QUESTIONS.length); } while (n === numero || n === duJour);
                afficherDefi(n, true);
                defi.querySelector('.defi-question').focus({ preventScroll: true });
            });
            if (nouveau && juste && !pause && window.lancerConfettis) window.lancerConfettis();
        };

        boutons.forEach((b, i) => b.addEventListener('click', () => {
            if (!bonus) ecrire('qz_defi', JSON.stringify({ jour, choix: i, serie: serie + 1 }));
            reveler(i, true);
        }));
        if (dejaFait) reveler(etat.choix, false);
    }
    if (defi) { afficherDefi(duJour, false); defi.hidden = false; }

    /* ---------- Bouton pause ---------- */
    document.documentElement.classList.toggle('en-pause', pause);
    if (!sobre) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'bouton-pause';
        const libelle = () => { b.textContent = pause ? 'Relancer les animations' : 'Mettre les animations en pause'; };
        libelle();
        b.addEventListener('click', () => {
            pause = !pause;
            ecrire('qz_pause', pause ? '1' : '0');
            document.documentElement.classList.toggle('en-pause', pause);
            libelle();
            if (!pause) relancer.forEach(f => f());
        });
        bandeau.after(b);
    }
});
