// ================= 2. VISTA INVENTARIO =================
function escapeInventoryHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function inventoryDisplayValue(value, fallback = '—') {
  const text = String(value == null ? '' : value).trim();
  return escapeInventoryHtml(text || fallback);
}

function renderInventoryProductRows(products) {
  if (!products.length) return '<tr><td colspan="10" style="text-align:center;">No se encontraron productos.</td></tr>';

  return products.map(product => {
    const id = Number(product.id);
    const stateClass = product.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo';
    return `
      <tr>
        <td>${inventoryDisplayValue(product.id)}</td>
        <td style="font-weight:600;">${inventoryDisplayValue(product.codigo)}</td>
        <td>${inventoryDisplayValue(product.nombre)}</td>
        <td>${inventoryDisplayValue(product.categoria)}</td>
        <td>${inventoryDisplayValue(product.area_servicio, 'Almacén')}</td>
        <td>${inventoryDisplayValue(product.ubicacion, 'Almacén 1')}</td>
        <td style="font-weight:700;">${inventoryDisplayValue(product.stock_actual)}</td>
        <td>${inventoryDisplayValue(product.stock_minimo)}</td>
        <td><span class="badge ${stateClass}">${inventoryDisplayValue(product.estado)}</span></td>
        <td>
          <div class="action-icons">
            <button class="action-btn" type="button" title="Ver detalle" aria-label="Ver detalle de ${inventoryDisplayValue(product.nombre)}" onclick="viewInventoryProductDetail(${id})">
              <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
            </button>
            <button class="action-btn" type="button" title="Movimientos del producto" aria-label="Ver movimientos de ${inventoryDisplayValue(product.nombre)}" onclick="openInventoryProductMovements(${id})">
              <iconify-icon icon="lucide:chart-no-axes-column-increasing" width="16" height="16"></iconify-icon>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function renderInventario(container) {
  try {
    const res = await fetch('/api/productos');
    const prods = await res.json();
    const activos = prods.filter(p => p.estado === 'Activo').length;
    const inactivos = prods.length - activos;
    const categorias = [...new Set(prods.map(p => p.categoria))].filter(Boolean);
    const areas = [...new Set(prods.map(p => p.area_servicio))].filter(Boolean);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Inventario</h1>
          <div class="page-subtitle">Consulta el stock actual de los productos del centro de salud.</div>
        </div>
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
          <input type="text" id="inv-search" placeholder="Buscar por nombre, código o descripción....">
        </div>
        <div class="filter-select-group">
          <label>Categoría</label>
          <select id="inv-cat-filter">
            <option value="Todos">Todos</option>
            ${categorias.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>
        <div class="filter-select-group">
          <label>Estado</label>
          <select id="inv-status-filter">
            <option value="Todos">Todos</option>
            <option value="Activo">Activo</option>
            <option value="Inactivo">Inactivo</option>
          </select>
        </div>
        <div class="filter-select-group">
          <label>Área/Servicio</label>
          <select id="inv-area-filter">
            <option value="Todos">Todos</option>
            ${areas.map(area => `<option value="${area}">${area}</option>`).join('')}
          </select>
        </div>
        <div class="filter-actions">
          <button class="btn-filter" id="btn-inv-filter">Aplicar filtros</button>
          <button class="btn-clear" id="btn-inv-clear">Limpiar</button>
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
              <th>Área/Servicio</th>
              <th>Ubicación</th>
              <th>Stock actual</th>
              <th>Stock mínimo</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="inv-table-body">
            ${renderInventoryProductRows(prods)}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="inv-result-count">Mostrando ${prods.length} registros</div>
        </div>
      </div>
    `;

    paginateTable('inv-table-body', 'inv-result-count');

    // Filter listeners
    document.getElementById('btn-inv-filter').addEventListener('click', async () => {
      const q = document.getElementById('inv-search').value;
      const cat = document.getElementById('inv-cat-filter').value;
      const st = document.getElementById('inv-status-filter').value;
      const area = document.getElementById('inv-area-filter').value;
      const query = new URLSearchParams({ q, categoria: cat, estado: st, area_servicio: area });
      const r = await fetch(`/api/productos?${query}`);
      const filtered = await r.json();
      document.getElementById('inv-table-body').innerHTML = renderInventoryProductRows(filtered);
      paginateTable('inv-table-body', 'inv-result-count');
    });

    document.getElementById('btn-inv-clear').addEventListener('click', () => {
      renderInventario(container);
    });

  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

async function fetchInventoryData(url, message) {
  const response = await fetch(url);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || message);
  return result;
}

function showInventoryModalError(title, error, size = '') {
  const message = error && error.message ? error.message : String(error || 'Error desconocido');
  openModal(`
    <div class="modal-header">
      <div class="modal-title">${escapeInventoryHtml(title)}</div>
      <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
    </div>
    <div class="inventory-modal-error" role="alert">${escapeInventoryHtml(message)}</div>
    <div class="modal-actions">
      <button class="btn-secondary" type="button" onclick="closeModal()">Cerrar</button>
    </div>
  `, size);
}

async function viewInventoryProductDetail(productId) {
  openModal(`
    <div class="modal-header">
      <div class="modal-title">Detalle del producto</div>
      <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
    </div>
    <div class="inventory-modal-loading" role="status">Cargando detalle del producto…</div>
  `, 'inventory-detail');

  try {
    const [products, providers] = await Promise.all([
      fetchInventoryData('/api/productos', 'No se pudieron cargar los productos.'),
      fetchInventoryData('/api/proveedores', 'No se pudieron cargar los proveedores.')
    ]);
    const product = products.find(item => Number(item.id) === Number(productId));
    if (!product) throw new Error('No se encontró el producto solicitado.');

    const provider = providers.find(item =>
      String(item.nombre || '').trim().toLowerCase() === String(product.proveedor || '').trim().toLowerCase()
    );
    const stateClass = product.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo';
    const providerAction = provider && Number.isInteger(Number(provider.id))
      ? `<button class="inventory-provider-button" type="button" onclick="viewProveedorDetail(${Number(provider.id)})"><iconify-icon icon="lucide:truck" width="15" height="15"></iconify-icon>Ver proveedor</button>`
      : '';
    const content = `
      <div class="modal-header">
        <div class="modal-title">Detalle del producto</div>
        <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
      </div>

      <div class="detail-header-block inventory-product-summary">
        <div class="detail-img-box inventory-product-image">
          <iconify-icon icon="lucide:image" width="38" height="38"></iconify-icon>
        </div>
        <div class="inventory-product-heading">
          <h2>${inventoryDisplayValue(product.nombre)}</h2>
          <div class="detail-tags">
            <span class="inventory-product-code">${inventoryDisplayValue(product.codigo)}</span>
            <span class="badge ${stateClass}"><iconify-icon icon="lucide:circle-check" width="13" height="13"></iconify-icon>${inventoryDisplayValue(product.estado)}</span>
          </div>
          <div class="inventory-product-meta">
            <div><strong>Categoría</strong><span>${inventoryDisplayValue(product.categoria)}</span></div>
            <div><strong>Área/Servicio</strong><span>${inventoryDisplayValue(product.area_servicio)}</span></div>
          </div>
        </div>
      </div>

      <div class="modal-section-title inventory-detail-section-title">Información general</div>
      <div class="detail-key-value-list inventory-detail-fields">
        <div class="detail-label">Descripción</div><div class="detail-value">${inventoryDisplayValue(product.descripcion)}</div>
        <div class="detail-label">Unidad de medida</div><div class="detail-value">${inventoryDisplayValue(product.unidad)}</div>
        <div class="detail-label">Presentación</div><div class="detail-value">${inventoryDisplayValue(product.presentacion)}</div>
        <div class="detail-label">Proveedor principal</div><div class="detail-value inventory-provider-value"><span>${inventoryDisplayValue(product.proveedor, 'No asignado')}</span>${providerAction}</div>
        <div class="detail-label">Fecha de registro</div><div class="detail-value">${inventoryDisplayValue(formatUserDate(product.fecha_registro))}</div>
        <div class="detail-label">Última actualización</div><div class="detail-value">${inventoryDisplayValue(product.fecha_actualizacion || product.ultima_actualizacion)}</div>
      </div>

      <div class="modal-section-title inventory-detail-section-title">Información de inventario</div>
      <div class="stock-indicator-boxes inventory-stock-indicators">
        <div class="stock-indicator-box">
          <iconify-icon icon="lucide:package" width="30" height="30"></iconify-icon>
          <div><div class="stock-box-number">${inventoryDisplayValue(product.stock_actual)}</div><div class="stock-box-label">Stock actual</div></div>
        </div>
        <div class="stock-indicator-box">
          <iconify-icon icon="lucide:layers" width="30" height="30"></iconify-icon>
          <div><div class="stock-box-number">${inventoryDisplayValue(product.stock_minimo)}</div><div class="stock-box-label">Stock mínimo</div></div>
        </div>
        <div class="stock-indicator-box">
          <iconify-icon icon="lucide:layers" width="30" height="30"></iconify-icon>
          <div><div class="stock-box-number">${inventoryDisplayValue(product.stock_maximo)}</div><div class="stock-box-label">Stock máximo</div></div>
        </div>
      </div>

      <div class="modal-section-title inventory-detail-section-title">Ubicación en almacén</div>
      <div class="detail-key-value-list inventory-detail-fields">
        <div class="detail-label">Almacén</div><div class="detail-value">${inventoryDisplayValue(product.almacen || product.nombre_almacen)}</div>
        <div class="detail-label">Estante / Fila</div><div class="detail-value">${inventoryDisplayValue(product.ubicacion)}</div>
      </div>

      <div class="modal-section-title inventory-detail-section-title">Información adicional</div>
      <div class="detail-key-value-list inventory-detail-fields">
        <div class="detail-label">Observaciones</div><div class="detail-value">${inventoryDisplayValue(product.observaciones || product.observacion)}</div>
        <div class="detail-label">Estado</div><div><span class="badge ${stateClass}">${inventoryDisplayValue(product.estado)}</span></div>
      </div>

      <div class="modal-actions">
        <button class="btn-secondary" type="button" onclick="closeModal()">Cerrar</button>
      </div>
    `;
    openModal(content, 'inventory-detail');
  } catch (error) {
    showInventoryModalError('Detalle del producto', error, 'inventory-detail');
  }
}

function parseInventoryMovementDate(value) {
  const text = String(value || '');
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (match) {
    return new Date(
      Number(match[3]),
      Number(match[2]) - 1,
      Number(match[1]),
      Number(match[4] || 0),
      Number(match[5] || 0)
    ).getTime();
  }
  const timestamp = Date.parse(text);
  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function formatInventoryMovementDate(value) {
  const text = String(value || '').trim();
  const match = text.match(/^(.+?)\s+(\d{1,2}:\d{2})$/);
  return match
    ? `${escapeInventoryHtml(formatUserDate(match[1]))}<br><span class="inventory-movement-time">${escapeInventoryHtml(formatUserTime(match[2]))}</span>`
    : inventoryDisplayValue(formatUserDateTime(text));
}

async function openInventoryProductMovements(productId) {
  openModal(`
    <div class="modal-header">
      <div class="modal-title">Movimientos del producto</div>
      <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
    </div>
    <div class="inventory-modal-loading" role="status">Cargando movimientos del producto…</div>
  `, 'wide');

  try {
    const [products, movements] = await Promise.all([
      fetchInventoryData('/api/productos', 'No se pudieron cargar los productos.'),
      fetchInventoryData('/api/movimientos', 'No se pudieron cargar los movimientos.')
    ]);
    const product = products.find(item => Number(item.id) === Number(productId));
    if (!product) throw new Error('No se encontró el producto solicitado.');

    const productName = String(product.nombre || '').trim().toLocaleLowerCase('es');
    const productMovements = movements
      .filter(movement =>
        movement.producto_id != null
          ? Number(movement.producto_id) === Number(product.id)
          : String(movement.producto || '').trim().toLocaleLowerCase('es') === productName
      )
      .sort((left, right) =>
        parseInventoryMovementDate(right.fecha_hora) - parseInventoryMovementDate(left.fecha_hora) ||
        Number(right.id || 0) - Number(left.id || 0)
      );
    const stateClass = product.estado === 'Activo' ? 'badge-activo' : 'badge-inactivo';
    const movementRows = productMovements.length
      ? productMovements.map((movement, index) => {
        const quantity = Number(movement.cantidad);
        const quantityText = Number.isFinite(quantity) ? `${quantity > 0 ? '+' : ''}${quantity}` : '—';
        const typeClass = movement.tipo === 'Entrada' ? 'badge-activo' : movement.tipo === 'Salida' ? 'badge-stock-bajo' : 'badge-agotado';
        return `
          <tr>
            <td>${index + 1}</td>
            <td>${formatInventoryMovementDate(movement.fecha_hora)}</td>
            <td><span class="badge ${typeClass}">${inventoryDisplayValue(movement.tipo)}</span></td>
            <td>${inventoryDisplayValue(movement.marca)}</td>
            <td class="${quantity > 0 ? 'inventory-quantity-positive' : 'inventory-quantity-negative'}">${quantityText}</td>
            <td>${inventoryDisplayValue(movement.stock_despues)}</td>
            <td>${inventoryDisplayValue(movement.numero_documento || movement.referencia)}</td>
            <td>${inventoryDisplayValue(movement.registrado_por)}</td>
            <td class="inventory-movement-observation">${inventoryDisplayValue(movement.observacion)}</td>
          </tr>
        `;
      }).join('')
      : '<tr><td colspan="9" class="inventory-movements-empty">No hay movimientos registrados para este producto.</td></tr>';

    const content = `
      <div class="modal-header">
        <div class="modal-title">Movimientos del producto</div>
        <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
      </div>

      <div class="detail-header-block inventory-product-summary">
        <div class="detail-img-box inventory-product-image">
          <iconify-icon icon="lucide:image" width="38" height="38"></iconify-icon>
        </div>
        <div class="inventory-product-heading">
          <h2>${inventoryDisplayValue(product.nombre)}</h2>
          <div class="detail-tags">
            <span class="inventory-product-code">${inventoryDisplayValue(product.codigo)}</span>
            <span class="badge ${stateClass}">${inventoryDisplayValue(product.estado)}</span>
          </div>
          <div class="inventory-product-meta">
            <div><strong>Categoría</strong><span>${inventoryDisplayValue(product.categoria)}</span></div>
            <div><strong>Área/Servicio</strong><span>${inventoryDisplayValue(product.area_servicio)}</span></div>
          </div>
        </div>
      </div>

      <div class="modal-section-title">Historial de movimientos</div>
      <div class="inventory-history-table-wrap">
        <table class="data-table inventory-history-table">
          <thead>
            <tr>
              <th>N°</th><th>Fecha y hora</th><th>Tipo</th><th>Marca</th><th>Cantidad</th>
              <th>Stock resultante</th><th>Referencia</th><th>Usuario</th><th>Observaciones</th>
            </tr>
          </thead>
          <tbody id="inventory-movements-body">${movementRows}</tbody>
        </table>
      </div>
      <div class="inventory-history-pagination" id="inventory-movements-pagination"></div>
      <div class="modal-actions">
        <button class="btn-secondary" type="button" onclick="closeModal()">Cerrar</button>
      </div>
    `;
    openModal(content, 'wide');
    paginateTable('inventory-movements-body', 'inventory-movements-pagination', 1, 5);
  } catch (error) {
    showInventoryModalError('Movimientos del producto', error, 'wide');
  }
}

