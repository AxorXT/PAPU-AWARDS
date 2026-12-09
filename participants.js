
/* PAPU AWARDS — Participants */

const participantBucket = 'participant-photos';
const participantPhotoKeys = ['photo1', 'photo2', 'photo3'];

async function participantResult(promise) {
    const { data, error } = await promise;
    if (error) throw error;
    return data;
}

function participantEl(tag, text, className) {
    const el = document.createElement(tag);

    if (text != null) el.textContent = text;
    if (className) el.className = className;

    return el;
}

function participantButton(text, action) {
    const b = participantEl(
        'button',
        text,
        'dashboard-button'
    );

    b.type = 'button';
    b.addEventListener('click', action);

    return b;
}

async function showParticipants() {
    const root = document.querySelector('#dashboardContent');

    if (!root) return;

    root.innerHTML = '<p>Cargando participantes...</p>';

    const view = participantEl(
        'section',
        null,
        'participant-view'
    );

    const current = () =>
        root.isConnected &&
        adminSection === 'participants' &&
        view.isConnected;

    try {
        const event = await participantResult(
            db.from('events')
                .select('*')
                .eq('year', 2026)
                .single()
        );

        if (
            !root.isConnected ||
            adminSection !== 'participants'
        ) return;

        root.replaceChildren(view);

        // ENCABEZADO

        const header = participantEl(
            'div',
            null,
            'participant-header'
        );

        const title = participantEl('div');

        title.append(
            participantEl('h3', 'Amigos'),
            participantEl(
                'p',
                'Gestiona los participantes y sus fotografías.'
            )
        );

        header.append(title);
        view.append(header);

        const notice = participantEl(
            'p',
            '',
            'participant-notice'
        );

        notice.setAttribute('role', 'status');
        view.append(notice);

        const editor = participantEl('div');
        view.append(editor);

        // BUSCADOR

        const search = participantEl('input');

        search.type = 'search';
        search.placeholder = 'Buscar por nombre o apodo';
        search.setAttribute(
            'aria-label',
            'Buscar participante'
        );

        view.append(search);

        const list = participantEl(
            'div',
            null,
            'participant-grid'
        );

        view.append(list);

        let rows = [];
        let busy = false;

        const voteCheck = await db.from('votes')
            .select('id', {
                count: 'exact',
                head: true
            })
            .eq('event_id', event.id);

        if (voteCheck.error) throw voteCheck.error;

        const ballotCheck = await db.from('ballots')
            .select('id', {
                count: 'exact',
                head: true
            })
            .eq('event_id', event.id)
            .eq('status', 'submitted');

        if (ballotCheck.error) throw ballotCheck.error;

        if (!current()) return;

        const editable =
            !event.voting_open &&
            !event.results_published &&
            voteCheck.count === 0 &&
            ballotCheck.count === 0;

        const canManageCodes =
            !event.voting_open &&
            !event.results_published;

        if (!editable) {
            notice.textContent =
                'Cierra las votaciones y oculta los resultados antes de editar participantes.';
        }

        const add = participantButton(
            '+ Agregar amigo',
            () => openEditor(null)
        );

        add.disabled = !editable;
        header.append(add);

        function report(e) {
            notice.textContent = e.message || String(e);
        }

        // CARGAR PARTICIPANTES

        async function refresh() {
            rows = await participantResult(
                db.from('participants')
                    .select('*')
                    .eq('event_id', event.id)
                    .order('name')
            );

            if (current()) draw();
        }

        // CARGAR FOTOGRAFÍAS PRIVADAS

        function imageFor(path, img) {
            if (!path) return;

            participantResult(
                db.storage
                    .from(participantBucket)
                    .createSignedUrl(path, 3600)
            )
                .then(d => {
                    img.src = d.signedUrl;
                })
                .catch(() => {
                    img.alt = 'Foto no disponible';
                });
        }

        // MOSTRAR TARJETAS

        function draw() {
            list.replaceChildren();

            const q = search.value
                .trim()
                .toLowerCase();

            const filtered = rows.filter(p =>
                `${p.name} ${p.nickname || ''}`
                    .toLowerCase()
                    .includes(q)
            );

            if (!filtered.length) {
                list.append(
                    participantEl(
                        'p',
                        'No hay participantes para mostrar.'
                    )
                );
            }

            for (const p of filtered) {

                const card = participantEl(
                    'article',
                    null,
                    'participant-card'
                );

                const img = participantEl('img');
                img.alt = 'Fotografía de ' + p.name;

                if (p.photo1) {
                    card.append(img);
                    imageFor(p.photo1, img);
                } else {
                    card.append(
                        participantEl(
                            'div',
                            'Sin foto',
                            'participant-no-photo'
                        )
                    );
                }

                card.append(
                    participantEl('h3', p.name),

                    participantEl(
                        'p',
                        p.nickname || 'Sin apodo'
                    ),

                    participantEl(
                        'p',
                        `${participantPhotoKeys.filter(
                            k => p[k]
                        ).length}/3 fotografías · ${
                            p.active ? 'Activo' : 'Inactivo'
                        }`
                    )
                );

                const actions = participantEl(
                    'div',
                    null,
                    'participant-actions'
                );

                // EDITAR PARTICIPANTE

                const edit = participantButton(
                    'Editar',
                    () => openEditor(p)
                );

                // ACTIVAR Y DESACTIVAR

                const toggle = participantButton(
                    p.active ? 'Desactivar' : 'Activar',

                    async () => {
                        if (
                            busy ||
                            !confirm(
                                `${
                                    p.active
                                        ? 'Desactivar'
                                        : 'Activar'
                                } a ${p.name}?`
                            )
                        ) return;

                        busy = true;
                        toggle.disabled = true;

                        try {
                            await participantResult(
                                db.from('participants')
                                    .update({
                                        active: !p.active
                                    })
                                    .eq('id', p.id)
                                    .eq('event_id', event.id)
                                    .select('id')
                                    .single()
                            );

                            await refresh();

                        } catch (e) {
                            report(e);

                        } finally {
                            busy = false;
                            toggle.disabled = false;
                        }
                    }
                );

                // GENERAR CÓDIGO PRIVADO

                const code = participantButton(
                    'Generar código',

                    async () => {
                        if (
                            busy ||
                            !confirm(
                                'Generar un código nuevo? El anterior dejará de ser válido.'
                            )
                        ) return;

                        busy = true;
                        code.disabled = true;

                        try {
                            const raw = Array.from(
                                crypto.getRandomValues(
                                    new Uint8Array(16)
                                ),

                                b => b.toString(16)
                                    .padStart(2, '0')

                            ).join('');

                            const hash = Array.from(
                                new Uint8Array(
                                    await crypto.subtle.digest(
                                        'SHA-256',
                                        new TextEncoder()
                                            .encode(raw)
                                    )
                                ),

                                b => b.toString(16)
                                    .padStart(2, '0')

                            ).join('');

                            await participantResult(
                                db.from('voter_access')
                                    .upsert(
                                        {
                                            participant_id: p.id,
                                            code_hash: hash,
                                            enabled: true
                                        },
                                        {
                                            onConflict:
                                                'participant_id'
                                        }
                                    )
                                    .select('id')
                                    .single()
                            );

                            const output =
                                participantEl('input');

                            output.readOnly = true;
                            output.value = raw;

                            output.setAttribute(
                                'aria-label',
                                'Código privado'
                            );

                            notice.replaceChildren(

                                document.createTextNode(
                                    `Código de ${p.name}. Guárdalo y compártelo en privado; no se podrá recuperar: `
                                ),

                                output,

                                participantButton(
                                    'Copiar',

                                    async () => {
                                        try {
                                            await navigator
                                                .clipboard
                                                .writeText(raw);
                                        } catch {
                                            output.select();
                                        }
                                    }
                                )
                            );

                        } catch (e) {
                            report(e);

                        } finally {
                            busy = false;
                            code.disabled = false;
                        }
                    }
                );

                edit.disabled =
                    toggle.disabled = !editable;

                code.disabled = !canManageCodes;

                actions.append(edit, toggle, code);

                card.append(actions);
                list.append(card);
            }
        }

        // FORMULARIO DE REGISTRO Y EDICIÓN

        function openEditor(p) {

            if (!editable || busy) return;

            editor.replaceChildren();

            const form = participantEl(
                'form',
                null,
                'participant-form'
            );

            editor.append(form);

            form.append(
                participantEl(
                    'h3',
                    p ? 'Editar amigo' : 'Nuevo amigo'
                )
            );

            function field(label, value, required) {

                const l = participantEl('label', label);
                const i = participantEl('input');

                i.value = value || '';
                i.required = required;
                i.maxLength = 100;

                l.append(i);
                form.append(l);

                return i;
            }

            const name = field(
                'Nombre',
                p?.name,
                true
            );

            const nick = field(
                'Apodo',
                p?.nickname,
                false
            );

            // TRES FOTOGRAFÍAS

            const photos = participantEl(
                'div',
                null,
                'participant-photos'
            );

            form.append(photos);

            const files = [];
            const urls = [];

            function clean() {
                urls.forEach(
                    u => URL.revokeObjectURL(u)
                );

                urls.length = 0;
            }

            for (let i = 0; i < 3; i++) {

                const label = participantEl(
                    'label',
                    `Foto ${i + 1}`
                );

                const img = participantEl('img');
                img.alt = 'Vista previa';

                if (p?.[participantPhotoKeys[i]]) {
                    imageFor(
                        p[participantPhotoKeys[i]],
                        img
                    );
                }

                const input = participantEl('input');

                input.type = 'file';

                input.accept =
                    'image/jpeg,image/png,image/webp';

                input.required =
                    !p?.[participantPhotoKeys[i]];

                files.push(input);

                input.addEventListener('change', () => {

                    if (input.files[0]) {

                        const u = URL.createObjectURL(
                            input.files[0]
                        );

                        urls.push(u);
                        img.src = u;
                    }
                });

                label.append(img, input);
                photos.append(label);
            }

            // BOTONES DEL FORMULARIO

            const actions = participantEl(
                'div',
                null,
                'participant-actions'
            );

            const save = participantEl(
                'button',
                'Guardar participante',
                'dashboard-button'
            );

            save.type = 'submit';

            const cancel = participantButton(
                'Cancelar',

                () => {
                    if (!busy) {
                        clean();
                        editor.replaceChildren();
                    }
                }
            );

            actions.append(save, cancel);
            form.append(actions);

            // GUARDAR PARTICIPANTE

            form.addEventListener('submit', async e => {

                e.preventDefault();

                if (busy) return;

                if (!name.value.trim()) {
                    notice.textContent =
                        'Escribe un nombre válido.';
                    return;
                }

                // VALIDAR FOTOGRAFÍAS

                for (const input of files) {

                    const f = input.files[0];

                    if (
                        f &&
                        (
                            ![
                                'image/jpeg',
                                'image/png',
                                'image/webp'
                            ].includes(f.type) ||

                            f.size > 5 * 1024 * 1024
                        )
                    ) {
                        notice.textContent =
                            'Usa JPG, PNG o WebP de máximo 5 MB por foto.';
                        return;
                    }
                }

                busy = true;
                save.disabled = cancel.disabled = true;

                notice.textContent =
                    'Guardando participante...';

                const id =
                    p?.id || crypto.randomUUID();

                const uploaded = [];
                const old = [];

                let committed = false;

                const payload = {
                    id,
                    event_id: event.id,
                    name: name.value.trim(),
                    nickname:
                        nick.value.trim() || null
                };

                try {

                    // SUBIR FOTOGRAFÍAS A SUPABASE

                    for (let i = 0; i < 3; i++) {

                        const f = files[i].files[0];
                        const k = participantPhotoKeys[i];

                        if (!f) continue;

                        const ext = {
                            'image/jpeg': 'jpg',
                            'image/png': 'png',
                            'image/webp': 'webp'
                        }[f.type];

                        const path =
                            `${event.id}/${id}/${crypto.randomUUID()}.${ext}`;

                        await participantResult(
                            db.storage
                                .from(participantBucket)
                                .upload(
                                    path,
                                    f,
                                    {
                                        contentType: f.type,
                                        upsert: false
                                    }
                                )
                        );

                        uploaded.push(path);
                        payload[k] = path;

                        if (p?.[k]) {
                            old.push(p[k]);
                        }
                    }

                    // GUARDAR EN LA BASE DE DATOS

                    if (p) {

                        await participantResult(
                            db.from('participants')
                                .update(payload)
                                .eq('id', id)
                                .eq('event_id', event.id)
                                .select('id')
                                .single()
                        );

                    } else {

                        await participantResult(
                            db.from('participants')
                                .insert(payload)
                                .select('id')
                                .single()
                        );
                    }

                    committed = true;

                    clean();
                    editor.replaceChildren();

                    notice.textContent =
                        'Participante guardado correctamente.';

                    // ELIMINAR FOTOS REEMPLAZADAS

                    if (old.length) {

                        try {

                            await participantResult(
                                db.storage
                                    .from(participantBucket)
                                    .remove(old)
                            );

                        } catch {

                            notice.textContent +=
                                ' No se pudieron limpiar las fotos anteriores.';
                        }
                    }

                    await refresh();

                } catch (err) {

                    if (
                        !committed &&
                        uploaded.length
                    ) {

                        try {

                            await participantResult(
                                db.storage
                                    .from(participantBucket)
                                    .remove(uploaded)
                            );

                        } catch {
                            // Evitar ocultar el error original
                        }
                    }

                    report(err);

                } finally {

                    busy = false;
                    save.disabled = cancel.disabled = false;
                }
            });

            form.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest'
            });
        }

        search.addEventListener('input', draw);

        await refresh();

    } catch (e) {

        if (
            root.isConnected &&
            adminSection === 'participants'
        ) {

            root.replaceChildren(

                participantEl(
                    'p',
                    e.message || String(e)
                ),

                participantButton(
                    'Reintentar',
                    showParticipants
                )
            );
        }
    }
}
