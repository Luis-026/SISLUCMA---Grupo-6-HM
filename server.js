// server.js - Servidor API y estático para SISLUCMA
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { readDb, writeDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET_FILE = path.join(__dirname, 'data', '.session-secret');
const ATTACHMENTS_DIR = path.join(__dirname, 'data', 'attachments');
const MAX_PDF_SIZE = 5 * 1024 * 1024;
const SESSION_COOKIE = 'sislucma_session';
const DEFAULT_STOCK_PARAMETERS = [
  { id: 1, nombre: 'Stock mínimo general', descripcion: 'Nivel mínimo predeterminado para alertas', tipo: 'Nivel mínimo', valor: 10, estado: 'Activo' },
  { id: 2, nombre: 'Stock máximo general', descripcion: 'Nivel máximo sugerido', tipo: 'Nivel máximo', valor: 100, estado: 'Activo' },
  { id: 3, nombre: 'Días de reposición', descripcion: 'Días estimados para reposición', tipo: 'Tiempo', valor: 7, estado: 'Activo' },
  { id: 4, nombre: 'Alerta de vencimiento', descripcion: 'Días previos a la fecha de vencimiento', tipo: 'Vencimiento', valor: 30, estado: 'Activo' },
  { id: 5, nombre: 'Stock de seguridad', descripcion: 'Reserva mínima de producto', tipo: 'Nivel mínimo', valor: 5, estado: 'Activo' },
  { id: 6, nombre: 'Permitir stock negativo', descripcion: 'Las salidas no pueden dejar existencias negativas', tipo: 'Regla', valor: 'No', estado: 'Activo' }
];

app.use(cors());
app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function getSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (fs.existsSync(SESSION_SECRET_FILE)) {
    return fs.readFileSync(SESSION_SECRET_FILE, 'utf-8').trim();
  }

  const secret = crypto.randomBytes(48).toString('base64');
  fs.writeFileSync(SESSION_SECRET_FILE, secret, { encoding: 'utf-8', mode: 0o600 });
  return secret;
}

const sessionSecret = getSessionSecret();

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `${salt.toString('base64url')}:${hash.toString('base64url')}`;
}

function passwordMatches(password, storedHash) {
  if (!password || typeof storedHash !== 'string') return false;
  const [saltText, hashText] = storedHash.split(':');
  if (!saltText || !hashText) return false;
  const salt = Buffer.from(saltText, 'base64url');
  const expected = Buffer.from(hashText, 'base64url');
  const actual = crypto.scryptSync(password, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function encodeSession(userId) {
  const payload = Buffer.from(JSON.stringify({
    userId,
    expiresAt: Date.now() + 8 * 60 * 60 * 1000
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function getSessionUser(req) {
  const cookie = (req.headers.cookie || '').split(';')
    .map(value => value.trim())
    .find(value => value.startsWith(`${SESSION_COOKIE}=`));
  if (!cookie) return null;

  try {
    const token = decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1));
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;
    const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;

    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!Number.isInteger(session.userId) || session.expiresAt <= Date.now()) return null;
    const user = readDb().users.find(item => item.id === session.userId && item.estado === 'Activo');
    return user || null;
  } catch (err) {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user) return res.status(401).json({ error: 'Sesión no válida o expirada' });

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.get('origin');
    if (origin && origin !== `${req.protocol}://${req.get('host')}`) {
      return res.status(403).json({ error: 'Origen de solicitud no permitido' });
    }
  }

  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.rol !== 'Administrador') {
    return res.status(403).json({ error: 'Se requiere el rol Administrador' });
  }
  next();
}

function publicUser(user) {
  const { password_hash, ...safeUser } = user;
  return safeUser;
}

function initializeAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn('Administrador no inicializado: configure ADMIN_EMAIL y ADMIN_PASSWORD localmente.');
    return;
  }
  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.');
  }

  const db = readDb();
  let admin = db.users.find(user => user.rol === 'Administrador');
  if (!admin) {
    const nextId = db.users.length ? Math.max(...db.users.map(user => user.id)) + 1 : 1;
    admin = {
      id: nextId,
      nombres: 'Administrador',
      apellidos: 'SISLUCMA',
      correo: email.trim().toLowerCase(),
      dni: '',
      rol: 'Administrador',
      area: 'Administración',
      estado: 'Activo',
      fecha_registro: getNowFormatted()
    };
    db.users.push(admin);
  }
  if (!admin.password_hash) {
    admin.correo = email.trim().toLowerCase();
    admin.password_hash = hashPassword(password);
    admin.must_change_password = false;
    if (!writeDb(db)) throw new Error('No se pudo guardar el administrador inicial.');
  }
}

initializeAdmin();

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const users = readDb().users;
  const user = users.find(item =>
    item.estado === 'Activo' &&
    (item.correo.toLowerCase() === String(username || '').trim().toLowerCase() ||
      item.dni === String(username || '').trim())
  );
  if (!user || !passwordMatches(password, user.password_hash)) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  }

  const secure = req.secure || process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(encodeSession(user.id))}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure ? '; Secure' : ''}`);
  res.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const secure = req.secure || process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure ? '; Secure' : ''}`);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!passwordMatches(currentPassword, req.user.password_hash)) {
    return res.status(400).json({ error: 'La contraseña actual es incorrecta' });
  }
  if (typeof newPassword !== 'string' || newPassword.length < 12) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 12 caracteres' });
  }

  const db = readDb();
  const user = db.users.find(item => item.id === req.user.id);
  user.password_hash = hashPassword(newPassword);
  user.must_change_password = false;
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo guardar la nueva contraseña' });
  res.json({ success: true });
});

app.use('/api', requireAuth);

function normalizeAssistantText(value) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAssistantDate(value) {
  const text = String(value || '').trim();
  const dayFirst = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dayFirst && !iso) return null;

  const year = Number(dayFirst ? dayFirst[3] : iso[1]);
  const month = Number(dayFirst ? dayFirst[2] : iso[2]) - 1;
  const day = Number(dayFirst ? dayFirst[1] : iso[3]);
  const date = new Date(year, month, day);
  return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
    ? date
    : null;
}

