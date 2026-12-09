
/* =========================================
   THE PAPU AWARDS - RESULTADOS
========================================= */

let resultsRequest = 0;

/* ELEMENTOS AUXILIARES */

function resultsEl(tag, text, className) {

    const el = document.createElement(tag);

    if (text != null) {
        el.textContent = text;
    }

    if (className) {
        el.className = className;
    }

    return el;
}

function resultsButton(text, action, className) {

    const button = resultsEl(
        'button',
        text,
        className || 'results-button'
    );

    button.type = 'button';

    button.addEventListener('click', action);

    return button;
}

/* =========================================
   CARGAR RESULTADOS
========================================= */

async function showResults() {

    const root = document.querySelector(
        '#dashboardContent'
    );

    if (!root) return;

    const request = ++resultsRequest;

    const view = resultsEl(
        'section',
        null,
        'results-view'
    );

    root.replaceChildren(view);

    const current = () =>
        request === resultsRequest &&
        adminSection === 'results' &&
        view.isConnected;

    /* ENCABEZADO */

    const header = resultsEl(
        'div',
        null,
        'results-header'
    );

    const heading = resultsEl('div');

    heading.append(

        resultsEl(
            'h3',
            'Resultados de la premiación'
        ),

        resultsEl(
            'p',
            'Consulta los votos definitivos y ganadores.'
        )
    );

    const refresh = resultsButton(
        '↻ Actualizar',
        showResults
    );

    refresh.disabled = true;

    header.append(heading, refresh);

    view.append(header);

    const content = resultsEl(
        'div',
        null,
        'results-content'
    );

    content.append(

        resultsEl(
            'p',
            'Calculando resultados...'
        )
    );

    view.append(content);

    try {

        /* COMPROBAR ESTADO DEL EVENTO */

        const {
            data: event,
            error: eventError
        } = await db
            .from('events')
            .select('*')
            .eq('year', 2026)
            .single();

        if (eventError) throw eventError;

        if (!current()) return;

        if (event.voting_open) {

            content.replaceChildren();

            const locked = resultsEl(
                'div',
                null,
                'results-locked'
            );

            locked.append(

                resultsEl(
                    'div',
                    '♛',
                    'results-lock-icon'
                ),

                resultsEl(
                    'h3',
                    'Resultados bloqueados'
                ),

                resultsEl(
                    'p',
                    'Debes cerrar las votaciones antes de consultar los resultados.'
                ),

                resultsButton(

                    'Ir a votaciones',

                    () => openAdminSection(
                        'voting'
                    )
                )
            );

            content.append(locked);

            return;
        }

        /* CONSULTAR MOTOR DE RESULTADOS */

        const { data, error } = await db.rpc(

            'get_award_results',

            {
                p_year: 2026
            }
        );

        if (error) throw error;

        if (!current()) return;

        if (!data?.success) {

            throw new Error(
                'No se pudieron calcular los resultados.'
            );
        }

        /* FOTOGRAFÍAS PRIVADAS */

        const photoUrls = await loadResultsPhotos(
            data
        );

        if (!current()) return;

        content.replaceChildren();

        renderResultsDashboard(
            content,
            data,
            photoUrls
        );

    } catch (error) {

        if (!current()) return;

        content.replaceChildren();

        const message = resultsEl(
            'div',
            null,
            'results-error'
        );

        message.append(

            resultsEl(
                'h3',
                'No se pudieron cargar los resultados'
            ),

            resultsEl(
                'p',
                error.message || String(error)
            ),

            resultsButton(
                'Reintentar',
                showResults
            )
        );

        content.append(message);

        console.error(
            'Error de resultados:',
            error.message
        );

    } finally {

        refresh.disabled = false;
    }
}

/* =========================================
   CARGAR FOTOGRAFÍAS
========================================= */

