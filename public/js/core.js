// app.js - Lógica completa de navegación, formularios, modales y llamadas API para SISLUCMA
let currentView = 'dashboard';
let currentUser = null;
let activeThemeChoice = 'light';
const DEFAULT_PREFERENCES = {
  theme: 'light',
  lowStockAlerts: true,
  expiringAlerts: true,
  expiredAlerts: true,
  language: 'es',
  dateFormat: 'DD/MM/YYYY',
  timeFormat: '24h'
};
let currentPreferences = { ...DEFAULT_PREFERENCES };

const APP_TRANSLATIONS = {
  'Dashboard': 'Dashboard',
  'Inventario': 'Inventory',
  'Productos': 'Products',
  'Proveedores': 'Suppliers',
  'Entradas': 'Stock entries',
  'Salidas': 'Stock exits',
  'Movimientos': 'Movements',
  'Alertas': 'Alerts',
  'Usuarios': 'Users',
  'Configuración': 'Settings',
  'Cerrar Sesión': 'Log out',
  'Sistema de Inventario - Centro de Salud': 'Inventory System - Health Center',
  'Perfil de usuario': 'User profile',
  'Visualiza y actualiza tu información personal.': 'View and update your personal information.',
  'Información personal': 'Personal information',
  'Secciones del perfil': 'Profile sections',
  'Preferencias': 'Preferences',
  'Personaliza la configuración de tu experiencia en el sistema.': 'Customize your experience in the system.',
  'Apariencia': 'Appearance',
  'Tema': 'Theme',
  'Sistema usa una paleta propia de SISLUCMA, independiente de la configuración de tu dispositivo.': 'System uses its own SISLUCMA palette, independent of your device settings.',
  'Claro': 'Light',
  'Oscuro': 'Dark',
  'Sistema': 'System',
  'Notificaciones': 'Notifications',
  'Alertas de stock bajo': 'Low stock alerts',
  'Productos próximos a vencer': 'Products nearing expiration',
  'Productos vencidos': 'Expired products',
  'Idioma y formato': 'Language and format',
  'Idioma': 'Language',
  'Español': 'Spanish',
  'Inglés': 'English',
  'DD/MM/AAAA': 'DD/MM/YYYY',
  'MM/DD/AAAA': 'MM/DD/YYYY',
  'AAAA-MM-DD': 'YYYY-MM-DD',
  'Formato de fecha': 'Date format',
  'Formato de hora': 'Time format',
  '24 horas': '24-hour',
  '12 horas': '12-hour',
  'Guardar cambios': 'Save changes',
  'Cambiar contraseña': 'Change password',
  'Contraseña actual *': 'Current password *',
  'Nueva contraseña (mínimo 12 caracteres) *': 'New password (at least 12 characters) *',
  'Confirmar nueva contraseña *': 'Confirm new password *',
  'Actualizar contraseña': 'Update password',
  'Nombres *': 'First name *',
  'Apellidos *': 'Last name *',
  'Correo electrónico *': 'Email *',
  'Correo electrónico': 'Email',
  'Área/Servicio': 'Department/Service',
  'Rol': 'Role',
  'DNI': 'ID number',
  'Administrador': 'Administrator',
  'Almacenero': 'Storekeeper',
  'Usuario': 'User',
  'Bienvenido': 'Welcome',
  'Resumen del estado actual del almacén.': 'Current inventory summary.',
  'Consulta el stock actual de los productos del centro de salud.': 'View current stock levels for health center products.',
  'Productos en total': 'Total products',
  'Activos': 'Active products',
  'Inactivos': 'Inactive products',
  'Categorías': 'Categories',
  'Stock mínimo': 'Minimum stock',
  'Almacén': 'Warehouse',
  'Gestiona el catálogo de productos del centro de salud.': 'Manage the health center product catalog.',
  'Nuevo Producto': 'New product',
  'Gestiona el catálogo de Proveedores del centro de salud.': 'Manage the health center supplier catalog.',
  'Nuevo Proveedor': 'New supplier',
  'Proveedores en total': 'Total suppliers',
  'Personas de contacto': 'Contact persons',
  'Teléfono': 'Phone',
  'Unidad de medida': 'Unit of measure',
  'RUC': 'Tax ID',
  'Registra y consulta las entradas de productos al inventario.': 'Record and review stock entries.',
  'Registra y consulta las salidas de productos al inventario.': 'Record and review stock exits.',
  'Consulta el historial de entradas y salidas de productos del inventario.': 'Review the history of inventory entries and exits.',
  'Fecha desde...': 'From date...',
  'Fecha hasta...': 'To date...',
  'Fecha y Hora': 'Date and time',
  'Área/Proveedor': 'Department/Supplier',
  'Gestión de Usuarios': 'User management',
  'Administra los usuarios del sistema, sus roles y accesos.': 'Manage system users, their roles and access.',
  '+ Nuevo usuario': '+ New user',
  'Administra los parámetros y catálogos del sistema de inventario.': 'Manage inventory system settings and catalogs.',
  '+ Nueva Categoría': '+ New category',
  'Unidades de medida': 'Units of measure',
  'Áreas / Servicios': 'Departments / Services',
  'Ubicaciones internas': 'Internal locations',
  'Parámetros de stock': 'Stock settings',
  'Datos del centro': 'Health center details',
  'Categorías de productos': 'Product categories',
  'Gestiona las categorías utilizadas para clasificar los productos del inventario': 'Manage categories used to classify inventory products',
  'Nombre completo': 'Full name',
  'Descripción': 'Description',
  'Estante A - Fila 2': 'Shelf A - Row 2',
  'Disponibles': 'Available',
  'Agotados': 'Out of stock',
  'Cant.': 'Qty.',
  'Visualiza los productos con stock bajo, próximos a vencer o vencidos.': 'View products with low stock, nearing expiration, or expired.',
  'Abrir menú': 'Open menu',
  'Productos registrados': 'Registered products',
  'Total catálogo': 'Catalog total',
  'Productos disponibles': 'Available products',
  'Stock en nivel óptimo': 'Stock at optimal level',
  'Productos con stock bajo': 'Products with low stock',
  'Requiere reabastecimiento': 'Restocking required',
  'Productos agotados': 'Out-of-stock products',
  'Atención inmediata necesaria': 'Immediate attention required',
  'Estado del inventario': 'Inventory status',
  'Productos por categoría': 'Products by category',
  'Alertas de inventario': 'Inventory alerts',
  'Ver todas': 'View all',
  'Últimos movimientos': 'Recent movements',
  'productos': 'products',
  'Paginación': 'Pagination',
  'Página anterior': 'Previous page',
  'Página siguiente': 'Next page',
  'Fecha': 'Date',
  'Fecha y hora': 'Date and time',
  'Tipo': 'Type',
  'Cantidad': 'Quantity',
  'No hay categorías registradas.': 'No categories registered.',
  'No hay alertas de inventario.': 'No inventory alerts.',
  'Sin movimientos registrados': 'No movements recorded',
  'Stock crítico': 'Critical stock',
  'Stock bajo': 'Low stock',
  'Próximo a vencer': 'Nearing expiration',
  'Vencido': 'Expired',
  'Vencidos': 'Expired',
  'Próximos a vencer': 'Nearing expiration',
  'Todas': 'All',
  'Todos': 'All',
  'Categoría': 'Category',
  'Ubicación': 'Location',
  'Aplicar filtros': 'Apply filters',
  'Limpiar': 'Clear',
  'Buscar por código o nombre del producto...': 'Search by product code or name...',
  'Código': 'Code',
  'Producto': 'Product',
  'Stock Actual': 'Current stock',
  'Stock Mín': 'Minimum stock',
  'Fechas de Vencimiento': 'Expiration dates',
  'Acciones': 'Actions',
  'No hay productos que coincidan con los filtros.': 'No products match the filters.',
  'Detalle de alerta': 'Alert details',
  'Situación de la alerta': 'Alert status',
  'Stock actual': 'Current stock',
  'Stock requerido': 'Required stock',
  'Información del producto': 'Product information',
  'Proveedor': 'Supplier',
  'Fecha de vencimiento': 'Expiration date',
  'Últimos movimientos': 'Recent movements',
  'N° documento': 'Document no.',
  'Registrado por': 'Recorded by',
  'Sin movimientos registrados': 'No movements recorded',
  'Cerrar': 'Close',
  'Entrada': 'Entry',
  'Salida': 'Exit',
  'Activa': 'Active',
  'Activo': 'Active',
  'Inactivo': 'Inactive',
  'Disponible': 'Available',
  'No se encontraron registros.': 'No records found.',
  'Mostrando': 'Showing',
  'Nueva Entrada': 'New stock entry',
  'Nueva Salida': 'New stock exit',
  'Fecha de entrada': 'Entry date',
  'Fecha de salida': 'Exit date',
  'Buscar documento, proveedor o producto...': 'Search document, supplier or product...',
  'Buscar por número de documento, proveedor o producto....': 'Search by document number, supplier or product...',
  'Buscar por nombre, correo o DNI...': 'Search by name, email or ID...',
  'Buscar por nombre o descripción...': 'Search by name or description...',
  'Fecha desde': 'From date',
  'Fecha hasta': 'To date',
  'Proveedor': 'Supplier',
  'Tipo de salida': 'Exit type',
  'Registrado por...': 'Recorded by...',
  'N° entrada': 'Entry no.',
  'N° salida': 'Exit no.',
  'Total de productos': 'Total products',
  'Nombre Completo': 'Full name',
  'Fecha de registro': 'Registration date',
  'Estado': 'Status',
  'Sin archivo adjunto': 'No file attached',
  'Detalle de movimiento': 'Movement details',
  'Información del movimiento': 'Movement information',
  'Tipo de movimiento': 'Movement type',
  'Ubicación y Stock': 'Location and stock',
  'Documento asociado': 'Attached document',
  'Sin resultados': 'No results',
  'Administración': 'Administration',
  'No hay productos registrados.': 'No products registered.',
  'No se encontraron movimientos.': 'No movements found.',
  'Guardado correctamente': 'Saved successfully',
  'Perfil actualizado correctamente': 'Profile updated successfully',
  'Preferencias guardadas correctamente': 'Preferences saved successfully',
  'Continuar': 'Continue',
  'Mostrar contraseña': 'Show password',
  'Ocultar contraseña': 'Hide password'
};