function getAssistantProductStatus(product, expiryDays) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = parseAssistantDate(product.fecha_vencimiento);
  if (expiry) {
    const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / 86400000);
    if (daysLeft < 0) return 'Vencido';
    if (daysLeft <= expiryDays) return 'Próximo a vencer';
  }
  if (Number(product.stock_actual) <= 0) return 'Stock crítico';
  if (Number(product.stock_actual) <= Number(product.stock_minimo)) return 'Stock bajo';
  return 'Disponible';
}

function buildInventoryAssistantReply(question) {
  const db = readDb();
  const products = db.productos || [];
  const normalizedQuestion = normalizeAssistantText(question);
  const parameters = db.parametros_stock || DEFAULT_STOCK_PARAMETERS;
  const expiryParameter = parameters.find(item =>
    item.nombre === 'Alerta de vencimiento' && item.estado !== 'Inactivo'
  );
  const configuredDays = Number(expiryParameter && expiryParameter.valor);
  const expiryDays = Number.isFinite(configuredDays) && configuredDays >= 0 ? configuredDays : 30;
  const productsWithStatus = products.map(product => ({
    ...product,
    assistantStatus: getAssistantProductStatus(product, expiryDays)
  }));
  const critical = productsWithStatus.filter(product => product.assistantStatus === 'Stock crítico');
  const lowStock = productsWithStatus.filter(product => product.assistantStatus === 'Stock bajo');
  const expired = productsWithStatus.filter(product => product.assistantStatus === 'Vencido');
  const nearExpiry = productsWithStatus.filter(product => product.assistantStatus === 'Próximo a vencer');
  const formatProducts = list => list.slice(0, 8).map(product =>
    `• ${product.nombre}: ${product.stock_actual} ${product.unidad || 'unidades'} (mínimo: ${product.stock_minimo})`
  ).join('\n');

  if (/^(hola|buenos dias|buenas tardes|buenas noches|ayuda|que puedes hacer)[!.? ]*$/.test(normalizedQuestion)) {
    return 'Puedo consultar el inventario actual. Prueba con: “¿Qué productos tienen stock crítico?”, “¿Qué está por vencer?”, “¿Cuánto stock queda de alcohol?” o “Muéstrame los últimos movimientos”.';
  }

  if (/\b(movimientos|entradas|salidas|historial)\b/.test(normalizedQuestion)) {
    const movements = (db.movimientos || []).slice(-5).reverse();
    if (!movements.length) return 'Todavía no hay movimientos registrados.';
    return `Estos son los últimos ${movements.length} movimientos registrados:\n${movements.map(movement =>
      `• ${movement.tipo}: ${movement.producto}, ${movement.cantidad > 0 ? '+' : ''}${movement.cantidad} ${movement.unidad || ''} (${movement.fecha_hora || 'sin fecha'})`
    ).join('\n')}`;
  }

  if (/\b(vencid[oa]s?|caducad[oa]s?)\b/.test(normalizedQuestion)) {
    return expired.length
      ? `Hay ${expired.length} producto(s) vencido(s):\n${formatProducts(expired)}`
      : 'No hay productos vencidos registrados.';
  }

  if (/\b(proxim[oa]s? a vencer|por vencer|vencimiento|caducidad)\b/.test(normalizedQuestion)) {
    return nearExpiry.length
      ? `Hay ${nearExpiry.length} producto(s) próximo(s) a vencer dentro de ${expiryDays} días:\n${formatProducts(nearExpiry)}`
      : `No hay productos próximos a vencer dentro de los próximos ${expiryDays} días.`;
  }

  if (/\b(stock critico|criticos?|agotad[oa]s?|sin stock)\b/.test(normalizedQuestion)) {
    return critical.length
      ? `Hay ${critical.length} producto(s) con stock crítico:\n${formatProducts(critical)}`
      : 'No hay productos con stock crítico.';
  }

  if (/\b(stock bajo|bajos?|reponer|reposicion|reabastecer|necesitan compra)\b/.test(normalizedQuestion)) {
    const needsRestock = [...critical, ...lowStock];
    return needsRestock.length
      ? `${needsRestock.length} producto(s) necesitan revisión para reponer:\n${formatProducts(needsRestock)}`
      : 'No hay productos por debajo de su stock mínimo.';
  }

  if (/\b(alertas?|inventario en alerta)\b/.test(normalizedQuestion)) {
    const alerts = productsWithStatus.filter(product => product.assistantStatus !== 'Disponible');
    return alerts.length
      ? `Hay ${alerts.length} producto(s) con alertas: ${critical.length} críticos, ${lowStock.length} con stock bajo, ${nearExpiry.length} próximos a vencer y ${expired.length} vencidos.`
      : 'No hay alertas activas en el inventario.';
  }

  if (/\b(total|cuantos|cuantas|registrados|catalogo)\b/.test(normalizedQuestion)) {
    const activeCount = products.filter(product => product.estado === 'Activo').length;
    return `El inventario tiene ${products.length} producto(s) registrado(s), de los cuales ${activeCount} están activos.`;
  }

  const matchingProducts = productsWithStatus.filter(product =>
    normalizeAssistantText(product.nombre).length >= 3 &&
    normalizedQuestion.includes(normalizeAssistantText(product.nombre))
  );
  const productMatches = matchingProducts.length ? matchingProducts : productsWithStatus.filter(product => {
    const productWords = normalizeAssistantText(product.nombre).split(/\s+/);
    const questionWords = normalizedQuestion.split(/\s+/).filter(word =>
      word.length >= 4 && !['stock', 'cuanto', 'cuanta', 'queda', 'tiene', 'tienen', 'producto', 'productos'].includes(word)
    );
    return productWords.some(word => word.length >= 4 && questionWords.includes(word));
  });
  if (productMatches.length === 1) {
    const product = productMatches[0];
    return `${product.nombre}: stock actual ${product.stock_actual} ${product.unidad || 'unidades'}, mínimo ${product.stock_minimo}, estado: ${product.assistantStatus}.`;
  }
  if (productMatches.length > 1) {
    return `Encontré varios productos que coinciden:\n${productMatches.slice(0, 8).map(product =>
      `• ${product.nombre}: ${product.stock_actual} ${product.unidad || 'unidades'}`
    ).join('\n')}\nIndica el nombre más específico para ver su estado.`;
  }

  return 'No encontré esa consulta en mis opciones. Puedo ayudarte con stock crítico o bajo, productos por vencer, cantidades de un producto y últimos movimientos.';
}

