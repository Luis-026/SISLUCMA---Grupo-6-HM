function escapeEntradaHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function displayEntradaDate(value) {
  return formatUserDate(value);
}

function entradaHasDownloadablePdf(entry) {
  return Boolean(entry.documento_pdf &&
    typeof entry.documento_pdf === 'object' &&
    entry.documento_pdf.storageName);
}

async function renderEntradas(container) {
  try {
    const [entriesResponse, providersResponse] = await Promise.all([
      fetch('/api/entradas'),
      fetch('/api/proveedores')
    ]);
    if (!entriesResponse.ok || !providersResponse.ok) {
      throw new Error('No se pudieron cargar las entradas y proveedores.');
    }
    const [entries, providers] = await Promise.all([
      entriesResponse.json(),
      providersResponse.json()
    ]);
    const providerNames = [...new Set([
      ...providers.filter(provider => provider.estado === 'Activo').map(provider => provider.nombre),
      ...entries.map(entry => entry.proveedor).filter(Boolean)
    ])].sort((a, b) => a.localeCompare(b, 'es'));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Entradas</h1>
          <div class="page-subtitle">Registra y consulta las entradas de productos al inventario.</div>
        </div>
        <button class="btn-header-action" id="btn-nueva-entrada" type="button">
          <iconify-icon icon="lucide:plus" width="16" height="16"></iconify-icon>
          Nueva Entrada
        </button>
      </div>

      <div class="filter-card">
        <div class="filter-input-search">
          <iconify-icon icon="lucide:search" width="16" height="16"></iconify-icon>
          <input type="search" id="entrada-search" placeholder="Buscar documento, proveedor o producto...">
        </div>
        <div class="filter-select-group">
          <label for="entrada-fecha-desde">Fecha desde</label>
          <input type="date" id="entrada-fecha-desde">
        </div>
        <div class="filter-select-group">
          <label for="entrada-fecha-hasta">Fecha hasta</label>
          <input type="date" id="entrada-fecha-hasta">
        </div>
        <div class="filter-select-group">
          <label for="entrada-proveedor">Proveedor</label>
          <select id="entrada-proveedor">
            <option value="">Todos</option>
            ${providerNames.map(name => `<option value="${escapeEntradaHtml(name)}">${escapeEntradaHtml(name)}</option>`).join('')}
          </select>
        </div>
        <div class="filter-actions">
          <button class="btn-filter" id="entrada-aplicar-filtros" type="button">Aplicar filtros</button>
          <button class="btn-clear" id="entrada-limpiar-filtros" type="button">Limpiar</button>
        </div>
      </div>
      <div id="entrada-error" role="alert" style="color:#b91c1c; margin:-12px 0 16px;"></div>

      <div class="table-card">
        <table class="data-table">
          <thead>
            <tr>
              <th>N° entrada</th>
              <th>Fecha de entrada</th>
              <th>Proveedor</th>
              <th>N° documento</th>
              <th>Total de productos</th>
              <th>Registrado por</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody id="entrada-table-body"></tbody>
        </table>
        <div class="pagination-wrapper" id="entrada-pagination"></div>
      </div>
    `;

    const renderRows = items => {
      const body = document.getElementById('entrada-table-body');
      body.innerHTML = items.map(entry => `
        <tr>
          <td style="font-weight:600;">${escapeEntradaHtml(entry.numero || '—')}</td>
          <td>${escapeEntradaHtml(displayEntradaDate(entry.fecha))}</td>
          <td>${escapeEntradaHtml(entry.proveedor || '—')}</td>
          <td>${escapeEntradaHtml(entry.numero_documento || '—')}</td>
          <td style="font-weight:700;">${escapeEntradaHtml(entry.total_productos == null ? 0 : entry.total_productos)}</td>
          <td>${escapeEntradaHtml(entry.registrado_por || '—')}</td>
          <td>
            <div class="action-icons">
              <button class="action-btn" type="button" title="Ver detalle" aria-label="Ver detalle" onclick="viewEntradaDetail(${Number(entry.id)})">
                <iconify-icon icon="lucide:eye" width="16" height="16"></iconify-icon>
              </button>
              ${entradaHasDownloadablePdf(entry) ? `
                <a class="action-btn" title="Descargar comprobante" aria-label="Descargar comprobante" href="/api/entradas/${Number(entry.id)}/documento">
                  <iconify-icon icon="lucide:download" width="16" height="16"></iconify-icon>
                </a>
              ` : ''}
            </div>
          </td>
        </tr>
      `).join('');
      paginateTable('entrada-table-body', 'entrada-pagination');
    };

    const loadFilteredEntries = async () => {
      const params = new URLSearchParams();
      const search = document.getElementById('entrada-search').value.trim();
      const from = document.getElementById('entrada-fecha-desde').value;
      const until = document.getElementById('entrada-fecha-hasta').value;
      const provider = document.getElementById('entrada-proveedor').value;
      if (search) params.set('q', search);
      if (from) params.set('fecha_desde', from);
      if (until) params.set('fecha_hasta', until);
      if (provider) params.set('proveedor', provider);

      const response = await fetch(`/api/entradas?${params.toString()}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudieron filtrar las entradas.');
      renderRows(result);
      document.getElementById('entrada-error').textContent = '';
    };

    document.getElementById('btn-nueva-entrada').addEventListener('click', openNuevaEntradaModal);
    document.getElementById('entrada-aplicar-filtros').addEventListener('click', () => {
      loadFilteredEntries().catch(error => {
        document.getElementById('entrada-error').textContent = error.message;
      });
    });
    document.getElementById('entrada-search').addEventListener('keydown', event => {
      if (event.key === 'Enter') loadFilteredEntries().catch(error => {
        document.getElementById('entrada-error').textContent = error.message;
      });
    });
    document.getElementById('entrada-limpiar-filtros').addEventListener('click', () => {
      document.getElementById('entrada-search').value = '';
      document.getElementById('entrada-fecha-desde').value = '';
      document.getElementById('entrada-fecha-hasta').value = '';
      document.getElementById('entrada-proveedor').value = '';
      loadFilteredEntries().catch(error => {
        document.getElementById('entrada-error').textContent = error.message;
      });
    });
    renderRows(entries);
  } catch (error) {
    container.innerHTML = `<div role="alert" style="color:#b91c1c;">Error al cargar las entradas: ${escapeEntradaHtml(error.message)}</div>`;
  }
}

