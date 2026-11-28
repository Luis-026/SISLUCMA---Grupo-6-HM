function renderUserRows(users) {
  return users.map(user => `
    <tr>
      <td>${user.id}</td>
      <td style="font-weight:600;">${user.nombres} ${user.apellidos}</td>
      <td>${user.correo}</td>
      <td>${user.dni}</td>
      <td>${user.rol}</td>
      <td>${user.area}</td>
      <td><span class="badge ${user.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo'}">${user.estado}</span></td>
      <td>${formatUserDate(user.fecha_registro)}</td>
      <td><div class="action-icons">
        <button class="action-btn" title="Editar usuario" onclick="openEditUsuarioModal(${user.id})">Editar</button>
        <button class="action-btn" title="Restablecer contraseña" onclick="resetUsuarioPassword(${user.id})">Clave</button>
        <button class="action-btn delete" title="Eliminar usuario" onclick="deleteUsuario(${user.id})">Eliminar</button>
      </div></td>
    </tr>
  `).join('');
}

async function openNewUsuarioModal() {
  const areasResponse = await fetch('/api/config/areas');
  if (!areasResponse.ok) throw new Error('No se pudieron cargar las áreas');
  const areas = await areasResponse.json();
  openModal(`
    <div class="modal-header"><div class="modal-title">Nuevo usuario</div><button class="modal-close" onclick="closeModal()">×</button></div>
    <form id="form-new-user">
      <div class="modal-section-title">Información personal</div>
      <div class="modal-grid-2">
        <div class="form-group"><label>Nombres *</label><input id="new-user-names" class="form-control" required></div>
        <div class="form-group"><label>Apellidos *</label><input id="new-user-surnames" class="form-control" required></div>
        <div class="form-group"><label>DNI *</label><input id="new-user-dni" class="form-control" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" required></div>
        <div class="form-group"><label>Correo electrónico *</label><input id="new-user-email" type="email" class="form-control" required></div>
      </div>
      <div class="modal-section-title">Asignación y permisos</div>
      <div class="modal-grid-2">
        <div class="form-group"><label>Rol *</label><select id="new-user-role" class="form-control"><option>Usuario</option><option>Almacenero</option><option>Administrador</option></select></div>
        <div class="form-group"><label>Área/Servicio *</label><select id="new-user-area" class="form-control">${areas.map(area => `<option value="${area.nombre}">${area.nombre}</option>`).join('')}</select></div>
      </div>
      <div class="form-group"><label>Estado</label><select id="new-user-status" class="form-control"><option>Activo</option><option>Inactivo</option></select></div>
      <p class="page-subtitle">Se generará una contraseña temporal que el usuario deberá cambiar al ingresar.</p>
      <div id="new-user-error" role="alert" style="display:none;color:#b91c1c;"></div>
      <div class="modal-actions"><button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button><button type="submit" class="btn-submit-navy">Crear usuario</button></div>
    </form>
  `);
  document.getElementById('form-new-user').addEventListener('submit', async event => {
    event.preventDefault();
    const error = document.getElementById('new-user-error');
    try {
      const response = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombres: document.getElementById('new-user-names').value,
          apellidos: document.getElementById('new-user-surnames').value,
          dni: document.getElementById('new-user-dni').value,
          correo: document.getElementById('new-user-email').value,
          rol: document.getElementById('new-user-role').value,
          area: document.getElementById('new-user-area').value,
          estado: document.getElementById('new-user-status').value
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo crear el usuario');
      closeModal();
      window.alert(`Usuario creado. Contraseña temporal (se muestra una sola vez): ${result.temporaryPassword}`);
      showSuccessModal('Usuario creado correctamente');
    } catch (err) {
      error.textContent = err.message;
      error.style.display = 'block';
    }
  });
}

async function resetUsuarioPassword(id) {
  if (!confirm('¿Generar una contraseña temporal nueva para este usuario?')) return;
  const response = await fetch(`/api/usuarios/${id}/reset-password`, { method: 'POST' });
  const result = await response.json();
  if (!response.ok) return alert(result.error || 'No se pudo restablecer la contraseña');
  alert(`Contraseña temporal (se muestra una sola vez): ${result.temporaryPassword}`);
}