app.post('/api/assistant/message', (req, res) => {
  const message = req.body && req.body.message;
  if (typeof message !== 'string' || !message.trim() || message.length > 500) {
    return res.status(400).json({ error: 'Escribe una pregunta de hasta 500 caracteres.' });
  }
  res.json({ answer: buildInventoryAssistantReply(message.trim()) });
});

app.get('/api/profile', (req, res) => {
  res.json(publicUser(req.user));
});

app.put('/api/profile', (req, res) => {
  const { nombres, apellidos, correo } = req.body;
  const db = readDb();
  const user = db.users.find(item => item.id === req.user.id);
  const normalizedEmail = String(correo || '').trim().toLowerCase();
  if (!nombres || !apellidos || !normalizedEmail) {
    return res.status(400).json({ error: 'Nombres, apellidos y correo son obligatorios' });
  }
  if (db.users.some(item => item.id !== user.id && item.correo.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }
  user.nombres = String(nombres).trim();
  user.apellidos = String(apellidos).trim();
  user.correo = normalizedEmail;
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo guardar el perfil' });
  res.json(publicUser(user));
});

app.get('/api/preferences', (req, res) => {
  res.json(req.user.preferences || {
    theme: 'light',
    lowStockAlerts: true,
    expiringAlerts: true,
    expiredAlerts: true,
    language: 'es',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h'
  });
});

app.put('/api/preferences', (req, res) => {
  const allowedThemes = ['light', 'dark', 'system'];
  const db = readDb();
  const user = db.users.find(item => item.id === req.user.id);
  const preferences = req.body || {};
  if (!allowedThemes.includes(preferences.theme) ||
      !['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(preferences.dateFormat) ||
      !['12h', '24h'].includes(preferences.timeFormat) ||
      !['es', 'en'].includes(preferences.language) ||
      typeof preferences.lowStockAlerts !== 'boolean' ||
      typeof preferences.expiringAlerts !== 'boolean' ||
      typeof preferences.expiredAlerts !== 'boolean') {
    return res.status(400).json({ error: 'Preferencias no válidas' });
  }
  user.preferences = {
    theme: preferences.theme,
    lowStockAlerts: Boolean(preferences.lowStockAlerts),
    expiringAlerts: Boolean(preferences.expiringAlerts),
    expiredAlerts: Boolean(preferences.expiredAlerts),
    language: preferences.language,
    dateFormat: preferences.dateFormat,
    timeFormat: preferences.timeFormat
  };
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudieron guardar las preferencias' });
  res.json(user.preferences);
});

// Helper para obtener fecha actual formateada
function getNowFormatted() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function storePdfAttachment(upload) {
  const originalName = String(upload && upload.name || '').split(/[\\/]/).pop();
  const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
  const encodedContent = String(upload && upload.data || '');
  if (!/\.pdf$/i.test(safeName) ||
      (upload.contentType && upload.contentType !== 'application/pdf') ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encodedContent) ||
      encodedContent.length % 4 !== 0) {
    return { error: 'Adjunte un archivo PDF válido', status: 400 };
  }

  const fileContent = Buffer.from(encodedContent, 'base64');
  if (fileContent.length === 0 || fileContent.length > MAX_PDF_SIZE ||
      fileContent.toString('ascii', 0, 5) !== '%PDF-') {
    return { error: 'El PDF no puede superar 5 MB y debe tener un contenido válido', status: 400 };
  }

  const storageName = `${crypto.randomBytes(24).toString('hex')}.pdf`;
  const filePath = path.join(ATTACHMENTS_DIR, storageName);
  try {
    fs.mkdirSync(ATTACHMENTS_DIR, { recursive: true });
    fs.writeFileSync(filePath, fileContent, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    console.error('Error guardando PDF adjunto:', error);
    return { error: 'No se pudo guardar el archivo adjunto', status: 500 };
  }
  return { attachment: { name: safeName, storageName }, filePath };
}

function removePdfAttachment(filePath) {
  if (!filePath) return;
  try {
    fs.unlinkSync(filePath);
  } catch (error) {
    console.error('No se pudo limpiar un PDF adjunto de un registro no guardado:', error);
  }
}

function downloadRecordDocument(req, res, next, collection) {
  const record = (readDb()[collection] || []).find(item => item.id === Number(req.params.id));
  const attachment = record && record.documento_pdf;
  if (!attachment || typeof attachment !== 'object' ||
      !/^[a-f0-9]{48}\.pdf$/i.test(attachment.storageName || '')) {
    return res.status(404).json({ error: 'El registro no tiene un PDF descargable' });
  }

  const filePath = path.join(ATTACHMENTS_DIR, attachment.storageName);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'El archivo adjunto no está disponible' });
  res.download(filePath, attachment.name, error => {
    if (error && !res.headersSent) next(error);
  });
}

// ================= PRODUCTOS =================
app.get('/api/productos', (req, res) => {
  const db = readDb();
  let items = db.productos || [];
  const { q, categoria, estado, area_servicio } = req.query;

  if (q) {
    const search = q.toLowerCase();
    items = items.filter(p => 
      p.nombre.toLowerCase().includes(search) || 
      p.codigo.toLowerCase().includes(search) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(search))
    );
  }
  if (categoria && categoria !== 'Todos') {
    items = items.filter(p => p.categoria.toLowerCase() === categoria.toLowerCase());
  }
  if (estado && estado !== 'Todos') {
    items = items.filter(p => p.estado.toLowerCase() === estado.toLowerCase());
  }
  if (area_servicio && area_servicio !== 'Todos') {
    items = items.filter(p => String(p.area_servicio || '').toLowerCase() === String(area_servicio).toLowerCase());
  }

  res.json(items);
});

