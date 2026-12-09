
/* ===================================
   PAPU AWARDS - ENVÍO DEFINITIVO
=================================== */

let ballotSubmitting = false;

/* ===================================
   CONFIRMACIÓN FINAL
=================================== */

function showBallotConfirmation() {

    if (
        !voterSession ||
        !voterCode ||
        ballotSaving ||
        ballotSubmitting
    ) return;

    const progress = getBallotProgress();

    if (
        progress.total === 0 ||
        progress.completed !== progress.total
    ) {

        alert(
            'Debes responder todas las categorías.'
        );

        return;
    }

    const root =
        document.querySelector('#app');

    root.innerHTML = `
        <section class="ballot-confirmation">

            <div class="ballot-brand">
                THE PAPU AWARDS 2026
            </div>

            <div class="ballot-confirmation-icon">
                ♛
            </div>

            <h2>¿Estás listo para decidir?</h2>

            <p class="voting-description">
                Estás a punto de enviar
                definitivamente tus votos.
            </p>

            <div class="ballot-confirmation-summary">

                <div>
                    <span>Categorías respondidas</span>

                    <strong>
                        ${progress.completed}/${progress.total}
                    </strong>
                </div>

                <div>
                    <span>Progreso</span>
                    <strong>100%</strong>
                </div>

                <div class="ballot-progress">
                    <div
                        class="ballot-progress-fill"
                        style="width: 100%"
                    ></div>
                </div>

            </div>

            <div class="ballot-warning">

                Una vez enviados tus votos,
                no podrás modificarlos.

                Solo el organizador podrá
                habilitarte nuevamente el acceso.

            </div>

            <label class="ballot-confirm-check">

                <input
                    type="checkbox"
                    id="acceptBallotConfirmation"
                >

                <span>
                    Confirmo que he revisado
                    todas mis elecciones.
                </span>

            </label>

            <button
                id="submitBallotButton"
                class="voting-button voting-primary"
                disabled
            >
                Confirmar y enviar votos
            </button>

            <p
                id="submitBallotMessage"
                class="ballot-submit-message"
                role="status"
                aria-live="polite"
            ></p>

            <button
                id="cancelBallotSubmission"
                class="voting-secondary"
            >
                ← Volver a revisar
            </button>

        </section>
    `;

    const checkbox = root.querySelector(
        '#acceptBallotConfirmation'
    );

    const submit = root.querySelector(
        '#submitBallotButton'
    );

    checkbox.addEventListener('change', () => {

        submit.disabled =
            !checkbox.checked ||
            ballotSubmitting;

    });

    submit.addEventListener(
        'click',
        submitBallot
    );

    root.querySelector(
        '#cancelBallotSubmission'
    ).addEventListener('click', () => {

        if (!ballotSubmitting) {
            renderBallotPreview();
        }

    });

    window.scrollTo({
        top: 0,
        behavior: 'instant'
    });
}

/* ===================================
   ENVIAR VOTOS A SUPABASE
=================================== */

async function submitBallot() {

    if (
        ballotSubmitting ||
        ballotSaving ||
        !voterCode ||
        !voterSession
    ) return;

    const screen = document.querySelector(
        '.ballot-confirmation'
    );

    if (!screen) return;

    const checkbox = screen.querySelector(
        '#acceptBallotConfirmation'
    );

    if (!checkbox.checked) return;

    const progress = getBallotProgress();

    if (
        !progress.total ||
        progress.completed !== progress.total
    ) return;

    const button = screen.querySelector(
        '#submitBallotButton'
    );

    const cancel = screen.querySelector(
        '#cancelBallotSubmission'
    );

    const message = screen.querySelector(
        '#submitBallotMessage'
    );

    const request = ballotRequest;

    const code = voterCode;

    const selections = {
        ...ballotSelections
    };

    const isCurrent = () =>
        request === ballotRequest &&
        voterCode === code &&
        screen.isConnected &&
        location.hash === '#votar';

    ballotSubmitting = true;

    button.disabled = true;
    cancel.disabled = true;
    checkbox.disabled = true;

    button.textContent = 'Enviando votos...';

    message.textContent =
        'Registrando tu participación.';

    message.className =
        'ballot-submit-message processing';

    try {

        const { data, error } = await db.rpc(
            'submit_voter_ballot',
            {
                p_code: code,
                p_selections: selections,
                p_year: 2026
            }
        );

        if (error) throw error;

        if (!data?.success ||
            data.status !== 'submitted') {

            throw new Error(
                'No se pudo confirmar el envío.'
            );
        }

        if (!isCurrent()) return;

        voterSession.status = 'submitted';

        voterSession.submitted_at =
            data.submitted_at;

        const name =
            voterSession.nickname ||
            voterSession.name;

        const alreadySubmitted =
            data.already_submitted === true;

        // Limpiar votos y credenciales locales

        clearBallot();

        clearVoterSession();

        // Mostrar agradecimiento

        showBallotSuccess(
            name,
            data.total_votes,
            alreadySubmitted
        );

    } catch (error) {

        if (!isCurrent()) return;

        message.textContent =
            error.message ||
            'No se pudo confirmar el envío. Intenta nuevamente.';

        message.className =
            'ballot-submit-message error';

        console.error(
            'Error de envío:',
            error.message
        );

    } finally {

        ballotSubmitting = false;

        if (isCurrent()) {

            checkbox.disabled = false;

            cancel.disabled = false;

            button.disabled =
                !checkbox.checked;

            button.textContent =
                'Confirmar y enviar votos';

        }
    }
}