// ================= 9. VISTA USUARIOS =================
async function renderUsuarios(container) {
  try {
    const res = await fetch('/api/usuarios');
    const users = await res.json();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Gestión de Usuarios</h1>
          <div class="page-subtitle">Administra los usuarios del sistema, sus roles y accesos.</div>
        </div>
        <button class="btn-header-action" id="btn-new-user">+ Nuevo usuario</button>
      </div>

      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="users-search" placeholder="Buscar por nombre, correo o DNI...">
        </div>
        <div class="filter-select-group"><label>Rol</label><select id="users-role"><option value="">Todos</option><option>Administrador</option><option>Almacenero</option><option>Usuario</option></select></div>
        <div class="filter-select-group"><label>Estado</label><select id="users-status"><option value="">Todos</option><option>Activo</option><option>Inactivo</option></select></div>
        <div class="filter-actions">
          <button class="btn-filter" id="users-apply">Aplicar filtros</button>
          <button class="btn-clear" id="users-clear">Limpiar</button>
        </div>
      </div>

      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Nombre Completo</th>
              <th>Correo electrónico</th>
              <th>DNI</th>
              <th>Rol</th>
              <th>Área/Servicio</th>
              <th>Estado</th>
              <th>Fecha de registro</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="users-table-body">
            ${renderUserRows(users)}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="users-result-count">Mostrando ${users.length} registros</div>
        </div>
      </div>
    `;

    paginateTable('users-table-body', 'users-result-count');

    document.getElementById('btn-new-user').addEventListener('click', openNewUsuarioModal);
    const applyUserFilters = () => {
      const query = document.getElementById('users-search').value.trim().toLowerCase();
      const role = document.getElementById('users-role').value;
      const status = document.getElementById('users-status').value;
      const filtered = users.filter(user =>
        (!query || `${user.nombres} ${user.apellidos} ${user.correo} ${user.dni}`.toLowerCase().includes(query)) &&
        (!role || user.rol === role) &&
        (!status || user.estado === status)
      );
      document.getElementById('users-table-body').innerHTML = renderUserRows(filtered);
      paginateTable('users-table-body', 'users-result-count');
    };
    document.getElementById('users-apply').addEventListener('click', applyUserFilters);
    document.getElementById('users-clear').addEventListener('click', () => {
      document.getElementById('users-search').value = '';
      document.getElementById('users-role').value = '';
      document.getElementById('users-status').value = '';
      applyUserFilters();
    });
  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Editar Usuario (Exacto imagen 26)
async function openEditUsuarioModal(id) {
  const res = await fetch('/api/usuarios');
  const users = await res.json();
  const u = users.find(item => item.id === id);
  if (!u) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Editar Usuario</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <form id="form-edit-user">
      <div class="modal-section-title">Información del movimiento</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Nombres *</label>
          <input type="text" id="user-nombres" class="form-control" value="${u.nombres}" required>
        </div>
        <div class="form-group">
          <label>Apellidos *</label>
          <input type="text" id="user-apellidos" class="form-control" value="${u.apellidos}" required>
        </div>
      </div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Correo electrónico *</label>
          <input type="email" id="user-correo" class="form-control" value="${u.correo}" required>
        </div>
        <div class="form-group">
          <label>DNI *</label>
          <input type="text" id="user-dni" class="form-control" value="${u.dni}" style="background:#b3e5fc;" required>
        </div>
      </div>

      <div class="modal-section-title">Asignación</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Rol *</label>
          <select id="user-rol" class="form-control">
            <option ${u.rol === 'Administrador' ? 'selected' : ''}>Administrador</option>
            <option ${u.rol === 'Almacenero' ? 'selected' : ''}>Almacenero</option>
            <option ${u.rol === 'Usuario' ? 'selected' : ''}>Usuario</option>
          </select>
        </div>
        <div class="form-group">
          <label>Área/Servicio *</label>
          <select id="user-area" class="form-control">
            <option ${u.area === 'Administración' ? 'selected' : ''}>Administración</option>
            <option ${u.area === 'Almacén' ? 'selected' : ''}>Almacén</option>
            <option ${u.area === 'Enfermería' ? 'selected' : ''}>Enfermería</option>
            <option ${u.area === 'Limpieza' ? 'selected' : ''}>Limpieza</option>
            <option ${u.area === 'Farmacia' ? 'selected' : ''}>Farmacia</option>
          </select>
        </div>
      </div>
      <div class="form-group" style="max-width:50%;">
        <label>Estado *</label>
        <select id="user-estado" class="form-control">
          <option ${u.estado === 'Activo' ? 'selected' : ''}>Activo</option>
          <option ${u.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
        </select>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cerrar</button>
        <button type="submit" class="btn-submit-navy">Guardar Cambios</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-edit-user').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = {
      nombres: document.getElementById('user-nombres').value,
      apellidos: document.getElementById('user-apellidos').value,
      correo: document.getElementById('user-correo').value,
      dni: document.getElementById('user-dni').value,
      rol: document.getElementById('user-rol').value,
      area: document.getElementById('user-area').value,
      estado: document.getElementById('user-estado').value
    };

    await fetch(`/api/usuarios/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });

    showSuccessModal('Usuario actualizado correctamente');
  });
}

async function deleteUsuario(id) {
  if (confirm('¿Está seguro de eliminar este usuario?')) {
    await fetch(`/api/usuarios/${id}`, { method: 'DELETE' });
    showSuccessModal('Usuario eliminado correctamente');
  }
}

