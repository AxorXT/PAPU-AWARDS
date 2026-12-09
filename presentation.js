
/* =========================================
   THE PAPU AWARDS 2026
   PRESENTACIÓN CINEMATOGRÁFICA
========================================= */

let presentationStage = null;
let presentationData = null;
let presentationSlides = [];
let presentationIndex = 0;
let presentationControlsHidden = false;
let presentationActive = false;
let presentationPreviousOverflow = '';
let presentationPreviousFocus = null;

/* =========================================
   INICIAR PRESENTACIÓN
========================================= */

function startPresentation() {

    if (!ceremonyData || presentationActive) {
        return;
    }

    presentationData = ceremonyData;

    presentationIndex = 0;
    presentationControlsHidden = false;
    presentationActive = true;

    presentationPreviousOverflow =
        document.body.style.overflow;

    presentationPreviousFocus =
        document.activeElement;

    document.body.style.overflow = 'hidden';

    /* CONSTRUIR PANTALLAS */

    buildPresentationSlides();
    preloadCategoryPhotos();
    preloadWinnerPhotos();
    preloadGrandFinalePhotos();

    /* CREAR ESCENARIO */

    presentationStage = document.createElement('section');

    presentationStage.id = 'presentationStage';

    presentationStage.className = 'presentation-stage';

    presentationStage.setAttribute('role', 'dialog');

    presentationStage.setAttribute('aria-modal', 'true');

    presentationStage.setAttribute(
        'aria-label',
        'Ceremonia de premiación'
    );

    presentationStage.tabIndex = -1;

    presentationStage.innerHTML = `

        <div class="presentation-background">

            <div class="presentation-light light-left"></div>

            <div class="presentation-light light-right"></div>

            <div class="presentation-glow"></div>

            <div id="presentationParticles"></div>

        </div>

        <div class="presentation-frame"></div>

        <div class="presentation-corner corner-tl"></div>
        <div class="presentation-corner corner-tr"></div>
        <div class="presentation-corner corner-bl"></div>
        <div class="presentation-corner corner-br"></div>

        <header class="presentation-topbar">

            <span>THE PAPU AWARDS</span>

            <span>2026</span>

        </header>

        <main id="presentationContent"
              class="presentation-content">
        </main>

        <footer id="presentationControls"
                class="presentation-controls">

            <div class="presentation-control-group">

                <button id="presentationPrevious"
                        type="button"
                        title="Anterior (←)">
                    ←
                </button>

                <span id="presentationCounter"></span>

                <button id="presentationNext"
                        type="button"
                        title="Siguiente (→)">
                    →
                </button>

            </div>

            <div class="presentation-progress">

                <div id="presentationProgressFill"></div>

            </div>

            <div class="presentation-control-group">

                <button id="presentationFullscreen"
                        type="button"
                        title="Pantalla completa (F)">
                    ⛶
                </button>

                <button id="presentationHideControls"
                        type="button"
                        title="Ocultar controles (H)">
                    Ocultar
                </button>

                <button id="presentationExit"
                        type="button">
                    Salir
                </button>

            </div>

        </footer>

        <button id="presentationShowControls"
                class="presentation-show-controls"
                type="button"
                hidden>
            Mostrar controles
        </button>

    `;

    document.body.append(presentationStage);

    bindPresentationControls();

    createPresentationParticles();

    renderPresentationSlide();

    presentationStage.focus();

    document.addEventListener(
        'keydown',
        handlePresentationKeys
    );

    document.addEventListener(
        'fullscreenchange',
        updatePresentationFullscreen
    );

    /* INTENTAR ACTIVAR PANTALLA COMPLETA */

    if (
        presentationStage.requestFullscreen &&
        !document.fullscreenElement
    ) {

        presentationStage.requestFullscreen()
            .catch(() => {

                // Si el navegador no permite pantalla
                // completa, usamos el escenario fijo.

            });
    }
}

/* =========================================
   CONSTRUIR PANTALLAS
========================================= */

function buildPresentationSlides() {

    presentationSlides = [

        {
            type: 'cover',
            title: 'THE PAPU AWARDS'
        },

        {
            type: 'welcome',
            title: 'Bienvenida'
        },

        {
            type: 'statistics',
            title: 'Estadísticas'
        },

        {
            type: 'intermission',
            title: 'Que comience la premiación'
        }

    ];

    // Generar premios individuales

    appendCategoryPresentationSlides();

    // Generar gran premio y despedida

    appendGrandFinaleSlides();
}

/* =========================================
   MOSTRAR PANTALLA ACTUAL
========================================= */

