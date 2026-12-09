
/* =========================================
   THE PAPU AWARDS 2026
   REVELACIÓN DE GANADORES
========================================= */

let winnerRevealTimer = null;
let winnerRevealing = false;

let winnerPhotoTimers = [];
let winnerAnimationFrames = [];

/* CONFIGURACIÓN */

const WINNER_PHOTO_INTERVAL = 4000;

const WINNER_REVEAL_DURATION = 1800;

/* =========================================
   LIMPIAR ANIMACIONES Y TEMPORIZADORES
========================================= */

function clearWinnerEffects() {

    if (winnerRevealTimer !== null) {

        clearTimeout(winnerRevealTimer);

        winnerRevealTimer = null;
    }

    winnerRevealing = false;

    for (const timer of winnerPhotoTimers) {

        clearInterval(timer);
    }

    winnerPhotoTimers = [];

    for (const frame of winnerAnimationFrames) {

        cancelAnimationFrame(frame);
    }

    winnerAnimationFrames = [];
}

/* =========================================
   APERTURA DEL SOBRE
========================================= */

function revealCategoryWinner() {

    if (
        !presentationActive ||
        winnerRevealing ||
        !presentationStage
    ) return;

    const slide =
        presentationSlides[presentationIndex];

    if (slide?.type !== 'category-envelope') {

        return;
    }

    const nextSlide =
        presentationSlides[presentationIndex + 1];

    if (

        nextSlide?.type !== 'category-winner' ||

        nextSlide.category.id !== slide.category.id

    ) return;

    const envelope =
        presentationStage.querySelector(
            '.award-envelope'
        );

    if (!envelope) return;

    winnerRevealing = true;

    const expectedIndex =
        presentationIndex;

    const stage =
        presentationStage;

    envelope.classList.add(
        'envelope-opening'
    );

    envelope.setAttribute(

        'aria-label',

        'Abriendo sobre dorado'

    );

    const button =
        stage.querySelector(
            '#revealWinnerButton'
        );

    if (button) {

        button.disabled = true;

        button.textContent =
            'Revelando ganador...';
    }

    const next =
        stage.querySelector(
            '#presentationNext'
        );

    const previous =
        stage.querySelector(
            '#presentationPrevious'
        );

    if (next) next.disabled = true;

    if (previous) previous.disabled = true;

    const heading =
        stage.querySelector(
            '.award-envelope-heading'
        );

    if (heading) {

        heading.textContent =
            'El momento ha llegado...';
    }

    /* RESPETAR MOVIMIENTO REDUCIDO */

    const reducedMotion =
        window.matchMedia(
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

    }, reducedMotion ? 0 : WINNER_REVEAL_DURATION);
}

/* =========================================
   MOSTRAR GANADORES DE CATEGORÍA
========================================= */

