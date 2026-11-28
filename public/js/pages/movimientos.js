function escapeMovimientoHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// ================= 7. VISTA MOVIMIENTOS =================
async function renderMovimientos(container) {
  try {
    const res = await fetch('/api/movimientos');
    const movs = await res.json();
    const areas = [...new Set(movs.map(movement => movement.area_proveedor).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Movimientos</h1>
          <div class="page-subtitle">Consulta el historial de entradas y salidas de productos del inventario.</div>
        </div>
      </div>

      <!-- Filters (Exacto imagen 21) -->
      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="mov-search" placeholder="Buscar por número de documento, proveedor o producto....">
        </div>
        <div class="filter-select-group"><label>Fecha desde...</label><input type="date" id="mov-date-from"></div>
        <div class="filter-select-group"><label>Fecha hasta...</label><input type="date" id="mov-date-to"></div>
        <div class="filter-select-group"><label>Área/Servicio</label><select id="mov-area-filter"><option value="">Todos</option>${areas.map(area => `<option>${area}</option>`).join('')}</select></div>
        <div class="filter-select-group"><label>Tipo de movimiento</label><select id="mov-type-filter"><option value="">Todos</option><option>Salida</option><option>Entrada</option></select></div>
        <div class="filter-actions">
          <button class="btn-filter" id="mov-apply-filter">Aplicar filtros</button>
          <button class="btn-clear" id="mov-clear-filter">Limpiar</button>
        </div>
      </div>

      <!-- Tabla Movimientos -->
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>Fecha y Hora</th>
              <th>Tipo</th>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Área/Proveedor</th>
              <th>Registrado por</th>
              <th>N° documento</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="mov-table-body">
            ${movs.map(m => `
              <tr>
                <td>${formatUserDateTime(m.fecha_hora)}</td>
                <td><span class="badge ${m.tipo === 'Entrada' ? 'badge-activo' : 'badge-stock-bajo'}">${m.tipo}</span></td>
                <td style="font-weight:600;">${m.producto}</td>
                <td style="font-weight:700; color: ${m.cantidad > 0 ? '#059669' : '#dc2626'}">
                  ${m.cantidad > 0 ? '+' : ''}${m.cantidad}${m.unidad ? ` ${m.unidad}` : ''}
                </td>
                <td>${m.area_proveedor}</td>
                <td>${m.registrado_por}</td>
                <td>${m.numero_documento}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" title="Ver detalle" onclick="viewMovimientoDetail(${m.id})">
                      <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="mov-result-count">Mostrando ${movs.length} registros</div>
        </div>
      </div>
    `;
    paginateTable('mov-table-body', 'mov-result-count');
    const applyFilters = async () => {
      const query = new URLSearchParams({
        q: document.getElementById('mov-search').value,
        fecha_desde: document.getElementById('mov-date-from').value,
        fecha_hasta: document.getElementById('mov-date-to').value,
        area_proveedor: document.getElementById('mov-area-filter').value,
        tipo: document.getElementById('mov-type-filter').value
      });
      const filteredResponse = await fetch(`/api/movimientos?${query}`);
      if (!filteredResponse.ok) throw new Error('No se pudieron aplicar los filtros');
      const filtered = await filteredResponse.json();
      document.getElementById('mov-table-body').innerHTML = filtered.map(m => `
        <tr>
          <td>${formatUserDateTime(m.fecha_hora)}</td>
          <td><span class="badge ${m.tipo === 'Entrada' ? 'badge-activo' : 'badge-stock-bajo'}">${m.tipo}</span></td>
          <td style="font-weight:600;">${m.producto}</td>
          <td style="font-weight:700; color:${m.cantidad > 0 ? '#059669' : '#dc2626'}">${m.cantidad > 0 ? '+' : ''}${m.cantidad}${m.unidad ? ` ${m.unidad}` : ''}</td>
          <td>${m.area_proveedor}</td><td>${m.registrado_por}</td><td>${m.numero_documento}</td>
          <td><button class="action-btn" title="Ver detalle" onclick="viewMovimientoDetail(${m.id})">
            <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
          </button></td>
        </tr>
      `).join('') || '<tr><td colspan="8" style="text-align:center;">No se encontraron movimientos.</td></tr>';
      paginateTable('mov-table-body', 'mov-result-count');
    };
    document.getElementById('mov-apply-filter').addEventListener('click', applyFilters);
    document.getElementById('mov-clear-filter').addEventListener('click', () => {
      document.getElementById('mov-search').value = '';
      document.getElementById('mov-date-from').value = '';
      document.getElementById('mov-date-to').value = '';
      document.getElementById('mov-area-filter').value = '';
      document.getElementById('mov-type-filter').value = '';
      applyFilters();
    });
  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Detalle Movimiento (Exacto imagen 22)
async function viewMovimientoDetail(id) {
  const res = await fetch('/api/movimientos');
  const movs = await res.json();
  const m = movs.find(item => item.id === id);
  if (!m) return;
  const downloadableDocument = m.documento_pdf && typeof m.documento_pdf === 'object' && (m.salida_id || m.entrada_id)
    ? m.documento_pdf
    : null;
  const documentUrl = m.salida_id
    ? `/api/salidas/${m.salida_id}/documento`
    : `/api/entradas/${m.entrada_id}/documento`;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Detalle de movimiento</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="modal-section-title">Información del movimiento</div>
    <div class="detail-key-value-list" style="grid-template-columns: 140px 1fr 140px 1fr;">
      <div class="detail-label">Tipo de movimiento</div><div><span style="background:var(--primary-navy); color:#fff; padding:3px 10px; border-radius:4px; font-size:11px;">${m.tipo}</span></div>
      <div class="detail-label">Cantidad</div><div class="detail-value" style="color: ${m.cantidad > 0 ? '#059669' : '#dc2626'};">${m.cantidad > 0 ? '+' : ''}${m.cantidad}${m.unidad ? ` ${m.unidad}` : ''}</div>
      <div class="detail-label">Fecha y hora</div><div class="detail-value">${formatUserDateTime(m.fecha_hora)}</div>
      <div class="detail-label">Registrado por</div><div class="detail-value">${m.registrado_por}</div>
      <div class="detail-label">N° de documento</div><div class="detail-value">${m.numero_documento}</div>
      <div class="detail-label">Observación</div><div class="detail-value">${m.observacion || '-'}</div>
      <div class="detail-label">Producto</div><div class="detail-value">${m.producto}</div>
      <div class="detail-label">Marca</div><div class="detail-value">${escapeMovimientoHtml(m.marca || '-')}</div>
      <div class="detail-label">Área/Servicio</div><div class="detail-value">${m.area_proveedor}</div>
    </div>

    <div class="modal-section-title">Ubicación y Stock</div>
    <div style="display:flex; justify-content:space-between; padding: 10px 0; font-size: 13px;">
      <div><strong>Ubicación:</strong> ${m.ubicacion || '-'}</div>
      <div><strong>Stock antes:</strong> <span style="font-weight:700;">${m.stock_antes ?? '-'}</span></div>
      <div><strong>Stock después:</strong> <span style="font-weight:700;">${m.stock_despues ?? '-'}</span></div>
    </div>

    <div class="modal-section-title">Documento asociado</div>
    <div class="pdf-preview-box">
      <div class="pdf-info">
        <iconify-icon icon="lucide:file-text" width="24" height="24"></iconify-icon>
        <div>
          <div style="font-weight:700;">${downloadableDocument
            ? `<a href="${documentUrl}" target="_blank" rel="noopener noreferrer">${downloadableDocument.name}</a>`
            : m.documento_pdf || 'Sin archivo adjunto'}</div>
          <div style="font-size:11px; opacity: 0.9;">${downloadableDocument
            ? 'PDF adjunto; seleccione el nombre para descargarlo'
            : m.documento_pdf ? 'Referencia sin archivo descargable' : 'No se cargó un documento digital'}</div>
        </div>
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn-secondary" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal(content);
}

