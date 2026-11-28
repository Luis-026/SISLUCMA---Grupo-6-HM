// ================= 3. VISTA PRODUCTOS =================
function escapeProductFormValue(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

async function renderProductos(container) {
  try {
    const res = await fetch('/api/productos');
    const prods = await res.json();
    const categorias = [...new Set(prods.map(p => p.categoria))].filter(Boolean);
    const activos = prods.filter(product => product.estado === 'Activo').length;
    const inactivos = prods.length - activos;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Productos</h1>
          <div class="page-subtitle">Gestiona el catálogo de productos del centro de salud.</div>
        </div>
        <button class="btn-header-action" id="btn-nuevo-producto">
          <iconify-icon icon="lucide:plus" width="16" height="16"></iconify-icon>
          Nuevo Producto
        </button>
      </div>

      <!-- Stat Cards -->
      <div class="stat-cards-grid">
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Productos en total</span><iconify-icon class="stat-card-icon" icon="lucide:package"></iconify-icon></div>
          <div><div class="stat-card-number">${prods.length}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Activos</span><iconify-icon class="stat-card-icon" icon="lucide:circle-check"></iconify-icon></div>
          <div><div class="stat-card-number">${activos}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Inactivos</span><iconify-icon class="stat-card-icon" icon="lucide:circle-minus"></iconify-icon></div>
          <div><div class="stat-card-number">${inactivos}</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Categorías</span><iconify-icon class="stat-card-icon" icon="lucide:layers"></iconify-icon></div>
          <div><div class="stat-card-number">${categorias.length}</div></div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="prd-search" placeholder="Buscar por nombre, código o descripción....">
        </div>
        <div class="filter-select-group">
          <label>Categoría</label>
          <select id="prd-cat-filter">
            <option value="Todos">Todos</option>
            ${categorias.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
        <div class="filter-select-group">
          <label>Estado</label>
          <select id="prd-status-filter">
            <option value="Todos">Todos</option>
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
          </select>
        </div>
        <div class="filter-actions">
          <button class="btn-filter" id="btn-prd-filter">Aplicar filtros</button>
          <button class="btn-clear" id="btn-prd-clear">Limpiar</button>
        </div>
      </div>

      <!-- Tabla -->
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Código</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Unidad de medida</th>
              <th>Proveedor</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="prd-table-body">
            ${prods.map(p => `
              <tr>
                <td>${p.id}</td>
                <td style="font-weight:600;">${p.codigo}</td>
                <td>${p.nombre}</td>
                <td>${p.categoria}</td>
                <td>${p.unidad}</td>
                <td>${p.proveedor}</td>
                <td><span class="badge ${p.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo'}">${p.estado}</span></td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" title="Ver detalle" onclick="viewProductDetail(${p.id})">
                      <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
                    </button>
                    <button class="action-btn" title="Editar" onclick="openEditProductModal(${p.id})">
                      <iconify-icon icon="lucide:pencil" width="16" height="16"></iconify-icon>
                    </button>
                    <button class="action-btn delete" title="Eliminar" onclick="deleteProduct(${p.id})">
                      <iconify-icon icon="lucide:trash" width="16" height="16"></iconify-icon>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="prd-result-count">Mostrando ${prods.length} registros</div>
        </div>
      </div>
    `;

    paginateTable('prd-table-body', 'prd-result-count');

    document.getElementById('btn-nuevo-producto').addEventListener('click', openNewProductModal);

    document.getElementById('btn-prd-filter').addEventListener('click', async () => {
      const q = document.getElementById('prd-search').value;
      const cat = document.getElementById('prd-cat-filter').value;
      const st = document.getElementById('prd-status-filter').value;
      const query = new URLSearchParams({ q, categoria: cat, estado: st });
      const r = await fetch(`/api/productos?${query}`);
      const filtered = await r.json();
      document.getElementById('prd-table-body').innerHTML = filtered.map(p => `
        <tr>
          <td>${p.id}</td>
          <td style="font-weight:600;">${p.codigo}</td>
          <td>${p.nombre}</td>
          <td>${p.categoria}</td>
          <td>${p.unidad}</td>
          <td>${p.proveedor}</td>
          <td><span class="badge ${p.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo'}">${p.estado}</span></td>
          <td>
            <div class="action-icons">
              <button class="action-btn" title="Ver detalle" onclick="viewProductDetail(${p.id})">
                <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
              </button>
              <button class="action-btn" title="Editar" onclick="openEditProductModal(${p.id})">
                <iconify-icon icon="lucide:pencil" width="16" height="16"></iconify-icon>
              </button>
              <button class="action-btn delete" title="Eliminar" onclick="deleteProduct(${p.id})">
                <iconify-icon icon="lucide:trash" width="16" height="16"></iconify-icon>
              </button>
            </div>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" style="text-align:center;">No se encontraron productos.</td></tr>';
      paginateTable('prd-table-body', 'prd-result-count');
    });

    document.getElementById('btn-prd-clear').addEventListener('click', () => {
      renderProductos(container);
    });

  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Detalle del Producto (Exacto imagen 5)
async function viewProductDetail(id) {
  const res = await fetch('/api/productos');
  const prods = await res.json();
  const p = prods.find(item => item.id === id);
  if (!p) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Detalle del Producto</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="detail-header-block">
      <div class="detail-img-box">
        <iconify-icon icon="lucide:package" width="44" height="44" style="color:#0288d1"></iconify-icon>
      </div>
      <div>
        <h2 style="font-size: 20px; font-weight: 700; color: #1e3a5f;">${p.nombre}</h2>
        <div class="detail-tags">
          <span style="background: #2d556e; color: #fff; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 600;">${p.codigo}</span>
          <span style="background: #2d556e; color: #fff; padding: 3px 10px; border-radius: 4px; font-size: 11px; font-weight: 600;">✔ ${p.estado}</span>
        </div>
        <div style="font-size: 12px; color: #64748b; margin-top: 8px;">
          <strong>Categoría:</strong> ${p.categoria} &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Proveedor:</strong> ${p.proveedor}
        </div>
      </div>
    </div>

    <div class="modal-section-title">Información del Producto</div>
    <div class="detail-key-value-list">
      <div class="detail-label">Nombre del Producto</div><div class="detail-value">${p.nombre}</div>
      <div class="detail-label">Descripción</div><div class="detail-value">${p.descripcion || '-'}</div>
      <div class="detail-label">Unidad de medida</div><div class="detail-value">${p.unidad}</div>
      <div class="detail-label">Presentación</div><div class="detail-value">${p.presentacion || 'Caja x 100 unidades'}</div>
      <div class="detail-label">Estado</div><div><span class="badge badge-activo">${p.estado}</span></div>
    </div>

    <div class="modal-section-title">Información de inventario</div>
    <div class="stock-indicator-boxes">
      <div class="stock-indicator-box">
        <iconify-icon icon="lucide:package" width="32" height="32" style="color:#2d556e"></iconify-icon>
        <div>
          <div class="stock-box-number">${p.stock_minimo}</div>
          <div class="stock-box-label">Stock mínimo</div>
        </div>
      </div>
      <div class="stock-indicator-box">
        <iconify-icon icon="lucide:package" width="32" height="32" style="color:#2d556e"></iconify-icon>
        <div>
          <div class="stock-box-number">${p.stock_maximo}</div>
          <div class="stock-box-label">Stock máximo</div>
        </div>
      </div>
    </div>

    <div class="modal-section-title">Información de proveedor</div>
    <div class="detail-key-value-list">
      <div class="detail-label">Nombre o razón social</div><div class="detail-value">${p.proveedor}</div>
      <div class="detail-label">RUC</div><div class="detail-value">20123456789</div>
      <div class="detail-label">Persona de contacto</div><div class="detail-value">Juan Perez</div>
      <div class="detail-label">Teléfono</div><div class="detail-value">987 654 321</div>
      <div class="detail-label">Correo electrónico</div><div class="detail-value">contacto@farmaplus.com</div>
    </div>

    <div class="modal-actions">
      <button class="btn-secondary" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal(content);
}

// Modal Editar Producto (Exacto imagen 6)
async function openEditProductModal(id) {
  const [productsResponse, categoriesResponse, unitsResponse, providersResponse] = await Promise.all([
    fetch('/api/productos'),
    fetch('/api/config/categorias'),
    fetch('/api/config/unidades'),
    fetch('/api/proveedores')
  ]);
  if (![productsResponse, categoriesResponse, unitsResponse, providersResponse].every(response => response.ok)) {
    throw new Error('No se pudieron cargar los datos para editar el producto');
  }
  const prods = await productsResponse.json();
  const categories = await categoriesResponse.json();
  const units = await unitsResponse.json();
  const providers = await providersResponse.json();
  const p = prods.find(item => item.id === id);
  if (!p) return;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Editar Producto</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="modal-info-alert">
      <iconify-icon icon="lucide:circle-exclamation-point" width="18" height="18"></iconify-icon>
      El Código del Producto no se puede modificar.
    </div>

    <form id="form-edit-prod">
      <div class="modal-section-title">Información del Producto</div>
      
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Código*</label>
          <input type="text" class="form-control" value="${p.codigo}" disabled style="background:#f1f5f9;">
        </div>
        <div class="form-group">
          <label>Nombre del producto*</label>
          <input type="text" id="edit-prod-nombre" class="form-control" value="${p.nombre}" required>
        </div>
      </div>

      <div class="modal-grid-2">
        <div class="form-group">
          <label>Categoría*</label>
          <select id="edit-prod-categoria" class="form-control">
            ${[...new Set([...categories.map(category => category.nombre), p.categoria])].map(category => `<option ${p.categoria === category ? 'selected' : ''}>${category}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Descripción*</label>
          <textarea id="edit-prod-desc" class="form-control" rows="2">${p.descripcion || ''}</textarea>
        </div>
      </div>

      <div class="modal-grid-2">
        <div class="form-group">
          <label>Unidad de medida*</label>
          <select id="edit-prod-unidad" class="form-control">
            ${[...new Set([...units.map(unit => unit.nombre), p.unidad])].map(unit => `<option ${p.unidad === unit ? 'selected' : ''}>${unit}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Proveedor*</label>
          <select id="edit-prod-proveedor" class="form-control">
            ${[...new Set([...providers.map(provider => provider.nombre), p.proveedor])].map(provider => `<option ${p.proveedor === provider ? 'selected' : ''}>${provider}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="modal-section-title">Control de inventario</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Stock mínimo*</label>
          <input type="number" id="edit-prod-stock-min" class="form-control" value="${p.stock_minimo}" required>
        </div>
        <div class="form-group">
          <label>Stock máximo*</label>
          <input type="number" id="edit-prod-stock-max" class="form-control" value="${p.stock_maximo}" required>
        </div>
      </div>

      <div class="modal-section-title">Ubicación en almacén</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Almacén</label>
          <input type="text" id="edit-prod-almacen" class="form-control" value="${escapeProductFormValue(p.almacen)}" placeholder="Ej. Almacén principal">
        </div>
        <div class="form-group">
          <label>Estante / Fila</label>
          <input type="text" id="edit-prod-ubicacion" class="form-control" value="${escapeProductFormValue(p.ubicacion)}" placeholder="Ej. Estante A - Fila 1">
        </div>
      </div>
      <div class="form-group">
        <label>Observaciones</label>
        <textarea id="edit-prod-observaciones" class="form-control" rows="2">${escapeProductFormValue(p.observaciones)}</textarea>
      </div>

      <div class="modal-section-title">Estado</div>
      <div class="form-group" style="max-width: 50%;">
        <label>Estado*</label>
        <select id="edit-prod-estado" class="form-control">
          <option ${p.estado === 'Activo' ? 'selected' : ''}>Activo</option>
          <option ${p.estado === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
        </select>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar Cambios</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-edit-prod').addEventListener('submit', async (e) => {
    e.preventDefault();
    const updated = {
      nombre: document.getElementById('edit-prod-nombre').value,
      categoria: document.getElementById('edit-prod-categoria').value,
      descripcion: document.getElementById('edit-prod-desc').value,
      unidad: document.getElementById('edit-prod-unidad').value,
      proveedor: document.getElementById('edit-prod-proveedor').value,
      stock_minimo: document.getElementById('edit-prod-stock-min').value,
      stock_maximo: document.getElementById('edit-prod-stock-max').value,
      almacen: document.getElementById('edit-prod-almacen').value,
      ubicacion: document.getElementById('edit-prod-ubicacion').value,
      observaciones: document.getElementById('edit-prod-observaciones').value,
      estado: document.getElementById('edit-prod-estado').value
    };

    await fetch(`/api/productos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });

    showSuccessModal('Productos guardados correctamente');
  });
}

// Modal Nuevo Producto (Exacto imagen 7 y 8)
async function openNewProductModal() {
  const [categoriesResponse, unitsResponse, providersResponse] = await Promise.all([
    fetch('/api/config/categorias'),
    fetch('/api/config/unidades'),
    fetch('/api/proveedores')
  ]);
  if (![categoriesResponse, unitsResponse, providersResponse].every(response => response.ok)) {
    throw new Error('No se pudieron cargar categorías, unidades o proveedores');
  }
  const categories = await categoriesResponse.json();
  const units = await unitsResponse.json();
  const providers = await providersResponse.json();
  const content = `
    <div class="modal-header">
      <div class="modal-title">Nuevo Producto</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="modal-info-alert">
      <iconify-icon icon="lucide:circle-exclamation-point" width="18" height="18"></iconify-icon>
      El Código del Producto se genera automáticamente después de guardar.
    </div>

    <form id="form-new-prod">
      <div class="modal-section-title">Información del Producto</div>
      
      <div class="form-group">
        <label>Nombre del producto*</label>
        <input type="text" id="new-prod-nombre" class="form-control" placeholder="Ej. Guantes descartables" required>
      </div>

      <div class="modal-grid-2">
        <div class="form-group">
          <label>Categoría*</label>
          <select id="new-prod-categoria" class="form-control" required>
            <option value="">Seleccionar categoría</option>
            ${categories.filter(category => category.estado !== 'Inactivo').map(category => `<option>${category.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Descripción*</label>
          <input type="text" id="new-prod-desc" class="form-control" placeholder="Descripción del Producto" required>
        </div>
      </div>

      <div class="modal-grid-2">
        <div class="form-group">
          <label>Unidad de medida*</label>
          <select id="new-prod-unidad" class="form-control" required>
            <option value="">Seleccionar unidad</option>
            ${units.filter(unit => unit.estado !== 'Inactivo').map(unit => `<option>${unit.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Proveedor*</label>
          <select id="new-prod-proveedor" class="form-control" required>
            <option value="">Seleccionar proveedor</option>
            ${providers.filter(provider => provider.estado !== 'Inactivo').map(provider => `<option>${provider.nombre}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="modal-section-title">Control de inventario</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Stock mínimo*</label>
          <input type="number" id="new-prod-stock-min" class="form-control" placeholder="Ej. 10" required>
        </div>
        <div class="form-group">
          <label>Stock máximo*</label>
          <input type="number" id="new-prod-stock-max" class="form-control" placeholder="Ej. 100" required>
        </div>
      </div>

      <div class="modal-section-title">Ubicación en almacén</div>
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Almacén</label>
          <input type="text" id="new-prod-almacen" class="form-control" placeholder="Ej. Almacén principal">
        </div>
        <div class="form-group">
          <label>Estante / Fila</label>
          <input type="text" id="new-prod-ubicacion" class="form-control" placeholder="Ej. Estante A - Fila 1">
        </div>
      </div>
      <div class="form-group">
        <label>Observaciones</label>
        <textarea id="new-prod-observaciones" class="form-control" rows="2"></textarea>
      </div>

      <div class="modal-section-title">Estado</div>
      <div class="form-group" style="max-width: 50%;">
        <label>Estado*</label>
        <select id="new-prod-estado" class="form-control">
          <option>Activo</option>
          <option>Inactivo</option>
        </select>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar Producto</button>
      </div>
    </form>
  `;

  openModal(content);

  document.getElementById('form-new-prod').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newP = {
      nombre: document.getElementById('new-prod-nombre').value,
      categoria: document.getElementById('new-prod-categoria').value,
      descripcion: document.getElementById('new-prod-desc').value,
      unidad: document.getElementById('new-prod-unidad').value,
      proveedor: document.getElementById('new-prod-proveedor').value,
      stock_minimo: document.getElementById('new-prod-stock-min').value,
      stock_maximo: document.getElementById('new-prod-stock-max').value,
      almacen: document.getElementById('new-prod-almacen').value,
      ubicacion: document.getElementById('new-prod-ubicacion').value,
      observaciones: document.getElementById('new-prod-observaciones').value,
      stock_actual: 0,
      estado: document.getElementById('new-prod-estado').value
    };

    await fetch('/api/productos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newP)
    });

    showSuccessModal('Productos guardados correctamente');
  });
}

async function deleteProduct(id) {
  if (confirm('¿Está seguro de eliminar este producto?')) {
    await fetch(`/api/productos/${id}`, { method: 'DELETE' });
    showSuccessModal('Producto eliminado correctamente');
  }
}

