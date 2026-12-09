
/* =========================================
   THE PAPU AWARDS - CEREMONIA
========================================= */

let ceremonyData = null;
let ceremonyRequest = 0;

/* =========================================
   ELEMENTOS AUXILIARES
========================================= */

function ceremonyEl(tag, text, className) {

    const el = document.createElement(tag);

    if (text != null) {
        el.textContent = text;
    }

    if (className) {
        el.className = className;
    }

    return el;
}

function ceremonyButton(text, action, className) {

    const button = ceremonyEl(
        'button',
        text,
        className || 'ceremony-button'
    );

    button.type = 'button';

    button.addEventListener(
        'click',
        action
    );

    return button;
}

/* =========================================
   PANTALLA DE ACCESO
========================================= */

async function renderCeremony() {

    const request = ++ceremonyRequest;

    ceremonyData = null;

    const root =
        document.querySelector('#app');

    if (!root) return;

    root.innerHTML = `
        <section class="ceremony-lobby">

            <div class="ceremony-ambient"></div>

            <div class="ceremony-brand">
                THE PAPU AWARDS
            </div>

            <div class="ceremony-year">
                2 0 2 6
            </div>

            <div
                id="ceremonyIcon"
                class="ceremony-lobby-icon"
            >
                ♛
            </div>

            <h2 id="ceremonyLobbyTitle">
                La gran ceremonia
            </h2>

            <p id="ceremonyLobbyDescription">
                Comprobando disponibilidad...
            </p>

            <div class="ceremony-gold-line"></div>

            <div id="ceremonyLobbyActions"></div>

            <a
                href="#inicio"
                class="ceremony-back"
            >
                ← Volver al inicio
            </a>

        </section>
    `;

    const screen =
        root.querySelector('.ceremony-lobby');

    const current = () =>
        request === ceremonyRequest &&
        location.hash === '#ceremonia' &&
        screen.isConnected;

    const title = screen.querySelector(
        '#ceremonyLobbyTitle'
    );

    const description = screen.querySelector(
        '#ceremonyLobbyDescription'
    );

    const actions = screen.querySelector(
        '#ceremonyLobbyActions'
    );

    try {

        const { data, error } = await db.rpc(

            'get_ceremony_status',

            {
                p_year: 2026
            }
        );

        if (!current()) return;

        if (error) throw error;

        if (!data?.success) {

            throw new Error(
                data?.message ||
                'Evento no disponible.'
            );
        }

        if (!data.available) {

            /* CEREMONIA BLOQUEADA */

            title.textContent =
                'La espera continúa';

            description.textContent =
                'Los resultados todavía no han sido revelados. Prepárate para descubrir a los protagonistas del año.';

            actions.append(

                ceremonyEl(

                    'div',

                    'CEREMONIA NO DISPONIBLE',

                    'ceremony-status locked'

                ),

                ceremonyButton(

                    '↻ Comprobar disponibilidad',

                    renderCeremony

                )
            );

        } else {

            /* CEREMONIA DISPONIBLE */

            screen.classList.add(
                'ceremony-available'
            );

            title.textContent =
                'Ha llegado el momento';

            description.textContent =
                'Los votos han sido contabilizados. Es hora de descubrir quiénes se llevarán los premios de este año.';

            actions.append(

                ceremonyEl(

                    'div',

                    'CEREMONIA DISPONIBLE',

                    'ceremony-status available'

                ),

                ceremonyButton(

                    'Entrar a la ceremonia →',

                    loadCeremonyData,

                    'ceremony-button ceremony-primary'

                )
            );
        }

    } catch (error) {

        if (!current()) return;

        title.textContent =
            'No se pudo comprobar la ceremonia';

        description.textContent =
            error.message ||
            'Intenta nuevamente.';

        actions.replaceChildren(

            ceremonyButton(

                'Reintentar',

                renderCeremony

            )
        );
    }
}

/* =========================================
   CARGAR RESULTADOS AUTORIZADOS
========================================= */

