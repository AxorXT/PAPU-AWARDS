
/* =========================================
   THE PAPU AWARDS 2026
   GRAN FINAL - LA MAS PAPU
========================================= */

const GRAND_FINALISTS_LIMIT = 4;

/* =========================================
   GENERAR DIAPOSITIVAS DEL GRAN FINAL
========================================= */

function appendGrandFinaleSlides() {

    presentationSlides.push(

        {
            type: 'grand-intro'
        },

        {
            type: 'grand-finalists'
        },

        {
            type: 'grand-envelope'
        },

        {
            type: 'grand-winner'
        },

        {
            type: 'grand-ending'
        }

    );
}

/* =========================================
   RECUPERAR GRAN PREMIO
========================================= */

function getGrandAward() {

    return presentationData.grand_award || {

        name: 'EL MAS PAPU 2026',

        winners: [],

        highest_votes: 0,

        is_tie: false

    };
}

/* =========================================
   SELECCIONAR FINALISTAS DEL GRAN PREMIO
========================================= */

function getGrandFinalists() {

    const ranking = [

        ...(presentationData.general_ranking || [])

    ].sort((a, b) => {

        return Number(b.total_votes) -
               Number(a.total_votes) ||

            String(a.participant_id)
                .localeCompare(
                    String(b.participant_id)
                );
    });

    const finalists = ranking.slice(

        0,

        GRAND_FINALISTS_LIMIT

    );

    // Incluir empates en cuarto lugar

    if (ranking.length > GRAND_FINALISTS_LIMIT) {

        const cutoff = Number(

            ranking[
                GRAND_FINALISTS_LIMIT - 1
            ].total_votes

        );

        for (const person of ranking.slice(
            GRAND_FINALISTS_LIMIT
        )) {

            if (
                Number(person.total_votes) === cutoff
            ) {

                finalists.push(person);
            }
        }
    }

    // Orden alfabético para conservar el suspenso

    return finalists.sort((a, b) => {

        return String(
            a.nickname || a.name || ''
        ).localeCompare(

            String(
                b.nickname || b.name || ''
            ),

            'es',

            { sensitivity: 'base' }

        );
    });
}

/* =========================================
   CORONA DORADA
========================================= */

function createGrandCrown() {

    const crown = awardEl(

        'div',

        null,

        'grand-crown'

    );

    crown.innerHTML = `

        <svg viewBox="0 0 300 200"
             aria-hidden="true">

            <defs>

                <linearGradient id="grandCrownGold"
                                x1="0"
                                y1="0"
                                x2="0.8"
                                y2="1">

                    <stop offset="0%"
                          stop-color="#fff5ce"/>

                    <stop offset="35%"
                          stop-color="#e9cd8e"/>

                    <stop offset="75%"
                          stop-color="#b88c44"/>

                    <stop offset="100%"
                          stop-color="#f1d89b"/>

                </linearGradient>

            </defs>

            <path

                d="M25 48
                   L85 95
                   L150 20
                   L215 95
                   L275 48
                   L250 160
                   H50 Z"

                fill="url(#grandCrownGold)"

                stroke="#fff3c5"

                stroke-width="2"

            />

            <rect

                x="50"

                y="166"

                width="200"

                height="14"

                rx="5"

                fill="url(#grandCrownGold)"

            />

            <circle cx="25"
                    cy="48"
                    r="9"
                    fill="#f1d89b"/>

            <circle cx="150"
                    cy="20"
                    r="10"
                    fill="#f1d89b"/>

            <circle cx="275"
                    cy="48"
                    r="9"
                    fill="#f1d89b"/>

            <path

                d="M150 90
                   L172 117
                   L150 144
                   L128 117 Z"

                fill="#806339"

                stroke="#fff3c5"

                stroke-width="2"

            />

            <path

                d="M85 110
                   L96 125
                   L85 140
                   L74 125 Z"

                fill="#96703a"

            />

            <path

                d="M215 110
                   L226 125
                   L215 140
                   L204 125 Z"

                fill="#96703a"

            />

        </svg>

    `;

    return crown;
}

/* =========================================
   PANTALLA 1 - INTRODUCCIÓN DEL GRAN PREMIO
========================================= */

