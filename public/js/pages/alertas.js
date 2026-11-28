// ================= 8. VISTA ALERTAS =================
async function renderAlertas(container) {
  try {
    const [productsResponse, parametersResponse] = await Promise.all([
      fetch('/api/productos'),
      fetch('/api/config/parametros')
    ]);
    if (!productsResponse.ok || !parametersResponse.ok) throw new Error('No se pudieron cargar las alertas');
    const prods = await productsResponse.json();
    const parameters = await parametersResponse.json();
    const expiryDays = getExpiryAlertDays(parameters);
    const alerts = prods.map(product => ({
      ...product,
      alerta: getInventoryAlertStatus(product, expiryDays)
    })).filter(product => product.alerta !== 'Disponible' && isInventoryAlertEnabled(product.alerta));
    const alertCounts = {
      critical: alerts.filter(product => product.alerta === 'Stock crítico').length,
      low: alerts.filter(product => product.alerta === 'Stock bajo').length,
      nearExpiry: alerts.filter(product => product.alerta === 'Próximo a vencer').length,
      expired: alerts.filter(product => product.alerta === 'Vencido').length
    };
    const categories = [...new Set(alerts.map(product => product.categoria).filter(Boolean))];
    const locations = [...new Set(alerts.map(product => product.ubicacion).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Alertas</h1>
          <div class="page-subtitle">Visualiza los productos con stock bajo, próximos a vencer o vencidos.</div>
        </div>
      </div>

      <!-- Stat Cards (Exacto imagen 23) -->
      <div class="stat-cards-grid">
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Stock crítico</span><iconify-icon class="stat-card-icon" icon="lucide:circle-exclamation-point"></iconify-icon></div>
          <div><div class="stat-card-number">${alertCounts.critical}</div><div class="stat-card-desc">productos</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Stock bajo</span><iconify-icon class="stat-card-icon" icon="lucide:circle-check"></iconify-icon></div>
          <div><div class="stat-card-number">${alertCounts.low}</div><div class="stat-card-desc">productos</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Próximos a vencer</span><iconify-icon class="stat-card-icon" icon="lucide:triangle-exclamation-point"></iconify-icon></div>
          <div><div class="stat-card-number">${alertCounts.nearExpiry}</div><div class="stat-card-desc">productos</div></div>
        </div>
        <div class="stat-card">
          <div class="stat-card-header"><span class="stat-card-title">Vencidos</span><iconify-icon class="stat-card-icon" icon="lucide:circle-exclamation-point"></iconify-icon></div>
          <div><div class="stat-card-number">${alertCounts.expired}</div><div class="stat-card-desc">productos</div></div>
        </div>
      </div>

      <!-- Tab Buttons tipo Filtro -->
      <div class="alert-status-filters">
        <button class="btn-primary-dark alert-status-filter" data-status="Todos">Todas (${alerts.length})</button>
        <button class="btn-clear alert-status-filter" data-status="Stock crítico">Stock crítico (${alertCounts.critical})</button>
        <button class="btn-clear alert-status-filter" data-status="Stock bajo">Stock bajo (${alertCounts.low})</button>
        <button class="btn-clear alert-status-filter" data-status="Próximo a vencer">Próximos a vencer (${alertCounts.nearExpiry})</button>
        <button class="btn-clear alert-status-filter" data-status="Vencido">Vencidos (${alertCounts.expired})</button>
      </div>

      <!-- Filters -->
      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="alerts-search" placeholder="Buscar por código o nombre del producto...">
        </div>
        <div class="filter-select-group"><label>Categoría</label><select id="alerts-category"><option value="">Todas</option>${categories.map(category => `<option>${category}</option>`).join('')}</select></div>
        <div class="filter-select-group"><label>Ubicación</label><select id="alerts-location"><option value="">Todas</option>${locations.map(location => `<option>${location}</option>`).join('')}</select></div>
        <div class="filter-actions">
          <button class="btn-filter" id="alerts-apply">Aplicar filtros</button>
          <button class="btn-clear" id="alerts-clear">Limpiar</button>
        </div>
      </div>

      <!-- Tabla Alertas -->
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Producto</th>
              <th>Categoría</th>
              <th>Stock Actual</th>
              <th>Stock Mín</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th>Fechas de Vencimiento</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="alerts-table-body"></tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="alerts-result-count"></div>
        </div>
      </div>
    `;
    let selectedStatus = 'Todos';
    const renderRows = () => {
      const search = document.getElementById('alerts-search').value.trim().toLowerCase();
      const category = document.getElementById('alerts-category').value;
      const location = document.getElementById('alerts-location').value;
      const filtered = alerts.filter(product =>
        (selectedStatus === 'Todos' || product.alerta === selectedStatus) &&
        (!category || product.categoria === category) &&
        (!location || product.ubicacion === location) &&
        (!search || `${product.codigo} ${product.nombre}`.toLowerCase().includes(search))
      );
      const statusClass = {
        'Stock crítico': 'badge-stock-critico',
        'Stock bajo': 'badge-stock-bajo',
        'Próximo a vencer': 'badge-stock-bajo',
        'Vencido': 'badge-agotado'
      };
      document.getElementById('alerts-table-body').innerHTML = filtered.map(product => `
        <tr>
          <td style="font-weight:600;">${product.codigo}</td>
          <td>${product.nombre}</td>
          <td>${product.categoria}</td>
          <td style="font-weight:700;">${product.stock_actual}</td>
          <td>${product.stock_minimo}</td>
          <td>${product.ubicacion || 'Estante A - Fila 2'}</td>
          <td><span class="badge ${statusClass[product.alerta]}">${product.alerta}</span></td>
          <td>${formatUserDate(product.fecha_vencimiento)}</td>
          <td><button class="action-btn" title="Detalle alerta" onclick="viewAlertaDetail(${product.id})">
            <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
          </button></td>
        </tr>
      `).join('') || '<tr><td colspan="9" style="text-align:center;">No hay productos que coincidan con los filtros.</td></tr>';
      paginateTable('alerts-table-body', 'alerts-result-count');
    };
    renderRows();
    document.querySelectorAll('.alert-status-filter').forEach(button => button.addEventListener('click', () => {
      selectedStatus = button.dataset.status;
      document.querySelectorAll('.alert-status-filter').forEach(tab => {
        const active = tab === button;
        tab.classList.toggle('btn-primary-dark', active);
        tab.classList.toggle('btn-clear', !active);
      });
      renderRows();
    }));
    document.getElementById('alerts-apply').addEventListener('click', renderRows);
    document.getElementById('alerts-clear').addEventListener('click', () => {
      document.getElementById('alerts-search').value = '';
      document.getElementById('alerts-category').value = '';
      document.getElementById('alerts-location').value = '';
      selectedStatus = 'Todos';
      document.querySelectorAll('.alert-status-filter').forEach(tab => {
        const active = tab.dataset.status === 'Todos';
        tab.classList.toggle('btn-primary-dark', active);
        tab.classList.toggle('btn-clear', !active);
      });
      renderRows();
    });
  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Detalle de Alerta (Exacto imagen 24)
async function viewAlertaDetail(id) {
  const [productsResponse, parametersResponse, movementsResponse] = await Promise.all([
    fetch('/api/productos'),
    fetch('/api/config/parametros'),
    fetch('/api/movimientos')
  ]);
  if (![productsResponse, parametersResponse, movementsResponse].every(response => response.ok)) {
    throw new Error('No se pudo cargar el detalle de la alerta');
  }
  const prods = await productsResponse.json();
  const parameters = await parametersResponse.json();
  const movements = await movementsResponse.json();
  const p = prods.find(item => item.id === id);
  if (!p) return;
  const expiryDays = getExpiryAlertDays(parameters);
  const alertStatus = getInventoryAlertStatus(p, expiryDays);
  const alertClass = alertStatus === 'Vencido' ? 'badge-agotado' :
    alertStatus === 'Stock crítico' ? 'badge-stock-critico' : 'badge-stock-bajo';
  const productMovements = movements.filter(movement => movement.producto_id === p.id || movement.producto === p.nombre).slice(0, 5);

  const content = `
    <div class="modal-header">
      <div class="modal-title">Detalle de alerta</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="detail-header-block">
      <div class="detail-img-box">
        <iconify-icon icon="lucide:image" width="36" height="36" style="color:#64748b"></iconify-icon>
      </div>
      <div>
        <h2 style="font-size: 20px; font-weight: 700; color: var(--text-primary);">${p.nombre}</h2>
        <div style="font-size: 12px; color: #64748b;">Código: ${p.codigo}</div>
        <div style="font-size: 12px; color: #64748b;">Categoría: ${p.categoria}</div>
      </div>
    </div>

    <div class="modal-section-title">Situación de la alerta</div>
    <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px;">
      <div>
        <div class="detail-label">Estado</div>
        <div style="margin-top:4px;"><span class="badge ${alertClass}">${alertStatus}</span></div>
      </div>
      <div>
        <div class="detail-label">Stock actual</div>
        <div class="detail-value" style="font-size:16px;">${p.stock_actual} <span style="font-size:11px; color:#64748b;">unidades</span></div>
      </div>
      <div>
        <div class="detail-label">Stock requerido</div>
        <div class="detail-value" style="font-size:16px;">${p.stock_minimo} <span style="font-size:11px; color:#64748b;">unidades</span></div>
      </div>
      <div>
        <div class="detail-label">Ubicación</div>
        <div class="detail-value">📍 ${p.ubicacion || 'Estante A - Fila 2'}</div>
      </div>
    </div>

    <div class="modal-section-title">Información del producto</div>
    <div class="modal-grid-2" style="margin-bottom: 16px;">
      <div><strong>🚚 Proveedor:</strong> ${p.proveedor}</div>
      <div><strong>📅 Fecha de vencimiento:</strong> ${formatUserDate(p.fecha_vencimiento)}</div>
    </div>

    <div class="modal-section-title">Últimos movimientos</div>
    <table class="data-table" style="font-size: 12px; margin-bottom: 20px;">
      <thead>
        <tr style="background:#76a1c5; color:#fff;">
          <th style="color:#fff; background:#76a1c5;">Fecha y hora</th>
          <th style="color:#fff; background:#76a1c5;">Tipo</th>
          <th style="color:#fff; background:#76a1c5;">Cantidad</th>
          <th style="color:#fff; background:#76a1c5;">N° documento</th>
          <th style="color:#fff; background:#76a1c5;">Usuario</th>
        </tr>
      </thead>
      <tbody>
        ${productMovements.map(movement => `
          <tr>
            <td>${formatUserDateTime(movement.fecha_hora)}</td><td>${movement.tipo}</td>
            <td style="color:${movement.cantidad > 0 ? '#059669' : '#dc2626'}; font-weight:700;">${movement.cantidad > 0 ? '+' : ''}${movement.cantidad}</td>
            <td>${movement.numero_documento}</td><td>${movement.registrado_por}</td>
          </tr>
        `).join('') || '<tr><td colspan="5" style="text-align:center;">Sin movimientos registrados</td></tr>'}
      </tbody>
    </table>

    <div class="modal-actions">
      <button class="btn-secondary" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal(content);
}