const APP_TRANSLATIONS_ES = Object.fromEntries(
  Object.entries(APP_TRANSLATIONS).map(([spanish, english]) => [english, spanish])
);

function normalizePreferences(preferences = {}) {
  if (!preferences || typeof preferences !== 'object') preferences = {};
  return {
    ...DEFAULT_PREFERENCES,
    ...preferences,
    theme: ['light', 'dark', 'system'].includes(preferences.theme) ? preferences.theme : DEFAULT_PREFERENCES.theme,
    language: ['es', 'en'].includes(preferences.language) ? preferences.language : DEFAULT_PREFERENCES.language,
    dateFormat: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(preferences.dateFormat)
      ? preferences.dateFormat
      : DEFAULT_PREFERENCES.dateFormat,
    timeFormat: ['12h', '24h'].includes(preferences.timeFormat) ? preferences.timeFormat : DEFAULT_PREFERENCES.timeFormat
  };
}

function translateAppValue(value) {
  const text = value.trim();
  if (!text) return value;
  const dictionary = currentPreferences.language === 'en' ? APP_TRANSLATIONS : APP_TRANSLATIONS_ES;
  let translated = dictionary[text];
  if (!translated && currentPreferences.language === 'en') {
    const summary = text.match(/^Bienvenido, (.+) • Resumen del estado actual del almacén\.$/);
    if (summary) translated = `Welcome, ${summary[1]} • Current inventory summary.`;
    const pagination = text.match(/^Mostrando (\d+) - (\d+) de (\d+)$/);
    if (pagination) translated = `Showing ${pagination[1]} - ${pagination[2]} of ${pagination[3]}`;
    const records = text.match(/^Mostrando (\d+) registros?$/);
    if (records) translated = `Showing ${records[1]} records`;
    const alertCount = text.match(/^(Stock crítico|Stock bajo|Próximos a vencer|Vencidos|Todas) \((\d+)\)$/);
    if (alertCount) {
      const status = APP_TRANSLATIONS[alertCount[1]] || alertCount[1];
      translated = `${status} (${alertCount[2]})`;
    }
    const chartLegend = text.match(/^(Disponibles|Stock bajo|Agotados) \((\d+) - (\d+)%\)$/);
    if (chartLegend) {
      const status = APP_TRANSLATIONS[chartLegend[1]] || chartLegend[1];
      translated = `${status} (${chartLegend[2]} - ${chartLegend[3]}%)`;
    }
  }
  if (!translated) return value;
  return value.replace(text, translated);
}

