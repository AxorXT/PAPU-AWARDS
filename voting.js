
/* ===================================
   THE PAPU AWARDS - VOTACIONES
=================================== */

let voterSession = null;
let voterCode = null;
let votingRequest = 0;

/* ===================================
   FUNCIONES AUXILIARES
=================================== */

function votingEl(tag, text, className) {

    const el = document.createElement(tag);

    if (text != null) {
        el.textContent = text;
    }

    if (className) {
        el.className = className;
    }

    return el;
}

function votingButton(text, action, className) {

    const button = votingEl(
        'button',
        text,
        className || 'voting-button'
    );

    button.type = 'button';

    button.addEventListener('click', action);

    return button;
}

/* ===================================
   PANTALLA DE ACCESO
=================================== */

function renderVoting() {

    votingRequest++;

    voterSession = null;
    voterCode = null;

    showVoterLogin();
}

function showVoterLogin(message = '') {

    const root = document.querySelector('#app');

    if (!root) return;

    root.innerHTML = `
        <section class="voting-login">

            <div class="voting-decoration"></div>

            <div class="voting-eyebrow">
                THE PAPU AWARDS 2026
            </div>

            <div class="voting-trophy">
                ♛
            </div>

            <h2>Tu voto decide</h2>

            <p class="voting-description">
                Ha llegado el momento de elegir
                a los protagonistas del año.
            </p>

            <div class="voting-divider"></div>

            <form id="voterLoginForm">

                <label for="voterCodeInput">
                    Código de acceso
                </label>

                <input
                    id="voterCodeInput"
                    type="password"
                    placeholder="Introduce tu código personal"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    maxlength="32"
                    minlength="32"
                    required
                >

                <button
                    type="button"
                    id="toggleVoterCode"
                    class="voting-secondary"
                >
                    Mostrar código
                </button>

                <p class="voting-hint">
                    Utiliza el código privado
                    que te compartió el organizador.
                </p>

                <button
                    type="submit"
                    id="voterLoginButton"
                    class="voting-button voting-primary"
                >
                    Comenzar votación →
                </button>

                <p
                    id="voterLoginMessage"
                    class="voting-message"
                    role="status"
                    aria-live="polite"
                ></p>

            </form>

            <div class="voting-privacy">
                Tus elecciones serán privadas.
            </div>

            <a href="#inicio" class="voting-back">
                ← Volver al inicio
            </a>

        </section>
    `;

    const form =
        root.querySelector('#voterLoginForm');

    const input =
        root.querySelector('#voterCodeInput');

    const toggle =
        root.querySelector('#toggleVoterCode');

    root.querySelector('#voterLoginMessage')
        .textContent = message;

    toggle.addEventListener('click', () => {

        const visible = input.type === 'text';

        input.type = visible
            ? 'password'
            : 'text';

        toggle.textContent = visible
            ? 'Mostrar código'
            : 'Ocultar código';

    });

    form.addEventListener(
        'submit',
        loginVoter
    );
}

/* ===================================
   VALIDAR CÓDIGO
=================================== */

async function loginVoter(event) {

    event.preventDefault();

    const form = event.currentTarget;

    const request = ++votingRequest;

    const input =
        form.querySelector('#voterCodeInput');

    const button =
        form.querySelector('#voterLoginButton');

    const message =
        form.querySelector('#voterLoginMessage');

    const code = input.value
        .trim()
        .toLowerCase();

    if (!/^[0-9a-f]{32}$/.test(code)) {

        message.textContent =
            'Introduce un código válido de 32 caracteres.';

        return;
    }

    button.disabled = true;

    button.textContent =
        'Verificando acceso...';

    message.textContent = '';

    function current() {

        return request === votingRequest &&
            form.isConnected;
    }

    try {

        const { data, error } = await db.rpc(

            'validate_voter_access',

            {
                p_code: code,
                p_year: 2026
            }

        );

        if (error) throw error;

        if (!current()) return;

        if (!data?.success) {

            message.textContent =
                data?.message ||
                'No se pudo validar tu acceso.';

            return;
        }

        // GUARDAR SESIÓN TEMPORAL EN MEMORIA

        voterSession = data;

        voterCode = code;

        // COMPROBAR ESTADO DE LA VOTACIÓN

        if (data.status === 'submitted') {

            voterCode = null;

            showVoterCompleted();

            return;
        }

        showVoterWelcome();

    } catch (error) {

        if (!current()) return;

        message.textContent =
            'No se pudo conectar. Intenta nuevamente.';

        console.error(
            'Error de acceso:',
            error.message
        );

    } finally {

        button.disabled = false;

        button.textContent =
            'Comenzar votación →';
    }
}

