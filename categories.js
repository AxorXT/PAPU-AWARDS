
/* ===================================
   PAPU AWARDS - CATEGORÍAS
=================================== */

async function categoryResult(promise) {
    const { data, error } = await promise;

    if (error) throw error;

    return data;
}

function categoryEl(tag, text, className) {
    const element = document.createElement(tag);

    if (text != null) {
        element.textContent = text;
    }

    if (className) {
        element.className = className;
    }

    return element;
}

function categoryButton(text, action, className) {
    const button = categoryEl(
        'button',
        text,
        className || 'dashboard-button'
    );

    button.type = 'button';

    button.addEventListener('click', action);

    return button;
}

async function categoryPhoto(path, img) {

    if (!path) return;

    try {
        const data = await categoryResult(
            db.storage
                .from('participant-photos')
                .createSignedUrl(path, 3600)
        );

        img.src = data.signedUrl;

    } catch {
        img.alt = 'Sin fotografía';
    }
}

async function showCategories() {

    const root =
        document.querySelector('#dashboardContent');

    if (!root) return;

    const view = categoryEl(
        'section',
        null,
        'category-view'
    );

    root.replaceChildren(view);

    view.textContent = 'Cargando categorías...';

    const current = () =>
        view.isConnected &&
        adminSection === 'categories';

    try {

        // CARGAR EVENTO

        const event = await categoryResult(
            db.from('events')
                .select('*')
                .eq('year', 2026)
                .single()
        );

        if (!current()) return;

        let categories = [];
        let participants = [];
        let nominees = [];
        let busy = false;

        const { count, error } = await db
            .from('votes')
            .select('id', {
                count: 'exact',
                head: true
            })
            .eq('event_id', event.id);

        if (error) throw error;

        const submitted = await db
            .from('ballots')
            .select('id', {
                count: 'exact',
                head: true
            })
            .eq('event_id', event.id)
            .eq('status', 'submitted');

        if (submitted.error) throw submitted.error;

        const editable =
            !event.voting_open &&
            !event.results_published &&
            count === 0 &&
            submitted.count === 0;

        if (!current()) return;

        view.replaceChildren();

        // ENCABEZADO

        const header = categoryEl(
            'div',
            null,
            'category-header'
        );

        const title = categoryEl('div');

        title.append(
            categoryEl('h3', 'Categorías'),

            categoryEl(
                'p',
                'Gestiona los premios y nominados.'
            )
        );

        const add = categoryButton(
            '+ Crear categoría',
            () => openEditor(null)
        );

        add.disabled = true;

        header.append(title, add);

        view.append(header);

        // MENSAJES

        const notice = categoryEl(
            'p',
            '',
            'category-notice'
        );

        notice.setAttribute('role', 'status');

        view.append(notice);

        if (!editable) {
            notice.textContent =
                'Las categorías están protegidas porque existen votos o el evento está abierto.';
        }

        // FORMULARIO

        const editor = categoryEl('div');

        view.append(editor);

        // BUSCADOR

        const search = categoryEl('input');

        search.type = 'search';

        search.placeholder =
            'Buscar categoría...';

        search.setAttribute(
            'aria-label',
            'Buscar categoría'
        );

        view.append(search);

        // LISTADO

        const list = categoryEl(
            'div',
            null,
            'category-list'
        );

        view.append(list);

        function report(error) {
            notice.textContent =
                error.message || String(error);
        }

        // OPERACIONES SEGURAS

        async function manage(
            category,
            action,
            changes = {}
        ) {

            return categoryResult(
                db.rpc('manage_award_category', {

                    p_event_id: event.id,

                    p_category_id:
                        category?.id || null,

                    p_name:
                        changes.name ??
                        category?.name ??
                        '',

                    p_description:
                        changes.description ??
                        category?.description ??
                        '',

                    p_display_order:
                        changes.display_order ??
                        category?.display_order ??
                        0,

                    p_active:
                        changes.active ??
                        category?.active ??
                        true,

                    p_nominees:
                        changes.nominees || [],

                    p_action: action
                })
            );
        }

        // CONSULTAR BASE DE DATOS

        async function refresh() {

            const results = await Promise.all([

                categoryResult(
                    db.from('categories')
                        .select('*')
                        .eq('event_id', event.id)
                        .order('display_order')
                        .order('id')
                ),

                categoryResult(
                    db.from('participants')
                        .select('*')
                        .eq('event_id', event.id)
                        .order('name')
                ),

                categoryResult(
                    db.from('nominees')
                        .select('*')
                        .eq('event_id', event.id)
                )

            ]);

            categories = results[0];
            participants = results[1];
            nominees = results[2];

            if (!current()) return;

            add.disabled = !editable;

            draw();
        }

        // OBTENER NOMINADOS

        function getNominees(categoryId) {

            const ids = new Set(
                nominees
                    .filter(
                        n => n.category_id === categoryId
                    )
                    .map(n => n.participant_id)
            );

            return participants.filter(
                p => ids.has(p.id)
            );
        }

        // MOSTRAR TARJETAS

        function draw() {

            list.replaceChildren();

            const query =
                search.value.trim().toLowerCase();

            const filtered = categories.filter(
                c =>
                    `${c.name} ${c.description || ''}`
                        .toLowerCase()
                        .includes(query)
            );

            if (!filtered.length) {

                list.append(
                    categoryEl(
                        'p',
                        'No hay categorías para mostrar.',
                        'category-empty'
                    )
                );

                return;
            }

            for (const category of filtered) {

                const card = categoryEl(
                    'article',
                    null,
                    'category-card'
                );

                const top = categoryEl(
                    'div',
                    null,
                    'category-card-header'
                );

                const order = categoryEl(
                    'span',
                    String(
                        categories.indexOf(category) + 1
                    ).padStart(2, '0'),
                    'category-order'
                );

                const info = categoryEl(
                    'div',
                    null,
                    'category-info'
                );

                const selected =
                    getNominees(category.id);

                const activeCount =
                    selected.filter(p => p.active).length;

                info.append(

                    categoryEl(
                        'h3',
                        category.name
                    ),

                    categoryEl(
                        'p',
                        category.description ||
                        'Sin descripción'
                    ),

                    categoryEl(
                        'span',
                        `${activeCount} nominados activos`,
                        'category-count'
                    )
                );

                const status = categoryEl(
                    'span',
                    category.active
                        ? 'Activa'
                        : 'Inactiva',

                    category.active
                        ? 'event-status status-open'
                        : 'event-status status-closed'
                );

                top.append(order, info, status);

                card.append(top);

                // FOTOGRAFÍAS DE NOMINADOS

                const photos = categoryEl(
                    'div',
                    null,
                    'category-avatars'
                );

                for (const p of selected) {

                    const img = categoryEl('img');

                    img.alt = p.nickname || p.name;

                    img.title =
                        (p.nickname || p.name) +
                        (p.active ? '' : ' (Inactivo)');

                    if (!p.active) {
                        img.classList.add(
                            'nominee-inactive'
                        );
                    }

                    categoryPhoto(p.photo1, img);

                    photos.append(img);
                }

                card.append(photos);

                // ORDEN Y ACCIONES

                const actions = categoryEl(
                    'div',
                    null,
                    'category-actions'
                );

                const position = categoryEl(
                    'input',
                    null,
                    'category-position'
                );

                position.type = 'number';

                position.min = '0';

                position.max = '1000000';

                position.step = '1';

                position.value =
                    category.display_order ?? 0;

                position.setAttribute(
                    'aria-label',
                    'Orden de presentación'
                );

                const orderLabel = categoryEl(
                    'label',
                    'Orden:'
                );

                orderLabel.append(position);

                // GUARDAR ORDEN

                const saveOrder = categoryButton(
                    'Cambiar orden',

                    async () => {

                        const value =
                            Number(position.value);

                        if (
                            !position.value.trim() ||
                            !Number.isInteger(value) ||
                            value < 0 ||
                            value > 1000000
                        ) {
                            notice.textContent =
                                'Introduce un orden válido.';
                            return;
                        }

                        await perform(async () => {

                            await manage(
                                category,
                                'order',
                                {
                                    display_order: value
                                }
                            );

                        }, 'Orden actualizado.');
                    }
                );

                // EDITAR

                const edit = categoryButton(
                    'Editar',
                    () => openEditor(category)
                );

                // ACTIVAR / DESACTIVAR

                const toggle = categoryButton(
                    category.active
                        ? 'Desactivar'
                        : 'Activar',

                    async () => {

                        await perform(async () => {

                            await manage(
                                category,
                                'toggle',
                                {
                                    active: !category.active
                                }
                            );

                        }, 'Estado actualizado.');
                    }
                );

                // ELIMINAR

                const remove = categoryButton(
                    'Eliminar',

                    async () => {

                        if (!confirm(
                            `¿Eliminar la categoría "${category.name}"?`
                        )) return;

                        await perform(async () => {

                            await manage(
                                category,
                                'delete'
                            );

                        }, 'Categoría eliminada.');
                    },

                    'dashboard-button category-danger'
                );

                position.disabled =
                    saveOrder.disabled =
                    edit.disabled =
                    toggle.disabled =
                    remove.disabled = !editable;

                actions.append(
                    orderLabel,
                    saveOrder,
                    edit,
                    toggle,
                    remove
                );

                card.append(actions);

                list.append(card);
            }
        }

        // CONTROLAR OPERACIONES

        async function perform(action, message) {

            if (!editable || busy) return false;

            busy = true;

            notice.textContent = 'Guardando...';

            try {

                await action();

                if (!current()) return true;

                editor.replaceChildren();

                notice.textContent = message;

                await refresh();

                return true;

            } catch (error) {

                if (current()) report(error);

                return false;

            } finally {

                busy = false;
            }
        }

        // FORMULARIO DE CATEGORÍAS

        function openEditor(category) {

            if (!editable || busy) return;

            const available = participants.filter(
                p => p.active
            );

            if (!available.length) {

                notice.textContent =
                    'Primero registra participantes activos en Amigos.';

                return;
            }

            editor.replaceChildren();

            const form = categoryEl(
                'form',
                null,
                'category-form'
            );

            editor.append(form);

            form.append(
                categoryEl(
                    'h3',
                    category
                        ? 'Editar categoría'
                        : 'Nueva categoría'
                )
            );

            // NOMBRE

            const nameLabel =
                categoryEl('label', 'Nombre del premio');

            const name = categoryEl('input');

            name.required = true;

            name.maxLength = 100;

            name.placeholder =
                'Ej. El más fiestero';

            name.value = category?.name || '';

            nameLabel.append(name);

            form.append(nameLabel);

            // DESCRIPCIÓN

            const descriptionLabel =
                categoryEl('label', 'Descripción');

            const description =
                categoryEl('textarea');

            description.rows = 3;

            description.maxLength = 500;

            description.placeholder =
                'Describe de qué trata este premio...';

            description.value =
                category?.description || '';

            descriptionLabel.append(description);

            form.append(descriptionLabel);

            // ORDEN

            const orderLabel = categoryEl(
                'label',
                'Orden de presentación'
            );

            const order = categoryEl('input');

            order.type = 'number';

            order.min = '0';

            order.max = '1000000';

            order.step = '1';

            order.required = true;

            order.value =
                category?.display_order ??
                (
                    Math.max(
                        0,
                        ...categories.map(
                            c => c.display_order || 0
                        )
                    ) + 1
                );

            orderLabel.append(order);

            form.append(orderLabel);

            // SELECCIÓN DE NOMINADOS

            form.append(
                categoryEl('h3', 'Nominados')
            );

            const chosen = new Set(

                category
                    ? getNominees(category.id)
                        .filter(p => p.active)
                        .map(p => p.id)

                    : available.map(p => p.id)
            );

            const selectionActions = categoryEl(
                'div',
                null,
                'category-actions'
            );

            const counter = categoryEl(
                'span',
                '',
                'category-count'
            );

            const grid = categoryEl(
                'div',
                null,
                'nominee-grid'
            );

            const boxes = new Map();

            function updateSelection() {

                counter.textContent =
                    `${chosen.size} de ${available.length} seleccionados`;

                for (const [id, entry] of boxes) {

                    entry.input.checked =
                        chosen.has(id);

                    entry.card.classList.toggle(
                        'selected',
                        chosen.has(id)
                    );
                }
            }

            const selectAll = categoryButton(
                'Seleccionar todos',

                () => {

                    available.forEach(
                        p => chosen.add(p.id)
                    );

                    updateSelection();
                }
            );

            const clearAll = categoryButton(
                'Quitar selección',

                () => {

                    chosen.clear();

                    updateSelection();
                }
            );

            selectionActions.append(
                selectAll,
                clearAll,
                counter
            );

            form.append(selectionActions);

            form.append(grid);

            for (const p of available) {

                const card = categoryEl(
                    'label',
                    null,
                    'nominee-option'
                );

                const img = categoryEl('img');

                img.alt = p.nickname || p.name;

                categoryPhoto(p.photo1, img);

                const input = categoryEl('input');

                input.type = 'checkbox';

                const caption = categoryEl(
                    'span',
                    p.nickname || p.name
                );

                input.addEventListener(
                    'change',

                    () => {

                        if (input.checked) {

                            chosen.add(p.id);

                        } else {

                            chosen.delete(p.id);
                        }

                        updateSelection();
                    }
                );

                card.append(img, caption, input);

                boxes.set(p.id, {
                    card,
                    input
                });

                grid.append(card);
            }

            updateSelection();

            // BOTONES DEL FORMULARIO

            const actions = categoryEl(
                'div',
                null,
                'category-actions'
            );

            const save = categoryEl(
                'button',
                'Guardar categoría',
                'category-primary'
            );

            save.type = 'submit';

            const cancel = categoryButton(
                'Cancelar',

                () => {

                    if (!busy) {
                        editor.replaceChildren();
                    }
                }
            );

            actions.append(save, cancel);

            form.append(actions);

            // GUARDAR FORMULARIO

            form.addEventListener(
                'submit',

                async e => {

                    e.preventDefault();

                    if (busy) return;

                    if (!name.value.trim()) {

                        notice.textContent =
                            'Escribe el nombre de la categoría.';

                        return;
                    }

                    if (!chosen.size) {

                        notice.textContent =
                            'Selecciona al menos un nominado.';

                        return;
                    }

                    save.disabled = true;

                    cancel.disabled = true;

                    await perform(

                        async () => {

                            await manage(
                                category,
                                'save',
                                {
                                    name:
                                        name.value.trim(),

                                    description:
                                        description.value.trim(),

                                    display_order:
                                        Number(order.value),

                                    nominees:
                                        [...chosen]
                                }
                            );
                        },

                        'Categoría guardada correctamente.'
                    );

                    save.disabled = false;

                    cancel.disabled = false;
                }
            );

            form.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }

        search.addEventListener('input', draw);

        await refresh();

    } catch (error) {

        if (!current()) return;

        view.replaceChildren(

            categoryEl(
                'p',
                error.message || String(error)
            ),

            categoryButton(
                'Reintentar',
                showCategories
            )
        );

        console.error(
            'Error de categorías:',
            error
        );
    }
}