function localizeApp(root = document.body) {
  if (root.nodeType === Node.TEXT_NODE) {
    const translated = translateAppValue(root.nodeValue);
    if (translated !== root.nodeValue) root.nodeValue = translated;
    return;
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node.parentElement && !['SCRIPT', 'STYLE'].includes(node.parentElement.tagName)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    }
  });
  let textNode;
  while ((textNode = walker.nextNode())) {
    const translated = translateAppValue(textNode.nodeValue);
    if (translated !== textNode.nodeValue) textNode.nodeValue = translated;
  }
  if (root.nodeType === Node.ELEMENT_NODE || root === document) {
    const elements = root === document ? [document.documentElement, ...document.body.querySelectorAll('*')] : [root, ...root.querySelectorAll('*')];
    elements.forEach(element => {
      ['placeholder', 'title', 'aria-label'].forEach(attribute => {
        if (element.hasAttribute(attribute)) {
          const value = element.getAttribute(attribute);
          const translated = translateAppValue(value);
          if (translated !== value) element.setAttribute(attribute, translated);
        }
      });
    });
  }
}

function applyApplicationTheme(theme) {
  activeThemeChoice = ['light', 'dark', 'system'].includes(theme) ? theme : 'light';
  document.documentElement.dataset.theme = activeThemeChoice;
  const toggleButton = document.getElementById('theme-toggle-btn');
  if (toggleButton) {
    const nextTheme = activeThemeChoice === 'dark' ? 'light' : 'dark';
    const label = currentPreferences.language === 'en'
      ? `Switch to ${nextTheme} mode`
      : `Cambiar a modo ${nextTheme === 'dark' ? 'oscuro' : 'claro'}`;
    toggleButton.setAttribute('aria-label', label);
    toggleButton.setAttribute('title', label);
    toggleButton.setAttribute('aria-pressed', String(activeThemeChoice === 'dark'));
    toggleButton.querySelector('iconify-icon').setAttribute('icon', nextTheme === 'dark' ? 'lucide:moon' : 'lucide:sun');
  }
}

