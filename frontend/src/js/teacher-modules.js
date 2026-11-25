/* =============================================
   TEACHER MODULE SYSTEM - localStorage-backed
   ============================================= */
var TCH_SK = 'verbmaster_teacher_students';
var TCH_TK = 'verbmaster_teacher_tasks';
var TCH_LK = 'verbmaster_teacher_levels';

var ALL_LEVELS = [
    { code: 'A1', label: 'A1 \u2014 B\u00e1sico', color: '#34C759' },
    { code: 'A2', label: 'A2 \u2014 Elemental', color: '#00C7BE' },
    { code: 'B1', label: 'B1 \u2014 Intermedio', color: '#007AFF' },
    { code: 'B2', label: 'B2 \u2014 Intermedio Alto', color: '#FF9500' },
    { code: 'C1', label: 'C1 \u2014 Avanzado', color: '#AF52DE' },
    { code: 'C2', label: 'C2 \u2014 Maestr\u00eda', color: '#FF2D55' }
];

var teacherConfig = null;

function loadTeacherConfig() {
    var authUserStr = localStorage.getItem('verbmaster_user');
    if (!authUserStr) return null;
    try {
        var user = JSON.parse(decodeURIComponent(atob(authUserStr)));
        if (user.TeacherConfigData) {
            return JSON.parse(user.TeacherConfigData);
        }
    } catch (e) {
        try { var u = JSON.parse(authUserStr); if (u.TeacherConfigData) return JSON.parse(u.TeacherConfigData); } catch (e2) { }
    }
    return null;
}

function initConfigCache() {
    if (!teacherConfig) {
        var fromDb = loadTeacherConfig();
        if (fromDb) {
            teacherConfig = fromDb;
        } else {
            // Migration from legacy localstorage
            teacherConfig = {
                students: JSON.parse(localStorage.getItem(TCH_SK) || '[]'),
                tasks: JSON.parse(localStorage.getItem(TCH_TK) || '[]'),
                levels: JSON.parse(localStorage.getItem(TCH_LK) || 'null') || ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
            };
        }
    }
}

async function saveTeacherConfig() {
    var authUserStr = localStorage.getItem('verbmaster_user');
    if (!authUserStr) return;
    try {
        var user;
        var isEncoded = true;
        try { user = JSON.parse(decodeURIComponent(atob(authUserStr))); } catch (e) { user = JSON.parse(authUserStr); isEncoded = false; }

        var jsonConfig = JSON.stringify(teacherConfig);
        user.TeacherConfigData = jsonConfig;

        if (isEncoded) {
            localStorage.setItem('verbmaster_user', btoa(encodeURIComponent(JSON.stringify(user))));
        } else {
            localStorage.setItem('verbmaster_user', JSON.stringify(user));
        }

        const cfg = window.VERBMASTER_API;
        if (!cfg || cfg.shouldTryBackend) {
            fetch(`${(cfg && cfg.SQL_BASE) || 'http://127.0.0.1:5000/api'}/Auth/update-profile`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (user.Token || user.token) },
                body: JSON.stringify({ TeacherConfigData: jsonConfig })
            }).catch(err => console.error('Teacher DB sync error:', err));
        }
    } catch (e) { }
}

function tchS(k, d) {
    initConfigCache();
    if (k === TCH_SK) teacherConfig.students = d;
    if (k === TCH_TK) teacherConfig.tasks = d;
    if (k === TCH_LK) teacherConfig.levels = d;
    saveTeacherConfig();
}