async function loadResultsPhotos(data) {

    const paths = new Set();

    for (const participant of
        data.general_ranking || []) {

        if (participant.photo1) {

            paths.add(participant.photo1);
        }
    }

    for (const category of
        data.categories || []) {

        for (const nominee of
            category.nominees || []) {

            if (nominee.photo1) {

                paths.add(nominee.photo1);
            }
        }
    }

    const urls = new Map();

    if (!paths.size) return urls;

    const { data: photos, error } =
        await db.storage
            .from('participant-photos')
            .createSignedUrls(
                Array.from(paths),
                3600
            );

    if (error) {

        console.warn(
            'No se pudieron cargar algunas fotografías:',
            error.message
        );

        return urls;
    }

    for (const photo of photos || []) {

        if (photo.path && photo.signedUrl) {

            urls.set(
                photo.path,
                photo.signedUrl
            );
        }
    }

    return urls;
}

/* COMPONENTE DE FOTOGRAFÍA */

function resultsPhoto(person, urls, className) {

    const container = resultsEl(
        'div',
        null,
        className || 'results-avatar'
    );

    const url = urls.get(person.photo1);

    function fallback() {

        container.replaceChildren(

            resultsEl(
                'span',
                '♟'
            )
        );
    }

    if (url) {

        const img = resultsEl('img');

        img.src = url;

        img.alt =
            person.nickname ||
            person.name;

        img.loading = 'lazy';

        img.addEventListener(
            'error',
            fallback
        );

        container.append(img);

    } else {

        fallback();
    }

    return container;
}

/* =========================================
   ESTADÍSTICAS GENERALES
========================================= */

function resultsStat(label, value, icon) {

    const card = resultsEl(
        'article',
        null,
        'results-stat'
    );

    card.append(

        resultsEl(
            'span',
            icon,
            'results-stat-icon'
        ),

        resultsEl(
            'strong',
            String(value)
        ),

        resultsEl(
            'span',
            label
        )
    );

    return card;
}

/* =========================================
   RENDERIZADO GENERAL
========================================= */

function renderResultsDashboard(
    root,
    data,
    photoUrls
) {

    const stats = data.statistics;

    /* ESTADO DE PUBLICACIÓN */

    const status = resultsEl(
        'div',
        null,
        'results-status'
    );

    status.append(

        resultsEl(
            'strong',
            'Vista privada del administrador'
        ),

        resultsEl(

            'span',

            data.event.results_published

                ? 'Resultados publicados'

                : 'Resultados ocultos',

            data.event.results_published

                ? 'event-status status-open'

                : 'event-status status-closed'
        )
    );

    root.append(status);

    /* AVISO DE RESULTADOS PARCIALES */

    if (!stats.all_completed) {

        root.append(

            resultsEl(
                'div',

                `Resultados parciales: todavía faltan ${stats.pending_ballots} participantes por finalizar su votación.`,

                'results-partial'
            )
        );

    } else {

        root.append(

            resultsEl(
                'div',

                'Todos los participantes activos han completado su votación.',

                'results-complete'
            )
        );
    }

    /* ESTADÍSTICAS */

    const statGrid = resultsEl(
        'div',
        null,
        'results-stats'
    );

    statGrid.append(

        resultsStat(
            'Participantes',
            stats.participants,
            '♟'
        ),

        resultsStat(
            'Votaciones completadas',
            `${stats.submitted_ballots}/${stats.participants}`,
            '✓'
        ),

        resultsStat(
            'Categorías',
            stats.categories,
            '★'
        ),

        resultsStat(
            'Votos definitivos',
            stats.total_votes,
            '▤'
        )
    );

    root.append(statGrid);

    /* RESULTADOS INDIVIDUALES */

    root.append(

        createCategoryResults(
            data.categories || [],
            photoUrls
        )
    );

    /* CLASIFICACIÓN GENERAL */

    root.append(

        createGeneralRanking(
            data.general_ranking || [],
            photoUrls
        )
    );

    /* GRAN PREMIO */

    root.append(

        createGrandAward(
            data.grand_award,
            photoUrls
        )
    );
}

/* =========================================
   FILA DE RESULTADOS
========================================= */