async function loadCeremonyData() {

    const request = ++ceremonyRequest;

    ceremonyData = null;

    const root =
        document.querySelector('#app');

    if (!root) return;

    root.innerHTML = `
        <section class="ceremony-lobby">

            <div class="ceremony-brand">
                THE PAPU AWARDS 2026
            </div>

            <div class="ceremony-lobby-icon">
                ♛
            </div>

            <h2>Preparando la ceremonia</h2>

            <p>
                Cargando premios y fotografías...
            </p>

            <div class="ceremony-loading">
                <span></span>
            </div>

            <button
                id="cancelCeremonyLoading"
                class="ceremony-button"
            >
                Cancelar
            </button>

        </section>
    `;

    root.querySelector(
        '#cancelCeremonyLoading'
    ).addEventListener(

        'click',

        renderCeremony
    );

    const current = () =>
        request === ceremonyRequest &&
        location.hash === '#ceremonia';

    try {

        const { data, error } =
            await db.functions.invoke(

                'ceremony-data',

                {
                    body: {}
                }
            );

        if (!current()) return;

        if (error) throw error;

        if (!data?.success || !data?.available) {

            throw new Error(

                data?.message ||

                'La ceremonia todavía no está disponible.'

            );
        }

        if (!data.categories?.length) {

            throw new Error(
                'No existen categorías disponibles.'
            );
        }

        ceremonyData = data;

        showCeremonyReady();

    } catch (error) {

        if (!current()) return;

        root.replaceChildren();

        const screen = ceremonyEl(
            'section',
            null,
            'ceremony-lobby'
        );

        screen.append(

            ceremonyEl(
                'h2',
                'Ceremonia no disponible'
            ),

            ceremonyEl(
                'p',
                error.message
            ),

            ceremonyButton(
                'Volver',
                renderCeremony
            )
        );

        root.append(screen);

        console.error(
            'Error de ceremonia:',
            error.message
        );
    }
}

/* =========================================
   CEREMONIA PREPARADA
========================================= */

function showCeremonyReady() {

    if (!ceremonyData) {

        renderCeremony();

        return;
    }

    const root =
        document.querySelector('#app');

    root.replaceChildren();

    const screen = ceremonyEl(

        'section',

        null,

        'ceremony-lobby ceremony-available'
    );

    screen.append(

        ceremonyEl(

            'div',

            'THE PAPU AWARDS 2026',

            'ceremony-brand'

        ),

        ceremonyEl(

            'div',

            '♛',

            'ceremony-lobby-icon'

        ),

        ceremonyEl(

            'h2',

            'Bienvenidos a la gran noche'

        ),

        ceremonyEl(

            'p',

            'Todo está preparado para revelar a los ganadores.'

        )
    );

    const stats = ceremonyEl(

        'div',

        null,

        'ceremony-ready-stats'
    );

    const values = [

        [
            'Participantes',
            ceremonyData.statistics.participants
        ],

        [
            'Premios',
            ceremonyData.statistics.categories
        ],

        [
            'Votos',
            ceremonyData.statistics.total_votes
        ]

    ];

    for (const [label, value] of values) {

        const item = ceremonyEl('div');

        item.append(

            ceremonyEl(
                'strong',
                String(value)
            ),

            ceremonyEl(
                'span',
                label
            )
        );

        stats.append(item);
    }

    screen.append(stats);

    const start = ceremonyEl(
        'button',
        'Comenzar presentación →',
        'ceremony-button ceremony-primary'
    );

    start.type = 'button';

    start.disabled = false;

    start.addEventListener('click', () => {

        console.log('Iniciando presentación cinematográfica');

        startPresentation();

    });

    screen.append(

        ceremonyEl(

            'p',

            'El escenario está preparado. Que comience la gran noche.',

            'ceremony-ready-message'

        ),

        start,

        ceremonyButton(

            'Volver al inicio',

            () => {

                location.hash = '#inicio';

            }

        )
    );

    root.append(screen);
}

/* =========================================
   LIMPIAR DATOS AL SALIR
========================================= */

window.addEventListener(

    'hashchange',

    () => {

        ceremonyRequest++;

        ceremonyData = null;

    }
);