app.post('/api/productos', (req, res) => {
  const db = readDb();
  const nextId = db.productos.length > 0 ? Math.max(...db.productos.map(p => p.id)) + 1 : 1;
  const codigo = req.body.codigo || `PRD-${String(nextId).padStart(3, '0')}`;
  const now = getNowFormatted();

  const newProd = {
    id: nextId,
    codigo: codigo,
    nombre: req.body.nombre || '',
    categoria: req.body.categoria || '',
    descripcion: req.body.descripcion || '',
    unidad: req.body.unidad || 'Unidad',
    presentacion: req.body.presentacion || 'Caja x 1',
    proveedor: req.body.proveedor || '',
    stock_minimo: Number(req.body.stock_minimo) || 10,
    stock_maximo: Number(req.body.stock_maximo) || 100,
    stock_actual: Number(req.body.stock_actual) || 0,
    almacen: String(req.body.almacen || '').trim(),
    ubicacion: req.body.ubicacion || 'Almacén 1',
    area_servicio: req.body.area_servicio || 'Almacén',
    observaciones: String(req.body.observaciones || '').trim(),
    estado: req.body.estado || 'Activo',
    fecha_vencimiento: req.body.fecha_vencimiento || '',
    fecha_registro: now,
    fecha_actualizacion: now
  };

  db.productos.push(newProd);
  writeDb(db);
  res.status(201).json(newProd);
});

app.put('/api/productos/:id', (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  const idx = db.productos.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });

  db.productos[idx] = {
    ...db.productos[idx],
    nombre: req.body.nombre ?? db.productos[idx].nombre,
    categoria: req.body.categoria ?? db.productos[idx].categoria,
    descripcion: req.body.descripcion ?? db.productos[idx].descripcion,
    unidad: req.body.unidad ?? db.productos[idx].unidad,
    presentacion: req.body.presentacion ?? db.productos[idx].presentacion,
    proveedor: req.body.proveedor ?? db.productos[idx].proveedor,
    stock_minimo: req.body.stock_minimo !== undefined ? Number(req.body.stock_minimo) : db.productos[idx].stock_minimo,
    stock_maximo: req.body.stock_maximo !== undefined ? Number(req.body.stock_maximo) : db.productos[idx].stock_maximo,
    stock_actual: req.body.stock_actual !== undefined ? Number(req.body.stock_actual) : db.productos[idx].stock_actual,
    almacen: req.body.almacen ?? db.productos[idx].almacen ?? '',
    ubicacion: req.body.ubicacion ?? db.productos[idx].ubicacion,
    area_servicio: req.body.area_servicio ?? db.productos[idx].area_servicio,
    observaciones: req.body.observaciones ?? db.productos[idx].observaciones ?? '',
    estado: req.body.estado ?? db.productos[idx].estado,
    fecha_vencimiento: req.body.fecha_vencimiento ?? db.productos[idx].fecha_vencimiento,
    fecha_actualizacion: getNowFormatted()
  };

  writeDb(db);
  res.json(db.productos[idx]);
});

app.delete('/api/productos/:id', (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  db.productos = db.productos.filter(p => p.id !== id);
  writeDb(db);
  res.json({ success: true });
});

// ================= PROVEEDORES =================
app.get('/api/proveedores', (req, res) => {
  const db = readDb();
  let items = db.proveedores || [];
  const { q, estado } = req.query;

  if (q) {
    const search = q.toLowerCase();
    items = items.filter(p => 
      p.nombre.toLowerCase().includes(search) || 
      p.ruc.includes(search) ||
      (p.contacto && p.contacto.toLowerCase().includes(search))
    );
  }
  if (estado && estado !== 'Todos') {
    items = items.filter(p => p.estado.toLowerCase() === estado.toLowerCase());
  }

  res.json(items);
});

app.post('/api/proveedores', (req, res) => {
  const db = readDb();
  const nextId = db.proveedores.length > 0 ? Math.max(...db.proveedores.map(p => p.id)) + 1 : 1;

  const newProv = {
    id: nextId,
    nombre: req.body.nombre || '',
    ruc: req.body.ruc || '',
    contacto: req.body.contacto || '',
    cargo: req.body.cargo || 'Representante',
    telefono: req.body.telefono || '',
    email: req.body.email || '',
    direccion: req.body.direccion || '',
    referencia: req.body.referencia || '',
    distrito: req.body.distrito || 'Lima',
    provincia: req.body.provincia || 'Lima',
    departamento: req.body.departamento || 'Lima',
    estado: req.body.estado || 'Activo'
  };

  db.proveedores.push(newProv);
  writeDb(db);
  res.status(201).json(newProv);
});

