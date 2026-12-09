let adminEvent = null;
let adminSection = 'overview';
let dashboardRequest = 0;
let adminRenderVersion = 0;

async function renderAdmin() {
    const version = ++adminRenderVersion;
    const container = document.querySelector('#app');

    container.innerHTML = `
        <section class="admin-login">
            <p>Verificando sesión...</p>
        </section>
    `;

    try {
        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        if (version !== adminRenderVersion ||
            location.hash !== '#admin') return;

        if (!data.session) {
            showAdminLogin();
            return;
        }

        const { data: authorized, error: permissionError } =
            await db.rpc('is_admin');

        if (permissionError) throw permissionError;

        if (version !== adminRenderVersion ||
            location.hash !== '#admin') return;

        if (!authorized) {
            await db.auth.signOut();
            showAdminLogin('No tienes permisos de administrador.');
            return;
        }

        showAdminDashboard();

    } catch (error) {
        if (location.hash === '#admin') {
            showAdminLogin(error.message);
        }
    }
}

function showAdminLogin(message = '') {
    const container = document.querySelector('#app');

    container.innerHTML = `
        <section class="admin-login">

            <div class="admin-eyebrow">
                THE PAPU AWARDS 2026
            </div>

            <div class="admin-lock">♛</div>

            <h2>Administración</h2>
            <p>Acceso exclusivo para el organizador</p>

            <form id="adminLoginForm">

                <label for="adminEmail">
                    Correo electrónico
                </label>

                <input
                    type="email"
                    id="adminEmail"
                    autocomplete="username"
                    required
                >

                <label for="adminPassword">
                    Contraseña
                </label>

                <input
                    type="password"
                    id="adminPassword"
                    autocomplete="current-password"
                    required
                >

                <button type="submit" id="loginButton">
                    Iniciar sesión
                </button>

                <p id="loginMessage"
                   role="status"
                   class="admin-message"></p>

            </form>

            <a class="back" href="#inicio">
                ← Volver al inicio
            </a>

        </section>
    `;

    document.querySelector('#loginMessage')
        .textContent = message;

    document.querySelector('#adminLoginForm')
        .addEventListener('submit', loginAdmin);
}

function showAdminDashboard() {
    const container = document.querySelector('#app');

    adminSection = 'overview';

    container.innerHTML = `
        <section class="admin-dashboard">

            <header class="dashboard-header">
                <div>
                    <div class="admin-eyebrow">
                        THE PAPU AWARDS 2026
                    </div>
                    <h2>Panel de administración</h2>
                    <p>Centro de control de la premiación</p>
                </div>

                <button id="logoutButton">
                    Cerrar sesión
                </button>
            </header>

            <nav class="dashboard-nav">
                <button data-section="overview" class="active">
                    Resumen
                </button>
                <button data-section="participants">
                    Amigos
                </button>
                <button data-section="categories">
                    Categorías
                </button>
                <button data-section="voting">
                    Votaciones
                </button>
                <button data-section="results">
                    Resultados
                </button>
                <button data-section="ceremony">
                    Ceremonia
                </button>
            </nav>

            <div id="dashboardContent"></div>

            <footer class="dashboard-footer">
                <a class="back" href="#inicio">
                    ← Volver al inicio
                </a>

                <span>THE PAPU AWARDS 2026</span>
            </footer>

            <p id="logoutMessage" role="status"></p>

        </section>
    `;

    document.querySelector('#logoutButton')
        .addEventListener('click', logoutAdmin);

    document.querySelectorAll('[data-section]')
        .forEach(button => {
            button.addEventListener('click', () => {
                openAdminSection(button.dataset.section);
            });
        });

    openAdminSection('overview');
}

function openAdminSection(section) {
    adminSection = section;
    dashboardRequest++;

    document.querySelectorAll('[data-section]')
        .forEach(button => {
            button.classList.toggle(
                'active',
                button.dataset.section === section
            );
        });

    switch (section) {
        case 'overview':
            loadDashboard();
            break;

        case 'participants':
            showParticipants();
            break;

        case 'categories':
            showCategories();
            break;

        case 'voting':
            showVotingControls();
            break;

        case 'ceremony':
            showCeremonyControls();
            break;

        case 'results':
            showResults();
            break;
    }
}