/* ===================================
   BIENVENIDA PERSONALIZADA
=================================== */

function showVoterWelcome() {

    const root =
        document.querySelector('#app');

    if (!root || !voterSession) return;

    const name =
        voterSession.nickname ||
        voterSession.name;

    const resumed =
        voterSession.status === 'in_progress';

    root.innerHTML = `
        <section class="voting-welcome">

            <div class="voting-eyebrow">
                THE PAPU AWARDS 2026
            </div>

            <div class="voting-trophy">
                ★
            </div>

            <h2 id="voterWelcomeName"></h2>

            <p id="voterWelcomeDescription"
               class="voting-description"></p>

            <div class="voting-divider"></div>

            <div class="voting-instructions">

                <h3>Antes de comenzar</h3>

                <div class="voting-rule">
                    <span>01</span>
                    <p>
                        Selecciona un nominado
                        por cada categoría.
                    </p>
                </div>

                <div class="voting-rule">
                    <span>02</span>
                    <p>
                        Podrás revisar tus elecciones
                        antes de finalizar.
                    </p>
                </div>

                <div class="voting-rule">
                    <span>03</span>
                    <p>
                        Después de enviar tus votos,
                        no podrás modificarlos sin
                        autorización del organizador.
                    </p>
                </div>

                <div class="voting-rule">
                    <span>04</span>
                    <p id="voterSelfRule"></p>
                </div>

            </div>

            <button
                id="beginBallotButton"
                class="voting-button voting-primary"
            >
                Comenzar a votar →
            </button>

            <p class="voting-hint">
                Acceso verificado correctamente.
            </p>

            <button
                id="exitVoterButton"
                class="voting-secondary"
            >
                Salir
            </button>

        </section>
    `;

    root.querySelector('#voterWelcomeName')
        .textContent = `¡Bienvenido, ${name}!`;

    root.querySelector('#voterWelcomeDescription')
        .textContent = resumed

            ? 'Tu votación está disponible para continuar.'

            : 'Estás a punto de formar parte de la premiación más esperada del año.';

    root.querySelector('#voterSelfRule')
        .textContent = voterSession.allow_self_vote

            ? 'Está permitido votarte a ti mismo.'

            : 'No está permitido votarte a ti mismo.';

    root.querySelector('#exitVoterButton')
        .addEventListener('click', exitVoter);
    
    root.querySelector('#beginBallotButton')
        .addEventListener('click', startBallot);
}

/* ===================================
   VOTACIÓN COMPLETADA
=================================== */

function showVoterCompleted() {

    const root =
        document.querySelector('#app');

    if (!root || !voterSession) return;

    const name =
        voterSession.nickname ||
        voterSession.name;

    root.innerHTML = `
        <section class="voting-completed">

            <div class="voting-eyebrow">
                THE PAPU AWARDS 2026
            </div>

            <div class="voting-completed-icon">
                ✓
            </div>

            <h2>¡Ya has votado!</h2>

            <p id="voterCompletedName"></p>

            <div class="voting-divider"></div>

            <div class="voting-lock-notice">

                Tu votación está cerrada.

                Solo el organizador puede
                habilitarte nuevamente el acceso.

            </div>

            <p id="voterCeremonyStatus"
               class="voting-description"></p>

            <button
                id="completedExitButton"
                class="voting-button voting-primary"
            >
                Volver al inicio
            </button>

        </section>
    `;

    root.querySelector('#voterCompletedName')
        .textContent =
            `Gracias por participar, ${name}.`;

    root.querySelector('#voterCeremonyStatus')
        .textContent = voterSession.results_published

            ? 'Los resultados ya fueron publicados.'

            : 'Nos vemos en la gran ceremonia de premiación.';

    root.querySelector('#completedExitButton')
        .addEventListener('click', () => {

            clearVoterSession();

            location.hash = '#inicio';
        });
}

/* ===================================
   CERRAR SESIÓN DEL VOTANTE
=================================== */

function clearVoterSession() {

    votingRequest++;

    voterSession = null;

    voterCode = null;
}

function exitVoter() {

    clearVoterSession();

    showVoterLogin();
}

/* LIMPIAR CREDENCIALES AL SALIR DE LA RUTA */

window.addEventListener('hashchange', () => {

    clearVoterSession();

});
