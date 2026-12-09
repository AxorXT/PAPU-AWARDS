
/* =========================================
   THE PAPU AWARDS 2026
   CATEGORÍAS, FINALISTAS Y GANADORES
========================================= */

const MAX_AWARD_FINALISTS = 4;

/* =========================================
   GENERAR PANTALLAS
========================================= */

function appendCategoryPresentationSlides() {

    const categories = [

        ...(presentationData.categories || [])

    ].sort((a, b) =>

        Number(a.display_order) -
        Number(b.display_order) ||

        String(a.id).localeCompare(
            String(b.id)
        )
    );

    categories.forEach((category, index) => {

        const information = {

            category,

            categoryIndex: index,

            categoryTotal: categories.length

        };

        presentationSlides.push({

            ...information,

            type: 'category-title'

        });

        presentationSlides.push({

            ...information,

            type: 'category-nominees'

        });

        presentationSlides.push({

            ...information,

            type: 'category-envelope'

        });

        presentationSlides.push({

            ...information,

            type: 'category-winner'

        });

    });
}

/* =========================================
   ELEMENTOS AUXILIARES
========================================= */

function awardEl(tag, text, className) {

    const element =
        document.createElement(tag);

    if (text != null) {

        element.textContent = text;
    }

    if (className) {

        element.className = className;
    }

    return element;
}

function getAwardNumber(slide) {

    return String(

        slide.categoryIndex + 1

    ).padStart(2, '0');
}

function createAwardEyebrow(slide) {

    return awardEl(

        'div',

        `PREMIO ${getAwardNumber(slide)} / ${String(slide.categoryTotal).padStart(2, '0')}`,

        'presentation-eyebrow'

    );
}

function createAwardLine() {

    return awardEl(

        'div',

        null,

        'presentation-decorative-line'

    );
}

/* =========================================
   SELECCIONAR FINALISTAS
========================================= */

function getCategoryFinalists(category) {

    const rankedNominees = [

        ...(category.nominees || [])

    ].sort((a, b) => {

        return Number(b.votes) -
               Number(a.votes) ||

            String(a.nickname || a.name || '')
                .localeCompare(

                    String(
                        b.nickname || b.name || ''
                    ),

                    'es',

                    { sensitivity: 'base' }

                ) ||

            String(a.participant_id)
                .localeCompare(
                    String(b.participant_id)
                );
    });

    const finalists = rankedNominees.slice(

        0,

        MAX_AWARD_FINALISTS

    );

    /* INCLUIR EMPATES EN CUARTO LUGAR */

    if (

        rankedNominees.length >
        MAX_AWARD_FINALISTS

    ) {

        const cutoffVotes = Number(

            rankedNominees[
                MAX_AWARD_FINALISTS - 1
            ].votes

        );

        for (const person of rankedNominees.slice(
            MAX_AWARD_FINALISTS
        )) {

            if (
                Number(person.votes) ===
                cutoffVotes
            ) {

                finalists.push(person);
            }
        }
    }

    /* ORDEN ALFABÉTICO */

    return finalists.sort((a, b) => {

        return String(
            a.nickname || a.name || ''
        ).localeCompare(

            String(
                b.nickname || b.name || ''
            ),

            'es',

            { sensitivity: 'base' }

        ) ||

        String(a.participant_id)
            .localeCompare(
                String(b.participant_id)
            );
    });
}

/* =========================================
   TÍTULO DE CATEGORÍA
========================================= */

function renderCategoryTitle(page, slide) {

    const category = slide.category;

    page.append(

        createAwardEyebrow(slide),

        awardEl(

            'div',

            '♛',

            'award-title-emblem'

        ),

        awardEl(

            'h2',

            category.name,

            'award-category-title'

        ),

        createAwardLine()

    );

    if (category.description) {

        page.append(

            awardEl(

                'p',

                category.description,

                'award-category-description'

            )
        );
    }

    page.append(

        awardEl(

            'span',

            'UNA NUEVA OPORTUNIDAD PARA HACER HISTORIA',

            'award-category-caption'

        )
    );
}

/* =========================================
   FOTOGRAFÍA DE FINALISTA
========================================= */

function createAwardPhoto(person) {

    const frame = awardEl(

        'div',

        null,

        'award-nominee-photo'

    );

    const photo = person.photos?.[0];

    function fallback() {

        frame.replaceChildren(

            awardEl(

                'span',

                '♟',

                'award-photo-fallback'

            )
        );
    }

    if (!photo) {

        fallback();

        return frame;
    }

    const image =
        document.createElement('img');

    image.alt =
        person.nickname || person.name;

    image.decoding = 'async';

    image.addEventListener(

        'error',

        fallback,

        { once: true }

    );

    image.src = photo;

    frame.append(image);

    return frame;
}