function renderGrandIntro(page) {

    page.classList.add('grand-finale-page');

    page.append(

        awardEl(

            'div',

            'EL MOMENTO MÁS ESPERADO DE LA NOCHE',

            'presentation-eyebrow'

        ),

        createGrandCrown(),

        awardEl(

            'div',

            'EL MAS',

            'grand-title-small'

        ),

        awardEl(

            'h1',

            'PAPU',

            'grand-main-title'

        ),

        createAwardLine(),

        awardEl(

            'div',

            String(
                presentationData.event?.year || 2026
            ),

            'grand-year'

        ),

        awardEl(

            'p',

            'Un solo título. Toda una noche de gloria.',

            'grand-description'

        )

    );

    const button = awardEl(

        'button',

        'Conocer a los finalistas →',

        'presentation-start-button'

    );

    button.type = 'button';

    button.addEventListener(

        'click',

        nextPresentationSlide

    );

    page.append(button);
}

/* =========================================
   PANTALLA 2 - GRANDES FINALISTAS
========================================= */

function renderGrandFinalists(page) {

    page.classList.add('grand-finale-page');

    const finalists = getGrandFinalists();

    page.append(

        awardEl(

            'div',

            getGrandAward().name,

            'presentation-eyebrow'

        ),

        awardEl(

            'h2',

            'Los grandes finalistas',

            'presentation-heading'

        ),

        createAwardLine(),

        awardEl(

            'p',

            'Los participantes que recibieron más votos durante toda la premiación.',

            'grand-description'

        )

    );

    const grid = awardEl(

        'div',

        null,

        'award-nominees-grid grand-finalists-grid'

    );

    if (finalists.length <= 3) {

        grid.classList.add('few-nominees');

    } else if (finalists.length === 4) {

        grid.classList.add('four-nominees');

    } else if (finalists.length <= 6) {

        grid.classList.add('medium-nominees');

    } else {

        grid.classList.add('many-nominees');
    }

    finalists.forEach((person, index) => {

        const card = awardEl(

            'article',

            null,

            'award-nominee-card grand-finalist-card'

        );

        card.style.animationDelay =

            `${0.3 + index * 0.2}s`;

        card.append(

            createAwardPhoto(person),

            awardEl(

                'h3',

                person.nickname || person.name,

                'award-nominee-name'

            ),

            awardEl(

                'span',

                'FINALISTA',

                'grand-finalist-label'

            )

        );

        grid.append(card);
    });

    if (!finalists.length) {

        grid.append(

            awardEl(

                'p',

                'No hay finalistas disponibles.',

                'presentation-subtitle'

            )

        );
    }

    page.append(

        grid,

        awardEl(

            'span',

            `${finalists.length} FINALISTAS — UNA CORONA`,

            'award-category-caption'

        )

    );
}

/* =========================================
   PANTALLA 3 - SOBRE DEL GRAN PREMIO
========================================= */

function renderGrandEnvelope(page) {

    page.classList.add('grand-finale-page');

    page.append(

        awardEl(

            'div',

            'EL MOMENTO DE LA VERDAD',

            'presentation-eyebrow'

        ),

        awardEl(

            'h2',

            getGrandAward().name,

            'grand-envelope-title'

        ),

        awardEl(

            'p',

            'Y EL MAS PAPU es...',

            'award-envelope-heading'

        )

    );

    const envelope = awardEl(

        'button',

        null,

        'award-envelope grand-envelope'

    );

    envelope.type = 'button';

    envelope.setAttribute(

        'aria-label',

        'Abrir el sobre del gran premio'

    );

    envelope.innerHTML = `

        <div class="award-envelope-shadow"></div>

        <div class="award-envelope-body">

            <div class="award-envelope-letter">

                <strong>EL MAS PAPU</strong>

                <span>THE PAPU AWARDS</span>

                <span>2026</span>

            </div>

            <div class="award-envelope-fold-left"></div>

            <div class="award-envelope-fold-right"></div>

            <div class="award-envelope-fold-bottom"></div>

            <div class="award-envelope-flap"></div>

            <div class="award-envelope-seal">

                ♛

            </div>

        </div>

    `;

    envelope.addEventListener(

        'click',

        revealGrandWinner

    );

    const revealButton = awardEl(

        'button',

        'Revelar EL MAS PAPU 2026',

        'award-reveal-button grand-reveal-button'

    );

    revealButton.id = 'revealWinnerButton';

    revealButton.type = 'button';

    revealButton.addEventListener(

        'click',

        revealGrandWinner

    );

    page.append(

        envelope,

        createAwardLine(),

        awardEl(

            'span',

            'LA CORONA TIENE DUEÑO',

            'award-category-caption'

        ),

        revealButton

    );
}

/* =========================================
   ABRIR SOBRE DEL GRAN PREMIO
========================================= */