function applyPreferences(preferences) {
  currentPreferences = normalizePreferences(preferences);
  applyApplicationTheme(currentPreferences.theme);
  document.documentElement.lang = currentPreferences.language;
  localizeApp();
}

async function toggleApplicationTheme() {
  const nextTheme = activeThemeChoice === 'dark' ? 'light' : 'dark';
  const toggleButton = document.getElementById('theme-toggle-btn');
  toggleButton.disabled = true;
  try {
    const response = await fetch('/api/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...currentPreferences, theme: nextTheme })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'No se pudo cambiar el tema');
    currentUser.preferences = result;
    applyPreferences(result);
    const themeSelect = document.getElementById('pref-theme');
    if (themeSelect) themeSelect.value = result.theme;
  } catch (error) {
    alert(error.message || 'No se pudo cambiar el tema');
  } finally {
    toggleButton.disabled = false;
  }
}

function isInventoryAlertEnabled(status) {
  if (status === 'Stock crítico' || status === 'Stock bajo') return currentPreferences.lowStockAlerts;
  if (status === 'Próximo a vencer') return currentPreferences.expiringAlerts;
  if (status === 'Vencido') return currentPreferences.expiredAlerts;
  return true;
}

function formatUserDate(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return '-';
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const local = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!iso && !local) return text;
  const year = iso ? iso[1] : local[3];
  const month = iso ? iso[2] : local[2].padStart(2, '0');
  const day = iso ? iso[3] : local[1].padStart(2, '0');
  if (currentPreferences.dateFormat === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  if (currentPreferences.dateFormat === 'YYYY-MM-DD') return `${year}-${month}-${day}`;
  return `${day}/${month}/${year}`;
}

function formatUserTime(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return String(value || '');
  let hour = Number(match[1]);
  const minute = match[2];
  if (currentPreferences.timeFormat === '12h') {
    const period = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12 || 12;
    return `${hour}:${minute} ${period}`;
  }
  return `${String(hour).padStart(2, '0')}:${minute}`;
}

function formatUserDateTime(value) {
  const text = String(value == null ? '' : value).trim();
  if (!text) return '-';
  const match = text.match(/^(.+?)\s+(\d{1,2}:\d{2}(?::\d{2})?)$/);
  if (!match) return formatUserDate(text);
  return `${formatUserDate(match[1])} ${formatUserTime(match[2])}`;
}

function setupAppLocalization() {
  const observer = new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'characterData') {
        const translated = translateAppValue(record.target.nodeValue);
        if (translated !== record.target.nodeValue) record.target.nodeValue = translated;
      } else if (record.type === 'attributes') {
        const value = record.target.getAttribute(record.attributeName);
        const translated = translateAppValue(value);
        if (translated !== value) record.target.setAttribute(record.attributeName, translated);
      } else {
        record.addedNodes.forEach(node => {
          if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) localizeApp(node);
        });
      }
    });
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['placeholder', 'title', 'aria-label']
  });
}

