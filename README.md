# gastroOS

**Gestión de mesas y atención gastronómica mediante QR.**

> Digitalizar la coordinación del servicio sin perder la atención presencial.

**Estado:** propuesta de MVP 1 (SmartTables & QR). Este README describe el alcance y el entorno objetivo; no certifica que el software ya esté implementado, desplegado o probado. Los comandos de instalación son el contrato previsto para el repositorio inicial y deben actualizarse al implementarlos.

## Acerca del proyecto

gastroOS es una plataforma web modular para restaurantes, resto-bares y cafeterías. Busca centralizar la operación del salón y facilitar que los clientes consulten la carta y soliciten atención sin esperar a que un mozo los vea.

La primera versión combina un dashboard administrativo/operativo, gestión de mesas, códigos QR vinculados a la carta digital y un sistema de llamados en tiempo real y una cuenta digital basada en los consumos registrados por caja. El cajero coordina presencialmente a los mozos: **el personal de atención no necesita utilizar celulares ni aplicaciones durante el servicio.**

Referencia funcional: [Qrolla — Demo](https://qrolla.com/en/demo). El proyecto tendrá su propia identidad y código; Qrolla se usa como referencia de organización y experiencia de usuario.

## Problema y propuesta de valor

En un servicio gastronómico, los clientes pueden esperar para recibir la carta o llamar al mozo. Al mismo tiempo, el personal de caja necesita conocer qué mesas están ocupadas y cuáles requieren atención.

gastroOS propone que cada mesa tenga un QR permanente, una carta digital actualizable y un canal de comunicación con caja. El cliente solicita atención desde su teléfono, el cajero recibe una alerta visual y sonora y comunica la solicitud al mozo. El sistema conserva el historial para supervisar los tiempos de respuesta.

La combinación busca reducir esperas y mejorar la coordinación sin reemplazar el trato humano. No se afirma que estas funcionalidades sean inéditas; su utilidad y diferenciación comercial deberán validarse mediante pruebas con establecimientos reales.

## MVP 1 — SmartTables & QR

| Módulo | Alcance previsto |
|---|---|
| Dashboard | Indicadores reales, ocupación, actividad, solicitudes pendientes y en curso |
| Gestión de mesas | Alta, edición, capacidad, sector, estados, activación y archivado |
| QR | Enlace único por mesa, visualización, descarga, impresión y regeneración |
| Carta digital | Categorías, productos, fotos, descripciones, precios y disponibilidad |
| Sesiones | Ocupación autorizada, liberación, historial y reutilización del QR |
| Atención | Botones «Llamar al mozo» y «Pedir la cuenta», alertas diferenciadas en caja, aceptación y resolución |
| Consumos | Registro y correcciones por el cajero, precios históricos, total real por sesión |
| Cuenta digital | Detalle de consumos, total actualizado y división en partes iguales entre comensales |
| Autenticación | Administrador, cajero, permisos y aislamiento de establecimientos |
| Tiempo real | Sincronización del menú y dashboard mediante Socket.IO |

Alta masiva de mesas y monitor secundario de atención: mejoras opcionales una vez estable el flujo principal.

## Usuarios

| Actor | Responsabilidad |
|---|---|
| Administrador | Configura el negocio, usuarios, mesas, QR y carta; supervisa la operación |
| Cajero | Administra las mesas, recibe llamados y solicitudes de cuenta, registra consumos, avisa al mozo y confirma la atención |
| Mozo | Atiende al cliente y se coordina presencialmente con caja; sin cuenta ni dispositivo propio en el MVP |
| Cliente | Accede a la carta QR y solicita atención, consulta y divide su cuenta y pide la cuenta tras validar su sesión de mesa |

Administrador y cajero utilizan un layout común, con acciones y secciones habilitadas según permisos. El cliente dispone de una página pública optimizada para celulares.

## Flujo de atención

1. El administrador registra una mesa y obtiene su QR imprimible.
2. Al llegar un grupo, el cajero habilita la mesa y comunica un PIN temporal de acceso.
3. El cliente escanea el QR, consulta la carta y utiliza el PIN para confirmar su llegada. El primer acceso autorizado ocupa la mesa automáticamente; los demás comensales se vinculan a la misma sesión.
4. El cliente pulsa «Llamar al mozo». El backend registra la solicitud y actualiza el dashboard en tiempo real.
5. Caja recibe una alerta visual y sonora, avisa al mozo presencialmente y marca el llamado en atención.
6. El mozo atiende a los clientes y lo comunica a caja. El cajero marca la solicitud como resuelta.
7. El mozo informa los consumos presencialmente a caja y el cajero los registra. El cliente consulta el detalle y el total actualizado en «Mi cuenta», puede dividirlo en partes iguales y, al confirmar «Pedir la cuenta», genera una alerta diferenciada en caja.
8. Al retirarse los clientes, el cajero libera la mesa; la sesión y sus credenciales se cierran. El mismo QR sirve para el próximo grupo.

El PIN temporal es la propuesta de seguridad inicial, pendiente de validación de UX con el equipo. Una foto de un QR no debe permitir ocupar una mesa ni enviar llamados desde fuera del establecimiento. La carta pública puede consultarse sin PIN. Caja también puede ocupar manualmente una mesa para quienes prefieran atención tradicional.

```mermaid
flowchart TD
    A[Cliente escanea QR] --> B[Carta digital Next.js]
    B --> C[Activación autorizada de sesión]
    C --> D[Cliente solicita atención]
    D --> E[API Express valida y guarda]
    E --> F[(MongoDB)]
    E --> G[Socket.IO tras confirmar persistencia]
    G --> H[Dashboard del cajero]
    H --> I[Comunicación presencial al mozo]
    I --> J[Atención al cliente]
    J --> K[Cajero confirma atención]
    K --> E
```

## Carta y cuenta digital del cliente

La carta tendrá una barra inferior fija, accesible y adaptada a celulares, con tres acciones visibles: «Llamar al mozo», «Pedir la cuenta» y «Dividir cuenta». El tercer botón abre directamente el divisor sin avisar a caja. Un acceso «Mi cuenta» muestra el total sin generar una solicitud. Al pedir la cuenta, se abre un panel con productos consumidos, cantidades, precios y total, más un botón de confirmación para avisar a caja. En ese mismo panel se ofrece «Dividir cuenta».

Ejemplo ilustrativo:

| Consumo | Cantidad | Subtotal |
|---|---:|---:|
| Hamburguesa | 2 | $24.000 |
| Trago | 2 | $16.000 |
| Papas con cheddar | 1 | $8.500 |
| **Total** | | **$48.500** |

Si son 4 comensales, corresponde $12.125 por persona. Si son 3, dos abonan $16.166,67 y uno $16.166,66; la suma coincide exactamente con el total. La división se ajusta al número elegido y es solo informativa. No realiza pagos ni crea deudas individuales.

El mozo toma pedidos de forma tradicional, sin celular. El cajero registra los consumos; el backend mantiene el precio histórico y calcula la cuenta. Si se agrega o corrige un consumo, se actualiza el total en todos los dispositivos autorizados de la mesa. Las solicitudes de mozo y cuenta pueden coexistir. Pedir la cuenta no implica pago ni libera la mesa; el cierre lo realiza el cajero. El cobro sigue fuera del sistema en el MVP.

## Referencia visual de las interfaces

La maqueta acordada propone un diseño SaaS claro con acentos violetas, tarjetas y estados fácilmente reconocibles. Se adapta a la marca del establecimiento.

| Vista | Diseño y comportamiento |
|---|---|
| Cliente | Carta móvil con categorías, fotos, precios, total actual y barra inferior de tres acciones: llamar al mozo, pedir la cuenta y dividir cuenta. Sin carrito ni autopedidos. |
| Cajero | Dashboard de escritorio con sidebar, indicadores reales, grilla de mesas y detalle de comensales, consumos, total y alertas independientes de mozo/cuenta. |
| Monitor de mozos (opcional) | Pantalla compartida cerca de caja, de solo lectura y acceso de personal autorizado: mesa, solicitud, antigüedad y estado en tiempo real. No requiere teléfonos ni cuentas individuales de mozos. |

El cajero conserva el control de la operación y comunica las solicitudes presencialmente. La pantalla adicional es una mejora opcional, no un requisito de hardware ni una dependencia de la primera entrega. La imagen conceptual no implica que estén disponibles funciones de pedidos, cobros o ventas fuera del alcance.

## Estados y reglas principales

| Mesa | Significado |
|---|---|
| AVAILABLE | Habilitada, sin sesión activa |
| OCCUPIED | Sesión activa |
| INACTIVE | Fuera de servicio |

| Solicitud | Significado |
|---|---|
| PENDING | Cliente solicitó atención |
| IN_PROGRESS | Cajero avisó al mozo |
| RESOLVED | Cajero confirmó la atención |
| CANCELLED | Solicitud cancelada con motivo o por cierre de sesión |

La ocupación y la atención son independientes. Una mesa puede estar ocupada y no tener llamados. Cada mesa tiene como máximo una sesión activa y cada sesión como máximo una solicitud abierta de cada tipo (llamar al mozo y pedir la cuenta). Al liberar una mesa se cancelan solicitudes pendientes y se invalidan los accesos temporales. Las operaciones concurrentes deben preservar estas reglas en la base de datos.

## Stack tecnológico

| Área | Tecnología |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript |
| Backend | Node.js, Express, TypeScript |
| Base de datos | MongoDB, Mongoose |
| Comunicación | REST `/api/v1`, Socket.IO |
| UI y formularios | Tailwind CSS, shadcn/ui, Lucide, React Hook Form |
| Consultas / validación | TanStack Query, Zod |
| Seguridad | Argon2id, JWT, refresh tokens rotativos, Helmet, rate limiting, RBAC |
| Calidad | ESLint, Prettier |
| Entorno | MongoDB Atlas (desarrollo), Pino |

Next.js y Express son servicios independientes. MongoDB solo es accesible desde el backend. Socket.IO notifica cambios persistidos; la API REST y MongoDB son la fuente de verdad. Se propone un monolito modular, sin microservicios ni infraestructura innecesaria para el MVP.

```mermaid
flowchart LR
    A[Cliente QR / Personal] --> B[Next.js + React]
    B --> C[Express API + Socket.IO]
    C --> D[Middlewares y servicios]
    D --> E[Mongoose]
    E --> F[(MongoDB)]
```

## Estructura prevista del repositorio

```text
gastroOS/
├── CLAUDE.md               # Instrucciones y restricciones del agente
├── README.md               # Presentación e instalación
├── frontend/               # Next.js + React + TypeScript (package.json y node_modules propios)
└── backend/                # Express + TypeScript + Mongoose (package.json y node_modules propios)
    └── src/
        ├── config/
        ├── middlewares/
        ├── modules/         # Dominios de negocio
        ├── routes/
        ├── sockets/
        ├── errors/
        ├── app.ts
        └── server.ts
```

Cada módulo backend contará con routes, controllers, services, models, validation y tipos según corresponda. Las colecciones principales serán establecimientos, usuarios, mesas, sesiones, categorías, productos, consumos y solicitudes de atención/cuenta, además de credenciales temporales y auditoría.

## Instalación local (prevista)

> Estos pasos son una guía para el repositorio que se construirá, no comandos ya verificados. Si todavía no existen los archivos o scripts, implementar primero la fase de configuración según `CLAUDE.md`.

### Requisitos

- Node.js LTS compatible con las dependencias elegidas y npm (versiones fijadas en el repositorio durante la fase inicial).
- Git.
- Un cluster de desarrollo en MongoDB Atlas (el plan gratuito alcanza). Atlas ya funciona como replica set, requisito de las transacciones multidocumento.

### Inicio

`backend/` y `frontend/` se instalan por separado (la raíz no tiene `package.json`). Una vez implementada la configuración:

```bash
cd backend
npm install
cd ../frontend
npm install
# Crear frontend/.env.local y backend/.env a partir de sus .env.example
# En PowerShell usar Copy-Item; en Bash, cp.
# Completar MONGODB_URI en backend/.env con la cadena de conexión de Atlas.
# En una terminal: cd backend; npm run seed:dev; npm run dev
# En otra terminal: cd frontend; npm run dev
```

Direcciones de desarrollo propuestas:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:4000`
- Dashboard: `/dashboard`
- Mesas: `/dashboard/tables`
- Carta vinculada al QR: `/t/[qrToken]`
- API: `/api/v1`

### Base de datos compartida (MongoDB Atlas)

Todo el equipo usa **un mismo cluster y una misma base** (`gastroos_dev`). Cada integrante tiene **su propio usuario** de base de datos, así se puede quitar el acceso a una persona sin cambiarle la contraseña a nadie más.

**Una sola persona (dueña del cluster) hace esto una vez:**

1. Crear una cuenta en [cloud.mongodb.com](https://cloud.mongodb.com) y un proyecto llamado `gastroOS`.
2. *Create cluster* → plan **Free (M0)**, proveedor AWS, región **São Paulo (sa-east-1)**, la más cercana a Argentina.
3. *Project → Access Manager → Invite to Project*: invitar a los otros tres integrantes por email, con un rol que les permita editar *Network Access* (por ejemplo *Project Owner*), para que cada uno agregue su propia IP.
4. *Security → Database Access → Add New Database User*, **uno por integrante** (`naza`, `fabri`, `nico`, `valen`):
   - método *Password*, con *Autogenerate Secure Password*;
   - en *Database User Privileges* → *Specific Privileges* → rol `readWrite`, base `gastroos_dev`;
   - pasarle a cada uno su contraseña **por privado**, nunca por el grupo ni por git.

**Cada integrante hace esto en su computadora:**

1. Aceptar la invitación al proyecto de Atlas.
2. *Security → Network Access → Add IP Address → Add Current IP Address*. Si cambia la IP (otra red, router reiniciado), repetir este paso. No usar `0.0.0.0/0`: deja el cluster abierto a cualquier IP.
3. En el cluster: *Connect → Drivers* y copiar la cadena `mongodb+srv://...`.
4. Copiar `backend/.env.example` como `backend/.env`. En `MONGODB_URI`, pegar la cadena con **su** usuario y contraseña. Si la contraseña tiene `@ : / ? # %`, codificarlos en formato URL. Dejar `MONGODB_DB_NAME=gastroos_dev`.
5. Levantar el backend y verificar la conexión:

```powershell
cd backend
npm install
npm run dev
```

Con la conexión correcta, la consola muestra `Conectado correctamente a MongoDB Atlas (base: gastroos_dev)` y `http://localhost:4000/api/v1/health/ready` responde `{"status":"ready"}`. Si falla, la consola indica la causa probable: usuario o contraseña incorrectos, IP no habilitada o cluster no encontrado.

### Configuración de entorno

Ejemplos de nombres previstos (sin secretos reales):

| Archivo | Variable | Uso |
|---|---|---|
| backend/.env | `PORT` | Puerto del backend, p. ej. 4000 |
| backend/.env | `MONGODB_URI` | Cadena de conexión de MongoDB Atlas, con el usuario propio de cada integrante |
| backend/.env | `MONGODB_DB_NAME` | Base compartida de desarrollo (`gastroos_dev`) |
| backend/.env | `PUBLIC_APP_URL` | URL pública utilizada para construir QR |
| backend/.env | `APP_ORIGIN` | Origen permitido de la aplicación |
| backend/.env | `JWT_ACCESS_SECRET` | Secreto de firma generado de forma segura |
| backend/.env | `PIN_HMAC_SECRET` | Secreto independiente para PIN temporales |
| backend/.env | `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Credenciales configurables solo para desarrollo |
| frontend/.env.local | `API_INTERNAL_URL` | URL interna del backend para proxy/render de servidor |

Los nombres y valores exactos deben coincidir con los `.env.example` y el validador implementados. Los secretos no se exponen mediante variables `NEXT_PUBLIC_*`, no se publican en Git y no se reutilizan en producción. Preferir frontend y API bajo el mismo origen mediante proxy, manteniendo Express independiente. Configurar también el proxy de WebSocket/Socket.IO.

### Probar desde un teléfono

Conectar computadora y teléfono a la misma red local, configurar el frontend para escuchar en la interfaz de red adecuada y utilizar la IP LAN de la computadora como `PUBLIC_APP_URL` y origen de desarrollo. Asegurar que el proxy de API y Socket.IO funcione desde esa URL y que el firewall permita el acceso local necesario. Generar el QR con la URL LAN; `localhost` en el teléfono apunta al propio teléfono. Usar HTTPS en producción; cualquier ajuste de cookies para HTTP local debe limitarse al entorno de desarrollo.

## Scripts previstos

Se ejecutan dentro de `backend/` o `frontend/`, según corresponda.

| Comando | Propósito |
|---|---|
| `npm run dev` | Ejecutar el servicio en desarrollo |
| `npm run build` | Compilar el servicio |
| `npm run lint` | Revisar estilo y convenciones |
| `npm run typecheck` | Verificar TypeScript |
| `npm run seed:dev` | Crear datos mínimos de desarrollo de forma segura e idempotente |

No conectar seeds a una base de datos de producción. Actualizar esta sección cuando los scripts estén disponibles y hayan sido verificados.

## Seguridad y calidad

- Autenticación del personal, permisos ADMIN/CASHIER y aislamiento de datos por establecimiento.
- El QR identifica una mesa, no autoriza operaciones privadas. La cuenta solo es visible para clientes autorizados de la sesión activa y personal del establecimiento; no se aceptan totales suministrados por el cliente. Sesiones de cliente temporales, validación de presencia y revocación al cerrar mesa.
- Validaciones backend, protección CSRF y NoSQL, límites de solicitudes, secretos mediante entorno, logs sin credenciales y manejo centralizado de errores.
- Índices únicos, operaciones atómicas/transacciones para evitar ocupaciones o llamados duplicados.
- Eventos Socket.IO autorizados, recuperación de estado tras reconexión y alertas visuales aunque el sonido esté bloqueado por el navegador.
- Diseño responsive y accesible; confirmación de acciones solo después de respuesta exitosa de la API.

La medición del servicio utiliza las fechas de solicitud, aviso al mozo y confirmación de atención registradas por caja. Son métricas operativas aproximadas al servicio real, no mediciones automáticas del desplazamiento o desempeño individual de cada mozo.

## Roadmap

- [ ] Fase 0 — Configuración, arquitectura, conexión MongoDB y middlewares.
- [ ] Fase 1 — Login, roles, usuarios y establecimientos.
- [ ] Fase 2 — Dashboard básico, gestión de mesas y QR real (primera entrega funcional).
- [ ] Fase 3 — Carta digital pública y gestión de productos.
- [ ] Fase 4 — Sesiones de mesa, ocupación autorizada y cierre.
- [ ] Fase 5 — Llamado al mozo, alertas en caja y sincronización en tiempo real.
- [ ] Fase 6 — Consumos por caja, cuenta digital, solicitud de cuenta y división.
- [ ] Fase 7 — Verificación manual, seguridad, documentación y piloto en un establecimiento.

El criterio de éxito del MVP es poder escanear un QR real desde otro dispositivo, consultar la carta, ocupar una mesa con autorización, enviar un llamado, recibirlo en caja sin recargar la página, confirmar la atención, registrar consumos, visualizar el total real, dividir y pedir la cuenta con alerta en caja, y liberar la mesa conservando su historial.

## Fuera del alcance inicial

Autopedidos del cliente y comandas de cocina, pagos integrados y facturación, inventario, costos, proveedores, reservas, suscripciones, fidelización, modelos 3D, realidad aumentada y recorridos virtuales. Estos módulos podrán integrarse después de validar el núcleo operativo. No se desarrollará una aplicación móvil ni notificaciones push para mozos en esta etapa.

## Modelo comercial (a validar)

A largo plazo, gastroOS podría ofrecerse como SaaS por establecimiento, con una suscripción y módulos adicionales. Antes de definir precios, validar con restaurantes, cafeterías y resto-bares si el sistema reduce tiempos de espera y mejora la coordinación diaria. No hay precios comerciales ni demanda confirmada en esta etapa.

## Colaboración

Consultar [CLAUDE.md](CLAUDE.md) antes de implementar. Trabajar por fases, mantener el alcance acordado y ejecutar `lint`, `typecheck` y `build` antes de integrar. El equipo definirá la licencia y condiciones de distribución antes de publicar el producto.
