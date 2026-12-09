
/* ===================================
   PAPU AWARDS - INTERFAZ DE VOTACIÓN
=================================== */

let ballotCategories = [];

let ballotSelections = {};

let ballotPosition = 0;

let ballotLoading = false;

let ballotRequest = 0;

/* ===================================
   FUNCIONES AUXILIARES
=================================== */

function ballotEl(tag, text, className) {

    const element = document.createElement(tag);

    if (text != null) {
        element.textContent = text;
    }

    if (className) {
        element.className = className;
    }

    return element;
}

function ballotButton(text, action, className) {

    const button = ballotEl(
        'button',
        text,
        className || 'ballot-button'
    );

    button.type = 'button';

    button.addEventListener(
        'click',
        action
    );

    return button;
}

/* ===================================
   CARGAR CATEGORÍAS Y NOMINADOS
=================================== */

async function startBallot() {

    if (!voterCode || !voterSession) {

        showVoterLogin();

        return;
    }

    if (ballotLoading) return;

    ballotLoading = true;

    const request = ++ballotRequest;

    const code = voterCode;

    const root =
        document.querySelector('#app');

    root.innerHTML = `
        <section class="ballot-screen">

            <div class="ballot-brand">
                THE PAPU AWARDS 2026
            </div>

            <div class="ballot-loading">

                <div class="loading-spinner"></div>

                <h2>Preparando tu votación</h2>

                <p>
                    Cargando categorías y nominados...
                </p>

            </div>

        </section>
    `;

    function current() {

        return request === ballotRequest &&
            voterCode === code &&
            location.hash === '#votar';
    }

    try {

        const { data, error } =
            await db.functions.invoke(
                'voting-data',
                {
                    body: {
                        code
                    }
                }
            );

        if (!current()) return;

        if (error) throw error;

        if (!data?.success) {

            throw new Error(
                data?.message ||
                'No se pudo cargar la votación.'
            );
        }

        ballotCategories =
            data.categories || [];

        if (!ballotCategories.length) {

            throw new Error(
                'No hay categorías disponibles.'
            );
        }

        if (
            ballotCategories.some(
                category =>
                    !category.nominees?.length
            )
        ) {

            throw new Error(
                'Existe una categoría sin nominados disponibles.'
            );
        }

        // Recuperar votos guardados en Supabase

        const restored =
            await restoreBallotSelections(code);

        if (!current()) return;

        ballotSelections = {};

        voterSession.status =
            restored.status;

        // Recuperar únicamente elecciones
        // que sigan siendo válidas

        for (const category of ballotCategories) {

            const selected =
                restored.selections?.[category.id];

            if (
                category.nominees.some(
                    nominee => nominee.id === selected
                )
            ) {

                ballotSelections[category.id] =
                    selected;
            }
        }

        // Buscar la primera categoría sin responder

        const firstPending =
            ballotCategories.findIndex(
                category =>
                    !ballotSelections[category.id]
            );

        if (firstPending === -1) {

            // Todas las categorías ya fueron respondidas

            ballotPosition =
                ballotCategories.length - 1;

            renderBallotPreview();

        } else {

            // Continuar desde la categoría pendiente

            ballotPosition = firstPending;

            renderBallot();
        }

    } catch (error) {

        if (!current()) return;

        root.replaceChildren();

        const screen = ballotEl(
            'section',
            null,
            'ballot-screen'
        );

        screen.append(

            ballotEl(
                'h2',
                'No se pudo cargar la votación'
            ),

            ballotEl(
                'p',
                error.message
            ),

            ballotButton(
                'Reintentar',
                startBallot
            ),

            ballotButton(
                'Volver',
                showVoterWelcome
            )
        );

        root.append(screen);

        console.error(
            'Error de votación:',
            error.message
        );

    } finally {

        if (request === ballotRequest) {

            ballotLoading = false;
        }
    }
}

/* ===================================
   OBTENER PROGRESO
=================================== */

function getBallotProgress() {

    const completed =
        ballotCategories.filter(

            category =>

                category.nominees.some(

                    nominee =>

                        nominee.id ===
                        ballotSelections[category.id]

                )
        ).length;

    const total =
        ballotCategories.length;

    return {

        completed,

        total,

        percentage: total

            ? Math.round(
                completed / total * 100
            )

            : 0
    };
}

/* ===================================
   MOSTRAR CATEGORÍA ACTUAL
=================================== */