function revealGrandWinner() {

    if (

        !presentationActive ||

        winnerRevealing ||

        !presentationStage

    ) return;

    const slide =
        presentationSlides[presentationIndex];

    const nextSlide =
        presentationSlides[presentationIndex + 1];

    if (

        slide?.type !== 'grand-envelope' ||

        nextSlide?.type !== 'grand-winner'

    ) return;

    const envelope =
        presentationStage.querySelector(
            '.grand-envelope'
        );

    if (!envelope) return;

    winnerRevealing = true;

    const expectedIndex = presentationIndex;

    const stage = presentationStage;

    envelope.classList.add(
        'envelope-opening'
    );

    envelope.disabled = true;

    const button = stage.querySelector(
        '#revealWinnerButton'
    );

    if (button) {

        button.disabled = true;

        button.textContent =
            'Revelando el gran premio...';
    }

    const heading = stage.querySelector(
        '.award-envelope-heading'
    );

    if (heading) {

        heading.textContent =
            'El momento ha llegado...';
    }

    const previous = stage.querySelector(
        '#presentationPrevious'
    );

    const next = stage.querySelector(
        '#presentationNext'
    );

    if (previous) previous.disabled = true;

    if (next) next.disabled = true;

    const reducedMotion = window.matchMedia(

        '(prefers-reduced-motion: reduce)'

    ).matches;

    winnerRevealTimer = setTimeout(() => {

        winnerRevealTimer = null;

        winnerRevealing = false;

        if (

            !presentationActive ||

            presentationStage !== stage ||

            presentationIndex !== expectedIndex

        ) return;

        presentationIndex++;

        renderPresentationSlide();

    }, reducedMotion ? 0 : 2400);
}

/* =========================================
   PANTALLA 4 - CORONACIÓN
========================================= */

function renderGrandWinner(page) {

    page.classList.add(

        'grand-finale-page',

        'grand-coronation-page',

        'winner-reveal-page'

    );

    const award = getGrandAward();

    const winners = award.winners || [];

    page.append(

        awardEl(

            'div',

            'EL GRAN PREMIO DE LA NOCHE',

            'presentation-eyebrow'

        ),

        awardEl(

            'h2',

            award.name,

            'grand-winner-title'

        ),

        createAwardLine()

    );

    if (!winners.length) {

        page.append(

            createGrandCrown(),

            awardEl(

                'h2',

                'Sin ganador',

                'presentation-heading'

            ),

            awardEl(

                'p',

                'No existen votos definitivos para determinar el gran premio.',

                'presentation-subtitle'

            )

        );

        return;
    }

    page.append(

        awardEl(

            'div',

            winners.length > 1

                ? 'CORONACIÓN COMPARTIDA'

                : 'CORONACIÓN OFICIAL',

            'grand-coronation-label'

        )

    );

    const grid = awardEl(

        'div',

        null,

        'winner-reveal-grid grand-winner-grid'

    );

    if (winners.length === 1) {

        grid.classList.add('single-winner');

    } else if (winners.length === 2) {

        grid.classList.add('double-winner');

    } else {

        grid.classList.add('multiple-winners');
    }

    winners.forEach((person, index) => {

        /*
           Reutilizar la tarjeta de ganador
           de la fase 6.3.

           El gran premio utiliza total_votes
           en lugar de votes.
        */

        const card = createWinnerCard(

            {

                ...person,

                votes: person.total_votes

            },

            index

        );

        card.classList.add(
            'grand-winner-card'
        );

        const stats = card.querySelector(
            '.winner-statistics'
        );

        if (stats) {

            const labels = stats.querySelectorAll(
                '.winner-stat-box span'
            );

            if (labels[0]) {

                labels[0].textContent =
                    'VOTOS ACUMULADOS';
            }

            if (labels[1]) {

                labels[1].textContent =
                    'DE TODOS LOS VOTOS';
            }
        }

        const awards = awardEl(

            'p',

            `${person.categories_won || 0} categorías ganadas`,

            'grand-awards-won'

        );

        card.append(awards);

        grid.append(card);
    });

    page.append(

        grid,

        createAwardLine(),

        awardEl(

            'span',

            `${presentationData.statistics.total_votes} VOTOS DEFINITIVOS EN TODA LA PREMIACIÓN`,

            'winner-category-total'

        )

    );

    createGrandConfetti(page);
}

/* =========================================
   CONFETI ESPECIAL DEL GRAN PREMIO
========================================= */

function createGrandConfetti(page) {

    createWinnerConfetti(page);

    const container = page.querySelector(

        '.winner-confetti-container'

    );

    if (!container) return;

    container.classList.add('grand-confetti');

    // Duplicar partículas en el gran final

    const particles = Array.from(
        container.children
    );

    for (const original of particles) {

        const extra = original.cloneNode(true);

        extra.style.left =

            `${Math.random() * 100}%`;

        extra.style.animationDelay =

            `${1 + Math.random() * 2}s`;

        extra.style.animationDuration =

            `${4 + Math.random() * 4}s`;

        container.append(extra);
    }
}