app.put('/api/proveedores/:id', (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  const idx = db.proveedores.findIndex(p => p.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Proveedor no encontrado' });

  db.proveedores[idx] = { ...db.proveedores[idx], ...req.body, id };
  writeDb(db);
  res.json(db.proveedores[idx]);
});

app.delete('/api/proveedores/:id', (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  db.proveedores = db.proveedores.filter(p => p.id !== id);
  writeDb(db);
  res.json({ success: true });
});

// ================= ENTRADAS =================
app.get('/api/entradas', (req, res) => {
  const db = readDb();
  let items = db.entradas || [];
  const { q, proveedor, fecha_desde, fecha_hasta } = req.query;
  const search = String(q || '').trim().toLowerCase();
  if (search) {
    items = items.filter(entrada => [
      entrada.numero, entrada.numero_documento, entrada.tipo_documento,
      entrada.proveedor, entrada.registrado_por,
      ...(Array.isArray(entrada.items) ? entrada.items : []).flatMap(item => [item.producto, item.marca])
    ].some(value => String(value || '').toLowerCase().includes(search)));
  }
  if (proveedor) items = items.filter(entrada => entrada.proveedor === proveedor);

  const parseDate = value => {
    const text = String(value || '');
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const local = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (local) return new Date(Number(local[3]), Number(local[2]) - 1, Number(local[1]));
    return null;
  };
  const from = fecha_desde ? parseDate(fecha_desde) : null;
  const until = fecha_hasta ? parseDate(fecha_hasta) : null;
  if (from && !Number.isNaN(from.getTime())) {
    items = items.filter(entrada => {
      const date = parseDate(entrada.fecha);
      return date && date >= from;
    });
  }
  if (until && !Number.isNaN(until.getTime())) {
    until.setHours(23, 59, 59, 999);
    items = items.filter(entrada => {
      const date = parseDate(entrada.fecha);
      return date && date <= until;
    });
  }
  res.json(items);
});

app.post('/api/entradas', (req, res) => {
  const db = readDb();
  const fecha = String(req.body.fecha || '').trim();
  const fechaParts = fecha.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const parsedDate = fechaParts
    ? new Date(Number(fechaParts[1]), Number(fechaParts[2]) - 1, Number(fechaParts[3]))
    : null;
  if (!parsedDate ||
      parsedDate.getFullYear() !== Number(fechaParts[1]) ||
      parsedDate.getMonth() !== Number(fechaParts[2]) - 1 ||
      parsedDate.getDate() !== Number(fechaParts[3])) {
    return res.status(400).json({ error: 'La fecha de entrada no es válida' });
  }

  const numeroDocumento = String(req.body.numero_documento || '').trim();
  const tipoDocumento = String(req.body.tipo_documento || '').trim();
  if (!numeroDocumento || !tipoDocumento || !Array.isArray(req.body.items) || req.body.items.length === 0) {
    return res.status(400).json({ error: 'Proveedor, fecha, documento, tipo y al menos un producto son obligatorios' });
  }
  if (!['Factura', 'Boleta', 'Guía de Remisión'].includes(tipoDocumento)) {
    return res.status(400).json({ error: 'El tipo de documento no es válido' });
  }

  const providerName = String(req.body.proveedor || '').trim();
  const supplier = (db.proveedores || []).find(provider =>
    (req.body.proveedor_id && provider.id === Number(req.body.proveedor_id)) ||
    (providerName && String(provider.nombre || '').toLowerCase() === providerName.toLowerCase())
  );
  if (!supplier || supplier.estado !== 'Activo') {
    return res.status(400).json({ error: 'Seleccione un proveedor activo del catálogo' });
  }

  if (!Array.isArray(db.entradas)) db.entradas = [];
  if (!Array.isArray(db.movimientos)) db.movimientos = [];
  const normalizedDocumentNumber = numeroDocumento.toLowerCase();
  if (db.entradas.some(entrada =>
    String(entrada.proveedor || '').toLowerCase() === supplier.nombre.toLowerCase() &&
    String(entrada.tipo_documento || '').toLowerCase() === tipoDocumento.toLowerCase() &&
    String(entrada.numero_documento || '').trim().toLowerCase() === normalizedDocumentNumber
  )) {
    return res.status(409).json({ error: 'Ya existe una entrada con ese tipo y número de documento para el proveedor' });
  }

  const units = (db.unidades || []).filter(unit => unit.estado !== 'Inactivo');
  const locations = (db.ubicaciones || []).filter(location => location.estado !== 'Inactivo');
  const entryItems = [];
  const receivedProductIds = new Set();
  for (const item of req.body.items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return res.status(400).json({ error: 'Cada producto debe ser un objeto válido' });
    }
    const productId = Number(item.producto_id);
    const product = (db.productos || []).find(candidate =>
      (Number.isInteger(productId) && candidate.id === productId) ||
      (item.producto && (candidate.codigo === item.producto ||
        String(candidate.nombre || '').toLowerCase() === String(item.producto).toLowerCase()))
    );
    if (!product) return res.status(400).json({ error: `Producto no encontrado: ${item.producto || item.producto_id || ''}` });
    if (product.estado !== 'Activo') {
      return res.status(400).json({ error: `${product.nombre} está inactivo y no puede recibir existencias` });
    }
    if (receivedProductIds.has(product.id)) {
      return res.status(400).json({ error: `El producto ${product.nombre} ya está agregado a esta entrada` });
    }

    const quantity = Number(item.cantidad);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ error: `La cantidad de ${product.nombre} debe ser mayor que cero` });
    }
    const receivedUnit = String(item.unidad || product.unidad || '').trim();
    const inventoryUnit = String(product.unidad || '').trim();
    const sourceUnit = units.find(unit => String(unit.nombre || '').toLowerCase() === receivedUnit.toLowerCase());
    const targetUnit = units.find(unit => String(unit.nombre || '').toLowerCase() === inventoryUnit.toLowerCase());
    let inventoryQuantity = quantity;
    if (receivedUnit.toLowerCase() !== inventoryUnit.toLowerCase()) {
      if (!sourceUnit || !targetUnit ||
          String(sourceUnit.categoria).toLowerCase() !== String(targetUnit.categoria).toLowerCase()) {
        return res.status(400).json({ error: `La unidad ${receivedUnit} no es compatible con ${inventoryUnit} para ${product.nombre}` });
      }
      const sourceFactor = Number(sourceUnit.factor);
      const targetFactor = Number(targetUnit.factor);
      if (!Number.isFinite(sourceFactor) || sourceFactor <= 0 ||
          !Number.isFinite(targetFactor) || targetFactor <= 0) {
        return res.status(400).json({ error: `No se puede convertir la unidad de ${product.nombre}` });
      }
      inventoryQuantity = quantity * sourceFactor / targetFactor;
    }
    if (!Number.isFinite(inventoryQuantity) || inventoryQuantity <= 0) {
      return res.status(400).json({ error: `La cantidad convertida de ${product.nombre} no es válida` });
    }
    const brand = String(item.marca || 'Sin especificar').trim();
    if (brand.length > 100) {
      return res.status(400).json({ error: `La marca de ${product.nombre} no puede superar los 100 caracteres` });
    }

    const locationName = String(item.ubicacion || product.ubicacion || '').trim();
    const location = locations.find(candidate => candidate.nombre === locationName);
    if (!location) return res.status(400).json({ error: `Seleccione una ubicación activa para ${product.nombre}` });
    const currentStock = Number(product.stock_actual);
    if (!Number.isFinite(currentStock) || currentStock < 0) {
      return res.status(409).json({ error: `El stock actual de ${product.nombre} no es válido` });
    }

    receivedProductIds.add(product.id);
    entryItems.push({
      producto_id: product.id,
      producto: product.nombre,
      cantidad: quantity,
      unidad: receivedUnit,
      cantidad_inventario: inventoryQuantity,
      unidad_inventario: inventoryUnit,
      ubicacion: locationName,
      descripcion: String(product.descripcion || ''),
      marca: brand || 'Sin especificar'
    });
  }

  const nextId = db.entradas.length > 0 ? Math.max(...db.entradas.map(entry => entry.id)) + 1 : 1;
  const numEntrada = `ENT-${String(nextId).padStart(3, '0')}`;
  const now = getNowFormatted();
  let documentAttachment = null;
  let attachmentPath = null;
  if (req.body.documento_pdf) {
    const storedPdf = storePdfAttachment(req.body.documento_pdf);
    if (storedPdf.error) return res.status(storedPdf.status).json({ error: storedPdf.error });
    documentAttachment = storedPdf.attachment;
    attachmentPath = storedPdf.filePath;
  }

  const newEntrada = {
    id: nextId,
    numero: numEntrada,
    fecha,
    proveedor_id: supplier.id,
    proveedor: supplier.nombre,
    tipo_documento: tipoDocumento,
    numero_documento: numeroDocumento,
    total_productos: entryItems.reduce((total, item) => total + item.cantidad, 0),
    registrado_por: `${req.user.nombres} ${req.user.apellidos}`,
    observacion: String(req.body.observacion || '').trim(),
    documento_pdf: documentAttachment,
    items: entryItems
  };

  db.entradas.unshift(newEntrada);

  newEntrada.items.forEach(item => {
    const product = db.productos.find(candidate => candidate.id === item.producto_id);
    const stockAntes = Number(product.stock_actual);
    const stockDespues = stockAntes + item.cantidad_inventario;
    product.stock_actual = stockDespues;
    product.fecha_actualizacion = now;
    product.ubicacion = item.ubicacion;
    db.movimientos.unshift({
      id: db.movimientos.length > 0 ? Math.max(...db.movimientos.map(m => m.id)) + 1 : 1,
      fecha_hora: now,
      tipo: 'Entrada',
      entrada_id: newEntrada.id,
      producto_id: product.id,
      producto: product.nombre,
      cantidad: item.cantidad_inventario,
      unidad: item.unidad_inventario,
      cantidad_documento: item.cantidad,
      unidad_documento: item.unidad,
      descripcion: item.descripcion,
      marca: item.marca,
      area_proveedor: newEntrada.proveedor,
      registrado_por: newEntrada.registrado_por,
      numero_documento: newEntrada.numero_documento,
      ubicacion: item.ubicacion,
      stock_antes: stockAntes,
      stock_despues: stockDespues,
      observacion: newEntrada.observacion,
      documento_pdf: newEntrada.documento_pdf
    });
  });

  if (!writeDb(db)) {
    removePdfAttachment(attachmentPath);
    return res.status(500).json({ error: 'No se pudo guardar la entrada' });
  }
  res.status(201).json(newEntrada);
});