function renderCategoryWinner(page, slide) {

    const category = slide.category;

    /*
       Utilizamos los ganadores calculados
       directamente por Supabase.

       No volvemos a calcular los resultados.
    */

    const winners = [

        ...(category.nominees || [])

    ].filter(person => person.is_winner)

        .sort((a, b) => {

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

    page.classList.add(
        'winner-reveal-page'
    );

    page.append(

        createAwardEyebrow(slide),

        awardEl(

            'h2',

            category.name,

            'winner-category-heading'

        ),

        createAwardLine()

    );

    /* SIN GANADOR */

    if (!winners.length) {

        page.append(

            awardEl(

                'div',

                '♛',

                'winner-crown'

            ),

            awardEl(

                'h2',

                'Sin ganador',

                'presentation-heading'

            ),

            awardEl(

                'p',

                'Esta categoría no tiene votos definitivos.',

                'presentation-subtitle'

            )
        );

        return;
    }

    /* ETIQUETA DE GANADOR */

    const label = awardEl(

        'div',

        winners.length === 1

            ? 'G A N A D O R'

            : 'G A N A D O R E S',

        'winner-reveal-label'

    );

    page.append(label);

    /* EMPATES */

    if (winners.length > 1) {

        page.append(

            awardEl(

                'p',

                'EMPATE — PREMIO COMPARTIDO',

                'winner-tie-label'

            )
        );
    }

    /* TARJETAS DE GANADORES */

    const grid = awardEl(

        'div',

        null,

        'winner-reveal-grid'

    );

    if (winners.length === 1) {

        grid.classList.add(
            'single-winner'
        );

    } else if (winners.length === 2) {

        grid.classList.add(
            'double-winner'
        );

    } else {

        grid.classList.add(
            'multiple-winners'
        );
    }

    winners.forEach((person, index) => {

        const card = createWinnerCard(
            person,
            index
        );

        grid.append(card);
    });

    page.append(

        grid,

        createAwardLine(),

        awardEl(

            'span',

            `${category.total_votes} VOTOS DEFINITIVOS EN ESTA CATEGORÍA`,

            'winner-category-total'

        )
    );

    createWinnerConfetti(page);
}

/* =========================================
   TARJETA DEL GANADOR
========================================= */

function createWinnerCard(person, index) {

    const card = awardEl(

        'article',

        null,

        'winner-reveal-card'

    );

    card.style.animationDelay =

        `${0.15 + index * 0.2}s`;

    /* FOTOGRAFÍAS ROTATIVAS */

    const gallery = createWinnerGallery(
        person
    );

    /* NOMBRE */

    const name = awardEl(

        'h3',

        person.nickname ||
        person.name,

        'winner-name'

    );

    card.append(gallery, name);

    if (

        person.nickname &&

        person.nickname !== person.name

    ) {

        card.append(

            awardEl(

                'span',

                person.name,

                'winner-real-name'

            )
        );
    }

    /* ESTADÍSTICAS */

    const stats = awardEl(

        'div',

        null,

        'winner-statistics'

    );

    const votesBox = awardEl(

        'div',

        null,

        'winner-stat-box'

    );

    const votesNumber = awardEl(

        'strong',

        '0',

        'winner-votes-number'

    );

    votesBox.append(

        votesNumber,

        awardEl(

            'span',

            'VOTOS'

        )
    );

    const percentageBox = awardEl(

        'div',

        null,

        'winner-stat-box'

    );

    const percentageNumber = awardEl(

        'strong',

        '0%',

        'winner-percentage-number'

    );

    percentageBox.append(

        percentageNumber,

        awardEl(

            'span',

            'DEL TOTAL'

        )
    );

    stats.append(

        votesBox,

        percentageBox

    );

    card.append(stats);

    /* ANIMAR LOS NÚMEROS */

    animateWinnerNumber(

        votesNumber,

        Number(person.votes) || 0,

        '',

        0

    );

    animateWinnerNumber(

        percentageNumber,

        Number(person.percentage) || 0,

        '%',

        1

    );

    return card;
}

/* =========================================
   GALERÍA AUTOMÁTICA DE FOTOGRAFÍAS
========================================= */

function createWinnerGallery(person) {

    const gallery = awardEl(

        'div',

        null,

        'winner-gallery'

    );

    const frame = awardEl(

        'div',

        null,

        'winner-photo-frame'

    );

    const crown = awardEl(

        'div',

        '♛',

        'winner-photo-crown'

    );

    gallery.append(crown, frame);

    const photos = [

        ...new Set(

            (person.photos || [])
                .filter(Boolean)

        )

    ];

    if (!photos.length) {

        frame.append(

            awardEl(

                'span',

                '♟',

                'winner-photo-fallback'

            )
        );

        return gallery;
    }

    const images = [];

    const failed = new Set();

    const dots = [];

    let currentPhoto = 0;

    let rotationTimer = null;

    /* CREAR LAS FOTOGRAFÍAS */

    photos.forEach((url, index) => {

        const img =
            document.createElement('img');

        img.className =
            'winner-gallery-image';

        img.alt =

            `${person.nickname || person.name} — Fotografía ${index + 1}`;

        img.decoding = 'async';

        img.addEventListener(

            'error',

            () => {

                failed.add(index);

                if (failed.size === photos.length) {

                    if (rotationTimer !== null) {

                        clearInterval(rotationTimer);
                    }

                    frame.replaceChildren(

                        awardEl(

                            'span',

                            '♟',

                            'winner-photo-fallback'

                        )
                    );

                    gallery.querySelector(
                        '.winner-photo-dots'
                    )?.remove();

                } else if (
                    currentPhoto === index
                ) {

                    advancePhoto();
                }
            },

            { once: true }

        );

        if (index === 0) {

            img.classList.add('active');
        }

        frame.append(img);

        images.push(img);

        img.src = url;
    });

    /* INDICADORES */

    if (photos.length > 1) {

        const indicators = awardEl(

            'div',

            null,

            'winner-photo-dots'

        );

        photos.forEach((_, index) => {

            const dot = awardEl(

                'span',

                null,

                'winner-photo-dot'

            );

            if (index === 0) {

                dot.classList.add('active');
            }

            dots.push(dot);

            indicators.append(dot);
        });

        gallery.append(indicators);
    }

    /* CAMBIAR FOTOGRAFÍA */

    function showPhoto(index) {

        currentPhoto = index;

        images.forEach((img, i) => {

            img.classList.toggle(

                'active',

                i === currentPhoto &&
                !failed.has(i)

            );
        });

        dots.forEach((dot, i) => {

            dot.classList.toggle(

                'active',

                i === currentPhoto

            );
        });
    }

    function advancePhoto() {

        if (failed.size === photos.length) {

            return;
        }

        for (

            let step = 1;

            step <= photos.length;

            step++

        ) {

            const next =

                (currentPhoto + step) %
                photos.length;

            if (!failed.has(next)) {

                showPhoto(next);

                break;
            }
        }
    }

    /* ROTACIÓN AUTOMÁTICA */

    const reducedMotion =
        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

    if (photos.length > 1 && !reducedMotion) {

        rotationTimer = setInterval(() => {

            if (!gallery.isConnected) {

                clearInterval(rotationTimer);

                return;
            }

            advancePhoto();

        }, WINNER_PHOTO_INTERVAL);

        winnerPhotoTimers.push(
            rotationTimer
        );
    }

    return gallery;
}

/* =========================================
   CONTEO ANIMADO
========================================= */

function animateWinnerNumber(

    element,

    target,

    suffix = '',

    decimals = 0

) {

    const duration = 1600;

    const reducedMotion =
        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

    if (reducedMotion) {

        element.textContent =

            target.toFixed(decimals) +
            suffix;

        return;
    }

    const start = performance.now();

    let frameId = null;

    function update(now) {

        winnerAnimationFrames =
            winnerAnimationFrames.filter(
                id => id !== frameId
            );

        if (!element.isConnected) {

            return;
        }

        const progress = Math.min(

            (now - start) / duration,

            1

        );

        const eased =

            1 - Math.pow(
                1 - progress,
                3
            );

        const value =
            target * eased;

        element.textContent =

            value.toFixed(decimals) +
            suffix;

        if (progress < 1) {

            frameId =
                requestAnimationFrame(update);

            winnerAnimationFrames.push(
                frameId
            );

        } else {

            element.textContent =

                target.toFixed(decimals) +
                suffix;
        }
    }

    frameId = requestAnimationFrame(update);

    winnerAnimationFrames.push(frameId);
}

/* =========================================
   CONFETI DORADO
========================================= */

function createWinnerConfetti(page) {

    if (

        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches

    ) return;

    const container = awardEl(

        'div',

        null,

        'winner-confetti-container'

    );

    container.setAttribute(

        'aria-hidden',

        'true'

    );

    const colors = [

        '#f1d89b',

        '#d6b36b',

        '#b88c44',

        '#fff0c4',

        '#96703a'

    ];

    const total =

        window.innerWidth < 700

            ? 65

            : 140;

    for (let i = 0; i < total; i++) {

        const particle = awardEl(

            'span',

            null,

            'winner-confetti-piece'

        );

        particle.style.left =

            `${Math.random() * 100}%`;

        particle.style.width =

            `${3 + Math.random() * 8}px`;

        particle.style.height =

            `${5 + Math.random() * 12}px`;

        particle.style.background =

            colors[i % colors.length];

        particle.style.animationDuration =

            `${3 + Math.random() * 4}s`;

        particle.style.animationDelay =

            `${Math.random() * 1.5}s`;

        particle.style.setProperty(

            '--confetti-drift',

            `${Math.random() * 240 - 120}px`

        );

        particle.style.setProperty(

            '--confetti-rotation',

            `${Math.random() * 1000 - 500}deg`

        );

        container.append(particle);
    }

    page.append(container);
}

/* =========================================
   PRECARGAR FOTOGRAFÍAS DE GANADORES
========================================= */

function preloadWinnerPhotos() {

    if (!presentationData) return;

    const urls = new Set();

    for (const category of

        presentationData.categories || []

    ) {

        for (const person of

            category.nominees || []

        ) {

            if (!person.is_winner) continue;

            for (const photo of

                person.photos || []

            ) {

                if (photo) {

                    urls.add(photo);
                }
            }
        }
    }

    for (const url of urls) {

        const image = new Image();

        image.src = url;
    }
}