function renderPresentationSlide() {

    if (!presentationActive || !presentationStage) {
        return;
    }

    const slide =
        presentationSlides[presentationIndex];

    const content =
        presentationStage.querySelector(
            '#presentationContent'
        );

    if (!slide || !content) return;

    presentationStage.classList.toggle(

        'grand-finale-active',

        slide.type.startsWith('grand-')

    );

    clearWinnerEffects();
    content.replaceChildren();
    content.scrollTop = 0;

    const page = document.createElement('div');

    page.className =
        `presentation-page page-${slide.type}`;

    switch (slide.type) {

        case 'cover':

            renderPresentationCover(page);

            break;

        case 'welcome':

            renderPresentationWelcome(page);

            break;

        case 'statistics':

            renderPresentationStatistics(page);

            break;

        case 'intermission':

            renderPresentationIntermission(page);

            break;

        case 'category-title':

            renderCategoryTitle(page, slide);

            break;

        case 'category-nominees':

            renderCategoryNominees(page, slide);

        break;

        case 'category-envelope':

            renderCategoryEnvelope(page, slide);

        break;

        case 'category-winner':

            renderCategoryWinner(page, slide);

        break;

        /* GRAN PREMIO */

        case 'grand-intro':

            renderGrandIntro(page);

        break;

        case 'grand-finalists':

            renderGrandFinalists(page);

        break;

        case 'grand-envelope':

            renderGrandEnvelope(page);

        break;

        case 'grand-winner':

            renderGrandWinner(page);

        break;

        case 'grand-ending':

            renderGrandEnding(page);

        break;
    }

    content.append(page);

    updatePresentationNavigation();
}

/* =========================================
   PANTALLA 1 - PORTADA
========================================= */

function renderPresentationCover(page) {

    page.innerHTML = `

        <div class="presentation-eyebrow">

            UNA NOCHE INOLVIDABLE

        </div>

        <div class="presentation-trophy">

            <svg viewBox="0 0 120 150"
                 aria-hidden="true">

                <defs>

                    <linearGradient id="trophyGold"
                                    x1="0" y1="0"
                                    x2="1" y2="1">

                        <stop offset="0%"
                              stop-color="#fff0bd"/>

                        <stop offset="50%"
                              stop-color="#d6b36b"/>

                        <stop offset="100%"
                              stop-color="#8d6327"/>

                    </linearGradient>

                </defs>

                <path d="
                    M35 15
                    H85
                    V50
                    Q85 80 60 90
                    Q35 80 35 50
                    Z"
                    fill="url(#trophyGold)"
                />

                <path d="
                    M35 25
                    H15
                    V40
                    Q15 65 40 65"
                    fill="none"
                    stroke="#d6b36b"
                    stroke-width="7"
                />

                <path d="
                    M85 25
                    H105
                    V40
                    Q105 65 80 65"
                    fill="none"
                    stroke="#d6b36b"
                    stroke-width="7"
                />

                <rect x="55"
                      y="85"
                      width="10"
                      height="35"
                      fill="url(#trophyGold)"/>

                <rect x="30"
                      y="118"
                      width="60"
                      height="12"
                      rx="3"
                      fill="url(#trophyGold)"/>

            </svg>

        </div>

        <div class="presentation-cover-small">

            THE PAPU

        </div>

        <h1 class="presentation-main-title">

            AWARDS

        </h1>

        <div class="presentation-decorative-line"></div>

        <div class="presentation-cover-year">

            2 0 2 6

        </div>

        <p class="presentation-cover-caption">

            LA GRAN NOCHE

        </p>

        <button class="presentation-start-button"
                type="button">

            Comenzar la ceremonia →

        </button>

    `;

    page.querySelector(
        '.presentation-start-button'
    ).addEventListener('click', () => {

        nextPresentationSlide();

    });
}

/* =========================================
   PANTALLA 2 - BIENVENIDA
========================================= */

function renderPresentationWelcome(page) {

    page.innerHTML = `

        <div class="presentation-eyebrow">

            BIENVENIDOS

        </div>

        <h2 class="presentation-heading">

            Una noche para recordar.

        </h2>

        <div class="presentation-decorative-line"></div>

        <div class="presentation-welcome-lines">

            <p>Las risas.</p>

            <p>Las anécdotas.</p>

            <p>Los momentos que marcaron el año.</p>

        </div>

        <p class="presentation-welcome-final">

            Esta noche, ustedes son las estrellas.

        </p>

    `;
}

/* =========================================
   PANTALLA 3 - ESTADÍSTICAS REALES
========================================= */