function parseInventoryDate(value) {
  if (!value) return null;
  const text = String(value).trim();
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const localMatch = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  const parts = isoMatch
    ? [Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3])]
    : localMatch
      ? [Number(localMatch[3]), Number(localMatch[2]) - 1, Number(localMatch[1])]
      : null;
  if (!parts) return null;
  const date = new Date(parts[0], parts[1], parts[2]);
  return Number.isNaN(date.getTime()) ||
    date.getFullYear() !== parts[0] ||
    date.getMonth() !== parts[1] ||
    date.getDate() !== parts[2]
    ? null
    : date;
}

function getInventoryAlertStatus(product, expiryDays) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = parseInventoryDate(product.fecha_vencimiento);
  if (expiry) {
    const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
    if (daysLeft < 0) return 'Vencido';
    if (daysLeft <= expiryDays) return 'Próximo a vencer';
  }
  if (Number(product.stock_actual) <= 0) return 'Stock crítico';
  if (Number(product.stock_actual) <= Number(product.stock_minimo)) return 'Stock bajo';
  return 'Disponible';
}

function getExpiryAlertDays(parameters) {
  const parameter = parameters.find(item => item.nombre === 'Alerta de vencimiento' && item.estado !== 'Inactivo');
  const configuredDays = Number(parameter && parameter.valor);
  return Number.isFinite(configuredDays) && configuredDays >= 0 ? configuredDays : 30;
}