// ================= SALIDAS =================
app.get('/api/salidas', (req, res) => {
  const db = readDb();
  let items = db.salidas || [];
  const { q, area_servicio, tipo_salida, registrado_por, producto, fecha_desde, fecha_hasta } = req.query;
  const search = String(q || '').trim().toLowerCase();
  if (search) {
    items = items.filter(salida => [
      salida.numero, salida.numero_documento, salida.area_servicio, salida.tipo_salida,
      salida.registrado_por, ...(salida.items || []).map(item => item.producto)
    ].some(value => String(value || '').toLowerCase().includes(search)));
  }
  if (area_servicio && area_servicio !== 'Todos') {
    items = items.filter(salida => salida.area_servicio === area_servicio);
  }
  if (tipo_salida && tipo_salida !== 'Todos') {
    items = items.filter(salida => salida.tipo_salida === tipo_salida);
  }
  if (registrado_por && registrado_por !== 'Todos') {
    items = items.filter(salida => salida.registrado_por === registrado_por);
  }
  if (producto && producto !== 'Todos') {
    items = items.filter(salida => (salida.items || []).some(item => item.producto === producto));
  }
  const parseDate = value => {
    const text = String(value || '');
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const local = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (local) return new Date(Number(local[3]), Number(local[2]) - 1, Number(local[1]));
    return null;
  };
  const from = fecha_desde ? parseDate(fecha_desde) : null;
  const until = fecha_hasta ? parseDate(fecha_hasta) : null;
  if (from && !Number.isNaN(from.getTime())) {
    items = items.filter(salida => {
      const date = parseDate(salida.fecha);
      return date && date >= from;
    });
  }
  if (until && !Number.isNaN(until.getTime())) {
    until.setHours(23, 59, 59, 999);
    items = items.filter(salida => {
      const date = parseDate(salida.fecha);
      return date && date <= until;
    });
  }
  res.json(items);
});

app.get('/api/salidas/:id/documento', (req, res, next) => downloadRecordDocument(req, res, next, 'salidas'));
app.get('/api/entradas/:id/documento', (req, res, next) => downloadRecordDocument(req, res, next, 'entradas'));