function renderPresentationStatistics(page) {

    const stats =
        presentationData.statistics;

    page.innerHTML = `

        <div class="presentation-eyebrow">

            LA PREMIACIÓN EN NÚMEROS

        </div>

        <h2 class="presentation-heading">

            Todo está decidido.

        </h2>

        <div class="presentation-decorative-line"></div>

        <div id="presentationStats"
             class="presentation-stats">
        </div>

        <p class="presentation-subtitle">

            Los votos han sido contabilizados.

        </p>

    `;

    const grid =
        page.querySelector('#presentationStats');

    const values = [

        {
            value: stats.participants,
            label: 'PARTICIPANTES'
        },

        {
            value: stats.categories,
            label: 'PREMIOS'
        },

        {
            value: stats.total_votes,
            label: 'VOTOS DEFINITIVOS'
        }

    ];

    values.forEach((item, index) => {

        const card = document.createElement('article');

        card.className = 'presentation-stat';

        card.style.animationDelay =
            `${index * 0.25}s`;

        const number =
            document.createElement('strong');

        number.textContent = item.value;

        const label =
            document.createElement('span');

        label.textContent = item.label;

        card.append(number, label);

        grid.append(card);
    });
}

/* =========================================
   PANTALLA 4 - INICIO DE PREMIACIÓN
========================================= */

function renderPresentationIntermission(page) {

    page.innerHTML = `

        <div class="presentation-eyebrow">

            HA LLEGADO EL MOMENTO

        </div>

        <div class="presentation-intermission-icon">

            ♛

        </div>

        <h2 class="presentation-heading">

            Que comience<br>la premiación.

        </h2>

        <div class="presentation-decorative-line"></div>

        <p class="presentation-subtitle">

            Prepárense para descubrir
            a los ganadores del año.

        </p>

        <button

            type="button"

            class="presentation-start-button"

        >

            Presentar el primer premio →

        </button>

    `;

    page.querySelector(
        '.presentation-start-button'
    ).addEventListener(

        'click',

        nextPresentationSlide

    );
}

/* =========================================
   NAVEGACIÓN
========================================= */



function nextPresentationSlide() {

    if (!presentationActive) return;

    if (winnerRevealing) return;

    if (

        presentationIndex >=

        presentationSlides.length - 1

    ) return;

    const currentSlide =

        presentationSlides[presentationIndex];

    /* SOBRE DE PREMIO INDIVIDUAL */

    if (

        currentSlide?.type ===

        'category-envelope'

    ) {

        revealCategoryWinner();

        return;
    }

    /* SOBRE DEL GRAN PREMIO */

    if (

        currentSlide?.type ===

        'grand-envelope'

    ) {

        revealGrandWinner();

        return;
    }

    /* AVANZAR NORMALMENTE */

    presentationIndex++;

    renderPresentationSlide();
}



function previousPresentationSlide() {

    if (!presentationActive) return;

    if (winnerRevealing) return;

    if (presentationIndex <= 0) return;

    presentationIndex--;

    renderPresentationSlide();
}

function updatePresentationNavigation() {

    if (!presentationStage) return;

    const previous =
        presentationStage.querySelector(
            '#presentationPrevious'
        );

    const next =
        presentationStage.querySelector(
            '#presentationNext'
        );

    const counter =
        presentationStage.querySelector(
            '#presentationCounter'
        );

    const progress =
        presentationStage.querySelector(
            '#presentationProgressFill'
        );

    previous.disabled =
        presentationIndex === 0;

    next.disabled =
        presentationIndex ===
        presentationSlides.length - 1;

    counter.textContent =

        `${presentationIndex + 1} / ${presentationSlides.length}`;

    progress.style.width =

        `${(presentationIndex + 1) /
            presentationSlides.length * 100}%`;
}

/* =========================================
   PARTÍCULAS DORADAS
========================================= */

function createPresentationParticles() {

    const container =
        presentationStage.querySelector(
            '#presentationParticles'
        );

    if (!container) return;

    if (
        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
    ) return;

    const count =
        window.innerWidth < 600 ? 35 : 80;

    for (let i = 0; i < count; i++) {

        const particle =
            document.createElement('span');

        particle.className =
            'presentation-particle';

        const size =
            1 + Math.random() * 3;

        const duration =
            10 + Math.random() * 18;

        particle.style.width =
            `${size}px`;

        particle.style.height =
            `${size}px`;

        particle.style.left =
            `${Math.random() * 100}%`;

        particle.style.top =
            `${Math.random() * 100}%`;

        particle.style.animationDuration =
            `${duration}s`;

        particle.style.animationDelay =
            `-${Math.random() * duration}s`;

        particle.style.setProperty(

            '--particle-opacity',

            `${0.15 + Math.random() * 0.65}`

        );

        particle.style.setProperty(

            '--particle-drift',

            `${Math.random() * 120 - 60}px`

        );

        container.append(particle);
    }
}

/* =========================================
   PANTALLA COMPLETA
========================================= */