function createResultsRow(
    person,
    photoUrls,
    general = false
) {

    const row = resultsEl(
        'div',
        null,
        'results-nominee-row'
    );

    if (person.is_winner) {

        row.classList.add('winner');
    }

    const rank = resultsEl(
        'span',

        person.is_winner

            ? '♛'

            : `${person.position}º`,

        'results-position'
    );

    const photo = resultsPhoto(
        person,
        photoUrls
    );

    const info = resultsEl(
        'div',
        null,
        'results-nominee-info'
    );

    const infoTop = resultsEl(
        'div',
        null,
        'results-nominee-top'
    );

    const count = general

        ? person.total_votes

        : person.votes;

    const percentage = Math.max(

        0,

        Math.min(
            100,
            Number(person.percentage) || 0
        )
    );

    infoTop.append(

        resultsEl(
            'strong',
            person.nickname || person.name
        ),

        resultsEl(
            'span',

            `${count} votos · ${percentage.toFixed(1)}%`,

            'results-vote-count'
        )
    );

    const bar = resultsEl(
        'div',
        null,
        'results-bar'
    );

    const fill = resultsEl(
        'div',
        null,
        'results-bar-fill'
    );

    fill.style.width = `${percentage}%`;

    bar.append(fill);

    info.append(infoTop, bar);

    if (general) {

        info.append(

            resultsEl(
                'span',

                `${person.categories_won} premios ganados`,

                'results-awards-count'
            )
        );
    }

    row.append(rank, photo, info);

    return row;
}

/* =========================================
   RESULTADOS POR CATEGORÍA
========================================= */

function createCategoryResults(
    categories,
    photoUrls
) {

    const section = resultsEl(
        'section',
        null,
        'results-section'
    );

    const header = resultsEl(
        'div',
        null,
        'results-header'
    );

    header.append(

        resultsEl(
            'h3',
            'Resultados por categoría'
        )
    );

    const actions = resultsEl(
        'div',
        null,
        'results-actions'
    );

    const list = resultsEl(
        'div',
        null,
        'results-category-list'
    );

    const expand = resultsButton(

        'Desplegar todas',

        () => {

            list.querySelectorAll('details')
                .forEach(card => {

                    card.open = true;
                });
        }
    );

    const collapse = resultsButton(

        'Cerrar todas',

        () => {

            list.querySelectorAll('details')
                .forEach(card => {

                    card.open = false;
                });
        }
    );

    actions.append(expand, collapse);

    header.append(actions);

    section.append(header);

    /* BUSCADOR */

    const search = resultsEl(
        'input',
        null,
        'results-search'
    );

    search.type = 'search';

    search.placeholder =
        'Buscar categoría...';

    search.setAttribute(
        'aria-label',
        'Buscar categoría'
    );

    section.append(search);

    section.append(list);

    function draw() {

        list.replaceChildren();

        const query = search.value
            .trim()
            .toLowerCase();

        const filtered = categories.filter(

            category =>

                `${category.name} ${category.description || ''}`

                    .toLowerCase()

                    .includes(query)
        );

        if (!filtered.length) {

            list.append(

                resultsEl(
                    'p',
                    'No hay categorías para mostrar.'
                )
            );

            return;
        }

        for (const category of filtered) {

            const card = resultsEl(
                'details',
                null,
                'results-category-card'
            );

            const summary = resultsEl(
                'summary'
            );

            const title = resultsEl(
                'div',
                null,
                'results-category-heading'
            );

            title.append(

                resultsEl(
                    'strong',
                    category.name
                ),

                resultsEl(
                    'span',
                    `${category.total_votes} votos definitivos`
                )
            );

            const winners =
                category.nominees.filter(
                    nominee => nominee.is_winner
                );

            let label = 'Sin ganador';

            if (winners.length === 1) {

                label = 'Ganador definido';

            } else if (winners.length > 1) {

                label = 'Empate';
            }

            summary.append(

                title,

                resultsEl(
                    'span',
                    label,
                    'results-category-label'
                ),

                resultsEl(
                    'span',
                    '⌄',
                    'results-chevron'
                )
            );

            card.append(summary);

            /* CONTENIDO DESPLEGABLE */

            const content = resultsEl(
                'div',
                null,
                'results-category-content'
            );

            if (category.description) {

                content.append(

                    resultsEl(
                        'p',
                        category.description
                    )
                );
            }

            for (const nominee of
                category.nominees) {

                content.append(

                    createResultsRow(
                        nominee,
                        photoUrls
                    )
                );
            }

            /* GANADORES */

            const winnerPanel = resultsEl(
                'div',
                null,
                'results-category-winners'
            );

            if (winners.length) {

                winnerPanel.append(

                    resultsEl(
                        'span',

                        winners.length > 1

                            ? '♛ GANADORES COMPARTIDOS'

                            : '♛ GANADOR',

                        'results-winner-label'
                    )
                );

                const winnerGrid = resultsEl(
                    'div',
                    null,
                    'results-winner-grid'
                );

                for (const winner of winners) {

                    const item = resultsEl(
                        'div',
                        null,
                        'results-winner-item'
                    );

                    item.append(

                        resultsPhoto(
                            winner,
                            photoUrls,
                            'results-winner-photo'
                        ),

                        resultsEl(
                            'strong',
                            winner.nickname ||
                            winner.name
                        ),

                        resultsEl(
                            'span',
                            `${winner.votes} votos · ${winner.percentage}%`
                        )
                    );

                    winnerGrid.append(item);
                }

                winnerPanel.append(winnerGrid);

            } else {

                winnerPanel.append(

                    resultsEl(
                        'p',
                        'Todavía no existe un ganador.'
                    )
                );
            }

            content.append(winnerPanel);

            card.append(content);

            list.append(card);
        }
    }

    search.addEventListener(
        'input',
        draw
    );

    draw();

    return section;
}