app.post('/api/salidas', (req, res) => {
  const db = readDb();
  const { fecha, area_servicio, tipo_salida, numero_documento, observacion, items } = req.body;
  if (!fecha || !area_servicio || !tipo_salida || !numero_documento || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Fecha, área, tipo, documento y al menos un producto son obligatorios' });
  }
  const dateParts = String(fecha).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const parsedDate = dateParts
    ? new Date(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3]))
    : null;
  if (!parsedDate ||
      parsedDate.getFullYear() !== Number(dateParts[1]) ||
      parsedDate.getMonth() !== Number(dateParts[2]) - 1 ||
      parsedDate.getDate() !== Number(dateParts[3])) {
    return res.status(400).json({ error: 'La fecha de salida no es válida' });
  }
  if (!['Consumo', 'Merma/Vencimiento', 'Transferencia'].includes(tipo_salida)) {
    return res.status(400).json({ error: 'El tipo de salida no es válido' });
  }
  if (!(db.areas || []).some(area => area.nombre === area_servicio && area.estado !== 'Inactivo')) {
    return res.status(400).json({ error: 'El área seleccionada no está disponible' });
  }
  if (!Array.isArray(db.salidas)) db.salidas = [];
  if (!Array.isArray(db.movimientos)) db.movimientos = [];
  const requestedItems = [];
  for (const item of items) {
    const quantity = Number(item.cantidad);
    const product = db.productos.find(p =>
      (item.producto_id && p.id === Number(item.producto_id)) ||
      p.codigo === item.producto ||
      String(p.nombre || '').toLowerCase() === String(item.producto || '').toLowerCase()
    );
    if (!product) return res.status(400).json({ error: `Producto no encontrado: ${item.producto || item.producto_id || ''}` });
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ error: `La cantidad de ${product.nombre} debe ser mayor que cero` });
    }
    if (product.estado !== 'Activo') {
      return res.status(400).json({ error: `${product.nombre} está inactivo y no puede salir del inventario` });
    }
    const expiryText = String(product.fecha_vencimiento || '');
    const expiryParts = expiryText.match(/^(\d{2})\/(\d{2})\/(\d{4})$/) || expiryText.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (expiryParts) {
      const expiryDate = expiryText.includes('/')
        ? new Date(Number(expiryParts[3]), Number(expiryParts[2]) - 1, Number(expiryParts[1]))
        : new Date(Number(expiryParts[1]), Number(expiryParts[2]) - 1, Number(expiryParts[3]));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (expiryDate < today && tipo_salida !== 'Merma/Vencimiento') {
        return res.status(400).json({ error: `${product.nombre} está vencido; registre su salida como Merma/Vencimiento` });
      }
    }
    requestedItems.push({
      producto_id: product.id,
      producto: product.nombre,
      cantidad: quantity,
      unidad: item.unidad || product.unidad,
      ubicacion: item.ubicacion || product.ubicacion || 'Almacén 1'
    });
  }
  const quantitiesByProduct = new Map();
  requestedItems.forEach(item => {
    quantitiesByProduct.set(item.producto_id, (quantitiesByProduct.get(item.producto_id) || 0) + item.cantidad);
  });
  for (const [productId, quantity] of quantitiesByProduct) {
    const product = db.productos.find(p => p.id === productId);
    if (Number(product.stock_actual) < quantity) {
      return res.status(409).json({ error: `Stock insuficiente para ${product.nombre}. Disponible: ${product.stock_actual}` });
    }
  }

  let documentAttachment = null;
  let attachmentPath = null;
  if (req.body.documento_pdf) {
    const storedPdf = storePdfAttachment(req.body.documento_pdf);
    if (storedPdf.error) return res.status(storedPdf.status).json({ error: storedPdf.error });
    documentAttachment = storedPdf.attachment;
    attachmentPath = storedPdf.filePath;
  }

  const nextId = db.salidas.length > 0 ? Math.max(...db.salidas.map(s => s.id)) + 1 : 1;
  const numSalida = `SAL-${String(nextId).padStart(3, '0')}`;
  const now = getNowFormatted();

  const newSalida = {
    id: nextId,
    numero: numSalida,
    fecha,
    area_servicio,
    tipo_salida,
    numero_documento: String(numero_documento).trim(),
    registrado_por: `${req.user.nombres} ${req.user.apellidos}`,
    observacion: observacion || '',
    documento_pdf: documentAttachment,
    items: requestedItems
  };

  db.salidas.unshift(newSalida);

  newSalida.items.forEach(it => {
    const prod = db.productos.find(p => p.id === it.producto_id);
    const stockAntes = Number(prod.stock_actual);
    const stockDespues = stockAntes - it.cantidad;
    prod.stock_actual = stockDespues;
    prod.fecha_actualizacion = now;

    db.movimientos.unshift({
      id: db.movimientos.length > 0 ? Math.max(...db.movimientos.map(m => m.id)) + 1 : 1,
      fecha_hora: now,
      tipo: 'Salida',
      salida_id: newSalida.id,
      producto_id: prod.id,
      producto: it.producto,
      cantidad: -Math.abs(Number(it.cantidad || 0)),
      area_proveedor: newSalida.area_servicio,
      registrado_por: newSalida.registrado_por,
      numero_documento: newSalida.numero_documento,
      ubicacion: it.ubicacion || (prod ? prod.ubicacion : 'Estante A - Fila 2'),
      stock_antes: stockAntes,
      stock_despues: stockDespues,
      observacion: newSalida.observacion,
      documento_pdf: newSalida.documento_pdf
    });
  });

  if (!writeDb(db)) {
    removePdfAttachment(attachmentPath);
    return res.status(500).json({ error: 'No se pudo guardar la salida' });
  }
  res.status(201).json(newSalida);
});

// ================= MOVIMIENTOS =================
app.get('/api/movimientos', (req, res) => {
  const db = readDb();
  let items = db.movimientos || [];
  const { q, tipo, area_proveedor, fecha_desde, fecha_hasta } = req.query;
  const search = String(q || '').trim().toLowerCase();
  if (search) {
    items = items.filter(movimiento => [
      movimiento.producto, movimiento.area_proveedor, movimiento.registrado_por,
      movimiento.numero_documento, movimiento.marca
    ].some(value => String(value || '').toLowerCase().includes(search)));
  }
  if (tipo && tipo !== 'Todos') {
    items = items.filter(movimiento => movimiento.tipo === tipo);
  }
  if (area_proveedor && area_proveedor !== 'Todos') {
    items = items.filter(movimiento => movimiento.area_proveedor === area_proveedor);
  }
  const parseDate = value => {
    const text = String(value || '');
    const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const local = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (iso) return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (local) return new Date(Number(local[3]), Number(local[2]) - 1, Number(local[1]));
    return null;
  };
  const from = fecha_desde ? parseDate(fecha_desde) : null;
  const until = fecha_hasta ? parseDate(fecha_hasta) : null;
  if (from && !Number.isNaN(from.getTime())) {
    items = items.filter(movimiento => {
      const date = parseDate(movimiento.fecha_hora);
      return date && date >= from;
    });
  }
  if (until && !Number.isNaN(until.getTime())) {
    until.setHours(23, 59, 59, 999);
    items = items.filter(movimiento => {
      const date = parseDate(movimiento.fecha_hora);
      return date && date <= until;
    });
  }
  res.json(items);
});

// ================= USUARIOS =================
app.get('/api/usuarios', requireAdmin, (req, res) => {
  const db = readDb();
  res.json((db.users || []).map(publicUser));
});

app.post('/api/usuarios', requireAdmin, (req, res) => {
  const db = readDb();
  const nextId = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;
  const correo = String(req.body.correo || '').trim().toLowerCase();
  if (!req.body.nombres || !req.body.apellidos || !correo) {
    return res.status(400).json({ error: 'Nombres, apellidos y correo son obligatorios' });
  }
  if (db.users.some(user => user.correo.toLowerCase() === correo)) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }
  const temporaryPassword = crypto.randomBytes(18).toString('base64url');
  const newUser = {
    id: nextId,
    nombres: String(req.body.nombres).trim(),
    apellidos: String(req.body.apellidos).trim(),
    correo,
    dni: req.body.dni || '',
    rol: req.body.rol || 'Usuario',
    area: req.body.area || 'Administración',
    estado: req.body.estado || 'Activo',
    fecha_registro: getNowFormatted(),
    password_hash: hashPassword(temporaryPassword),
    must_change_password: true
  };
  db.users.push(newUser);
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo guardar el usuario' });
  res.status(201).json({ user: publicUser(newUser), temporaryPassword });
});