/* ===================================
   PANTALLA DE AGRADECIMIENTO
=================================== */

function showBallotSuccess(
    name,
    total,
    alreadySubmitted = false
) {

    const root =
        document.querySelector('#app');

    root.innerHTML = `
        <section class="ballot-success">

            <div
                class="ballot-celebration"
                aria-hidden="true"
            ></div>

            <div class="ballot-brand">
                THE PAPU AWARDS 2026
            </div>

            <div class="ballot-success-icon">
                ✓
            </div>

            <h2 id="ballotSuccessTitle">
                ¡Gracias por votar!
            </h2>

            <p id="ballotSuccessName"></p>

            <p id="ballotSuccessTotal"></p>

            <div class="ballot-success-lock">

                <span>♛</span>

                <h3>Votación finalizada</h3>

                <p>
                    Tus votos están bloqueados
                    y serán contabilizados
                    durante la premiación.
                </p>

            </div>

            <div class="voting-divider"></div>

            <h3 class="ballot-farewell">
                Nos vemos en la gran ceremonia.
            </h3>

            <button
                id="ballotReturnHome"
                class="voting-button voting-primary"
            >
                Volver al inicio
            </button>

        </section>
    `;

    root.querySelector(
        '#ballotSuccessName'
    ).textContent =
        `Gracias por participar, ${name}.`;

    root.querySelector(
        '#ballotSuccessTotal'
    ).textContent =
        alreadySubmitted

            ? 'Tu votación ya estaba registrada.'

            : `Has enviado ${total} votos correctamente.`;

    if (alreadySubmitted) {

        root.querySelector(
            '#ballotSuccessTitle'
        ).textContent =
            '¡Ya has votado!';

    }

    root.querySelector(
        '#ballotReturnHome'
    ).addEventListener('click', () => {

        location.hash = '#inicio';

    });

    if (!alreadySubmitted) {

        createBallotCelebration();

    }

    window.scrollTo({
        top: 0,
        behavior: 'instant'
    });
}

/* ===================================
   CONFETI DORADO
=================================== */

function createBallotCelebration() {

    if (
        window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
    ) return;

    const container =
        document.querySelector(
            '.ballot-celebration'
        );

    if (!container) return;

    const colors = [
        '#d6b36b',
        '#f1d89b',
        '#b88c44',
        '#fff0c4',
        '#937039'
    ];

    for (let i = 0; i < 75; i++) {

        const particle =
            document.createElement('span');

        particle.className =
            'ballot-confetti';

        particle.style.left =
            `${Math.random() * 100}%`;

        particle.style.background =
            colors[
                Math.floor(
                    Math.random() * colors.length
                )
            ];

        particle.style.width =
            `${4 + Math.random() * 6}px`;

        particle.style.height =
            `${6 + Math.random() * 9}px`;

        particle.style.animationDuration =
            `${2 + Math.random() * 3}s`;

        particle.style.animationDelay =
            `${Math.random() * 1.5}s`;

        particle.style.setProperty(
            '--drift',
            `${Math.random() * 180 - 90}px`
        );

        container.append(particle);

    }

    setTimeout(() => {

        container.replaceChildren();

    }, 7000);
}

/* ===================================
   PROTEGER ENVÍO EN PROCESO
=================================== */

window.addEventListener(
    'beforeunload',
    event => {

        if (ballotSubmitting) {

            event.preventDefault();

            event.returnValue = '';

        }

    }
);
