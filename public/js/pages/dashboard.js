// ================= 1. VISTA DASHBOARD =================
async function renderDashboard(container) {
  try {
    const [dashboardResponse, productsResponse, parametersResponse] = await Promise.all([
      fetch('/api/dashboard'),
      fetch('/api/productos'),
      fetch('/api/config/parametros')
    ]);
    if (![dashboardResponse, productsResponse, parametersResponse].every(response => response.ok)) {
      throw new Error('No se pudo cargar el resumen del inventario');
    }
    const data = await dashboardResponse.json();
    const prods = await productsResponse.json();
    const parameters = await parametersResponse.json();
    const expiryDays = getExpiryAlertDays(parameters);

    const catCounts = {};
    prods.forEach(p => {
      const c = p.categoria || 'Otros';
      catCounts[c] = (catCounts[c] || 0) + 1;
    });

    const total = data.total_registrados || prods.length;
    const disp = data.disponibles || 0;
    const bajo = data.stock_bajo || 0;
    const agot = data.agotados || 0;
    const categoryEntries = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
    const maxCategoryCount = Math.max(1, ...categoryEntries.map(([, count]) => count));
    const dispPct = total ? Math.round(disp / total * 100) : 0;
    const lowPct = total ? Math.round(bajo / total * 100) : 0;
    const outPct = total ? Math.max(0, 100 - dispPct - lowPct) : 0;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <div class="page-subtitle">Bienvenido, ${currentUser ? `${currentUser.nombres} ${currentUser.apellidos}` : ''} • Resumen del estado actual del almacén.</div>
        </div>
      </div>

      <!-- Stat Cards -->
      <div class="stat-cards-grid">
        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Productos registrados</span>
            <iconify-icon class="stat-card-icon" icon="lucide:package"></iconify-icon>
          </div>
          <div>
            <div class="stat-card-number">${total}</div>
            <div class="stat-card-desc">Total catálogo</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Productos disponibles</span>
            <iconify-icon class="stat-card-icon" icon="lucide:clock" style="color:#0284c7"></iconify-icon>
          </div>
          <div>
            <div class="stat-card-number">${disp}</div>
            <div class="stat-card-desc">Stock en nivel óptimo</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Productos con stock bajo</span>
            <iconify-icon class="stat-card-icon" icon="lucide:triangle-exclamation-point" style="color:#f59e0b"></iconify-icon>
          </div>
          <div>
            <div class="stat-card-number">${bajo}</div>
            <div class="stat-card-desc">Requiere reabastecimiento</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-card-header">
            <span class="stat-card-title">Productos agotados</span>
            <iconify-icon class="stat-card-icon" icon="lucide:circle-exclamation-point" style="color:#ef4444"></iconify-icon>
          </div>
          <div>
            <div class="stat-card-number">${agot}</div>
            <div class="stat-card-desc">Atención inmediata necesaria</div>
          </div>
        </div>
      </div>

      <!-- Fila de Gráficos -->
      <div class="dashboard-grid-2">
        <div class="dash-box">
          <div class="dash-box-title">Estado del inventario</div>
          <div class="donut-chart-container">
            <div class="donut-svg-wrapper">
              <svg width="140" height="140" viewBox="0 0 42 42" class="donut">
                <circle class="donut-hole" cx="21" cy="21" r="15.915" fill="#fff"></circle>
                <circle class="donut-ring" cx="21" cy="21" r="15.915" fill="transparent" stroke="#e0f2fe" stroke-width="5"></circle>
                <circle class="donut-segment" cx="21" cy="21" r="15.915" fill="transparent" stroke="#243b53" stroke-width="5" stroke-dasharray="${dispPct} ${100 - dispPct}" stroke-dashoffset="25"></circle>
                <circle class="donut-segment" cx="21" cy="21" r="15.915" fill="transparent" stroke="#64b5f6" stroke-width="5" stroke-dasharray="${lowPct} ${100 - lowPct}" stroke-dashoffset="${25 - dispPct}"></circle>
                <circle class="donut-segment" cx="21" cy="21" r="15.915" fill="transparent" stroke="#90caf9" stroke-width="5" stroke-dasharray="${outPct} ${100 - outPct}" stroke-dashoffset="${25 - dispPct - lowPct}"></circle>
              </svg>
              <div class="donut-center-text">
                <div class="donut-number">${total}</div>
                <div class="donut-label">Total</div>
              </div>
            </div>
            <div class="donut-legend">
              <div class="legend-item"><span class="legend-dot" style="background: #243b53;"></span> Disponibles (${disp} - ${dispPct}%)</div>
              <div class="legend-item"><span class="legend-dot" style="background: #64b5f6;"></span> Stock bajo (${bajo} - ${lowPct}%)</div>
              <div class="legend-item"><span class="legend-dot" style="background: #90caf9;"></span> Agotados (${agot} - ${outPct}%)</div>
            </div>
          </div>
        </div>

        <div class="dash-box">
          <div class="dash-box-title">Productos por categoría</div>
          <div>
            ${categoryEntries.map(([category, count]) => `
              <div class="cat-progress-item">
                <div class="cat-progress-header"><span>${category}</span><span>${count}</span></div>
                <div class="progress-track"><div class="progress-bar-fill" style="width: ${Math.round(count / maxCategoryCount * 100)}%;"></div></div>
              </div>
            `).join('') || '<div style="font-size:12px; color:#64748b;">No hay categorías registradas.</div>'}
          </div>
        </div>
      </div>

      <!-- Fila de Listas Alertas y Últimos Movimientos -->
      <div class="dashboard-grid-2">
        <div class="dash-box">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
            <div class="dash-box-title" style="margin-bottom:0;">Alertas de inventario</div>
            <a href="#" style="font-size:12px; color:#2d556e; font-weight:600; text-decoration:none;" onclick="event.preventDefault(); navigateTo('alertas')">Ver todas</a>
          </div>
          <div>
            ${prods.map(p => ({ ...p, alerta: getInventoryAlertStatus(p, expiryDays) })).filter(p => p.alerta !== 'Disponible' && isInventoryAlertEnabled(p.alerta)).slice(0, 3).map(p => `
              <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-weight: 600; color: #1e293b; font-size: 13px;">${p.nombre}</div>
                  <div style="font-size: 12px; color: #64748b;">${p.codigo}</div>
                </div>
                <div>
                  <span class="badge ${p.alerta === 'Vencido' ? 'badge-agotado' : p.alerta === 'Stock crítico' ? 'badge-stock-critico' : 'badge-stock-bajo'}">
                    ${p.alerta}
                  </span>
                </div>
              </div>
            `).join('') || '<div style="font-size:12px; color:#64748b;">No hay alertas de inventario.</div>'}
          </div>
        </div>

        <div class="dash-box">
          <div class="dash-box-title">Últimos movimientos</div>
          <table class="data-table" style="font-size: 12px;">
            <thead>
              <tr>
                <th style="padding: 8px;">Fecha</th>
                <th style="padding: 8px;">Producto</th>
                <th style="padding: 8px;">Tipo</th>
                <th style="padding: 8px;">Cant.</th>
                <th style="padding: 8px;">Usuario</th>
              </tr>
            </thead>
            <tbody>
              ${(data.ultimos_movimientos || []).map(m => `
                <tr>
                  <td style="padding: 8px;">${formatUserDate(m.fecha_hora)}</td>
                  <td style="padding: 8px; font-weight: 500;">${m.producto}</td>
                  <td style="padding: 8px;">${m.tipo}</td>
                  <td style="padding: 8px; font-weight: 600; color: ${m.cantidad > 0 ? '#059669' : '#dc2626'}">
                    ${m.cantidad > 0 ? '+' : ''}${m.cantidad}
                  </td>
                  <td style="padding: 8px; color: #64748b;">${m.registrado_por}</td>
                </tr>
              `).join('') || '<tr><td colspan="5" style="padding:8px; text-align:center;">Sin movimientos registrados</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div style="color:red;">Error al cargar dashboard: ${err.message}</div>`;
  }
}