function showAdminPlaceholder(title, description, icon) {
    const content = document.querySelector('#dashboardContent');

    content.innerHTML = `
        <div class="dashboard-empty">
            <span class="empty-icon"></span>
            <h2 class="empty-title"></h2>
            <p class="empty-description"></p>
            <span class="coming-soon">
                Próximamente
            </span>
        </div>
    `;

    content.querySelector('.empty-icon')
        .textContent = icon;

    content.querySelector('.empty-title')
        .textContent = title;

    content.querySelector('.empty-description')
        .textContent = description;
}

async function loadDashboard() {
    const request = ++dashboardRequest;
    const content = document.querySelector('#dashboardContent');

    content.innerHTML = `
        <div class="dashboard-loading">
            <div class="loading-spinner"></div>
            <p>Cargando información del evento...</p>
        </div>
    `;

    function isCurrent() {
        return request === dashboardRequest &&
            adminSection === 'overview' &&
            location.hash === '#admin' &&
            content.isConnected;
    }

    try {
        // Obtener la edición actual
        const { data: event, error: eventError } =
            await db.from('events')
                .select('*')
                .eq('year', 2026)
                .single();

        if (eventError) throw eventError;
        if (!isCurrent()) return;

        adminEvent = event;

        // Obtener estadísticas de Supabase
        const results = await Promise.all([

            db.from('participants')
                .select('id', {
                    count: 'exact',
                    head: true
                })
                .eq('event_id', event.id)
                .eq('active', true),

            db.from('categories')
                .select('id', {
                    count: 'exact',
                    head: true
                })
                .eq('event_id', event.id)
                .eq('active', true),

            db.from('ballots')
                .select('id, participants!inner(active)', {
                    count: 'exact',
                    head: true
                })
                .eq('event_id', event.id)
                .eq('status', 'submitted')
                .eq('participants.active', true),

            db.from('votes')
                .select('id, ballots!inner(status)', {
                    count: 'exact',
                    head: true
                })
                .eq('event_id', event.id)
                .eq('ballots.status', 'submitted')

        ]);

        for (const result of results) {
            if (result.error) throw result.error;
        }

        if (!isCurrent()) return;

        const participants = results[0].count || 0;
        const categories = results[1].count || 0;
        const completed = results[2].count || 0;
        const votes = results[3].count || 0;

        const progress = participants > 0
            ? Math.round((completed / participants) * 100)
            : 0;

        content.innerHTML = `
            <div class="dashboard-section-header">
                <div>
                    <h3>Resumen del evento</h3>
                    <p id="dashboardEventName"></p>
                </div>

                <button id="refreshDashboard"
                        class="dashboard-button">
                    ↻ Actualizar
                </button>
            </div>

            <div class="dashboard-stats">

                <article class="stat-card">
                    <div class="stat-icon">♟</div>
                    <strong>${participants}</strong>
                    <span>Participantes</span>
                </article>

                <article class="stat-card">
                    <div class="stat-icon">★</div>
                    <strong>${categories}</strong>
                    <span>Categorías</span>
                </article>

                <article class="stat-card">
                    <div class="stat-icon">✓</div>
                    <strong>${completed}/${participants}</strong>
                    <span>Votaciones completadas</span>
                </article>

                <article class="stat-card">
                    <div class="stat-icon">▤</div>
                    <strong>${votes}</strong>
                    <span>Votos enviados</span>
                </article>

            </div>

            <div class="dashboard-panels">

                <article class="dashboard-panel">
                    <h3>Estado del evento</h3>

                    <div class="status-row">
                        <span>Votaciones</span>
                        <span class="event-status ${
                            event.voting_open
                                ? 'status-open'
                                : 'status-closed'
                        }">
                            ${
                                event.voting_open
                                    ? 'Abiertas'
                                    : 'Cerradas'
                            }
                        </span>
                    </div>

                    <div class="status-row">
                        <span>Resultados</span>
                        <span class="event-status ${
                            event.results_published
                                ? 'status-open'
                                : 'status-closed'
                        }">
                            ${
                                event.results_published
                                    ? 'Publicados'
                                    : 'Ocultos'
                            }
                        </span>
                    </div>

                    <div class="status-row">
                        <span>Ceremonia</span>
                        <span class="event-status ${
                            event.results_published
                                ? 'status-open'
                                : 'status-closed'
                        }">
                            ${
                                event.results_published
                                    ? 'Habilitada'
                                    : 'Bloqueada'
                            }
                        </span>
                    </div>

                    <div class="status-row">
                        <span>Votarse a sí mismo</span>
                        <span class="event-status ${
                            event.allow_self_vote
                                ? 'status-open'
                                : 'status-closed'
                        }">
                            ${
                                event.allow_self_vote
                                    ? 'Permitido'
                                    : 'Desactivado'
                            }
                        </span>
                    </div>

                </article>

                <article class="dashboard-panel">

                    <h3>Progreso de votaciones</h3>

                    <div class="progress-number">
                        ${progress}%
                    </div>

                    <div class="voting-progress">
                        <div class="voting-progress-fill"
                             style="width: ${progress}%">
                        </div>
                    </div>

                    <p>
                        ${completed} de ${participants}
                        participantes han terminado de votar.
                    </p>

                    <div class="status-row">
                        <span>Completadas</span>
                        <strong>${completed}</strong>
                    </div>

                    <div class="status-row">
                        <span>Pendientes</span>
                        <strong>
                            ${Math.max(0, participants - completed)}
                        </strong>
                    </div>

                </article>

            </div>

            <div class="dashboard-panel quick-actions">
                <h3>Acciones rápidas</h3>

                <div class="quick-actions-grid">
                    <button data-go="participants">
                        + Agregar amigo
                    </button>

                    <button data-go="categories">
                        + Crear categoría
                    </button>

                    <button data-go="voting">
                        Gestionar votaciones
                    </button>

                    <button data-go="ceremony">
                        Controlar ceremonia
                    </button>
                </div>
            </div>
        `;

        content.querySelector('#dashboardEventName')
            .textContent = `${event.name} · ${event.year}`;

        content.querySelector('#refreshDashboard')
            .addEventListener('click', loadDashboard);

        content.querySelectorAll('[data-go]')
            .forEach(button => {
                button.addEventListener('click', () => {
                    openAdminSection(button.dataset.go);
                });
            });

    } catch (error) {
        if (!isCurrent()) return;

        content.innerHTML = `
            <div class="dashboard-empty">
                <h3>Error al cargar el dashboard</h3>
                <p id="dashboardError"></p>
                <button id="retryDashboard"
                        class="dashboard-button">
                    Reintentar
                </button>
            </div>
        `;

        content.querySelector('#dashboardError')
            .textContent = error.message;

        content.querySelector('#retryDashboard')
            .addEventListener('click', loadDashboard);

        console.error('Error del dashboard:', error);
    }
}

async function loginAdmin(event) {
    event.preventDefault();

    const email = document.querySelector('#adminEmail')
        .value.trim();

    const password = document.querySelector('#adminPassword')
        .value;

    const button = document.querySelector('#loginButton');
    const message = document.querySelector('#loginMessage');

    button.disabled = true;
    button.textContent = 'Verificando...';
    message.textContent = '';

    try {
        const { error } = await db.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        const { data: authorized, error: permissionError } =
            await db.rpc('is_admin');

        if (permissionError || !authorized) {
            await db.auth.signOut();
            throw new Error('No tienes acceso administrativo.');
        }

        if (location.hash === '#admin') {
            showAdminDashboard();
        }

    } catch (error) {
        message.textContent = error.message;
    } finally {
        button.disabled = false;
        button.textContent = 'Iniciar sesión';
    }
}

async function logoutAdmin() {
    const { error } = await db.auth.signOut();

    if (error) {
        document.querySelector('#logoutMessage')
            .textContent = error.message;
        return;
    }

    showAdminLogin();
}
