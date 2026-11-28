// ================= 4. VISTA PROVEEDORES =================
async function renderProveedores(container) {
  try {
    const res = await fetch('/api/proveedores');
    const provs = await res.json();
    const activos = provs.filter(p => p.estado === 'Activo').length;
    const inactivos = provs.length - activos;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Proveedores</h1>
          <div class="page-subtitle">Gestiona el catálogo de Proveedores del centro de salud.</div>
        </div>
        <button class="btn-header-action" id="btn-nuevo-proveedor">
          <iconify-icon icon="lucide:plus" width="16" height="16"></iconify-icon>
          Nuevo Proveedor
        </button>
      </div>

      <!-- Stat Cards -->
      <div class="stat-cards-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Proveedores en total</span><iconify-icon class="stat-card-icon" icon="lucide:building"></iconify-icon></div>
          <div><div class="stat-card-number">${provs.length}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Activos</span><iconify-icon class="stat-card-icon" icon="lucide:circle-check"></iconify-icon></div>
          <div><div class="stat-card-number">${activos}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Inactivos</span><iconify-icon class="stat-card-icon" icon="lucide:circle-minus"></iconify-icon></div>
          <div><div class="stat-card-number">${inactivos}</div></div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="prov-search" placeholder="Buscar por nombre, RUC o contacto....">
        </div>
        <div class="filter-select-group">
          <label>Estado</label>
          <select id="prov-status-filter">
            <option value="">Todos</option><option>Activo</option><option>Inactivo</option>
          </select>
        </div>
        <div class="filter-actions">
          <button class="btn-filter" id="btn-prov-filter">Aplicar filtros</button>
          <button class="btn-clear" id="btn-prov-clear">Limpiar</button>
        </div>
      </div>

      <!-- Tabla -->
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Proveedor</th>
              <th>RUC</th>
              <th>Personas de contacto</th>
              <th>Teléfono</th>
              <th>Correo electrónico</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="prov-table-body">
            ${provs.map(p => `
              <tr>
                <td>${p.id}</td>
                <td style="font-weight:600;">${p.nombre}</td>
                <td>${p.ruc}</td>
                <td>${p.contacto}</td>
                <td>${p.telefono}</td>
                <td>${p.email}</td>
                <td><span class="badge ${p.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo'}">${p.estado}</span></td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" title="Ver detalle" onclick="viewProveedorDetail(${p.id})">
                      <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
                    </button>
                    <button class="action-btn" title="Editar" onclick="openEditProveedorModal(${p.id})">
                      <iconify-icon icon="lucide:pencil" width="16" height="16"></iconify-icon>
                    </button>
                    <button class="action-btn delete" title="Eliminar" onclick="deleteProveedor(${p.id})">
                      <iconify-icon icon="lucide:trash" width="16" height="16"></iconify-icon>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="prov-result-count">Mostrando ${provs.length} registros</div>
        </div>
      </div>
    `;

    paginateTable('prov-table-body', 'prov-result-count');

    document.getElementById('btn-nuevo-proveedor').addEventListener('click', openNewProveedorModal);

    document.getElementById('btn-prov-filter').addEventListener('click', async () => {
      const q = document.getElementById('prov-search').value;
      const estado = document.getElementById('prov-status-filter').value;
      const query = new URLSearchParams({ q, estado });
      const resF = await fetch(`/api/proveedores?${query}`);
      const filtered = await resF.json();
      document.getElementById('prov-table-body').innerHTML = filtered.map(p => `
        <tr>
          <td>${p.id}</td>
          <td style="font-weight:600;">${p.nombre}</td>
          <td>${p.ruc}</td>
          <td>${p.contacto}</td>
          <td>${p.telefono}</td>
          <td>${p.email}</td>
          <td><span class="badge ${p.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo'}">${p.estado}</span></td>
          <td>
            <div class="action-icons">
              <button class="action-btn" title="Ver detalle" onclick="viewProveedorDetail(${p.id})">
                <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
              </button>
              <button class="action-btn" title="Editar" onclick="openEditProveedorModal(${p.id})">
                <iconify-icon icon="lucide:pencil" width="16" height="16"></iconify-icon>
              </button>
              <button class="action-btn delete" title="Eliminar" onclick="deleteProveedor(${p.id})">
                <iconify-icon icon="lucide:trash" width="16" height="16"></iconify-icon>
              </button>
            </div>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" style="text-align:center;">No se encontraron proveedores.</td></tr>';
      paginateTable('prov-table-body', 'prov-result-count');
    });

    document.getElementById('btn-prov-clear').addEventListener('click', () => {
      renderProveedores(container);
    });

  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Detalle Proveedor (Exacto imagen 10)
async function viewProveedorDetail(id) {
  const res = await fetch('/api/proveedores');
  const provs = await res.json();
  const p = provs.find(item => item.id === id);
  if (!p) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Detalle del Proveedor</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="detail-header-block">
      <div class="detail-img-box">
        <iconify-icon icon="lucide:building" width="40" height="40" style="color:#0288d1"></iconify-icon>
      </div>
      <div>
        <h2 style="font-size: 20px; font-weight: 700; color: #1e3a5f;">${p.nombre}</h2>
        <div class="detail-tags">
          <span style="background: #2d556e; color: #fff; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 600;">✔ ${p.estado}</span>
        </div>
        <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
          <strong>RUC:</strong> ${p.ruc}
        </div>
      </div>
    </div>

    <div class="modal-section-title">Información del Proveedor</div>
    <div class="detail-key-value-list">
      <div class="detail-label">Nombre o razon social</div><div class="detail-value">${p.nombre}</div>
      <div class="detail-label">RUC</div><div class="detail-value">${p.ruc}</div>
      <div class="detail-label">Estado</div><div><span class="badge badge-activo">${p.estado}</span></div>
    </div>

    <div class="modal-section-title">Información de contacto</div>
    <div class="detail-key-value-list">
      <div class="detail-label">Persona de contacto</div><div class="detail-value">${p.contacto}</div>
      <div class="detail-label">Cargo</div><div class="detail-value">${p.cargo || 'Gerente de Ventas'}</div>
      <div class="detail-label">Teléfono</div><div class="detail-value">${p.telefono}</div>
      <div class="detail-label">Correo electrónico</div><div class="detail-value">${p.email}</div>
    </div>

    <div class="modal-section-title">Dirección</div>
    <div class="detail-key-value-list">
      <div class="detail-label">Dirección</div><div class="detail-value">${p.direccion || 'Av. Los Olivos 123, Lima'}</div>
      <div class="detail-label">Referencia</div><div class="detail-value">${p.referencia || 'A 2 cuadras del centro comercial'}</div>
      <div class="detail-label">Distrito</div><div class="detail-value">${p.distrito || 'Los Olivos'}</div>
      <div class="detail-label">Provincia</div><div class="detail-value">${p.provincia || 'Lima'}</div>
      <div class="detail-label">Departamento</div><div class="detail-value">${p.departamento || 'Lima'}</div>
    </div>

    <div class="modal-actions">
      <button class="btn-secondary" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal(content);
}

// Modal Editar Proveedor (Exacto imagen 11)
async function openEditProveedorModal(id) {
  const res = await fetch('/api/proveedores');
  const provs = await res.json();
  const p = provs.find(item => item.id === id);
  if (!p) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Editar Proveedor</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <form id="form-edit-prov">
      <div class="modal-section-title">Información general</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Nombre o razón social*</label>
          <input type="text" id="edit-prov-nombre" class="form-control" value="${p.nombre}" required>
        </div>
        <div class="form-group">
          <label>RUC*</label>
          <input type="text" id="edit-prov-ruc" class="form-control" value="${p.ruc}" required>
        </div>
      </div>
      <div class="form-group" style="max-width:50%;">
        <label>Estado*</label>
        <select id="edit-prov-estado" class="form-control">
          <option ${p.estado === 'Activo' ? 'selected' : ''}>Activo</option>
          <option ${p.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
        </select>
      </div>

      <div class="modal-section-title">Información de contacto</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Persona de contacto*</label>
          <input type="text" id="edit-prov-contacto" class="form-control" value="${p.contacto}" required>
        </div>
        <div class="form-group">
          <label>Cargo*</label>
          <input type="text" id="edit-prov-cargo" class="form-control" value="${p.cargo || 'Gerente de ventas'}" required>
        </div>
      </div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Teléfono*</label>
          <input type="text" id="edit-prov-tel" class="form-control" value="${p.telefono}" required>
        </div>
        <div class="form-group">
          <label>Correo electrónico*</label>
          <input type="email" id="edit-prov-email" class="form-control" value="${p.email}" required>
        </div>
      </div>

      <div class="modal-section-title">Dirección</div>
      <div class="form-group">
        <label>Dirección*</label>
        <input type="text" id="edit-prov-dir" class="form-control" value="${p.direccion || 'Av. Los Olivos 123, Lima'}" required>
      </div>
      <div class="form-group">
        <label>Referencia</label>
        <input type="text" id="edit-prov-ref" class="form-control" value="${p.referencia || 'A 2 cuadras del Hospital, frente a la farmacia San Pedro'}">
      </div>
      <div class="modal-grid-3">
        <div class="form-group">
          <label>Distrito*</label>
          <select id="edit-prov-dist" class="form-control"><option>Los Olivos</option><option>San Isidro</option><option>Breña</option><option>Lince</option></select>
        </div>
        <div class="form-group">
          <label>Provincia*</label>
          <select id="edit-prov-prov" class="form-control"><option>Lima</option><option>Cutervo</option></select>
        </div>
        <div class="form-group">
          <label>Departamento*</label>
          <select id="edit-prov-dep" class="form-control"><option>Lima</option><option>Cajamarca</option></select>
        </div>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar Cambios</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-edit-prov').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = {
      nombre: document.getElementById('edit-prov-nombre').value,
      ruc: document.getElementById('edit-prov-ruc').value,
      estado: document.getElementById('edit-prov-estado').value,
      contacto: document.getElementById('edit-prov-contacto').value,
      cargo: document.getElementById('edit-prov-cargo').value,
      telefono: document.getElementById('edit-prov-tel').value,
      email: document.getElementById('edit-prov-email').value,
      direccion: document.getElementById('edit-prov-dir').value,
      referencia: document.getElementById('edit-prov-ref').value,
      distrito: document.getElementById('edit-prov-dist').value,
      provincia: document.getElementById('edit-prov-prov').value,
      departamento: document.getElementById('edit-prov-dep').value
    };

    await fetch(`/api/proveedores/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });

    showSuccessModal('Proveedor guardado correctamente');
  });
}

// Modal Nuevo Proveedor (Exacto imagen 12 y 13)
function openNewProveedorModal() {
  const content = `
    <div class="modal-header">
      <div class="modal-title">Nuevo Proveedor</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <form id="form-new-prov">
      <div class="modal-section-title">Información general</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Nombre o razón social*</label>
          <input type="text" id="new-prov-nombre" class="form-control" placeholder="Ej. FarmaPlus SAC" required>
        </div>
        <div class="form-group">
          <label>RUC*</label>
          <input type="text" id="new-prov-ruc" class="form-control" placeholder="Ej. 345432674564" required>
        </div>
      </div>
      <div class="form-group" style="max-width:50%;">
        <label>Estado*</label>
        <select id="new-prov-estado" class="form-control">
          <option>Activo</option>
          <option>Inactivo</option>
        </select>
      </div>

      <div class="modal-section-title">Información de contacto</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Persona de contacto*</label>
          <input type="text" id="new-prov-contacto" class="form-control" placeholder="Ej. Juan Perez" required>
        </div>
        <div class="form-group">
          <label>Cargo*</label>
          <input type="text" id="new-prov-cargo" class="form-control" placeholder="Ej. Gerente de ventas" required>
        </div>
      </div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Teléfono*</label>
          <input type="text" id="new-prov-tel" class="form-control" placeholder="Ej. 934 943 943" required>
        </div>
        <div class="form-group">
          <label>Correo electrónico*</label>
          <input type="email" id="new-prov-email" class="form-control" placeholder="Ej. contacto@farmaplus.com" required>
        </div>
      </div>

      <div class="modal-section-title">Dirección</div>
      <div class="form-group">
        <label>Dirección*</label>
        <input type="text" id="new-prov-dir" class="form-control" placeholder="Ej. Av. Los Olivos 123, Lima" required>
      </div>
      <div class="form-group">
        <label>Referencia</label>
        <input type="text" id="new-prov-ref" class="form-control" placeholder="Ej. A 2 cuadras del Hospital, frente a la farmacia San Pedro">
      </div>
      <div class="modal-grid-3">
        <div class="form-group">
          <label>Distrito*</label>
          <select id="new-prov-dist" class="form-control"><option value="">Seleccionar distrito</option><option>Los Olivos</option><option>San Isidro</option></select>
        </div>
        <div class="form-group">
          <label>Provincia*</label>
          <select id="new-prov-prov" class="form-control"><option value="">Seleccionar Provincia</option><option>Lima</option><option>Cutervo</option></select>
        </div>
        <div class="form-group">
          <label>Departamento*</label>
          <select id="new-prov-dep" class="form-control"><option value="">Seleccionar departamento</option><option>Lima</option><option>Cajamarca</option></select>
        </div>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar Proveedor</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-new-prov').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newProv = {
      nombre: document.getElementById('new-prov-nombre').value,
      ruc: document.getElementById('new-prov-ruc').value,
      estado: document.getElementById('new-prov-estado').value,
      contacto: document.getElementById('new-prov-contacto').value,
      cargo: document.getElementById('new-prov-cargo').value,
      telefono: document.getElementById('new-prov-tel').value,
      email: document.getElementById('new-prov-email').value,
      direccion: document.getElementById('new-prov-dir').value,
      referencia: document.getElementById('new-prov-ref').value,
      distrito: document.getElementById('new-prov-dist').value || 'Lima',
      provincia: document.getElementById('new-prov-prov').value || 'Lima',
      departamento: document.getElementById('new-prov-dep').value || 'Lima'
    };

    await fetch('/api/proveedores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProv)
    });

    showSuccessModal('Proveedor guardado correctamente');
  });
}

async function deleteProveedor(id) {
  if (confirm('¿Está seguro de eliminar este proveedor?')) {
    await fetch(`/api/proveedores/${id}`, { method: 'DELETE' });
    showSuccessModal('Proveedor eliminado correctamente');
  }
}