function renderBallot() {

    if (!voterSession || !voterCode) {

        showVoterLogin();

        return;
    }

    const root =
        document.querySelector('#app');

    const category =
        ballotCategories[ballotPosition];

    if (!category) return;

    const progress =
        getBallotProgress();

    root.replaceChildren();

    const screen = ballotEl(
        'section',
        null,
        'ballot-screen'
    );

    /* ENCABEZADO */

    const header = ballotEl(
        'header',
        null,
        'ballot-header'
    );

    header.append(

        ballotEl(
            'div',
            'THE PAPU AWARDS 2026',
            'ballot-brand'
        ),

        ballotEl(
            'p',
            `Votación de ${
                voterSession.nickname ||
                voterSession.name
            }`,
            'ballot-voter-name'
        )
    );

    screen.append(header);

    /* PROGRESO */

    const progressPanel = ballotEl(
        'div',
        null,
        'ballot-progress-panel'
    );

    const progressText = ballotEl(
        'div',
        null,
        'ballot-progress-text'
    );

    progressText.append(

        ballotEl(
            'span',

            `Categoría ${
                ballotPosition + 1
            } de ${progress.total}`
        ),

        ballotEl(
            'span',
            `${progress.percentage}% completado`
        )
    );

    const bar = ballotEl(
        'div',
        null,
        'ballot-progress'
    );

    const fill = ballotEl(
        'div',
        null,
        'ballot-progress-fill'
    );

    fill.style.width =
        `${progress.percentage}%`;

    bar.append(fill);

    progressPanel.append(
        progressText,
        bar
    );

    screen.append(progressPanel);

    /* TÍTULO DE LA CATEGORÍA */

    const title = ballotEl(
        'div',
        null,
        'ballot-category-title'
    );

    title.append(

        ballotEl(
            'span',

            `PREMIO N.º ${
                String(ballotPosition + 1)
                    .padStart(2, '0')
            }`
        ),

        ballotEl(
            'h2',
            category.name
        ),

        ballotEl(
            'p',

            category.description ||

            'Selecciona a tu nominado favorito.'
        )
    );

    screen.append(title);

    /* TARJETAS DE NOMINADOS */

    const grid = ballotEl(
        'div',
        null,
        'ballot-nominee-grid'
    );

    const cards = [];

    for (const nominee of category.nominees) {

        const card = ballotEl(
            'button',
            null,
            'ballot-nominee'
        );

        card.type = 'button';

        const photo = ballotEl(
            'div',
            null,
            'ballot-photo'
        );

        if (nominee.photo_url) {

            const img = ballotEl('img');

            img.src = nominee.photo_url;

            img.alt =
                nominee.nickname ||
                nominee.name;

            img.loading = 'lazy';

            img.addEventListener(
                'error',

                () => {

                    photo.replaceChildren(

                        ballotEl(
                            'span',
                            '♟',
                            'ballot-photo-fallback'
                        )
                    );
                }
            );

            photo.append(img);

        } else {

            photo.append(

                ballotEl(
                    'span',
                    '♟',
                    'ballot-photo-fallback'
                )
            );
        }

        /* INFORMACIÓN */

        const name = ballotEl(

            'strong',

            nominee.nickname ||
            nominee.name
        );

        const selectedText = ballotEl(
            'span',
            '',
            'ballot-selected-text'
        );

        const check = ballotEl(
            'span',
            '',
            'ballot-check'
        );

        card.append(
            photo,
            name
        );

        if (
            nominee.nickname &&
            nominee.nickname !== nominee.name
        ) {

            card.append(

                ballotEl(
                    'span',
                    nominee.name,
                    'ballot-real-name'
                )
            );
        }

        card.append(check, selectedText);

        /* SELECCIONAR NOMINADO */

        card.addEventListener(
            'click',

            async () => {

                if (ballotSaving) return;

                await persistBallotSelection(
                    category.id,
                    nominee.id,
                    screen,
                    updateSelection
                );
            }
        );

        cards.push({

            id: nominee.id,

            card,

            check,

            selectedText

        });

        grid.append(card);
    }

    screen.append(grid);

    /* INDICADOR DE GUARDADO AUTOMÁTICO */

    const saveStatus = ballotEl(
        'div',
        '',
        'ballot-save-status'
    );

    saveStatus.id = 'ballotSaveStatus';

    saveStatus.setAttribute(
        'role',
        'status'
    );

    saveStatus.setAttribute(
        'aria-live',
        'polite'
    );

    if (ballotSelections[category.id]) {

        setBallotSaveStatus(
            'Voto guardado correctamente',
            'saved',
            saveStatus
        );

    } else {

        setBallotSaveStatus(
            'Tus votos se guardan automáticamente',
            'idle',
            saveStatus
        );
    }

    screen.append(saveStatus);

    /* BOTONES DE NAVEGACIÓN */

    const navigation = ballotEl(
        'div',
        null,
        'ballot-navigation'
    );

    const previous = ballotButton(

        '← Anterior',

        () => {

            if (ballotPosition > 0) {

                ballotPosition--;

                renderBallot();
            }
        }
    );

    previous.disabled =
        ballotPosition === 0;

    const isLast =
        ballotPosition ===
        ballotCategories.length - 1;

    const next = ballotButton(

        isLast

            ? 'Revisar mis votos →'

            : 'Siguiente →',

        () => {

            if (
                !ballotSelections[category.id]
            ) return;

            if (isLast) {

                renderBallotPreview();

            } else {

                ballotPosition++;

                renderBallot();
            }
        },

        'ballot-button ballot-primary'
    );

    navigation.append(previous, next);

    screen.append(navigation);

    /* AVISO TEMPORAL */

    screen.append(

        ballotEl(

            'p',

            'Tus elecciones se guardan automáticamente. Puedes salir y continuar más tarde utilizando tu código privado.',

            'ballot-hint'
        )
    );

    const exit = ballotButton(

        'Guardar y salir',

        () => {

            if (!confirm(
                '¿Salir de la votación? Tus elecciones guardadas se conservarán y podrás continuar más tarde.'
            )) return;

            clearBallot();

            exitVoter();
        },

        'ballot-exit'
    );

    screen.append(exit);

    /* ACTUALIZAR SELECCIÓN */

    function updateSelection() {

        const selected =
            ballotSelections[category.id];

        for (const item of cards) {

            const active =
                item.id === selected;

            item.card.classList.toggle(
                'selected',
                active
            );

            item.card.setAttribute(
                'aria-pressed',
                String(active)
            );

            item.check.textContent =

                active ? '✓' : '';

            item.selectedText.textContent =

                active

                    ? 'Seleccionado'

                    : 'Seleccionar';
        }

        next.disabled = !selected;

        const updated =
            getBallotProgress();

        progressText.lastChild.textContent =

            `${updated.percentage}% completado`;

        fill.style.width =

            `${updated.percentage}%`;
    }

    updateSelection();

    root.append(screen);

    window.scrollTo({
        top: 0,
        behavior: 'instant'
    });
}

