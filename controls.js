
/* ===================================
   PAPU AWARDS - CONTROL DEL EVENTO
=================================== */

async function controlResult(promise) {

    const { data, error } = await promise;

    if (error) throw error;

    return data;
}

function controlEl(tag, text, className) {

    const el = document.createElement(tag);

    if (text != null) {
        el.textContent = text;
    }

    if (className) {
        el.className = className;
    }

    return el;
}

function controlButton(text, action, className) {

    const button = controlEl(
        'button',
        text,
        className || 'control-button'
    );

    button.type = 'button';

    button.addEventListener('click', action);

    return button;
}

async function controlPhoto(path, img) {

    if (!path) return;

    try {

        const data = await controlResult(
            db.storage
                .from('participant-photos')
                .createSignedUrl(path, 3600)
        );

        img.src = data.signedUrl;

    } catch {

        img.alt = 'Sin fotografía';

    }
}

/* ===================================
   ABRIR SECCIONES
=================================== */

function showVotingControls() {
    showEventControls('voting');
}

function showCeremonyControls() {
    showEventControls('ceremony');
}

/* ===================================
   CONTROL PRINCIPAL
=================================== */

async function showEventControls(section) {

    const root =
        document.querySelector('#dashboardContent');

    if (!root) return;

    const view = controlEl(
        'section',
        null,
        'control-view'
    );

    root.replaceChildren(view);

    const current = () =>
        view.isConnected &&
        adminSection === section;

    let event = null;
    let participants = [];
    let categories = [];
    let ballots = [];
    let access = [];
    let hasVotes = false;
    let busy = false;

    let feedback = '';

    /* CARGAR INFORMACIÓN */

    async function load() {

        event = await controlResult(
            db.from('events')
                .select('*')
                .eq('year', 2026)
                .single()
        );

        const results = await Promise.all([

            controlResult(
                db.from('participants')
                    .select('*')
                    .eq('event_id', event.id)
                    .eq('active', true)
                    .order('name')
            ),

            controlResult(
                db.from('categories')
                    .select('*')
                    .eq('event_id', event.id)
                    .eq('active', true)
            ),

            controlResult(
                db.from('ballots')
                    .select('*')
                    .eq('event_id', event.id)
            ),

            controlResult(
                db.from('voter_access')
                    .select('participant_id, enabled')
            ),

            db.from('votes')
                .select('id', {
                    count: 'exact',
                    head: true
                })
                .eq('event_id', event.id)

        ]);

        if (results[4].error) {
            throw results[4].error;
        }

        participants = results[0];
        categories = results[1];
        ballots = results[2];
        access = results[3];

        hasVotes = results[4].count > 0;

        adminEvent = event;
    }

    /* OBTENER ESTADOS */

    function getBallot(participantId) {

        return ballots.find(
            b => b.voter_id === participantId
        );
    }

    function hasCode(participantId) {

        return access.some(
            a =>
                a.participant_id === participantId &&
                a.enabled
        );
    }

    function completedCount() {

        return participants.filter(
            p =>
                getBallot(p.id)?.status === 'submitted'
        ).length;
    }

    /* OPERACIONES ADMINISTRATIVAS */

    async function perform(
        action,
        message,
        value = null,
        voterId = null
    ) {

        if (busy || !current()) return;

        busy = true;

        const buttons =
            view.querySelectorAll('button, input');

        const previousStates = Array.from(
            buttons,
            element => element.disabled
        );

        buttons.forEach(
            button => button.disabled = true
        );

        const notice =
            view.querySelector('.control-notice');

        if (notice) {
            notice.textContent = 'Procesando...';
        }

        try {

            await controlResult(

                db.rpc('manage_award_event', {

                    p_event_id: event.id,

                    p_action: action,

                    p_value: value,

                    p_voter_id: voterId

                })

            );

            feedback = message;

            if (!current()) return;

            await load();

            if (current()) render();

        } catch (error) {

            feedback =
                error.message || String(error);

            if (current()) {

                const messageEl =
                    view.querySelector(
                        '.control-notice'
                    );

                if (messageEl) {
                    messageEl.textContent = feedback;
                }
            }

        } finally {

            busy = false;

            buttons.forEach(
                (button, index) => {
                    button.disabled =
                        previousStates[index];
                }
            );
        }
    }

    /* COMPONENTES VISUALES */

    function statusRow(label, value, enabled) {

        const row = controlEl(
            'div',
            null,
            'control-status-row'
        );

        row.append(

            controlEl('span', label),

            controlEl(
                'span',
                value,
                enabled
                    ? 'event-status status-open'
                    : 'event-status status-closed'
            )
        );

        return row;
    }

    function stat(label, value) {

        const card = controlEl(
            'article',
            null,
            'control-stat'
        );

        card.append(
            controlEl('strong', String(value)),
            controlEl('span', label)
        );

        return card;
    }

    function renderHeader(title, description) {

        const header = controlEl(
            'div',
            null,
            'control-header'
        );

        const text = controlEl('div');

        text.append(
            controlEl('h3', title),
            controlEl('p', description)
        );

        const refresh = controlButton(
            '↻ Actualizar',

            () => showEventControls(section)
        );

        header.append(text, refresh);

        view.append(header);

        const notice = controlEl(
            'p',
            feedback,
            'control-notice'
        );

        notice.setAttribute('role', 'status');

        view.append(notice);
    }

    /* ===================================
       SECCIÓN VOTACIONES
    =================================== */

    function renderVoting() {

        renderHeader(
            'Control de votaciones',
            'Administra el acceso y progreso de los participantes.'
        );

        const completed = completedCount();

        const pending =
            participants.length - completed;

        const progress = participants.length
            ? Math.round(
                completed / participants.length * 100
            )
            : 0;

        /* CONFIGURACIÓN GENERAL */

        const settings = controlEl(
            'article',
            null,
            'control-panel'
        );

        settings.append(
            controlEl('h3', 'Configuración general')
        );

        settings.append(

            statusRow(
                'Estado de las votaciones',

                event.voting_open
                    ? 'Abiertas'
                    : 'Cerradas',

                event.voting_open
            )
        );

        const votingButton = controlButton(

            event.voting_open
                ? 'Cerrar votaciones'
                : 'Abrir votaciones',

            async () => {

                const opening = !event.voting_open;

                const message = opening

                    ? '¿Abrir las votaciones para todos los participantes?'

                    : '¿Cerrar las votaciones? Los votos guardados se conservarán.';

                if (!confirm(message)) return;

                await perform(

                    opening
                        ? 'open_voting'
                        : 'close_voting',

                    opening
                        ? 'Votaciones abiertas correctamente.'
                        : 'Votaciones cerradas correctamente.'
                );
            },

            'control-button control-primary'
        );

        votingButton.disabled =
            event.results_published;

        settings.append(votingButton);

        /* PERMITIR VOTO PROPIO */

        const selfRow = controlEl(
            'div',
            null,
            'control-switch-row'
        );

        const selfText = controlEl('div');

        selfText.append(

            controlEl(
                'strong',
                'Permitir votarse a sí mismo'
            ),

            controlEl(
                'p',
                'Los participantes pueden elegirse como nominados.'
            )
        );

        const label = controlEl(
            'label',
            null,
            'control-switch'
        );

        const checkbox = controlEl('input');

        checkbox.type = 'checkbox';

        checkbox.checked =
            event.allow_self_vote;

        checkbox.setAttribute(
            'aria-label',
            'Permitir votarse a sí mismo'
        );

        checkbox.disabled =
            event.voting_open ||
            event.results_published ||
            hasVotes ||
            ballots.some(
                b => b.status === 'submitted'
            );

        const slider = controlEl(
            'span',
            null,
            'control-slider'
        );

        checkbox.addEventListener(
            'change',

            async () => {

                const value = checkbox.checked;

                checkbox.checked =
                    event.allow_self_vote;

                await perform(

                    'self_vote',

                    'Configuración actualizada.',

                    value
                );
            }
        );

        label.append(checkbox, slider);

        selfRow.append(selfText, label);

        settings.append(selfRow);

        view.append(settings);

        /* ESTADÍSTICAS */

        const stats = controlEl(
            'div',
            null,
            'control-stats'
        );

        stats.append(

            stat(
                'Participantes',
                participants.length
            ),

            stat(
                'Completadas',
                completed
            ),

            stat(
                'Pendientes',
                pending
            )
        );

        view.append(stats);

        /* BARRA DE PROGRESO */

        const progressPanel = controlEl(
            'article',
            null,
            'control-panel'
        );

        progressPanel.append(
            controlEl('h3', 'Progreso general')
        );

        progressPanel.append(

            controlEl(
                'strong',
                `${progress}%`,
                'control-progress-number'
            )
        );

        const bar = controlEl(
            'div',
            null,
            'control-progress'
        );

        const fill = controlEl(
            'div',
            null,
            'control-progress-fill'
        );

        fill.style.width = `${progress}%`;

        bar.append(fill);

        progressPanel.append(

            bar,

            controlEl(
                'p',
                `${completed} de ${participants.length} participantes han terminado de votar.`
            )
        );

        view.append(progressPanel);

        /* LISTADO DE PARTICIPANTES */

        const list = controlEl(
            'article',
            null,
            'control-panel'
        );

        list.append(
            controlEl('h3', 'Participantes')
        );

        const search = controlEl('input');

        search.type = 'search';

        search.placeholder =
            'Buscar por nombre o apodo';

        search.setAttribute(
            'aria-label',
            'Buscar participante'
        );

        list.append(search);

        const rows = controlEl(
            'div',
            null,
            'control-participant-list'
        );

        list.append(rows);

        function drawParticipants() {

            rows.replaceChildren();

            const query =
                search.value.trim().toLowerCase();

            const filtered = participants.filter(
                p =>
                    `${p.name} ${p.nickname || ''}`
                        .toLowerCase()
                        .includes(query)
            );

            if (!filtered.length) {

                rows.append(
                    controlEl(
                        'p',
                        'No hay participantes para mostrar.'
                    )
                );
            }

            for (const p of filtered) {

                const ballot = getBallot(p.id);

                const row = controlEl(
                    'div',
                    null,
                    'control-participant'
                );

                const photo = controlEl('img');

                photo.alt = p.name;

                controlPhoto(p.photo1, photo);

                const info = controlEl(
                    'div',
                    null,
                    'control-participant-info'
                );

                info.append(

                    controlEl(
                        'strong',
                        p.nickname || p.name
                    ),

                    controlEl(
                        'p',
                        hasCode(p.id)
                            ? 'Código de acceso generado'
                            : 'Sin código de acceso'
                    )
                );

                const status =
                    ballot?.status || 'pending';

                const labels = {
                    pending: 'Pendiente',
                    in_progress: 'En progreso',
                    submitted: 'Completada'
                };

                const badge = controlEl(

                    'span',

                    labels[status],

                    status === 'submitted'
                        ? 'event-status status-open'
                        : 'event-status status-closed'
                );

                row.append(photo, info, badge);

                if (status === 'submitted') {

                    const reopen = controlButton(

                        'Reabrir voto',

                        async () => {

                            if (!confirm(
                                `¿Permitir que ${p.name} vuelva a editar sus votos?`
                            )) return;

                            await perform(

                                'reopen_ballot',

                                `Votación de ${p.name} reabierta.`,

                                null,

                                p.id
                            );
                        }
                    );

                    reopen.disabled =
                        event.results_published;

                    row.append(reopen);
                }

                rows.append(row);
            }
        }

        search.addEventListener(
            'input',
            drawParticipants
        );

        drawParticipants();

        view.append(list);


        /* ===================================
        ZONA DE REINICIO DE VOTACIONES
        =================================== */

        const dangerPanel = controlEl(
            'article',
            null,
            'control-panel control-danger-panel'
        );

        dangerPanel.append(

            controlEl(
                'h3',
                'Zona de peligro'
            ),

            controlEl(
                'p',
                'Utiliza esta opción únicamente para borrar votaciones de prueba. Se eliminarán todos los votos de esta edición.'
            )
        );

        const resetButton = controlButton(

            'Reiniciar votaciones',

            async () => {

                if (
                    busy ||
                    event.voting_open ||
                    event.results_published
                ) return;

                const confirmation = prompt(

                    'Esta acción eliminará todos los votos de esta edición y no se puede deshacer.\n\n' +

                    'Escribe REINICIAR VOTACIONES para confirmar.'

                );

                if (
                    confirmation !==
                    'REINICIAR VOTACIONES'
                ) return;

                busy = true;

                const buttons = Array.from(
                    view.querySelectorAll(
                        'button, input'
                    )
                );

                const states = buttons.map(
                    b => b.disabled
                );

                    buttons.forEach(
                    b => b.disabled = true
                );

                const notice = view.querySelector(
                    '.control-notice'
                );

        if (notice) {

            notice.textContent =
                'Reiniciando votaciones...';

        }

        try {

            const { data, error } = await db.rpc(

                'reset_award_voting',

                {
                    p_event_id: event.id,
                    p_confirmation: confirmation
                }

            );

            if (error) throw error;

            if (!data?.success) {

                throw new Error(
                    'No se pudo reiniciar la votación.'
                );

            }

            feedback =
                `Reinicio completado. ${data.deleted_votes} votos eliminados y ${data.reset_ballots} papeletas reiniciadas.`;

            if (!current()) return;

            await load();

            if (current()) render();

        } catch (error) {

            if (current() && notice) {

                notice.textContent =
                    error.message;

            }

        } finally {

            busy = false;

            buttons.forEach(
                (b, index) => {

                    b.disabled = states[index];

                        }
                    );
                }
            },

            'control-button control-danger-button'
        );

        resetButton.disabled =
            event.voting_open ||
            event.results_published;

        dangerPanel.append(resetButton);

        view.append(dangerPanel);

    }

    /* ===================================
       SECCIÓN CEREMONIA
    =================================== */

    function renderCeremony() {

        renderHeader(

            'Control de ceremonia',

            'Decide cuándo se podrán visualizar los resultados.'
        );

        const completed = completedCount();

        const allCompleted =
            participants.length > 0 &&
            completed === participants.length;

        const canPublish =
            !event.voting_open &&
            allCompleted &&
            categories.length > 0;

        /* ENCABEZADO CINEMATOGRÁFICO */

        const hero = controlEl(
            'article',
            null,
            'ceremony-control-hero'
        );

        hero.append(

            controlEl(
                'div',
                '♛',
                'ceremony-control-icon'
            ),

            controlEl(
                'span',
                'THE PAPU AWARDS 2026'
            ),

            controlEl(
                'h2',
                'La gran ceremonia'
            ),

            controlEl(
                'p',
                'El momento que todos están esperando.'
            )
        );

        view.append(hero);

        /* ESTADO DE LA PREMIACIÓN */

        const panel = controlEl(
            'article',
            null,
            'control-panel'
        );

        panel.append(
            controlEl('h3', 'Estado del evento')
        );

        panel.append(

            statusRow(
                'Votaciones',
                event.voting_open
                    ? 'Abiertas'
                    : 'Cerradas',
                !event.voting_open
            ),

            statusRow(
                'Participantes que votaron',
                `${completed}/${participants.length}`,
                allCompleted
            ),

            statusRow(
                'Categorías activas',
                String(categories.length),
                categories.length > 0
            ),

            statusRow(
                'Resultados',
                event.results_published
                    ? 'Publicados'
                    : 'Ocultos',
                event.results_published
            )
        );

        view.append(panel);

        /* PUBLICAR U OCULTAR RESULTADOS */

        const actions = controlEl(
            'article',
            null,
            'control-panel'
        );

        actions.append(
            controlEl('h3', 'Publicación de resultados')
        );

        const publish = controlButton(

            event.results_published
                ? 'Ocultar resultados'
                : 'Habilitar resultados',

            async () => {

                const publishing =
                    !event.results_published;

                const question = publishing

                    ? '¿Habilitar el acceso a los resultados?'

                    : '¿Volver a ocultar los resultados?';

                if (!confirm(question)) return;

                await perform(

                    publishing

                        ? 'publish_results'

                        : 'hide_results',

                    publishing

                        ? 'Resultados habilitados correctamente.'

                        : 'Resultados ocultos correctamente.'
                );
            },

            'control-button control-primary'
        );

        publish.disabled =
            !event.results_published &&
            !canPublish;

        const instructions = controlEl(
            'p'
        );

        if (event.results_published) {

            instructions.textContent =
                'Los resultados están habilitados y la entrada a la ceremonia está disponible.';

        } else if (event.voting_open) {

            instructions.textContent =
                'Primero debes cerrar las votaciones.';

        } else if (!allCompleted) {

            instructions.textContent =
                'Todos los participantes activos deben terminar de votar.';

        } else if (!categories.length) {

            instructions.textContent =
                'Debes tener categorías activas.';

        } else {

            instructions.textContent =
                'La premiación está lista para publicar resultados.';
        }

        actions.append(instructions, publish);

        const start = controlButton(

            'Ir a la ceremonia →',

            () => {
                location.hash = '#ceremonia';
            }
        );

        start.disabled = 
            !event.results_published ||
            event.voting_open;

        actions.append(start);

        view.append(actions);
    }

    /* ===================================
       RENDERIZADO GENERAL
    =================================== */

    function render() {

        if (!current()) return;

        view.replaceChildren();

        if (section === 'voting') {

            renderVoting();

        } else {

            renderCeremony();

        }
    }

    /* INICIALIZAR */

    view.append(

        controlEl(
            'p',
            'Cargando información del evento...'
        )
    );

    try {

        await load();

        render();

    } catch (error) {

        if (!current()) return;

        view.replaceChildren(

            controlEl(
                'p',
                error.message || String(error)
            ),

            controlButton(
                'Reintentar',
                () => showEventControls(section)
            )
        );

        console.error(
            'Error del control del evento:',
            error
        );
    }
}