app.post('/api/usuarios/:id/reset-password', requireAdmin, (req, res) => {
  const db = readDb();
  const user = db.users.find(item => item.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
  const temporaryPassword = crypto.randomBytes(18).toString('base64url');
  user.password_hash = hashPassword(temporaryPassword);
  user.must_change_password = true;
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo restablecer la contraseña' });
  res.json({ success: true, temporaryPassword });
});

app.put('/api/usuarios/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  const idx = db.users.findIndex(u => u.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Usuario no encontrado' });
  const currentUser = db.users[idx];
  const allowedFields = ['nombres', 'apellidos', 'correo', 'dni', 'rol', 'area', 'estado'];
  const changes = Object.fromEntries(allowedFields
    .filter(field => req.body[field] !== undefined)
    .map(field => [field, req.body[field]]));
  if (changes.correo) changes.correo = String(changes.correo).trim().toLowerCase();
  if (changes.correo && db.users.some(user => user.id !== id && user.correo.toLowerCase() === changes.correo)) {
    return res.status(409).json({ error: 'Ese correo ya está registrado' });
  }
  Object.assign(currentUser, changes);
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo actualizar el usuario' });
  res.json(publicUser(currentUser));
});

app.delete('/api/usuarios/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const id = Number(req.params.id);
  if (id === req.user.id) return res.status(400).json({ error: 'No puede eliminar su propio usuario' });
  db.users = db.users.filter(u => u.id !== id);
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo eliminar el usuario' });
  res.json({ success: true });
});

// ================= CONFIGURACIÓN (CATEGORÍAS, UNIDADES, ÁREAS, UBICACIONES, CENTRO) =================
app.get('/api/config/:seccion', (req, res) => {
  const db = readDb();
  const seccion = req.params.seccion;
  if (seccion === 'categorias') return res.json(db.categorias || []);
  if (seccion === 'unidades') return res.json(db.unidades || []);
  if (seccion === 'areas') return res.json(db.areas || []);
  if (seccion === 'ubicaciones') return res.json(db.ubicaciones || []);
  if (seccion === 'parametros') return res.json(db.parametros_stock || DEFAULT_STOCK_PARAMETERS);
  if (seccion === 'centro') return res.json(db.centro_info || {});
  res.status(404).json({ error: 'Sección no encontrada' });
});

app.post('/api/config/:seccion', requireAdmin, (req, res) => {
  const db = readDb();
  const seccion = req.params.seccion;
  if (!['categorias', 'unidades', 'areas', 'ubicaciones', 'parametros'].includes(seccion)) {
    return res.status(404).json({ error: 'Sección no editable' });
  }
  const collection = seccion === 'parametros' ? 'parametros_stock' : seccion;
  if (!db[collection]) db[collection] = seccion === 'parametros' ? [...DEFAULT_STOCK_PARAMETERS] : [];
  const nextId = db[collection].length > 0 ? Math.max(...db[collection].map(x => x.id || 0)) + 1 : 1;

  const item = {
    id: nextId,
    fecha_registro: getNowFormatted(),
    ...req.body
  };
  db[collection].push(item);
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo guardar la configuración' });
  res.status(201).json(item);
});

app.put('/api/config/:seccion/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const seccion = req.params.seccion;
  if (seccion === 'centro') {
    db.centro_info = { ...db.centro_info, ...req.body };
    if (!writeDb(db)) return res.status(500).json({ error: 'No se pudieron guardar los datos del centro' });
    return res.json(db.centro_info);
  }
  if (!['categorias', 'unidades', 'areas', 'ubicaciones', 'parametros'].includes(seccion)) {
    return res.status(404).json({ error: 'Sección no editable' });
  }
  const collection = seccion === 'parametros' ? 'parametros_stock' : seccion;
  const id = Number(req.params.id);
  const items = db[collection] || (seccion === 'parametros' ? DEFAULT_STOCK_PARAMETERS : []);
  const idx = items.findIndex(x => x.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Elemento no encontrado' });
  db[collection] = [...items];
  db[collection][idx] = { ...db[collection][idx], ...req.body, id };
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo actualizar la configuración' });
  res.json(db[collection][idx]);
});

app.delete('/api/config/:seccion/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const seccion = req.params.seccion;
  const id = Number(req.params.id);
  if (!['categorias', 'unidades', 'areas', 'ubicaciones', 'parametros'].includes(seccion)) {
    return res.status(404).json({ error: 'Sección no editable' });
  }
  const collection = seccion === 'parametros' ? 'parametros_stock' : seccion;
  const items = db[collection] || (seccion === 'parametros' ? DEFAULT_STOCK_PARAMETERS : []);
  if (!items.some(item => item.id === id)) return res.status(404).json({ error: 'Elemento no encontrado' });
  db[collection] = items.filter(x => x.id !== id);
  if (!writeDb(db)) return res.status(500).json({ error: 'No se pudo eliminar la configuración' });
  res.json({ success: true });
});

// ================= DASHBOARD & RESUMEN =================
app.get('/api/dashboard', (req, res) => {
  const db = readDb();
  const total = db.productos.length;
  const stockBajo = db.productos.filter(p => p.stock_actual > 0 && p.stock_actual <= p.stock_minimo).length;
  const agotados = db.productos.filter(p => p.stock_actual <= 0).length;
  const disponibles = db.productos.filter(p => p.stock_actual > p.stock_minimo).length;

  res.json({
    total_registrados: total,
    disponibles,
    stock_bajo: stockBajo,
    agotados,
    ultimos_movimientos: (db.movimientos || []).slice(0, 5),
    alertas: db.productos.filter(p => p.stock_actual <= p.stock_minimo).slice(0, 5)
  });
});

// Fallback a index.html para SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor SISLUCMA activo en http://localhost:${PORT}`);
});