/* ===================================
   VISTA PREVIA DE VOTOS
=================================== */

function renderBallotPreview() {

    if (!voterSession || !voterCode) {

        showVoterLogin();

        return;
    }

    const root =
        document.querySelector('#app');

    const progress =
        getBallotProgress();

    root.replaceChildren();

    const screen = ballotEl(
        'section',
        null,
        'ballot-screen'
    );

    screen.append(

        ballotEl(
            'div',
            'THE PAPU AWARDS 2026',
            'ballot-brand'
        ),

        ballotEl(
            'h2',
            'Revisa tus votos',
            'ballot-review-title'
        ),

        ballotEl(
            'p',

            `${progress.completed} de ${progress.total} categorías seleccionadas.`,

            'ballot-hint'
        )
    );

    const list = ballotEl(
        'div',
        null,
        'ballot-review-list'
    );

    ballotCategories.forEach(
        (category, index) => {

            const nominee =
                category.nominees.find(

                    n => n.id ===
                        ballotSelections[category.id]
                );

            const row = ballotEl(
                'article',
                null,
                'ballot-review-row'
            );

            const img = ballotEl('img');

            img.alt = 'Nominado seleccionado';

            if (nominee?.photo_url) {

                img.src = nominee.photo_url;
            }

            const info = ballotEl('div');

            info.append(

                ballotEl(
                    'span',
                    category.name
                ),

                ballotEl(
                    'strong',

                    nominee?.nickname ||

                    nominee?.name ||

                    'Sin selección'
                )
            );

            const edit = ballotButton(

                'Cambiar',

                () => {

                    ballotPosition = index;

                    renderBallot();
                }
            );

            row.append(img, info, edit);

            list.append(row);
        }
    );

    screen.append(list);

    const finish = ballotEl(
        'button',
        'Finalizar votación →',
        'ballot-button ballot-primary'
    );

    finish.type = 'button';

    finish.addEventListener(
        'click', () => {
            console.log('Finalizar votación');
            showBallotConfirmation();
        }
    );

    finish.disabled = 
        progress.total === 0 ||
        progress.completed !== progress.total ||
        ballotSaving ||
        ballotSubmitting;

    screen.append(finish);

    screen.append(

        ballotEl(
            'p',

            'Revisa cuidadosamente tus elecciones. Después de finalizar, solamente el organizador podrá permitirte modificarlas.',

            'ballot-hint'
        )
    );

    screen.append(

        ballotButton(

            '← Volver a las categorías',

            () => renderBallot()
        )
    );

    root.append(screen);

    window.scrollTo({
        top: 0,
        behavior: 'instant'
    });
}

/* ===================================
   LIMPIAR VOTACIÓN TEMPORAL
=================================== */

function clearBallot() {

    ballotRequest++;

    ballotCategories = [];

    ballotSelections = {};

    ballotPosition = 0;

    ballotLoading = false;
}

window.addEventListener(
    'hashchange',
    clearBallot
);
