// ================= 6. VISTA SALIDAS =================
async function renderSalidas(container) {
  try {
    const res = await fetch('/api/salidas');
    const salidas = await res.json();
    const areas = [...new Set(salidas.map(salida => salida.area_servicio).filter(Boolean))];
    const products = [...new Set(salidas.flatMap(salida => (salida.items || []).map(item => item.producto)).filter(Boolean))];
    const types = [...new Set(salidas.map(salida => salida.tipo_salida).filter(Boolean))];
    const users = [...new Set(salidas.map(salida => salida.registrado_por).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Salidas</h1>
          <div class="page-subtitle">Registra y consulta las salidas de productos al inventario.</div>
        </div>
        <button class="btn-header-action" id="btn-nueva-salida">
          <iconify-icon icon="lucide:plus" width="16" height="16"></iconify-icon>
          Nueva Salida
        </button>
      </div>

      <!-- Filters (Exacto imagen 17) -->
      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="text" id="salida-search" placeholder="Buscar por número de documento o producto....">
        </div>
        <div class="filter-select-group">
          <label>Área/Servicio</label>
          <select id="salida-area-filter"><option value="">Todos</option>${areas.map(area => `<option>${area}</option>`).join('')}</select>
        </div>
        <div class="filter-select-group">
          <label>Producto</label>
          <select id="salida-product-filter"><option value="">Todos</option>${products.map(product => `<option>${product}</option>`).join('')}</select>
        </div>
        <div class="filter-select-group">
          <label>Tipo de salida</label>
          <select id="salida-type-filter"><option value="">Todos</option>${types.map(type => `<option>${type}</option>`).join('')}</select>
        </div>
        <div class="filter-select-group">
          <label>Registrado por...</label>
          <select id="salida-user-filter"><option value="">Todos</option>${users.map(user => `<option>${user}</option>`).join('')}</select>
        </div>
        <div class="filter-actions">
          <button class="btn-filter" id="salida-apply-filter">Aplicar filtros</button>
          <button class="btn-clear" id="salida-clear-filter">Limpiar</button>
        </div>
      </div>

      <!-- Tabla Salidas -->
      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>N° salida</th>
              <th>Fecha de salida</th>
              <th>Área/Servicio</th>
              <th>Producto</th>
              <th>Cantidad</th>
              <th>Tipo de salida</th>
              <th>Registrado por</th>
              <th>N° documento</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="salidas-table-body">
            ${salidas.map(s => `
              <tr>
                <td style="font-weight:600;">${s.numero}</td>
                <td>${formatUserDate(s.fecha)}</td>
                <td>${s.area_servicio}</td>
                <td style="font-weight:500;">${s.items && s.items[0] ? s.items[0].producto : '-'}</td>
                <td style="font-weight:700;">${s.items && s.items[0] ? s.items[0].cantidad : '-'}</td>
                <td>${s.tipo_salida}</td>
                <td>${s.registrado_por}</td>
                <td>${s.numero_documento}</td>
                <td>
                  <div class="action-icons">
                    <button class="action-btn" title="Ver detalle" onclick="viewSalidaDetail(${s.id})">
                      <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="pagination-wrapper">
          <div id="salidas-result-count">Mostrando ${salidas.length} registros</div>
        </div>
      </div>
    `;

    paginateTable('salidas-table-body', 'salidas-result-count');

    document.getElementById('btn-nueva-salida').addEventListener('click', openNuevaSalidaModal);
    const applyFilters = async () => {
      const query = new URLSearchParams({
        q: document.getElementById('salida-search').value,
        area_servicio: document.getElementById('salida-area-filter').value,
        producto: document.getElementById('salida-product-filter').value,
        tipo_salida: document.getElementById('salida-type-filter').value,
        registrado_por: document.getElementById('salida-user-filter').value
      });
      const filteredResponse = await fetch(`/api/salidas?${query}`);
      if (!filteredResponse.ok) throw new Error('No se pudieron aplicar los filtros');
      const filtered = await filteredResponse.json();
      document.getElementById('salidas-table-body').innerHTML = filtered.map(s => `
        <tr>
          <td style="font-weight:600;">${s.numero}</td><td>${formatUserDate(s.fecha)}</td><td>${s.area_servicio}</td>
          <td style="font-weight:500;">${s.items && s.items[0] ? s.items[0].producto : '-'}</td>
          <td style="font-weight:700;">${s.items && s.items[0] ? s.items[0].cantidad : '-'}</td>
          <td>${s.tipo_salida}</td><td>${s.registrado_por}</td><td>${s.numero_documento}</td>
          <td><button class="action-btn" title="Ver detalle" onclick="viewSalidaDetail(${s.id})">
            <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
          </button></td>
        </tr>
      `).join('') || '<tr><td colspan="9" style="text-align:center;">No se encontraron salidas.</td></tr>';
      paginateTable('salidas-table-body', 'salidas-result-count');
    };
    document.getElementById('salida-apply-filter').addEventListener('click', applyFilters);
    document.getElementById('salida-clear-filter').addEventListener('click', () => {
      document.getElementById('salida-search').value = '';
      ['salida-area-filter', 'salida-product-filter', 'salida-type-filter', 'salida-user-filter'].forEach(id => {
        document.getElementById(id).value = '';
      });
      applyFilters();
    });

  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error: ${err.message}</div>`;
  }
}

// Modal Detalle de Salida (Exacto imagen 18)
async function viewSalidaDetail(id) {
  const res = await fetch('/api/salidas');
  const salidas = await res.json();
  const s = salidas.find(item => item.id === id);
  if (!s) return;
  const downloadableDocument = s.documento_pdf && typeof s.documento_pdf === 'object'
    ? s.documento_pdf
    : null;

  const content = `
    <div class="modal-header">
      <div class="modal-title">Detalle de Salida</div>
      <button class="modal-close" onclick="closeModal()">×</button>
    </div>

    <div class="modal-section-title">Información de la Salida</div>
    <div class="detail-key-value-list" style="grid-template-columns: 140px 1fr 140px 1fr;">
      <div class="detail-label">N° de salida</div><div class="detail-value">${s.numero}</div>
      <div class="detail-label">Fecha de salida</div><div class="detail-value">${formatUserDate(s.fecha)}</div>
      <div class="detail-label">N° de documento</div><div class="detail-value">${s.numero_documento}</div>
      <div class="detail-label">Tipo de salida</div><div><span style="background:var(--primary-navy); color:#fff; padding:3px 10px; border-radius:4px; font-size:11px;">${s.tipo_salida}</span></div>
      <div class="detail-label">Área/Servicio</div><div class="detail-value">${s.area_servicio}</div>
      <div class="detail-label">Registrado por</div><div class="detail-value">${s.registrado_por}</div>
      <div class="detail-label">Observación</div><div class="detail-value" style="grid-column: span 3;">${s.observacion || '-'}</div>
    </div>

    <div class="modal-section-title">Productos de la salida</div>
    <table class="data-table" style="font-size: 12px; margin-bottom: 20px;">
      <thead>
        <tr style="background:#76a1c5; color:#fff;">
          <th style="color:#fff; background:#76a1c5;">Producto</th>
          <th style="color:#fff; background:#76a1c5;">Cantidad</th>
          <th style="color:#fff; background:#76a1c5;">Unidad</th>
          <th style="color:#fff; background:#76a1c5;">Ubicación</th>
        </tr>
      </thead>
      <tbody>
        ${(s.items || []).map(it => `
          <tr>
            <td style="font-weight:600;">${it.producto}</td>
            <td style="font-weight:700;">${it.cantidad}</td>
            <td>${it.unidad || '-'}</td>
            <td>${it.ubicacion || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="modal-section-title">Documento asociado</div>
    <div class="pdf-preview-box">
      <div class="pdf-info">
        <iconify-icon icon="lucide:file-text" width="24" height="24"></iconify-icon>
        <div>
          <div style="font-weight:700;">${downloadableDocument
            ? `<a href="/api/salidas/${s.id}/documento" target="_blank" rel="noopener noreferrer">${downloadableDocument.name}</a>`
            : s.documento_pdf || 'Sin archivo adjunto'}</div>
          <div style="font-size:11px; opacity: 0.9;">${downloadableDocument
            ? 'PDF adjunto; seleccione el nombre para descargarlo'
            : s.documento_pdf ? 'Referencia sin archivo descargable' : 'No se cargó un documento digital'}</div>
        </div>
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn-secondary" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal(content);
}

// Modal Nueva Salida (Exacto imagen 19 y 20)
let newSalidaAddedProducts = [];
let newSalidaFormState = {};
let newSalidaAttachment = null;

async function openNuevaSalidaModal() {
  const [productsResponse, areasResponse, parametersResponse] = await Promise.all([
    fetch('/api/productos'),
    fetch('/api/config/areas'),
    fetch('/api/config/parametros')
  ]);
  if (!productsResponse.ok || !areasResponse.ok || !parametersResponse.ok) {
    alert('No se pudieron cargar productos, áreas y parámetros para registrar la salida.');
    return;
  }
  const availableProducts = (await productsResponse.json()).filter(product =>
    product.estado === 'Activo' && Number(product.stock_actual) > 0
  );
  const areas = (await areasResponse.json()).filter(area => area.estado !== 'Inactivo');
  const parameters = await parametersResponse.json();
  const expiryDays = getExpiryAlertDays(parameters);
  const content = `
    <div class="modal-header">
      <div class="modal-title">Nueva Salida</div>
      <button class="modal-close" onclick="cancelNuevaSalida()">×</button>
    </div>

    <form id="form-new-salida">
      <div class="modal-section-title">Información de salida</div>
      
      <div class="modal-grid-2">
        <div class="form-group">
          <label>Área / Servicio *</label>
          <select id="salida-area" class="form-control" required>
            <option value="">Seleccionar área / servicio...</option>
            ${areas.map(area => `<option>${area.nombre}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Fecha de salida *</label>
          <input type="date" id="salida-fecha" class="form-control" required>
        </div>
      </div>

      <div class="modal-grid-2">
        <div class="form-group">
          <label>Tipo de salida *</label>
          <select id="salida-tipo" class="form-control" required>
            <option value="">Seleccionar...</option>
            <option>Consumo</option>
            <option>Merma/Vencimiento</option>
            <option>Transferencia</option>
          </select>
        </div>
        <div class="form-group">
          <label>N° de documento *</label>
          <input type="text" id="salida-doc" class="form-control" placeholder="Ej. REQ-001, TFR-001" required>
        </div>
      </div>

      <div class="form-group">
        <label>Observación</label>
        <textarea id="salida-obs" class="form-control" rows="2" placeholder="Ingrese una observación (opcional)..."></textarea>
      </div>

      <div class="form-group">
        <label for="salida-pdf">Documento PDF (opcional)</label>
        <input type="file" id="salida-pdf" class="form-control" accept=".pdf,application/pdf">
        <small>Solo archivos PDF de hasta 5 MB.</small>
        <div id="salida-pdf-name" style="font-size:12px; margin-top:4px;">${newSalidaAttachment ? newSalidaAttachment.name : ''}</div>
      </div>

      <div class="modal-section-title">Productos de salida</div>
      
      <div class="modal-grid-3" style="align-items: flex-end;">
        <div class="form-group">
          <label>Producto *</label>
          <select id="salida-item-prod" class="form-control">
            <option value="">Seleccionar Producto</option>
            ${availableProducts.map(product => {
              const expired = getInventoryAlertStatus(product, expiryDays) === 'Vencido';
              return `<option value="${product.id}" data-unit="${product.unidad || ''}" data-location="${product.ubicacion || ''}" data-stock="${product.stock_actual}" data-expired="${expired}">${product.nombre}${expired ? ' (VENCIDO)' : ''} (Stock: ${product.stock_actual})</option>`;
            }).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Cantidad *</label>
          <input type="number" id="salida-item-cant" class="form-control" value="1" min="0.01" step="any">
        </div>
        <div class="form-group">
          <label>Unidad</label>
          <input type="text" id="salida-item-unit" class="form-control" readonly>
        </div>
      </div>
      <button type="button" class="btn-primary-dark" id="btn-add-salida-item" style="max-width: 130px; margin-bottom: 16px; padding: 8px 12px;">+ Agregar</button>

      <!-- Tabla productos salida -->
      <div class="items-table-container" style="min-height: 120px; display:flex; flex-direction:column; justify-content:center;">
        ${newSalidaAddedProducts.length === 0 ? `
          <div style="text-align:center; padding: 24px; color: #64748b;">
            <div style="font-weight: 700; color: #334e68; font-size: 14px;">No hay productos agregados</div>
            <div style="font-size: 12px; margin-top: 4px;">Seleccione un producto y presione "Agregar"</div>
          </div>
        ` : `
          <table class="items-subtable">
            <thead>
              <tr><th>Producto</th><th>Cantidad</th><th>Unidad</th><th>Ubicación</th><th>Acciones</th></tr>
            </thead>
            <tbody>
              ${newSalidaAddedProducts.map((p, i) => `
                <tr>
                  <td>${p.producto}</td>
                  <td>${p.cantidad}</td>
                  <td>${p.unidad}</td>
                  <td>${p.ubicacion}</td>
                  <td><a href="#" style="color:var(--danger-solid);" onclick="event.preventDefault(); removeSalidaItem(${i})">Eliminar</a></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>

      <div class="modal-actions">
        <button type="button" class="btn-secondary" onclick="cancelNuevaSalida()">Cancelar</button>
        <button type="submit" class="btn-submit-navy">Guardar salida</button>
      </div>
    </form>
  `;

  openModal(content);

  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  document.getElementById('salida-area').value = newSalidaFormState.area || '';
  document.getElementById('salida-fecha').value = newSalidaFormState.fecha || localToday;
  document.getElementById('salida-tipo').value = newSalidaFormState.tipo || '';
  document.getElementById('salida-doc').value = newSalidaFormState.documento || '';
  document.getElementById('salida-obs').value = newSalidaFormState.observacion || '';
  document.getElementById('salida-item-prod').addEventListener('change', event => {
    const option = event.target.selectedOptions[0];
    document.getElementById('salida-item-unit').value = option.dataset.unit || '';
  });
  document.getElementById('salida-pdf').addEventListener('change', event => {
    const file = event.target.files[0];
    newSalidaAttachment = null;
    document.getElementById('salida-pdf-name').textContent = '';
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      alert('Seleccione un archivo PDF válido de hasta 5 MB.');
      event.target.value = '';
      return;
    }
    newSalidaAttachment = file;
    document.getElementById('salida-pdf-name').textContent = file.name;
  });

  document.getElementById('btn-add-salida-item').addEventListener('click', () => {
    const productId = Number(document.getElementById('salida-item-prod').value);
    const product = availableProducts.find(item => item.id === productId);
    const cant = Number(document.getElementById('salida-item-cant').value);
    const unit = document.getElementById('salida-item-unit').value;
    if (product && getInventoryAlertStatus(product, expiryDays) === 'Vencido' &&
        document.getElementById('salida-tipo').value !== 'Merma/Vencimiento') {
      alert('El producto está vencido; registre la salida como Merma/Vencimiento.');
      return;
    }
    const alreadyAdded = newSalidaAddedProducts
      .filter(item => item.producto_id === productId)
      .reduce((sum, item) => sum + item.cantidad, 0);
    if (product && Number.isFinite(cant) && cant > 0 && cant + alreadyAdded <= Number(product.stock_actual)) {
      newSalidaFormState = {
        area: document.getElementById('salida-area').value,
        fecha: document.getElementById('salida-fecha').value,
        tipo: document.getElementById('salida-tipo').value,
        documento: document.getElementById('salida-doc').value,
        observacion: document.getElementById('salida-obs').value
      };
      newSalidaAddedProducts.push({
        producto_id: product.id,
        producto: product.nombre,
        cantidad: cant,
        unidad: unit,
        ubicacion: product.ubicacion || 'Almacén 1'
      });
      openNuevaSalidaModal();
    } else if (product) {
      alert(`Cantidad inválida o superior al stock disponible (${Number(product.stock_actual) - alreadyAdded}).`);
    }
  });

  document.getElementById('form-new-salida').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (newSalidaAddedProducts.length === 0) {
      alert('Debe agregar al menos un producto a la salida.');
      return;
    }

    const payload = {
      area_servicio: document.getElementById('salida-area').value,
      fecha: document.getElementById('salida-fecha').value,
      tipo_salida: document.getElementById('salida-tipo').value,
      numero_documento: document.getElementById('salida-doc').value,
      observacion: document.getElementById('salida-obs').value,
      items: newSalidaAddedProducts
    };

    try {
      if (newSalidaAttachment) {
        payload.documento_pdf = await readSalidaPdf(newSalidaAttachment);
      }
    } catch (error) {
      alert('No se pudo leer el PDF seleccionado.');
      return;
    }

    const response = await fetch('/api/salidas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      alert(result.error || 'No se pudo registrar la salida.');
      return;
    }

    newSalidaAddedProducts = [];
    newSalidaFormState = {};
    newSalidaAttachment = null;
    showSuccessModal('Salida guardada correctamente');
  });
}

function readSalidaPdf(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const separator = result.indexOf(',');
      if (separator < 0) {
        reject(new Error('Formato PDF no válido'));
        return;
      }
      resolve({
        name: file.name,
        contentType: 'application/pdf',
        data: result.slice(separator + 1)
      });
    };
    reader.onerror = () => reject(reader.error || new Error('No se pudo leer el archivo'));
    reader.readAsDataURL(file);
  });
}

function removeSalidaItem(i) {
  newSalidaFormState = {
    area: document.getElementById('salida-area').value,
    fecha: document.getElementById('salida-fecha').value,
    tipo: document.getElementById('salida-tipo').value,
    documento: document.getElementById('salida-doc').value,
    observacion: document.getElementById('salida-obs').value
  };
  newSalidaAddedProducts.splice(i, 1);
  openNuevaSalidaModal();
}

function cancelNuevaSalida() {
  newSalidaAddedProducts = [];
  newSalidaFormState = {};
  newSalidaAttachment = null;
  closeModal();
}