async function togglePresentationFullscreen() {

    if (!presentationStage) return;

    try {

        if (document.fullscreenElement) {

            await document.exitFullscreen();

        } else if (
            presentationStage.requestFullscreen
        ) {

            await presentationStage.requestFullscreen();

        }

    } catch (error) {

        console.warn(

            'Pantalla completa no disponible:',

            error.message

        );
    }
}

function updatePresentationFullscreen() {

    const button =
        presentationStage?.querySelector(
            '#presentationFullscreen'
        );

    if (!button) return;

    button.textContent =

        document.fullscreenElement

            ? '⊡'

            : '⛶';
}

/* =========================================
   OCULTAR CONTROLES
========================================= */

function togglePresentationControls() {

    if (!presentationStage) return;

    presentationControlsHidden =
        !presentationControlsHidden;

    const controls =
        presentationStage.querySelector(
            '#presentationControls'
        );

    const showButton =
        presentationStage.querySelector(
            '#presentationShowControls'
        );

    controls.classList.toggle(

        'controls-hidden',

        presentationControlsHidden

    );

    controls.inert =
        presentationControlsHidden;

    showButton.hidden =
        !presentationControlsHidden;

    if (presentationControlsHidden) {

        showButton.focus();

    } else {

        presentationStage.focus();
    }
}

/* =========================================
   CONECTAR BOTONES
========================================= */

function bindPresentationControls() {

    const actions = {

        presentationPrevious:
            previousPresentationSlide,

        presentationNext:
            nextPresentationSlide,

        presentationFullscreen:
            togglePresentationFullscreen,

        presentationHideControls:
            togglePresentationControls,

        presentationShowControls:
            togglePresentationControls,

        presentationExit:
            exitPresentation

    };

    for (const [id, action] of
        Object.entries(actions)) {

        presentationStage
            .querySelector(`#${id}`)
            .addEventListener(
                'click',
                action
            );
    }
}

/* =========================================
   CONTROLES DE TECLADO
========================================= */

function handlePresentationKeys(event) {

    if (!presentationActive) return;

    if (
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.repeat
    ) return;

    const key =
        event.key.toLowerCase();

    switch (key) {

        case 'arrowright':

            event.preventDefault();

            nextPresentationSlide();

            break;

        case ' ':

            // Conservar el comportamiento normal
            // si hay un botón seleccionado.

            if (
                event.target instanceof HTMLButtonElement
            ) return;

            event.preventDefault();

            nextPresentationSlide();

            break;

        case 'arrowleft':

            event.preventDefault();

            previousPresentationSlide();

            break;

        case 'f':

            event.preventDefault();

            togglePresentationFullscreen();

            break;

        case 'h':

            event.preventDefault();

            togglePresentationControls();

            break;

        case 'tab':

            // Mantener el foco dentro
            // de la presentación.

            const buttons = Array.from(

                presentationStage.querySelectorAll(
                    'button:not(:disabled)'
                )

            ).filter(button =>

                !button.hidden &&

                !button.closest('[inert]')

            );

            if (!buttons.length) break;

            const first = buttons[0];

            const last =
                buttons[buttons.length - 1];

            if (event.shiftKey) {

                if (
                    document.activeElement === first ||
                    document.activeElement === presentationStage
                ) {

                    event.preventDefault();

                    last.focus();
                }

            } else if (
                document.activeElement === last
            ) {

                event.preventDefault();

                first.focus();
            }

            break;
    }
}

/* =========================================
   SALIR DE PRESENTACIÓN
========================================= */

function exitPresentation() {

    if (!confirm(

        '¿Salir de la presentación? Podrás iniciarla nuevamente.'

    )) return;

    destroyPresentation();
}

function destroyPresentation() {

    if (!presentationActive) return;

    presentationActive = false;
    clearWinnerEffects();

    /* SALIR DE PANTALLA COMPLETA */

    if (
        document.fullscreenElement ===
        presentationStage
    ) {

        document.exitFullscreen()
            .catch(() => {});
    }

    /* ELIMINAR EVENTOS */

    document.removeEventListener(

        'keydown',

        handlePresentationKeys

    );

    document.removeEventListener(

        'fullscreenchange',

        updatePresentationFullscreen

    );

    /* ELIMINAR ESCENARIO */

    presentationStage?.remove();

    presentationStage = null;

    presentationData = null;

    presentationSlides = [];

    presentationIndex = 0;

    document.body.style.overflow =
        presentationPreviousOverflow;

    if (
        presentationPreviousFocus?.isConnected
    ) {

        presentationPreviousFocus.focus();
    }

    presentationPreviousFocus = null;
}

/* =========================================
   LIMPIEZA AL CAMBIAR DE PÁGINA
========================================= */

window.addEventListener(

    'hashchange',

    () => {

        if (presentationActive) {

            destroyPresentation();
        }
    }
);