/* =========================================
   PRESENTAR FINALISTAS
========================================= */

function renderCategoryNominees(page, slide) {

    const category = slide.category;

    const nominees = getCategoryFinalists(
        category
    );

    page.append(

        createAwardEyebrow(slide),

        awardEl(

            'h2',

            category.name,

            'award-nominees-heading'

        ),

        createAwardLine(),

        awardEl(

            'p',

            'Los finalistas son...',

            'award-nominees-intro'

        )
    );

    const grid = awardEl(

        'div',

        null,

        'award-nominees-grid'

    );

    const total = nominees.length;

    if (total <= 3) {

        grid.classList.add(
            'few-nominees'
        );

    } else if (total === 4) {

        grid.classList.add(
            'four-nominees'
        );

    } else if (total <= 6) {

        grid.classList.add(
            'medium-nominees'
        );

    } else {

        grid.classList.add(
            'many-nominees'
        );
    }

    nominees.forEach((person, index) => {

        const card = awardEl(

            'article',

            null,

            'award-nominee-card'

        );

        card.style.animationDelay =

            `${0.25 + index * 0.18}s`;

        card.append(

            createAwardPhoto(person),

            awardEl(

                'h3',

                person.nickname ||
                person.name,

                'award-nominee-name'

            )
        );

        if (

            person.nickname &&

            person.nickname !== person.name

        ) {

            card.append(

                awardEl(

                    'span',

                    person.name,

                    'award-nominee-real-name'

                )
            );
        }

        grid.append(card);
    });

    if (!nominees.length) {

        grid.append(

            awardEl(

                'p',

                'No hay finalistas disponibles.'

            )
        );
    }

    page.append(

        grid,

        awardEl(

            'span',

            `${total} ${total === 1 ? 'FINALISTA' : 'FINALISTAS'}`,

            'award-category-caption'

        )
    );
}

/* =========================================
   SOBRE DORADO INTERACTIVO
========================================= */

function renderCategoryEnvelope(page, slide) {

    const category = slide.category;

    page.append(

        createAwardEyebrow(slide),

        awardEl(

            'h2',

            category.name,

            'award-nominees-heading'

        ),

        awardEl(

            'p',

            'Y el ganador es...',

            'award-envelope-heading'

        )
    );

    /* SOBRE */

    const envelope = awardEl(

        'button',

        null,

        'award-envelope'

    );

    envelope.type = 'button';

    envelope.setAttribute(

        'aria-label',

        'Abrir sobre y revelar ganador'

    );

    envelope.innerHTML = `

        <div class="award-envelope-shadow"></div>

        <div class="award-envelope-body">

            <div class="award-envelope-letter">

                <strong>THE PAPU AWARDS</strong>

                <span>2026</span>

                <span>EL RESULTADO ESTÁ DECIDIDO</span>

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

        () => {

            revealCategoryWinner();

        }
    );

    /* BOTÓN REVELAR */

    const revealButton = awardEl(

        'button',

        'Abrir sobre y revelar ganador',

        'award-reveal-button'

    );

    revealButton.id =
        'revealWinnerButton';

    revealButton.type = 'button';

    revealButton.addEventListener(

        'click',

        () => {

            revealCategoryWinner();

        }
    );

    page.append(

        envelope,

        createAwardLine(),

        awardEl(

            'span',

            'EL RESULTADO ESTÁ DECIDIDO',

            'award-category-caption'

        ),

        revealButton

    );
}

/* =========================================
   PRECARGAR FOTOGRAFÍAS DE FINALISTAS
========================================= */

function preloadCategoryPhotos() {

    if (!presentationData) return;

    const urls = new Set();

    for (const category of

        presentationData.categories || []

    ) {

        const finalists =
            getCategoryFinalists(category);

        for (const person of finalists) {

            if (person.photos?.[0]) {

                urls.add(person.photos[0]);
            }
        }
    }

    for (const url of urls) {

        const image = new Image();

        image.src = url;
    }
}

/* =========================================
   FINAL DE CATEGORÍAS
========================================= */

function renderCategoryEnd(page) {

    page.append(

        awardEl(

            'div',

            'THE PAPU AWARDS 2026',

            'presentation-eyebrow'

        ),

        awardEl(

            'div',

            '♛',

            'presentation-intermission-icon'

        ),

        awardEl(

            'h2',

            'Una noche llena de protagonistas.',

            'presentation-heading'

        ),

        createAwardLine(),

        awardEl(

            'p',

            'Todos los ganadores han sido revelados.',

            'presentation-subtitle'

        ),

        awardEl(

            'span',

            'SOLO QUEDA EL GRAN PREMIO DEL AÑO',

            'award-category-caption'

        )
    );
}
