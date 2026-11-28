# SISLUCMA - Sistema de Control de Almacén e Inventario
Centro de Salud San Luis de Lucma

Sistema web desarrollado con **Node.js, Express, HTML5, CSS3 y Vanilla JavaScript**, con almacenamiento de datos persistente en JSON.

---

## Instrucciones para ejecutar en Visual Studio Code

### 1. Abrir la carpeta en VS Code
1. Abra **Visual Studio Code**.
2. Vaya a **Archivo (File) > Abrir carpeta (Open Folder...)**.
3. Seleccione esta carpeta del proyecto.

### 2. Instalar dependencias
Abra la terminal integrada en VS Code (`Ctrl + ~` o Terminal > Nueva Terminal) y ejecute:
```bash
npm install
```

### 3. Iniciar el servidor
En la misma terminal, ejecute:
```bash
node server.js
```
*(O también: `npm start`)*

Antes del primer inicio, configure localmente el correo y la contraseña del administrador inicial. En PowerShell:
```powershell
$env:ADMIN_EMAIL="admin@centro.gob.pe"
$env:ADMIN_PASSWORD="una-clave-segura-de-al-menos-12-caracteres"
node server.js
```
No use estas credenciales de ejemplo: reemplace ambos valores por credenciales privadas. La contraseña se almacena como hash; no se guarda en texto plano. El servidor genera y conserva una clave de sesión local en `data/.session-secret`. Los usuarios nuevos reciben una contraseña temporal de un solo uso y deben cambiarla al iniciar sesión.

Las alertas de vencimiento utilizan el valor activo de **Alerta de vencimiento** en Configuración. Las salidas validan las existencias disponibles y no permiten consumir productos vencidos; para retirarlos, registre el tipo **Merma/Vencimiento**.

Las entradas y salidas permiten adjuntar opcionalmente un PDF de hasta 5 MB. Los archivos se guardan en `data/attachments/` con nombres internos aleatorios; la carpeta está excluida de Git. Los documentos históricos que solo contienen una referencia conservan ese texto y no tienen descarga asociada.

Para registrar una entrada se seleccionan un proveedor activo, la fecha, el tipo y número de documento, y uno o más productos activos con cantidad, unidad y ubicación. El número de documento debe ser único para el proveedor y tipo. Las unidades compatibles se convierten a la unidad de inventario del producto; al guardar, se actualizan las existencias y se crea un movimiento vinculado a la entrada por cada producto. El usuario registrado se toma de la sesión activa.

Las listas de Inventario, Productos, Proveedores, Entradas, Salidas, Movimientos, Alertas, Usuarios y catálogos de Configuración muestran 8 registros por página. La paginación presenta el rango visible a la izquierda y los botones numéricos a la derecha. Los filtros se aplican antes de paginar; Entradas permite buscar por documento, proveedor o producto y filtrar por proveedor y rango de fechas.

El asistente de inventario aparece como un botón flotante al iniciar sesión. Responde consultas locales sobre stock crítico o bajo, vencimientos, cantidades de productos y movimientos recientes. Está protegido por la sesión, consulta los datos actuales del sistema y no envía información a servicios externos; es un asistente de consultas por intenciones predefinidas, no un modelo generativo.

Los iconos de interfaz usan Iconify con la colección Lucide servida localmente. Para regenerar el componente y el subconjunto de iconos incluido en el cliente ejecute `npm run build:icons`. Las licencias de Lucide y del web component Iconify Icon se incluyen en `public/licenses/`.

### 4. Abrir en el navegador
Abra su navegador web e ingrese a:
👉 **http://localhost:3000**

---

## Base de Datos
El sistema cuenta con persistencia de datos local en `data/database.json`. No requiere configuración previa de motores de base de datos como MySQL o PostgreSQL.
