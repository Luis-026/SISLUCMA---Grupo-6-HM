// ================= 10. VISTA CONFIGURACIÓN =================
async function renderConfiguracion(container) {
  try {
    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Configuración</h1>
          <div class="page-subtitle">Administra los parámetros y catálogos del sistema de inventario.</div>
        </div>
        <button class="btn-header-action" id="btn-config-action-top">
          <iconify-icon icon="lucide:plus" width="16" height="16"></iconify-icon>
          Nueva Categoría
        </button>
      </div>

      <!-- Subnav pestañas superiores (Exacto imagen 27, 30, 31, 32, 33) -->
      <div class="subnav-tabs">
        <div class="subnav-tab-btn ${currentConfigTab === 'categorias' ? 'active' : ''}" data-ctab="categorias">
          <iconify-icon icon="lucide:package"></iconify-icon>
          Categoría
        </div>
        <div class="subnav-tab-btn ${currentConfigTab === 'unidades' ? 'active' : ''}" data-ctab="unidades">
          <iconify-icon icon="lucide:ruler"></iconify-icon>
          Unidades de medida
        </div>
        <div class="subnav-tab-btn ${currentConfigTab === 'areas' ? 'active' : ''}" data-ctab="areas">
          <iconify-icon icon="lucide:map"></iconify-icon>
          Áreas / Servicios
        </div>
        <div class="subnav-tab-btn ${currentConfigTab === 'ubicaciones' ? 'active' : ''}" data-ctab="ubicaciones">
          <iconify-icon icon="lucide:map-pin"></iconify-icon>
          Ubicaciones internas
        </div>
        <div class="subnav-tab-btn ${currentConfigTab === 'parametros' ? 'active' : ''}" data-ctab="parametros">
          <iconify-icon icon="lucide:sliders-horizontal"></iconify-icon>
          Parámetros de stock
        </div>
        <div class="subnav-tab-btn ${currentConfigTab === 'centro' ? 'active' : ''}" data-ctab="centro">
          <iconify-icon icon="lucide:building"></iconify-icon>
          Datos del centro
        </div>
      </div>

      <div id="config-subview-content"></div>
    `;

    document.querySelectorAll('.subnav-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        currentConfigTab = btn.getAttribute('data-ctab');
        renderConfiguracion(container);
      });
    });

    renderConfigSubContent(document.getElementById('config-subview-content'));

  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

async function renderConfigSubContent(subContainer) {
  const topBtn = document.getElementById('btn-config-action-top');
  if (topBtn && ['unidades', 'areas', 'ubicaciones', 'parametros'].includes(currentConfigTab)) {
    const labels = {
      unidades: 'Nueva unidad de medida',
      areas: 'Nueva área/servicio',
      ubicaciones: 'Nueva ubicación',
      parametros: 'Nuevo parámetro'
    };
    topBtn.textContent = `+ ${labels[currentConfigTab]}`;
    topBtn.onclick = () => openConfigItemModal(currentConfigTab);
    topBtn.style.display = '';
  } else if (topBtn && currentConfigTab === 'centro') {
    topBtn.style.display = 'none';
  } else if (topBtn) {
    topBtn.style.display = '';
  }
  
  if (currentConfigTab === 'categorias') {
    if (topBtn) {
      topBtn.innerHTML = `+ Nueva Categoría`;
      topBtn.onclick = openNuevaCategoriaModal;
    }
    const res = await fetch('/api/config/categorias');
    const items = await res.json();

    subContainer.innerHTML = `
      <div style="border: 1px solid #dce4e9; border-radius: 12px; background:#fff; padding:20px;">
        <h3 style="font-size:16px; font-weight:700; color:#1e3a5f; margin-bottom:4px;">Categorías de productos</h3>
        <div style="font-size:12px; color:#64748b; margin-bottom:16px;">Gestiona las categorías utilizadas para clasificar los productos del inventario</div>

        <div class="filter-card" style="padding:10px 14px; margin-bottom:16px;">
          <div class="filter-input-search"><input type="text" id="config-category-search" placeholder="Buscar por nombre o descripción..."></div>
          <div class="filter-select-group"><label>Estado</label><select id="config-category-status"><option value="">Todos</option><option>Activo</option><option>Inactivo</option></select></div>
          <div class="filter-actions"><button class="btn-filter" id="config-category-apply">Aplicar filtros</button><button class="btn-clear" id="config-category-clear">Limpiar</button></div>
        </div>

        <table class="data-table">
          <thead>
            <tr style="background:#76a1c5; color:#fff;">
              <th style="color:#fff; background:#76a1c5;">ID</th>
              <th style="color:#fff; background:#76a1c5;">Nombre completo</th>
              <th style="color:#fff; background:#76a1c5;">Descripción</th>
              <th style="color:#fff; background:#76a1c5;">Estado</th>
              <th style="color:#fff; background:#76a1c5;">Fecha de registro</th>
              <th style="color:#fff; background:#76a1c5;">Acciones</th>
            </tr>
          </thead>
          <tbody id="config-categories-body">
            ${items.map(c => `
              <tr>
                <td>${c.id}</td>
                <td style="font-weight:600;">${c.nombre}</td>
                <td>${c.descripcion || '-'}</td>
                <td><span style="background:#76a1c5; color:#fff; padding:3px 10px; border-radius:4px; font-size:11px;">${c.estado}</span></td>
                <td>${formatUserDate(c.fecha_registro)}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" title="Editar" onclick="openEditCategoriaModal(${c.id})"><iconify-icon icon="lucide:pencil" width="16" height="16"></iconify-icon></button>
                    <button class="action-btn delete" title="Eliminar" onclick="deleteConfigItem('categorias', ${c.id})"><iconify-icon icon="lucide:trash" width="16" height="16"></iconify-icon></button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper"><div id="config-categories-summary"></div></div>
      </div>
    `;
    const categoriesBody = document.getElementById('config-categories-body');
    const allCategoryRows = Array.from(categoriesBody.querySelectorAll('tr'));
    const renderCategories = () => {
      const query = document.getElementById('config-category-search').value.trim().toLowerCase();
      const status = document.getElementById('config-category-status').value;
      const filteredRows = allCategoryRows.filter(row =>
        (!query || `${row.cells[1].textContent} ${row.cells[2].textContent}`.toLowerCase().includes(query)) &&
        (!status || row.cells[3].textContent.trim() === status)
      );
      categoriesBody.innerHTML = filteredRows.map(row => row.outerHTML).join('');
      paginateTable('config-categories-body', 'config-categories-summary');
    };
    document.getElementById('config-category-apply').addEventListener('click', renderCategories);
    document.getElementById('config-category-clear').addEventListener('click', () => {
      document.getElementById('config-category-search').value = '';
      document.getElementById('config-category-status').value = '';
      renderCategories();
    });
    renderCategories();
  } else if (currentConfigTab === 'unidades') {
    const res = await fetch('/api/config/unidades');
    const items = await res.json();

    subContainer.innerHTML = `
      <div style="border: 1px solid #dce4e9; border-radius: 12px; background:#fff; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h3 style="font-size:16px; font-weight:700; color:#1e3a5f;">Unidades de medida</h3>
            <div style="font-size:12px; color:#64748b;">Gestiona las unidades de medida utilizadas para los productos del inventario</div>
          </div>
          <button class="btn-primary-dark" style="max-width:210px; padding:8px 16px; font-size:13px;" onclick="openConfigItemModal('unidades')">+ Nueva unidad de medida</button>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th><th>Nombre de unidad</th><th>Abreviatura</th><th>Categoría</th><th>Unidad de referencia</th><th>Factor de conversión</th><th>Estado</th><th>Fecha de registro</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody id="config-units-body">
            ${items.map(u => `
              <tr>
                <td>${u.id}</td>
                <td style="font-weight:600;">${u.nombre}</td>
                <td>${u.abreviatura}</td>
                <td>${u.categoria}</td>
                <td>${u.referencia}</td>
                <td>${u.factor}</td>
                <td><span class="badge badge-activo">${u.estado}</span></td>
                <td>${formatUserDate(u.fecha_registro)}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" onclick="openConfigItemModal('unidades', ${u.id})">Editar</button>
                    <button class="action-btn delete" onclick="deleteConfigItem('unidades', ${u.id})">Eliminar</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper"><div id="config-units-summary"></div></div>
      </div>
    `;
    paginateTable('config-units-body', 'config-units-summary');
  } else if (currentConfigTab === 'areas') {
    const res = await fetch('/api/config/areas');
    const items = await res.json();

    subContainer.innerHTML = `
      <div style="border: 1px solid #dce4e9; border-radius: 12px; background:#fff; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h3 style="font-size:16px; font-weight:700; color:#1e3a5f;">Área/Servicios</h3>
            <div style="font-size:12px; color:#64748b;">Gestiona las áreas y servicios que utilizan o solicitan productos del inventario</div>
          </div>
          <button class="btn-primary-dark" style="max-width:180px; padding:8px 16px; font-size:13px;" onclick="openConfigItemModal('areas')">Nueva área/servicio</button>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th><th>Nombre de área o servicio</th><th>Descripción</th><th>Estado</th><th>Fecha de registro</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody id="config-areas-body">
            ${items.map(a => `
              <tr>
                <td>${a.id}</td>
                <td style="font-weight:600;">${a.nombre}</td>
                <td>${a.descripcion}</td>
                <td><span class="badge badge-activo">${a.estado}</span></td>
                <td>${formatUserDate(a.fecha_registro)}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" onclick="openConfigItemModal('areas', ${a.id})">Editar</button>
                    <button class="action-btn delete" onclick="deleteConfigItem('areas', ${a.id})">Eliminar</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper"><div id="config-areas-summary"></div></div>
      </div>
    `;
    paginateTable('config-areas-body', 'config-areas-summary');
  } else if (currentConfigTab === 'ubicaciones') {
    const res = await fetch('/api/config/ubicaciones');
    const items = await res.json();

    subContainer.innerHTML = `
      <div style="border: 1px solid #dce4e9; border-radius: 12px; background:#fff; padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
          <div>
            <h3 style="font-size:16px; font-weight:700; color:#1e3a5f;">Ubicaciones internas</h3>
            <div style="font-size:12px; color:#64748b;">Gestiona las posiciones físicas dentro del único almacén</div>
          </div>
          <button class="btn-primary-dark" style="max-width:180px; padding:8px 16px; font-size:13px;" onclick="openConfigItemModal('ubicaciones')">Nueva ubicación</button>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th><th>Nombre de ubicación</th><th>Descripción</th><th>Estado</th><th>Fecha de registro</th><th>Acciones</th>
            </tr>
          </thead>
          <tbody id="config-locations-body">
            ${items.map(u => `
              <tr>
                <td>${u.id}</td>
                <td style="font-weight:600;">${u.nombre}</td>
                <td>${u.descripcion}</td>
                <td><span class="badge badge-activo">${u.estado}</span></td>
                <td>${formatUserDate(u.fecha_registro)}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" onclick="openConfigItemModal('ubicaciones', ${u.id})">Editar</button>
                    <button class="action-btn delete" onclick="deleteConfigItem('ubicaciones', ${u.id})">Eliminar</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper"><div id="config-locations-summary"></div></div>
      </div>
    `;
    paginateTable('config-locations-body', 'config-locations-summary');
  } else if (currentConfigTab === 'centro') {
    const res = await fetch('/api/config/centro');
    const centro = await res.json();

    subContainer.innerHTML = `
      <div style="border: 1px solid #dce4e9; border-radius: 12px; background:#fff; padding:24px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
          <div>
            <h3 style="font-size:16px; font-weight:700; color:#1e3a5f;">Datos del centro</h3>
            <div style="font-size:12px; color:#64748b;">Administra la información general del centro de salud</div>
          </div>
          <button class="btn-primary-dark" style="max-width:150px; padding:8px 16px; font-size:13px;" onclick="openCenterInfoModal()">Editar datos</button>
        </div>

        <div class="detail-key-value-list" style="grid-template-columns: 180px 1fr; row-gap: 16px;">
          <div class="detail-label">Nombre del centro:</div><div class="detail-value">${centro.nombre}</div>
          <div class="detail-label">Código RENIPRESS:</div><div class="detail-value">${centro.codigo_renipress}</div>
          <div class="detail-label">Dirección:</div><div class="detail-value">${centro.direccion}</div>
          <div class="detail-label">Teléfono:</div><div class="detail-value">${centro.telefono}</div>
          <div class="detail-label">Director / Responsable:</div><div class="detail-value">${centro.director}</div>
          <div class="detail-label">Correo institucional:</div><div class="detail-value">${centro.email}</div>
        </div>
      </div>
    `;
  } else if (currentConfigTab === 'parametros') {
    const response = await fetch('/api/config/parametros');
    const items = await response.json();
    subContainer.innerHTML = `
      <div class="table-card">
        <h3 class="page-title">Parámetros de stock</h3>
        <p class="page-subtitle">Configura los niveles y reglas de control del inventario.</p>
        <table class="data-table">
          <thead><tr><th>Parámetro</th><th>Descripción</th><th>Tipo</th><th>Valor</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody id="config-parameters-body">${items.map(item => `
            <tr><td>${item.nombre}</td><td>${item.descripcion || ''}</td><td>${item.tipo || ''}</td><td>${item.valor}</td><td>${item.estado}</td>
              <td><button class="action-btn" onclick="openConfigItemModal('parametros', ${item.id})">Editar</button>
              <button class="action-btn delete" onclick="deleteConfigItem('parametros', ${item.id})">Eliminar</button></td></tr>
          `).join('')}</tbody>
        </table>
        <div class="pagination-wrapper"><div id="config-parameters-summary"></div></div>
      </div>
    `;
    paginateTable('config-parameters-body', 'config-parameters-summary');
  }
}

async function openConfigItemModal(section, item) {
  if (typeof item === 'number') {
    const response = await fetch(`/api/config/${section}`);
    if (!response.ok) throw new Error('No se pudo cargar el elemento de configuración');
    const items = await response.json();
    item = items.find(value => value.id === item);
    if (!item) throw new Error('Elemento de configuración no encontrado');
  }
  const isEdit = Boolean(item);
  const titleMap = { unidades: 'unidad de medida', areas: 'área/servicio', ubicaciones: 'ubicación', parametros: 'parámetro de stock' };
  const title = titleMap[section];
  if (!title) throw new Error('Sección de configuración no válida');
  const values = item || {};
  const fields = section === 'unidades' ? [
    ['nombre', 'Nombre de unidad', 'text', true], ['abreviatura', 'Abreviatura', 'text', true],
    ['categoria', 'Categoría', 'text', true], ['referencia', 'Unidad de referencia', 'text', false],
    ['factor', 'Factor de conversión', 'number', true]
  ] : section === 'parametros' ? [
    ['nombre', 'Nombre del parámetro', 'text', true], ['descripcion', 'Descripción', 'textarea', false],
    ['tipo', 'Tipo de parámetro', 'text', true], ['valor', 'Valor', 'text', true]
  ] : [
    ['nombre', section === 'areas' ? 'Nombre de área/servicio' : 'Nombre de ubicación', 'text', true],
    ...(section === 'ubicaciones' ? [['ubicacion_padre', 'Ubicación padre', 'text', false]] : []),
    ['descripcion', 'Descripción', 'textarea', false]
  ];
  openModal(`
    <div class="modal-header"><div class="modal-title">${isEdit ? 'Editar' : 'Nueva'} ${title}</div><button class="modal-close" onclick="closeModal()">×</button></div>
    <form id="config-item-form">
      <div class="modal-grid-2">${fields.map(([name, label, type, required]) => `
        <div class="form-group"><label>${label}${required ? ' *' : ''}</label>
          ${type === 'textarea'
            ? `<textarea id="config-${name}" class="form-control" ${required ? 'required' : ''}>${values[name] || ''}</textarea>`
            : `<input id="config-${name}" type="${type}" class="form-control" value="${values[name] === undefined ? '' : values[name]}" ${required ? 'required' : ''} ${type === 'number' ? 'min="0"' : ''}>`}
        </div>
      `).join('')}</div>
      <div class="form-group"><label>Estado</label><select id="config-estado" class="form-control"><option ${values.estado !== 'Inactivo' ? 'selected' : ''}>Activo</option><option ${values.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option></select></div>
      <div id="config-item-error" role="alert" style="display:none;color:#b91c1c;"></div>
      <div class="modal-actions"><button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button><button type="submit" class="btn-submit-navy">${isEdit ? 'Guardar cambios' : 'Guardar'}</button></div>
    </form>
  `);
  document.getElementById('config-item-form').addEventListener('submit', async event => {
    event.preventDefault();
    const payload = {};
    fields.forEach(([name, label, type]) => {
      const value = document.getElementById(`config-${name}`).value.trim();
      payload[name] = type === 'number' ? Number(value) : value;
    });
    payload.estado = document.getElementById('config-estado').value;
    try {
      const response = await fetch(`/api/config/${section}${isEdit ? `/${item.id}` : ''}`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar la configuración');
      showSuccessModal(`${title} guardado correctamente`);
    } catch (err) {
      const error = document.getElementById('config-item-error');
      error.textContent = err.message;
      error.style.display = 'block';
    }
  });
}

async function openCenterInfoModal() {
  const response = await fetch('/api/config/centro');
  if (!response.ok) throw new Error('No se pudieron cargar los datos del centro');
  const center = await response.json();
  const fields = [
    ['nombre', 'Nombre del centro de salud'], ['codigo_renipress', 'Código RENIPRESS'],
    ['direccion', 'Dirección'], ['telefono', 'Teléfono'], ['director', 'Director / Responsable'], ['email', 'Correo institucional']
  ];
  openModal(`
    <div class="modal-header"><div class="modal-title">Editar datos del centro</div><button class="modal-close" onclick="closeModal()">×</button></div>
    <form id="center-info-form">
      <div class="modal-grid-2">${fields.map(([key, label]) => `<div class="form-group"><label>${label} *</label><input id="center-${key}" class="form-control" value="${String(center[key] || '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))}" required></div>`).join('')}</div>
      <div id="center-info-error" role="alert" style="display:none;color:#b91c1c;"></div>
      <div class="modal-actions"><button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button><button type="submit" class="btn-submit-navy">Guardar cambios</button></div>
    </form>
  `);
  document.getElementById('center-info-form').addEventListener('submit', async event => {
    event.preventDefault();
    const payload = Object.fromEntries(fields.map(([key]) => [key, document.getElementById(`center-${key}`).value.trim()]));
    const saveResponse = await fetch('/api/config/centro/1', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const result = await saveResponse.json();
    if (!saveResponse.ok) {
      const error = document.getElementById('center-info-error');
      error.textContent = result.error || 'No se pudieron guardar los datos';
      error.style.display = 'block';
      return;
    }
    showSuccessModal('Datos del centro actualizados');
  });
}

// Modal Nueva Categoría (Exacto imagen 28)
function openNuevaCategoriaModal() {
  const content = `
    <div class="modal-header">
      <div class="modal-title">Nueva Categoría</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <form id="form-new-cat">
      <div class="form-group">
        <label>Nombre de categoría *</label>
        <input type="text" id="cat-name" class="form-control" placeholder="Ingrese el nombre de la categoría" required>
      </div>
      <div class="form-group">
        <label>Descripción</label>
        <textarea id="cat-desc" class="form-control" rows="3" placeholder="Ingresa una descripción (opcional)"></textarea>
      </div>
      <div class="form-group" style="max-width:50%;">
        <label>Estado *</label>
        <select id="cat-status" class="form-control">
          <option>Activo</option>
          <option>Inactivo</option>
        </select>
      </div>

      <div id="new-category-error" role="alert" style="display:none;color:#b91c1c;"></div>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-new-cat').addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = document.getElementById('new-category-error');
    try {
      const response = await fetch('/api/config/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: document.getElementById('cat-name').value,
          descripcion: document.getElementById('cat-desc').value,
          estado: document.getElementById('cat-status').value
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo guardar la categoría');
      showSuccessModal('Categoría agregada correctamente');
    } catch (err) {
      error.textContent = err.message;
      error.style.display = 'block';
    }
  });
}

// Modal Editar Categoría (Exacto imagen 29)
async function openEditCategoriaModal(id) {
  const res = await fetch('/api/config/categorias');
  const items = await res.json();
  const c = items.find(item => item.id === id);
  if (!c) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Editar Categoría</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <form id="form-edit-cat">
      <div class="form-group">
        <label>Nombre de categoría *</label>
        <input type="text" id="edit-cat-name" class="form-control" value="${c.nombre}" required>
      </div>
      <div class="form-group">
        <label>Descripción</label>
        <textarea id="edit-cat-desc" class="form-control" rows="3">${c.descripcion || ''}</textarea>
      </div>
      <div class="form-group" style="max-width:50%;">
        <label>Estado *</label>
        <select id="edit-cat-status" class="form-control">
          <option ${c.estado === 'Activo' ? 'selected' : ''}>Activo</option>
          <option ${c.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
        </select>
      </div>

      <div id="edit-category-error" role="alert" style="display:none;color:#b91c1c;"></div>
      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cerrar</button>
        <button type="submit" class="btn-submit-navy">Guardar Cambios</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-edit-cat').addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = document.getElementById('edit-category-error');
    try {
      const response = await fetch(`/api/config/categorias/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: document.getElementById('edit-cat-name').value,
          descripcion: document.getElementById('edit-cat-desc').value,
          estado: document.getElementById('edit-cat-status').value
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar la categoría');
      showSuccessModal('Categoría actualizada correctamente');
    } catch (err) {
      error.textContent = err.message;
      error.style.display = 'block';
    }
  });
}

async function deleteConfigItem(section, id) {
  if (confirm('¿Eliminar este elemento?')) {
    const response = await fetch(`/api/config/${section}/${id}`, { method: 'DELETE' });
    const result = await response.json();
    if (!response.ok) return alert(result.error || 'No se pudo eliminar el elemento');
    renderConfiguracion(document.getElementById('content-container'));
  }
}