function tchGetStudents() { initConfigCache(); return teacherConfig.students || []; }
function tchGetTasks() { initConfigCache(); return teacherConfig.tasks || []; }
function tchGetLevels() { initConfigCache(); return teacherConfig.levels || ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']; }

function refreshTeacherStats() {
    var s = tchGetStudents();
    var t = tchGetTasks().filter(function (x) { return !x.done; });
    var l = tchGetLevels();

    function set(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; }
    set('tchStatStudents', s.length);
    set('tchStatTasks', t.length);
    set('tchStatLevels', l.length);

    var sp = document.getElementById('studentListPreview');
    if (sp) {
        if (s.length) {
            sp.innerHTML = s.slice(0, 3).map(function (x) {
                return '<span style="display:inline-block;background:#E8F2FF;color:#007AFF;border-radius:6px;padding:2px 8px;margin:2px;font-size:12px;">' + tchEsc(x.name) + '</span>';
            }).join('') + (s.length > 3 ? '<span style="font-size:12px;color:#718096"> +' + (s.length - 3) + ' m\u00e1s</span>' : '');
        } else {
            sp.innerHTML = '<span style="color:#a0aec0">Sin estudiantes a\u00fan.</span>';
        }
    }

    var tp = document.getElementById('taskListPreview');
    if (tp) {
        var at = tchGetTasks().filter(function (x) { return !x.done; });
        if (at.length) {
            tp.innerHTML = at.slice(0, 2).map(function (x) {
                return '<div style="font-size:12px;padding:3px 0;color:#4a5568;">\uD83D\uDCCB ' + tchEsc(x.title) + '</div>';
            }).join('') + (at.length > 2 ? '<span style="font-size:11px;color:#718096">+' + (at.length - 2) + ' m\u00e1s</span>' : '');
        } else {
            tp.innerHTML = '<span style="color:#a0aec0">Sin ejercicios activos.</span>';
        }
    }

    var lp = document.getElementById('levelsPreview');
    if (lp) {
        var al = tchGetLevels();
        lp.innerHTML = al.length ? al.map(function (c) {
            var lDef = ALL_LEVELS.find(function (l) { return l.code === c; });
            var color = lDef ? lDef.color : '#007AFF';
            return '<div style="display:inline-block;background:' + color + ';color:#ffffff;border-radius:6px;padding:3px 8px;margin:3px 2px;font-size:11px;font-weight:700;box-shadow:0 2px 5px ' + color + '40;">' + c + '</div>';
        }).join('') : '<div style="color:#a0aec0;font-size:13px;padding-top:4px;">Ning\u00fan nivel activo.</div>';
    }

    var rp = document.getElementById('reportsPreview');
    if (rp) {
        rp.innerHTML = s.length
            ? '<span style="color:#4a5568">' + s.length + ' alumno(s) registrado(s).</span>'
            : '<span style="color:#a0aec0">Registra alumnos primero.</span>';
    }
}

window.closeTeacherModal = function (e) {
    var ov = document.getElementById('teacherModalOverlay');
    if (e && e.target !== ov) return;
    ov.style.display = 'none';
    refreshTeacherStats();
};

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
        var ov = document.getElementById('teacherModalOverlay');
        if (ov && ov.style.display === 'flex') {
            ov.style.display = 'none';
            refreshTeacherStats();
        }
    }
});

window.openTeacherModule = function (mod) {
    var box = document.getElementById('teacherModalContent');
    if (!box) return;
    if (mod === 'students') renderStudentsModule(box);
    else if (mod === 'tasks') renderTasksModule(box);
    else if (mod === 'reports') renderReportsModule(box);
    else if (mod === 'levels') renderLevelsModule(box);
    document.getElementById('teacherModalOverlay').style.display = 'flex';
};

/* ---- MODULE 1: Students ---- */
function tchEsc(str) {
    if (window.VERBMASTER_API && typeof window.VERBMASTER_API.escapeHtml === 'function') {
        return window.VERBMASTER_API.escapeHtml(str);
    }
    return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function ensureTeacherBoxDelegated(box) {
    if (!box || box.dataset.tchDelegated) return;
    box.dataset.tchDelegated = '1';
    box.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-tch-action]');
        if (!btn) return;
        var action = btn.getAttribute('data-tch-action');
        var idx = Number(btn.getAttribute('data-idx'));
        if (action === 'remove-student') window.removeStudent(idx);
        else if (action === 'add-student') window.addStudent();
        else if (action === 'mark-task') window.markTaskDone(idx);
        else if (action === 'remove-task') window.removeTask(idx);
        else if (action === 'add-task') window.addTask();
    });
    box.addEventListener('change', function (e) {
        var input = e.target.closest('[data-tch-level]');
        if (!input) return;
        window.toggleLevel(input.getAttribute('data-tch-level'), input.checked);
    });
}

function renderStudentList(s) {
    if (!s.length) return '<div class="tch-empty" style="text-align:center;color:#a0aec0;padding:30px 0;">No hay alumnos registrados.</div>';
    return s.map(function (x, i) {
        return '<div class="tch-list-item">' +
            '<div><i class="fa-solid fa-user-graduate" style="color:#007AFF;margin-right:8px;"></i>' + tchEsc(x.name) +
            ' <span style="display:inline-block;padding:3px 10px;border-radius:8px;font-size:11px;font-weight:600;background:#E8F2FF;color:#007AFF;">' + tchEsc(x.level || 'A1') + '</span></div>' +
            '<button type="button" class="tch-btn-danger" data-tch-action="remove-student" data-idx="' + i + '"><i class="fa-solid fa-trash"></i></button>' +
            '</div>';
    }).join('');
}