function paginateTable(bodyId, summaryId, requestedPage = 1, pageSize = 8) {
  const tbody = document.getElementById(bodyId);
  const summary = document.getElementById(summaryId);
  let rows = Array.from(tbody.querySelectorAll('tr'));
  let hasEmptyMessage = rows.length === 1 && Boolean(rows[0].querySelector('td[colspan]'));
  if (rows.length === 0) {
    const columnCount = tbody.closest('table').querySelectorAll('thead th').length || 1;
    tbody.innerHTML = `<tr><td colspan="${columnCount}" style="text-align:center;">No se encontraron registros.</td></tr>`;
    rows = Array.from(tbody.querySelectorAll('tr'));
    hasEmptyMessage = true;
  }

  const total = hasEmptyMessage ? 0 : rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Number(requestedPage) || 1), totalPages);
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);
  const pageWindowSize = 5;
  const firstPage = Math.max(1, Math.min(page - Math.floor(pageWindowSize / 2), totalPages - pageWindowSize + 1));
  const lastPage = Math.min(totalPages, firstPage + pageWindowSize - 1);
  const pageButtons = Array.from({ length: lastPage - firstPage + 1 }, (_, index) => {
    const pageNumber = firstPage + index;
    return `<button class="page-btn${pageNumber === page ? ' active' : ''}" type="button" data-page="${pageNumber}" ${pageNumber === page ? 'aria-current="page"' : ''}>${pageNumber}</button>`;
  }).join('');
  rows.forEach((row, index) => {
    row.style.display = hasEmptyMessage || (index >= firstItem - 1 && index < lastItem) ? '' : 'none';
  });

  summary.classList.add('pagination-content');
  summary.innerHTML = `
    <div class="pagination-summary" aria-live="polite">Mostrando ${firstItem} - ${lastItem} de ${total}</div>
    <nav class="pagination-controls" aria-label="Paginación">
      <button class="page-btn page-arrow" type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Página anterior">
        <iconify-icon icon="lucide:chevron-left" width="16" height="16"></iconify-icon>
      </button>
      ${pageButtons}
      <button class="page-btn page-arrow" type="button" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="Página siguiente">
        <iconify-icon icon="lucide:chevron-right" width="16" height="16"></iconify-icon>
      </button>
    </nav>
  `;
  summary.querySelectorAll('button[data-page]').forEach(button => {
    button.addEventListener('click', () => paginateTable(bodyId, summaryId, Number(button.dataset.page), pageSize));
  });
}

let currentConfigTab = 'categorias';
let appState = {
  productos: [],
  proveedores: [],
  entradas: [],
  salidas: [],
  movimientos: [],
  usuarios: [],
  categorias: [],
  unidades: [],
  areas: [],
  ubicaciones: [],
  centro: {},
  dashboard: {}
};

// ================= INICIALIZACIÓN =================
document.addEventListener('DOMContentLoaded', () => {
  setupAppLocalization();
  setupPasswordToggles();
  setupLogin();
  document.getElementById('theme-toggle-btn').addEventListener('click', event => {
    event.stopPropagation();
    toggleApplicationTheme();
  });
  setupNavigation();
  setupModals();
});

function passwordToggleMarkup(inputId) {
  return `<button class="password-toggle" type="button" data-password-toggle="${inputId}" aria-controls="${inputId}" aria-label="Mostrar contraseña" aria-pressed="false" title="Mostrar contraseña">
    <iconify-icon icon="lucide:eye" width="18" height="18" aria-hidden="true"></iconify-icon>
  </button>`;
}