async function viewEntradaDetail(id) {
  try {
    const response = await fetch('/api/entradas');
    const entries = await response.json();
    if (!response.ok) throw new Error(entries.error || 'No se pudo cargar el detalle.');
    const entry = entries.find(item => item.id === Number(id));
    if (!entry) throw new Error('No se encontró la entrada solicitada.');

    const downloadablePdf = entradaHasDownloadablePdf(entry) ? entry.documento_pdf : null;
    const documentName = downloadablePdf
      ? downloadablePdf.name
      : (typeof entry.documento_pdf === 'string' ? entry.documento_pdf : 'Sin archivo adjunto');
    const content = `
      <div class="modal-header">
        <div class="modal-title">Detalle de entrada</div>
        <button class="modal-close" type="button" onclick="closeModal()" aria-label="Cerrar">×</button>
      </div>
      <div class="modal-section-title">Información de la entrada</div>
      <div class="detail-key-value-list" style="grid-template-columns: 140px 1fr 140px 1fr;">
        <div class="detail-label">N° de entrada</div><div class="detail-value">${escapeEntradaHtml(entry.numero || '—')}</div>
        <div class="detail-label">N° de documento</div><div class="detail-value">${escapeEntradaHtml(entry.numero_documento || '—')}</div>
        <div class="detail-label">Fecha de entrada</div><div class="detail-value">${escapeEntradaHtml(displayEntradaDate(entry.fecha))}</div>
        <div class="detail-label">Tipo de documento</div><div class="detail-value">${escapeEntradaHtml(entry.tipo_documento || '—')}</div>
        <div class="detail-label">Proveedor</div><div class="detail-value">${escapeEntradaHtml(entry.proveedor || '—')}</div>
        <div class="detail-label">Registrado por</div><div class="detail-value">${escapeEntradaHtml(entry.registrado_por || '—')}</div>
        <div class="detail-label">Observación</div><div class="detail-value" style="grid-column:span 3;">${escapeEntradaHtml(entry.observacion || '—')}</div>
      </div>
      <div class="modal-section-title">Productos de la entrada</div>
      <div style="overflow-x:auto; margin-bottom:20px;">
        <table class="data-table" style="font-size:12px;">
          <thead>
            <tr>
              <th>#</th><th>Producto</th><th>Cantidad</th><th>Unidad</th><th>Descripción</th><th>Marca</th><th>Ubicación</th>
            </tr>
          </thead>
          <tbody>
            ${(entry.items || []).map((item, index) => `
              <tr>
                <td>${index + 1}</td>
                <td style="font-weight:600;">${escapeEntradaHtml(item.producto || '—')}</td>
                <td>${escapeEntradaHtml(item.cantidad == null ? '—' : item.cantidad)}</td>
                <td>${escapeEntradaHtml(item.unidad || '—')}</td>
                <td>${escapeEntradaHtml(item.descripcion || '—')}</td>
                <td>${escapeEntradaHtml(item.marca || '—')}</td>
                <td>${escapeEntradaHtml(item.ubicacion || '—')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="modal-section-title">Documento / comprobante</div>
      <div class="pdf-preview-box">
        <div class="pdf-info">
          <iconify-icon icon="lucide:file-text" width="24" height="24"></iconify-icon>
          <div>
            <div style="font-weight:700;">${escapeEntradaHtml(documentName)}</div>
            <div style="font-size:11px; opacity:.9;">${downloadablePdf ? 'PDF adjunto' : (entry.documento_pdf ? 'Referencia histórica sin archivo descargable' : 'No se adjuntó un documento digital')}</div>
          </div>
        </div>
        ${downloadablePdf ? `<a class="btn-view-doc" href="/api/entradas/${Number(entry.id)}/documento">Descargar documento</a>` : ''}
      </div>
      <div class="modal-actions">
        <button class="btn-secondary" type="button" onclick="closeModal()">Cerrar</button>
      </div>
    `;
    openModal(content);
  } catch (error) {
    alert(error.message);
  }
}

let pendingEntryItems = [];
let newEntradaFormState = {};
let newEntradaAttachment = null;
let pendingEntryEditingIndex = null;
let newEntradaActiveCategory = '';

async function openNuevaEntradaModal() {
  try {
    const endpoints = [
      '/api/productos?estado=Activo',
      '/api/proveedores?estado=Activo',
      '/api/config/unidades',
      '/api/config/ubicaciones'
    ];
    const responses = await Promise.all(endpoints.map(endpoint => fetch(endpoint)));
    const data = await Promise.all(responses.map(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudieron cargar los catálogos.');
      return result;
    }));
    const [products, providers, units, locations] = data;
    const activeProducts = products.filter(product => product.estado === 'Activo');
    const activeProviders = providers.filter(provider => provider.estado === 'Activo');
    const activeUnits = units.filter(unit => unit.estado !== 'Inactivo');
    const activeLocations = locations.filter(location => location.estado !== 'Inactivo');
    if (activeProviders.length === 0 || activeProducts.length === 0 || activeLocations.length === 0) {
      throw new Error('Se requiere al menos un proveedor, producto y ubicación activos para registrar entradas.');
    }

    const today = new Date();
    const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const categoryForProduct = product => String(product.categoria || 'Otros bienes').trim();
    const categories = [...new Set(activeProducts.map(categoryForProduct))].sort((a, b) => a.localeCompare(b, 'es'));
    const initialProduct = activeProducts.find(product => product.id === Number(newEntradaFormState.producto_id));
    const requestedCategory = newEntradaFormState.categoria || (initialProduct && categoryForProduct(initialProduct)) || newEntradaActiveCategory;
    newEntradaActiveCategory = categories.includes(requestedCategory) ? requestedCategory : categories[0];
    const productLabel = product => product.codigo ? `${product.codigo} - ${product.nombre}` : product.nombre;
    const providerOptions = activeProviders.map(provider =>
      `<option value="${Number(provider.id)}">${escapeEntradaHtml(provider.nombre)}</option>`
    ).join('');
    const categoryTabs = categories.map(category => `
      <button class="entrada-category-tab${category === newEntradaActiveCategory ? ' active' : ''}" type="button"
        role="tab" aria-selected="${category === newEntradaActiveCategory}" data-entrada-category="${escapeEntradaHtml(category)}">
        ${escapeEntradaHtml(category)}
      </button>
    `).join('');
    const locationOptions = activeLocations.map(location =>
      `<option value="${escapeEntradaHtml(location.nombre)}">${escapeEntradaHtml(location.nombre)}</option>`
    ).join('');

    const content = `
      <div class="modal-header">
        <div class="modal-title">Entradas</div>
        <button class="modal-close" type="button" onclick="cancelNuevaEntrada()" aria-label="Cerrar">×</button>
      </div>
      <p class="page-subtitle entrada-modal-subtitle">Registra y consulta las entradas de productos al almacén.</p>
      <form id="form-new-entrada">
        <div class="entrada-category-tabs" role="tablist" aria-label="Categorías de productos">
          ${categoryTabs}
        </div>

        <div class="entrada-document-grid">
          <div class="form-group entrada-product-search">
            <label for="entrada-producto">Buscar material por nombre</label>
            <input id="entrada-producto" class="form-control" type="search" list="entrada-product-options"
              placeholder="Buscar material por nombre..." autocomplete="off">
            <datalist id="entrada-product-options"></datalist>
          </div>
          <div class="form-group">
            <label for="entrada-numero-documento">N° Guía / documento *</label>
            <input id="entrada-numero-documento" class="form-control" type="text" maxlength="80" required>
          </div>
          <div class="form-group">
            <label for="entrada-fecha-form">Fecha *</label>
            <input id="entrada-fecha-form" class="form-control" type="date" required>
          </div>
          <div class="form-group">
            <label for="entrada-proveedor-form">Proveedor *</label>
            <select id="entrada-proveedor-form" class="form-control" required>
              <option value="">Seleccione proveedor</option>${providerOptions}
            </select>
          </div>
          <div class="form-group">
            <label for="entrada-tipo-documento">Tipo de documento *</label>
            <select id="entrada-tipo-documento" class="form-control" required>
              <option value="">Seleccione tipo</option>
              <option>Factura</option>
              <option>Boleta</option>
              <option>Guía de Remisión</option>
            </select>
          </div>
        </div>

        <section class="entrada-material-card" aria-labelledby="entrada-material-title">
          <h3 id="entrada-material-title">Datos del material</h3>
          <div id="entrada-material-description" class="entrada-material-description" aria-live="polite">
            Seleccione un producto de la categoría.
          </div>
          <div class="entrada-material-fields">
            <div class="form-group">
              <label for="entrada-cantidad">Cantidad *</label>
              <input id="entrada-cantidad" class="form-control" type="number" min="0.001" step="any" value="1">
            </div>
            <div class="form-group">
              <label for="entrada-unidad">Unidad *</label>
              <select id="entrada-unidad" class="form-control"></select>
            </div>
            <div class="form-group">
              <label for="entrada-marca">Marca</label>
              <input id="entrada-marca" class="form-control" type="text" maxlength="100" placeholder="Sin especificar">
              <small>Si no conoce la marca, use Sin especificar.</small>
            </div>
            <div class="form-group">
              <label for="entrada-ubicacion">Ubicación *</label>
              <select id="entrada-ubicacion" class="form-control">${locationOptions}</select>
            </div>
          </div>
          <div class="entrada-material-actions">
            <button type="button" class="btn-primary-dark entrada-add-item" id="btn-add-entrada-item">
              ${pendingEntryEditingIndex === null ? 'Agregar a la tabla' : 'Actualizar producto'}
            </button>
          </div>
        </section>

        <section class="entrada-pending-card" aria-labelledby="entrada-pending-title">
          <div class="entrada-pending-heading">
            <div>
              <h3 id="entrada-pending-title">Productos pendientes</h3>
              <p>Revise los productos que se incluirán en este ingreso.</p>
            </div>
            <span class="entrada-pending-count">${pendingEntryItems.length} ${pendingEntryItems.length === 1 ? 'producto' : 'productos'}</span>
          </div>
          <div class="entrada-pending-table-wrap">
            <table class="data-table entrada-pending-table">
              <thead>
                <tr><th>Producto</th><th>Cantidad</th><th>Unidad de ingreso</th><th>Descripción</th><th>Marca</th><th>Ubicación</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                ${pendingEntryItems.length ? pendingEntryItems.map((item, index) => `
                  <tr>
                    <td style="font-weight:600;">${escapeEntradaHtml(item.producto)}</td>
                    <td>${escapeEntradaHtml(item.cantidad)}</td>
                    <td>${escapeEntradaHtml(item.unidad)}</td>
                    <td>${escapeEntradaHtml(item.descripcion || '—')}</td>
                    <td>${escapeEntradaHtml(item.marca || 'Sin especificar')}</td>
                    <td>${escapeEntradaHtml(item.ubicacion)}</td>
                    <td class="entrada-item-actions">
                      <button type="button" class="entrada-edit-item" onclick="editPendingEntryItem(${index})">Editar</button>
                      <button type="button" class="entrada-remove-item" onclick="removePendingItem(${index})">Quitar</button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="7" class="entrada-empty-state">Agregue al menos un producto a la tabla.</td></tr>'}
              </tbody>
            </table>
          </div>
        </section>

        <details class="entrada-optional-fields">
          <summary>Observación y comprobante (opcional)</summary>
          <div class="modal-grid-2">
            <div class="form-group">
              <label for="entrada-observacion">Observación</label>
              <textarea id="entrada-observacion" class="form-control" rows="2" maxlength="500"></textarea>
            </div>
            <div class="form-group">
              <label for="entrada-pdf">Documento PDF</label>
              <input id="entrada-pdf" class="form-control" type="file" accept=".pdf,application/pdf">
              <small>Solo archivos PDF de hasta 5 MB.</small>
              <div id="entrada-pdf-name" class="entrada-pdf-name"></div>
            </div>
          </div>
        </details>

        <div class="entrada-save-row">
          <button type="button" class="btn-secondary" onclick="cancelNuevaEntrada()">Cancelar</button>
          <button type="submit" class="btn-primary-dark" id="btn-save-full-entry" ${pendingEntryItems.length === 0 ? 'disabled' : ''}>Guardar ingreso</button>
        </div>
      </form>
    `;
    openModal(content, 'entry-workflow');

    const dateInput = document.getElementById('entrada-fecha-form');
    const providerInput = document.getElementById('entrada-proveedor-form');
    const typeInput = document.getElementById('entrada-tipo-documento');
    const documentInput = document.getElementById('entrada-numero-documento');
    const observationInput = document.getElementById('entrada-observacion');
    const productInput = document.getElementById('entrada-producto');
    const quantityInput = document.getElementById('entrada-cantidad');
    const unitInput = document.getElementById('entrada-unidad');
    const brandInput = document.getElementById('entrada-marca');
    const locationInput = document.getElementById('entrada-ubicacion');
    dateInput.value = newEntradaFormState.fecha || localToday;
    providerInput.value = newEntradaFormState.proveedor_id || '';
    typeInput.value = newEntradaFormState.tipo_documento || 'Guía de Remisión';
    documentInput.value = newEntradaFormState.numero_documento || '';
    observationInput.value = newEntradaFormState.observacion || '';
    quantityInput.value = newEntradaFormState.cantidad || '1';

    const productList = document.getElementById('entrada-product-options');
    const description = document.getElementById('entrada-material-description');
    const getSelectedProduct = () => activeProducts.find(product =>
      categoryForProduct(product) === newEntradaActiveCategory &&
      productLabel(product) === productInput.value
    );
    const updateProductOptions = () => {
      productList.innerHTML = activeProducts
        .filter(product => categoryForProduct(product) === newEntradaActiveCategory)
        .map(product => `<option value="${escapeEntradaHtml(productLabel(product))}"></option>`)
        .join('');
    };
    const populateItemFields = (product, preferredUnit, preferredLocation, preferredBrand) => {
      if (!product) {
        unitInput.innerHTML = '<option value="">Seleccione un producto</option>';
        locationInput.value = '';
        brandInput.value = '';
        description.textContent = 'Seleccione un producto de la categoría.';
        return;
      }
      const productUnit = String(product.unidad || '').trim();
      const productUnitConfig = activeUnits.find(unit => unit.nombre.toLowerCase() === productUnit.toLowerCase());
      const compatibleUnits = activeUnits.filter(unit =>
        productUnitConfig
          ? String(unit.categoria).toLowerCase() === String(productUnitConfig.categoria).toLowerCase()
          : unit.nombre.toLowerCase() === productUnit.toLowerCase()
      );
      if (productUnit && !compatibleUnits.some(unit => unit.nombre.toLowerCase() === productUnit.toLowerCase())) {
        compatibleUnits.unshift({ nombre: productUnit });
      }
      unitInput.innerHTML = compatibleUnits.map(unit =>
        `<option value="${escapeEntradaHtml(unit.nombre)}">${escapeEntradaHtml(unit.nombre)}</option>`
      ).join('');
      unitInput.value = compatibleUnits.some(unit => unit.nombre === preferredUnit)
        ? preferredUnit
        : (compatibleUnits.find(unit => unit.nombre.toLowerCase() === productUnit.toLowerCase()) || compatibleUnits[0] || {}).nombre || '';

      const locationExists = activeLocations.some(location => location.nombre === preferredLocation);
      const productLocation = activeLocations.find(location => location.nombre === product.ubicacion);
      locationInput.value = locationExists
        ? preferredLocation
        : (productLocation || activeLocations[0]).nombre;
      brandInput.value = preferredBrand || product.marca || 'Sin especificar';
      description.textContent = product.descripcion || 'Sin descripción registrada.';
    };

    updateProductOptions();
    const initiallySelectedProduct = activeProducts.find(product => product.id === Number(newEntradaFormState.producto_id));
    if (initiallySelectedProduct) {
      productInput.value = productLabel(initiallySelectedProduct);
      populateItemFields(initiallySelectedProduct, newEntradaFormState.unidad, newEntradaFormState.ubicacion, newEntradaFormState.marca);
    } else {
      populateItemFields(null);
    }
    const preferredProductId = Number(newEntradaFormState.producto_id);
    const preferredItemFields = {
      unidad: newEntradaFormState.unidad,
      ubicacion: newEntradaFormState.ubicacion,
      marca: newEntradaFormState.marca
    };
    if (newEntradaAttachment) {
      document.getElementById('entrada-pdf-name').textContent = newEntradaAttachment.name;
    }

    document.querySelectorAll('[data-entrada-category]').forEach(button => {
      button.addEventListener('click', () => {
        const category = button.dataset.entradaCategory;
        if (category === newEntradaActiveCategory) return;
        newEntradaActiveCategory = category;
        document.querySelectorAll('[data-entrada-category]').forEach(tab => {
          const isActive = tab.dataset.entradaCategory === category;
          tab.classList.toggle('active', isActive);
          tab.setAttribute('aria-selected', String(isActive));
        });
        updateProductOptions();
        productInput.value = '';
        populateItemFields(null);
      });
    });
    productInput.addEventListener('input', () => {
      const selectedProduct = getSelectedProduct();
      const keepPreferredFields = selectedProduct && selectedProduct.id === preferredProductId;
      populateItemFields(
        selectedProduct,
        keepPreferredFields ? preferredItemFields.unidad : '',
        keepPreferredFields ? preferredItemFields.ubicacion : '',
        keepPreferredFields ? preferredItemFields.marca : ''
      );
    });
    document.getElementById('entrada-pdf').addEventListener('change', event => {
      const file = event.target.files[0];
      newEntradaAttachment = null;
      document.getElementById('entrada-pdf-name').textContent = '';
      if (!file) return;
      if (!/\.pdf$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
        alert('Seleccione un archivo PDF válido de hasta 5 MB.');
        event.target.value = '';
        return;
      }
      newEntradaAttachment = file;
      document.getElementById('entrada-pdf-name').textContent = file.name;
    });

    document.getElementById('btn-add-entrada-item').addEventListener('click', () => {
      const product = getSelectedProduct();
      const quantity = Number(quantityInput.value);
      if (!product || !Number.isFinite(quantity) || quantity <= 0 ||
          !unitInput.value || !locationInput.value) {
        alert('Seleccione un material, una cantidad válida, unidad y ubicación.');
        return;
      }
      const duplicateIndex = pendingEntryItems.findIndex(item => item.producto_id === product.id);
      if (duplicateIndex >= 0 && duplicateIndex !== pendingEntryEditingIndex) {
        alert('Ese producto ya está agregado; edite la línea existente para cambiar su cantidad.');
        return;
      }

      newEntradaFormState = {
        proveedor_id: providerInput.value,
        fecha: dateInput.value,
        tipo_documento: typeInput.value,
        numero_documento: documentInput.value,
        observacion: observationInput.value,
        categoria: newEntradaActiveCategory,
        producto_id: '',
        cantidad: '1',
        marca: ''
      };
      const entryItem = {
        producto_id: product.id,
        producto: product.nombre,
        categoria: categoryForProduct(product),
        cantidad: quantity,
        unidad: unitInput.value,
        ubicacion: locationInput.value,
        descripcion: product.descripcion || '',
        marca: brandInput.value.trim() || 'Sin especificar'
      };
      if (pendingEntryEditingIndex === null) pendingEntryItems.push(entryItem);
      else pendingEntryItems[pendingEntryEditingIndex] = entryItem;
      pendingEntryEditingIndex = null;
      openNuevaEntradaModal();
    });

    document.getElementById('form-new-entrada').addEventListener('submit', async event => {
      event.preventDefault();
      if (!providerInput.value || !dateInput.value || !typeInput.value || !documentInput.value.trim()) {
        alert('Complete proveedor, fecha y datos del documento.');
        return;
      }
      if (pendingEntryItems.length === 0) {
        alert('Agregue al menos un producto a la entrada.');
        return;
      }
      const button = document.getElementById('btn-save-full-entry');
      button.disabled = true;
      button.textContent = 'Guardando...';
      const payload = {
        proveedor_id: Number(providerInput.value),
        fecha: dateInput.value,
        tipo_documento: typeInput.value,
        numero_documento: documentInput.value.trim(),
        observacion: observationInput.value.trim(),
        items: pendingEntryItems
      };
      try {
        if (newEntradaAttachment) payload.documento_pdf = await readEntradaPdf(newEntradaAttachment);
        const response = await fetch('/api/entradas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudo registrar la entrada.');
        pendingEntryItems = [];
        newEntradaFormState = {};
        newEntradaAttachment = null;
        pendingEntryEditingIndex = null;
        newEntradaActiveCategory = '';
        showSuccessModal('Entrada guardada correctamente');
      } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = 'Guardar entrada';
      }
    });
  } catch (error) {
    alert(error.message);
  }
}

function editPendingEntryItem(index) {
  const item = pendingEntryItems[index];
  if (!item) return;
  newEntradaFormState = {
    proveedor_id: document.getElementById('entrada-proveedor-form').value,
    fecha: document.getElementById('entrada-fecha-form').value,
    tipo_documento: document.getElementById('entrada-tipo-documento').value,
    numero_documento: document.getElementById('entrada-numero-documento').value,
    observacion: document.getElementById('entrada-observacion').value,
    categoria: item.categoria || newEntradaActiveCategory,
    producto_id: String(item.producto_id),
    cantidad: String(item.cantidad),
    unidad: item.unidad,
    ubicacion: item.ubicacion,
    marca: item.marca || ''
  };
  pendingEntryEditingIndex = index;
  openNuevaEntradaModal();
}

function removePendingItem(index) {
  pendingEntryItems.splice(index, 1);
  if (pendingEntryEditingIndex === index) pendingEntryEditingIndex = null;
  else if (pendingEntryEditingIndex !== null && pendingEntryEditingIndex > index) pendingEntryEditingIndex -= 1;
  newEntradaFormState = {
    proveedor_id: document.getElementById('entrada-proveedor-form').value,
    fecha: document.getElementById('entrada-fecha-form').value,
    tipo_documento: document.getElementById('entrada-tipo-documento').value,
    numero_documento: document.getElementById('entrada-numero-documento').value,
    observacion: document.getElementById('entrada-observacion').value,
    categoria: newEntradaActiveCategory,
    cantidad: '1'
  };
  openNuevaEntradaModal();
}

function cancelNuevaEntrada() {
  pendingEntryItems = [];
  newEntradaFormState = {};
  newEntradaAttachment = null;
  pendingEntryEditingIndex = null;
  newEntradaActiveCategory = '';
  closeModal();
}

function readEntradaPdf(file) {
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