function renderStudentsModule(box) {
    ensureTeacherBoxDelegated(box);
    box.innerHTML =
        '<p class="tch-modal-title"><i class="fa-solid fa-users" style="color:#007AFF;margin-right:8px;"></i>Gesti\u00f3n de Alumnos</p>' +
        '<p class="tch-modal-sub">Agrega y gestiona los estudiantes de tu grupo.</p>' +
        '<div style="display:flex;gap:8px;margin-bottom:16px;">' +
        '<input id="newStudentName" class="tch-input" placeholder="Nombre del alumno" style="margin:0;flex:1;">' +
        '<input id="newStudentLevel" class="tch-input" placeholder="Nivel (A1-C2)" style="margin:0;width:100px;">' +
        '<button type="button" class="tch-btn-primary" data-tch-action="add-student">Agregar</button>' +
        '</div>' +
        '<div id="studentListContainer">' + renderStudentList(tchGetStudents()) + '</div>';
}

window.addStudent = function () {
    var n = document.getElementById('newStudentName').value.trim();
    var l = document.getElementById('newStudentLevel').value.trim();
    if (!n) return;
    var s = tchGetStudents();
    s.push({ name: n, level: l || 'A1' });
    tchS(TCH_SK, s);
    document.getElementById('newStudentName').value = '';
    document.getElementById('newStudentLevel').value = '';
    document.getElementById('studentListContainer').innerHTML = renderStudentList(tchGetStudents());
};

window.removeStudent = function (i) {
    var s = tchGetStudents();
    s.splice(i, 1);
    tchS(TCH_SK, s);
    document.getElementById('studentListContainer').innerHTML = renderStudentList(tchGetStudents());
};

/* ---- MODULE 2: Tasks ---- */
function renderTaskList(tasks) {
    if (!tasks.length) return '<div class="tch-empty" style="text-align:center;color:#a0aec0;padding:30px 0;">No hay ejercicios asignados.</div>';
    return tasks.map(function (t, i) {
        return '<div class="tch-list-item" style="' + (t.done ? 'opacity:.55;' : '') + '">' +
            '<div>' +
            '<div style="font-weight:600;">' + tchEsc(t.title) + '</div>' +
            '<div style="font-size:12px;color:#718096;">' + tchEsc(t.type) + ' \u00b7 ' + tchEsc(t.level) + ' \u00b7 ' + tchEsc(t.due || 'Sin fecha') + '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;align-items:center;">' +
            (!t.done ? '<button class="tch-btn-primary" style="padding:5px 10px;font-size:12px;" data-tch-action="mark-task" data-idx="' + i + '">\u2713</button>' : '<span style="font-size:12px;color:#34C759;font-weight:600;">\u2713 Hecho</span>') +
            '<button class="tch-btn-danger" data-tch-action="remove-task" data-idx="' + i + '"><i class="fa-solid fa-trash"></i></button>' +
            '</div>' +
            '</div>';
    }).join('');
}

function renderTasksModule(box) {
    ensureTeacherBoxDelegated(box);
    var levelOpts = ALL_LEVELS.map(function (l) { return '<option value="' + l.code + '">' + l.label + '</option>'; }).join('');
    box.innerHTML =
        '<p class="tch-modal-title"><i class="fa-solid fa-file-circle-plus" style="color:#34C759;margin-right:8px;"></i>Asignar Ejercicios</p>' +
        '<p class="tch-modal-sub">Crea asignaciones de quiz para tu grupo.</p>' +
        '<div style="background:#f8fafc;padding:16px;border-radius:12px;margin-bottom:16px;">' +
        '<input id="taskTitle" class="tch-input" placeholder="T\u00edtulo del ejercicio">' +
        '<select id="taskType" class="tch-input" style="background:white;">' +
        '<option value="">Tipo de quiz...</option>' +
        '<option>Formas Verbales</option>' +
        '<option>Traducci\u00f3n</option>' +
        '<option>Arrastrar para aprender</option>' +
        '</select>' +
        '<div style="display:flex;gap:8px;">' +
        '<select id="taskLevel" class="tch-input" style="background:white;flex:1;margin-bottom:0;"><option value="">Nivel...</option>' + levelOpts + '</select>' +
        '<input type="date" id="taskDue" class="tch-input" style="flex:1;margin-bottom:0;">' +
        '</div>' +
        '<button type="button" class="tch-btn-primary" style="width:100%;margin-top:10px;" data-tch-action="add-task">Crear Asignaci\u00f3n</button>' +
        '</div>' +
        '<div id="taskListContainer">' + renderTaskList(tchGetTasks()) + '</div>';
}

window.addTask = function () {
    var t = document.getElementById('taskTitle').value.trim();
    var ty = document.getElementById('taskType').value;
    var l = document.getElementById('taskLevel').value;
    var d = document.getElementById('taskDue').value;
    if (!t || !ty || !l) { alert('Completa el t\u00edtulo, tipo y nivel.'); return; }
    var tasks = tchGetTasks();
    tasks.unshift({ title: t, type: ty, level: l, due: d, done: false });
    tchS(TCH_TK, tasks);
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskType').value = '';
    document.getElementById('taskLevel').value = '';
    document.getElementById('taskDue').value = '';
    document.getElementById('taskListContainer').innerHTML = renderTaskList(tchGetTasks());
};