function setupPasswordToggles() {
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest('[data-password-toggle]') : null;
    if (!target) return;
    const input = document.getElementById(target.dataset.passwordToggle);
    if (!input) {
      console.error(`Password visibility control references missing input "${target.dataset.passwordToggle}".`);
      return;
    }

    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    target.setAttribute('aria-pressed', String(visible));
    const label = visible ? 'Ocultar contraseña' : 'Mostrar contraseña';
    target.setAttribute('aria-label', label);
    target.title = label;
    target.querySelector('iconify-icon').setAttribute('icon', visible ? 'lucide:eye-off' : 'lucide:eye');
  });
}

// Login handling
function setupLogin() {
  const form = document.getElementById('login-form');
  const loginView = document.getElementById('login-view');
  const appLayout = document.getElementById('app-layout');
  const logoutBtn = document.getElementById('btn-logout');
  const loginError = document.getElementById('login-error');
  document.querySelector('.topbar-user').addEventListener('click', () => navigateTo('perfil'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.style.display = 'none';
    const submitButton = form.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: document.getElementById('username').value,
          password: document.getElementById('password').value
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo iniciar sesión');
      enterApplication(result.user);
    } catch (err) {
      loginError.textContent = err.message;
      loginError.style.display = 'block';
    } finally {
      submitButton.disabled = false;
    }
  });

  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      currentUser = null;
      if (typeof resetInventoryAssistant === 'function') resetInventoryAssistant();
      applyPreferences(DEFAULT_PREFERENCES);
      document.getElementById('password').value = '';
      appLayout.style.display = 'none';
      loginView.style.display = 'flex';
    }
  });

  fetch('/api/auth/me')
    .then(async response => {
      if (!response.ok) return null;
      return response.json();
    })
    .then(result => {
      if (result && result.user) enterApplication(result.user);
    })
    .catch(() => {});
}

function enterApplication(user) {
  currentUser = user;
  if (typeof resetInventoryAssistant === 'function') resetInventoryAssistant();
  applyPreferences(user.preferences);
  document.querySelector('.user-name').textContent = `${user.nombres} ${user.apellidos}`;
  document.querySelector('.user-role').textContent = user.rol;
  document.querySelectorAll('.sidebar-item[data-nav="usuarios"], .sidebar-item[data-nav="configuracion"]')
    .forEach(item => { item.closest('li').style.display = user.rol === 'Administrador' ? '' : 'none'; });
  document.getElementById('login-view').style.display = 'none';
  document.getElementById('app-layout').style.display = 'flex';
  if (user.must_change_password) {
    openForcedPasswordChange();
    return;
  }
  navigateTo('dashboard');
}

function openForcedPasswordChange() {
  const content = `
    <div class="modal-header">
      <div class="modal-title">Actualiza tu contraseña</div>
    </div>
    <p class="page-subtitle">Por seguridad, cambia la contraseña temporal antes de continuar.</p>
    <form id="form-forced-password">
      <div class="form-group">
        <label>Contraseña temporal *</label>
        <div class="password-input-wrap">
          <input type="password" id="forced-current-password" class="form-control" autocomplete="current-password" required>
          ${passwordToggleMarkup('forced-current-password')}
        </div>
      </div>
      <div class="form-group">
        <label>Nueva contraseña (mínimo 12 caracteres) *</label>
        <div class="password-input-wrap">
          <input type="password" id="forced-new-password" class="form-control" autocomplete="new-password" minlength="12" required>
          ${passwordToggleMarkup('forced-new-password')}
        </div>
      </div>
      <div class="form-group">
        <label>Confirmar nueva contraseña *</label>
        <div class="password-input-wrap">
          <input type="password" id="forced-confirm-password" class="form-control" autocomplete="new-password" minlength="12" required>
          ${passwordToggleMarkup('forced-confirm-password')}
        </div>
      </div>
      <div id="forced-password-error" role="alert" style="display:none; color:#b91c1c; margin-bottom:12px;"></div>
      <div class="modal-actions">
        <button type="submit" class="btn-submit-navy">Actualizar contraseña</button>
      </div>
    </form>
  `;
  openModal(content);
  document.getElementById('form-forced-password').addEventListener('submit', async event => {
    event.preventDefault();
    const error = document.getElementById('forced-password-error');
    const newPassword = document.getElementById('forced-new-password').value;
    if (newPassword !== document.getElementById('forced-confirm-password').value) {
      error.textContent = 'Las contraseñas nuevas no coinciden.';
      error.style.display = 'block';
      return;
    }
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: document.getElementById('forced-current-password').value,
          newPassword
        })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo actualizar la contraseña');
      currentUser.must_change_password = false;
      closeModal();
      navigateTo('dashboard');
    } catch (err) {
      error.textContent = err.message;
      error.style.display = 'block';
    }
  });
}