/* =========================================
   CLASIFICACIÓN GENERAL
========================================= */

function createGeneralRanking(
    ranking,
    photoUrls
) {

    const section = resultsEl(
        'section',
        null,
        'results-section'
    );

    section.append(

        resultsEl(
            'h3',
            'Clasificación general'
        ),

        resultsEl(
            'p',
            'Posiciones según la cantidad total de votos recibidos en todas las categorías.'
        )
    );

    const panel = resultsEl(
        'div',
        null,
        'results-ranking-panel'
    );

    if (!ranking.length) {

        panel.append(

            resultsEl(
                'p',
                'No hay participantes registrados.'
            )
        );
    }

    for (const person of ranking) {

        panel.append(

            createResultsRow(
                person,
                photoUrls,
                true
            )
        );
    }

    section.append(panel);

    return section;
}

/* =========================================
   LA MAS PAPU
========================================= */

function createGrandAward(
    award,
    photoUrls
) {

    const section = resultsEl(
        'section',
        null,
        'results-grand-award'
    );

    section.append(

        resultsEl(
            'div',
            '♛',
            'results-grand-crown'
        ),

        resultsEl(
            'span',
            'GRAN PREMIO DEL AÑO',
            'results-grand-eyebrow'
        ),

        resultsEl(
            'h2',
            award?.name || 'EL MAS PAPU 2026'
        ),

        resultsEl(
            'p',
            'El participante con más votos acumulados de toda la premiación.'
        )
    );

    const winners = award?.winners || [];

    if (!winners.length) {

        section.append(

            resultsEl(
                'h3',
                'Todavía no hay ganador'
            )
        );

        return section;
    }

    section.append(

        resultsEl(
            'div',

            award.is_tie

                ? 'EMPATE — PREMIO COMPARTIDO'

                : 'GANADOR',

            'results-grand-label'
        )
    );

    const grid = resultsEl(
        'div',
        null,
        'results-grand-grid'
    );

    for (const winner of winners) {

        const card = resultsEl(
            'article',
            null,
            'results-grand-winner'
        );

        card.append(

            resultsPhoto(
                winner,
                photoUrls,
                'results-grand-photo'
            ),

            resultsEl(
                'h3',
                winner.nickname || winner.name
            ),

            resultsEl(
                'strong',
                `${winner.total_votes} votos acumulados`
            ),

            resultsEl(
                'p',
                `${winner.categories_won} categorías ganadas`
            ),

            resultsEl(
                'span',
                `${winner.percentage}% de todos los votos`
            )
        );

        grid.append(card);
    }

    section.append(grid);

    return section;
}