/* =========================================
   CLASIFICACIÓN GENERAL
========================================= */

function createFinalRanking() {

    const details = awardEl(

        'details',

        null,

        'grand-ranking'

    );

    const summary = awardEl(

        'summary',

        'Ver clasificación general',

        'grand-ranking-summary'

    );

    details.append(summary);

    const list = awardEl(

        'div',

        null,

        'grand-ranking-list'

    );

    const ranking = [

        ...(presentationData.general_ranking || [])

    ].sort((a, b) => {

        return Number(b.total_votes) -
               Number(a.total_votes) ||

            String(a.participant_id)
                .localeCompare(
                    String(b.participant_id)
                );
    });

    for (const person of ranking) {

        const row = awardEl(

            'article',

            null,

            'grand-ranking-row'

        );

        if (person.is_winner) {

            row.classList.add(
                'ranking-champion'
            );
        }

        const position = awardEl(

            'div',

            person.is_winner

                ? '♛'

                : `${person.position}º`,

            'grand-ranking-position'

        );

        const photo = createAwardPhoto(
            person
        );

        photo.classList.add(
            'grand-ranking-photo'
        );

        const info = awardEl(

            'div',

            null,

            'grand-ranking-info'

        );

        const header = awardEl(

            'div',

            null,

            'grand-ranking-info-top'

        );

        header.append(

            awardEl(

                'strong',

                person.nickname || person.name

            ),

            awardEl(

                'span',

                `${person.total_votes} votos`,

                'grand-ranking-votes'

            )

        );

        const bar = awardEl(

            'div',

            null,

            'grand-ranking-bar'

        );

        const fill = awardEl(

            'div',

            null,

            'grand-ranking-fill'

        );

        const percentage = Math.max(

            0,

            Math.min(

                100,

                Number(person.percentage) || 0

            )

        );

        fill.style.width =
            `${percentage}%`;

        bar.append(fill);

        info.append(

            header,

            bar,

            awardEl(

                'span',

                `${person.categories_won || 0} premios ganados · ${percentage}%`,

                'grand-ranking-meta'

            )

        );

        row.append(

            position,

            photo,

            info

        );

        list.append(row);
    }

    if (!ranking.length) {

        list.append(

            awardEl(

                'p',

                'No hay resultados disponibles.'

            )

        );
    }

    details.append(list);

    return details;
}

/* =========================================
   PANTALLA 5 - DESPEDIDA
========================================= */

function renderGrandEnding(page) {

    page.classList.add('grand-finale-page');

    page.append(

        awardEl(

            'div',

            'GRACIAS POR SER PARTE DE ESTA HISTORIA',

            'presentation-eyebrow'

        ),

        createGrandCrown(),

        awardEl(

            'h2',

            'Una noche inolvidable.',

            'presentation-heading'

        ),

        createAwardLine(),

        awardEl(

            'p',

            'Gracias por las risas, las anécdotas y todos los momentos compartidos durante este año.',

            'grand-description'

        ),

        awardEl(

            'p',

            'Nos vemos en los PAPU AWARDS 2027.',

            'grand-farewell'

        ),

        createFinalRanking()

    );

    const actions = awardEl(

        'div',

        null,

        'grand-ending-actions'

    );

    const repeat = awardEl(

        'button',

        'Repetir ceremonia',

        'presentation-start-button'

    );

    repeat.type = 'button';

    repeat.addEventListener('click', () => {

        presentationIndex = 0;

        renderPresentationSlide();

    });

    const exit = awardEl(

        'button',

        'Finalizar ceremonia',

        'grand-exit-button'

    );

    exit.type = 'button';

    exit.addEventListener(

        'click',

        exitPresentation

    );

    actions.append(repeat, exit);

    page.append(actions);
}

/* =========================================
   PRECARGAR FOTOS DEL GRAN PREMIO
========================================= */

function preloadGrandFinalePhotos() {

    if (!presentationData) return;

    const urls = new Set();

    for (const person of getGrandFinalists()) {

        if (person.photos?.[0]) {

            urls.add(person.photos[0]);
        }
    }

    for (const winner of
        getGrandAward().winners || []) {

        for (const photo of
            winner.photos || []) {

            if (photo) {

                urls.add(photo);
            }
        }
    }

    for (const url of urls) {

        const image = new Image();

        image.src = url;
    }
}