// Navegación Sidebar
function setupNavigation() {
  const sidebar = document.querySelector('.sidebar');
  const sidebarOverlay = document.getElementById('sidebar-overlay');
  const mobileToggleBtn = document.getElementById('mobile-toggle-btn');

  if (mobileToggleBtn) {
    mobileToggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      sidebarOverlay.classList.toggle('active');
    });
  }

  if (sidebarOverlay) {
    sidebarOverlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      sidebarOverlay.classList.remove('active');
    });
  }

  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const target = item.getAttribute('data-nav');
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('open');
        sidebarOverlay.classList.remove('active');
      }
      navigateTo(target);
    });
  });
}

function navigateTo(viewName) {
  currentView = viewName;
  document.querySelectorAll('.sidebar-item[data-nav]').forEach(item => {
    const active = item.getAttribute('data-nav') === viewName;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
  const container = document.getElementById('content-container');
  container.innerHTML = '<div style="padding: 40px; text-align: center; color: #64748b;">Cargando...</div>';

  switch (viewName) {
    case 'dashboard':
      renderDashboard(container);
      break;
    case 'inventario':
      renderInventario(container);
      break;
    case 'productos':
      renderProductos(container);
      break;
    case 'proveedores':
      renderProveedores(container);
      break;
    case 'entradas':
      renderEntradas(container);
      break;
    case 'salidas':
      renderSalidas(container);
      break;
    case 'movimientos':
      renderMovimientos(container);
      break;
    case 'alertas':
      renderAlertas(container);
      break;
    case 'usuarios':
      renderUsuarios(container);
      break;
    case 'configuracion':
      renderConfiguracion(container);
      break;
    case 'perfil':
      renderPerfil(container);
      break;
    default:
      container.innerHTML = `<h2>Vista ${viewName} en desarrollo</h2>`;
  }
}

// ================= MODAL HELPERS =================
const modalOverlay = document.getElementById('main-modal-overlay');
const modalCard = document.getElementById('main-modal-card');
const successOverlay = document.getElementById('success-modal-overlay');
const successMsg = document.getElementById('success-modal-msg');
const successContinue = document.getElementById('btn-success-continue');

function setupModals() {
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  successContinue.addEventListener('click', () => {
    successOverlay.classList.remove('active');
    navigateTo(currentView);
  });
}

function openModal(htmlContent, size = '') {
  modalCard.classList.toggle('modal-card-wide', size === 'wide');
  modalCard.classList.toggle('modal-card-inventory-detail', size === 'inventory-detail');
  modalCard.classList.toggle('modal-card-entry-workflow', size === 'entry-workflow');
  modalCard.innerHTML = htmlContent;
  modalOverlay.classList.add('active');
}

function closeModal() {
  modalOverlay.classList.remove('active');
  modalCard.innerHTML = '';
  modalCard.classList.remove('modal-card-wide');
  modalCard.classList.remove('modal-card-inventory-detail');
  modalCard.classList.remove('modal-card-entry-workflow');
}

function showSuccessModal(message = 'Guardado correctamente') {
  closeModal();
  successMsg.textContent = message;
  successOverlay.classList.add('active');
}