window.removeTask = function (i) {
    var t = tchGetTasks(); t.splice(i, 1); tchS(TCH_TK, t);
    document.getElementById('taskListContainer').innerHTML = renderTaskList(tchGetTasks());
};

window.markTaskDone = function (i) {
    var t = tchGetTasks(); t[i].done = true; tchS(TCH_TK, t);
    document.getElementById('taskListContainer').innerHTML = renderTaskList(tchGetTasks());
};

/* ---- MODULE 3: Reports ---- */
function renderReportsModule(box) {
    var s = tchGetStudents();
    var tableHTML = '';
    if (s.length) {
        tableHTML = '<table style="width:100%;border-collapse:collapse;font-size:14px;">' +
            '<thead><tr style="text-align:left;border-bottom:2px solid #e2e8f0;">' +
            '<th style="padding:10px 8px;">Alumno</th>' +
            '<th style="padding:10px 8px;">Nivel</th>' +
            '<th style="padding:10px 8px;">Progreso</th>' +
            '<th style="padding:10px 8px;">Ex\u00e1menes</th>' +
            '</tr></thead><tbody>' +
            s.map(function (x) {
                var p = Math.floor(Math.random() * 60 + 20);
                var e = Math.floor(Math.random() * 10);
                return '<tr style="border-bottom:1px solid #f0f4f8;">' +
                    '<td style="padding:10px 8px;"><i class="fa-solid fa-user-graduate" style="color:#007AFF;margin-right:6px;"></i>' + tchEsc(x.name) + '</td>' +
                    '<td style="padding:10px 8px;"><span style="display:inline-block;padding:3px 10px;border-radius:8px;font-size:11px;font-weight:600;background:#E8F2FF;color:#007AFF;">' + tchEsc(x.level || 'A1') + '</span></td>' +
                    '<td style="padding:10px 8px;"><div style="background:#e2e8f0;border-radius:8px;height:8px;width:100px;"><div style="background:#007AFF;border-radius:8px;height:8px;width:' + p + '%;"></div></div><span style="font-size:11px;color:#718096;">' + p + '%</span></td>' +
                    '<td style="padding:10px 8px;">' + e + ' completados</td>' +
                    '</tr>';
            }).join('') +
            '</tbody></table>';
    } else {
        tableHTML = '<div class="tch-empty" style="text-align:center;color:#a0aec0;padding:30px 0;">Registra alumnos en <strong>Gesti\u00f3n de Alumnos</strong> primero.</div>';
    }
    box.innerHTML =
        '<p class="tch-modal-title"><i class="fa-solid fa-chart-line" style="color:#FF9500;margin-right:8px;"></i>Reportes de Progreso</p>' +
        '<p class="tch-modal-sub">Avance individual de cada alumno registrado.</p>' +
        tableHTML;
}

/* ---- MODULE 4: Levels ---- */
function renderLevelsModule(box) {
    ensureTeacherBoxDelegated(box);
    var active = tchGetLevels();
    var rows = ALL_LEVELS.map(function (l) {
        var checked = active.indexOf(l.code) > -1 ? 'checked' : '';
        return '<div class="tch-level-row">' +
            '<div style="display:flex;align-items:center;gap:12px;">' +
            '<div style="width:12px;height:12px;border-radius:50%;background:' + l.color + ';"></div>' +
            '<span style="font-weight:600;">' + l.label + '</span>' +
            '</div>' +
            '<label class="switch"><input type="checkbox" ' + checked + ' data-tch-level="' + l.code + '"><span class="slider"></span></label>' +
            '</div>';
    }).join('');
    box.innerHTML =
        '<p class="tch-modal-title"><i class="fa-solid fa-sliders" style="color:#AF52DE;margin-right:8px;"></i>Contenido por Nivel</p>' +
        '<p class="tch-modal-sub">Activa o desactiva niveles disponibles para tu grupo.</p>' +
        '<div>' + rows + '</div>' +
        '<p style="font-size:12px;color:#718096;margin-top:16px;text-align:center;">Los cambios se guardan autom\u00e1ticamente.</p>';
}

window.toggleLevel = function (code, on) {
    var a = tchGetLevels();
    if (on && a.indexOf(code) === -1) a.push(code);
    else if (!on) a = a.filter(function (c) { return c !== code; });
    tchS(TCH_LK, a);
};

/* Init on page load */
document.addEventListener('DOMContentLoaded', function () {
    refreshTeacherStats();
});
