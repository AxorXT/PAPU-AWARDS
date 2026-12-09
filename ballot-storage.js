
/* ===================================
   PAPU AWARDS - GUARDADO DE VOTOS
=================================== */

let ballotSaving = false;

/* ===================================
   RECUPERAR SELECCIONES
=================================== */

async function restoreBallotSelections(code) {

    if (!code) {
        throw new Error(
            'No existe una sesión de votación.'
        );
    }

    const { data, error } = await db.rpc(
        'get_voter_selections',
        {
            p_code: code,
            p_year: 2026
        }
    );

    if (error) throw error;

    if (!data?.success) {

        throw new Error(
            data?.message ||
            'No se pudieron recuperar tus votos.'
        );
    }

    return data;
}

/* ===================================
   GUARDAR SELECCIÓN
=================================== */

async function saveBallotSelection(
    categoryId,
    nomineeId
) {

    if (!voterCode || !voterSession) {

        throw new Error(
            'Tu sesión ya no está disponible.'
        );
    }

    const { data, error } = await db.rpc(
        'save_voter_selection',
        {
            p_code: voterCode,
            p_category_id: categoryId,
            p_nominee_id: nomineeId,
            p_year: 2026
        }
    );

    if (error) throw error;

    if (!data?.success) {

        throw new Error(
            data?.message ||
            'No se pudo guardar tu voto.'
        );
    }

    return data;
}

/* ===================================
   MOSTRAR ESTADO DE GUARDADO
=================================== */

function setBallotSaveStatus(
    message,
    status = 'saved',
    target = null
) {

    const element = target ||
        document.querySelector(
            '#ballotSaveStatus'
        );

    if (!element) return;

    const icons = {
        saved: '✓',
        saving: '↻',
        error: '!',
        idle: '☁'
    };

    element.className =
        `ballot-save-status ${status}`;

    element.textContent =
        `${icons[status] || ''} ${message}`;
}

/* ===================================
   GUARDAR Y ACTUALIZAR INTERFAZ
=================================== */

async function persistBallotSelection(
    categoryId,
    nomineeId,
    screen,
    updateSelection
) {

    if (ballotSaving) return;

    const currentCode = voterCode;

    const request = ballotRequest;

    const statusElement =
        screen.querySelector(
            '#ballotSaveStatus'
        );

    const isCurrent = () =>
        request === ballotRequest &&
        voterCode === currentCode &&
        location.hash === '#votar' &&
        screen.isConnected;

    ballotSaving = true;

    // Desactivar botones mientras se guarda

    const buttons = Array.from(
        screen.querySelectorAll('button')
    );

    const previousStates = buttons.map(
        button => button.disabled
    );

    buttons.forEach(
        button => button.disabled = true
    );

    setBallotSaveStatus(
        'Guardando tu voto...',
        'saving',
        statusElement
    );

    try {

        await saveBallotSelection(
            categoryId,
            nomineeId
        );

        if (!isCurrent()) return;

        // Actualizar selección local únicamente
        // después de recibir confirmación del servidor

        ballotSelections[categoryId] =
            nomineeId;

        voterSession.status =
            'in_progress';

        setBallotSaveStatus(
            'Voto guardado correctamente',
            'saved',
            statusElement
        );

    } catch (error) {

        if (!isCurrent()) return;

        setBallotSaveStatus(
            `No se pudo confirmar el guardado: ${error.message}. Reintenta o vuelve a entrar para comprobar tu elección.`,
            'error',
            statusElement
        );

        console.error(
            'Error al guardar voto:',
            error.message
        );

    } finally {

        ballotSaving = false;

        if (isCurrent()) {

            buttons.forEach(
                (button, index) => {

                    button.disabled =
                        previousStates[index];
                }
            );

            updateSelection();
        }
    }
}

/* ===================================
   ADVERTENCIA AL CERRAR LA PÁGINA
=================================== */

window.addEventListener(
    'beforeunload',
    event => {

        if (ballotSaving) {

            event.preventDefault();

            event.returnValue = '';
        }
    }
);
