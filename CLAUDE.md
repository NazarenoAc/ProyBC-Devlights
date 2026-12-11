# CLAUDE.md — gastroOS

## 1. Misión y alcance

Actúa como un Senior Full Stack Developer y Software Architect. Construye gastroOS de forma incremental, con código seguro, mantenible, testeable y una interfaz profesional. El resultado debe ser un producto funcional, no una maqueta con datos hardcodeados.

**Producto:** SaaS modular de gestión gastronómica para restaurantes, resto-bares y cafeterías.

**MVP 1 — SmartTables & QR:** dashboard administrativo y operativo inspirado en la organización funcional de Qrolla (https://qrolla.com/en/demo), gestión de mesas, carta digital vinculada a cada QR, ocupación de mesas al activar una sesión desde el QR y solicitudes de atención recibidas en tiempo real en la caja, registro de consumos por caja, cuenta digital y división en partes iguales. Usar identidad visual propia; no copiar código, marcas ni recursos de terceros.

**Orden de prioridad:** primero hacer funcionar de punta a punta la gestión de mesas y su QR; después conectar la carta, las sesiones autorizadas y el llamado al mozo; finalmente incorporar consumos, solicitud de cuenta y división. No empezar por módulos avanzados.

### Decisiones de producto no negociables

- El administrador configura el establecimiento, el personal y la carta.
- El cajero administra las mesas y sus QR (alta, edición, desactivación, archivado y regeneración) y opera el salón desde su panel.
- El cajero utiliza el dashboard para administrar la operación del salón y coordinar presencialmente a los mozos.
- El mozo realiza la atención tradicional: va y vuelve de caja, donde recibe indicaciones del cajero. **No utiliza un teléfono, no tiene panel móvil ni necesita una cuenta en el MVP.**
- El cliente escanea el QR de su mesa con su propio celular, consulta la carta y, con sesión autorizada, puede llamar al mozo, consultar su cuenta, pedirla y dividirla entre comensales sin registrarse.
- El cajero recibe las solicitudes visual y sonoramente, comunica al mozo qué mesa atender y registra el resultado.
- Un monitor secundario de solo lectura para el personal es opcional, no condiciona el MVP.
- El mozo comunica los consumos presencialmente a caja; el cajero los registra en la sesión correspondiente.
- No desarrollar PWA para mozos, Web Push, chat, autopedidos, carrito, comandas, cobros integrados, facturación, reservas, inventario, 3D, VR, AR, fidelización o suscripciones comerciales. El rol cajero no implica implementar gestión económica de caja en esta etapa.

## 2. Stack obligatorio y complementario

| Capa | Tecnología |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript estricto |
| Backend | Node.js, Express, TypeScript estricto |
| Persistencia | MongoDB, Mongoose |
| Contrato | API REST JSON versionada `/api/v1` |
| Tiempo real | Socket.IO (servidor Express y cliente React) |
| UI propuesta | Tailwind CSS, shadcn/ui, Lucide |
| Formularios / datos remotos | React Hook Form, Zod, TanStack Query |
| Seguridad | Argon2id, JWT en cookie HttpOnly (sin refresh tokens en el MVP), Helmet, rate limiting |
| Calidad | TypeScript estricto, Prettier (sin ESLint ni pruebas automatizadas, por decisión del equipo) |
| Operación | MongoDB Atlas (replica set gestionado) para desarrollo; sin librería de logs por ahora (decisión del equipo) |

No reemplazar Express por Route Handlers o Server Actions de Next.js, ni MongoDB/Mongoose por otro proveedor u ORM. Next.js se encarga de la presentación; Express es la fuente de autoridad para permisos, reglas de negocio, estado y persistencia. Los Route Handlers o un proxy podrán utilizarse únicamente como transporte si es necesario, nunca para duplicar lógica de negocio.

Elegir versiones estables compatibles entre sí y con el runtime Node LTS soportado; fijarlas en package.json y lockfile. Verificar la documentación de las versiones elegidas antes de usar APIs específicas. Evitar dependencias redundantes.

## 3. Forma de trabajo del agente

1. Inspeccionar el repositorio, archivos de instrucciones, lockfiles y scripts existentes antes de modificar nada. Preservar el código y las decisiones válidas; no sobrescribir trabajo ajeno.
2. Presentar un plan breve y dividir cada tarea en cambios verificables. Implementar solo la fase solicitada.
3. Definir contratos, modelos, índices y validaciones junto a cada funcionalidad. No introducir módulos vacíos ni abstracciones innecesarias.
4. El README contiene solo la descripción funcional de la app; actualizarlo si cambia el alcance. No se mantiene documentación aparte de arquitectura, API ni instalación en el repositorio (decisión del equipo).
5. Ejecutar los chequeos correspondientes (`build`, que también revisa los tipos) y verificar manualmente lo implementado; informar resultados reales, cambios, limitaciones y tareas pendientes. Nunca afirmar que se verificó algo que no se ejecutó.
6. No guardar secretos, contraseñas reales ni datos privados en código, fixtures, logs o commits. No ejecutar operaciones destructivas sobre bases de datos existentes sin autorización explícita.
7. Ante una ambigüedad que cambie reglas de negocio, seguridad o alcance, señalarla y pedir una decisión. No ampliar el alcance por iniciativa propia.
8. Usar inglés para identificadores y código; español rioplatense claro para textos de interfaz y documentación funcional. Mantener UTC para timestamps persistidos y mostrar fechas en la zona horaria del establecimiento.

## 4. Arquitectura propuesta

Monolito modular. Frontend y backend independientes en un mismo repositorio: cada carpeta es un proyecto npm propio, con su `package.json`, `package-lock.json` y `node_modules`. La raíz no tiene `package.json` ni dependencias; no usar npm workspaces.

```text
gastroOS/
├── CLAUDE.md
├── README.md
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/
│       │   ├── (auth)/login/
│       │   ├── (staff)/dashboard/
│       │   │   ├── tables/
│       │   │   ├── menu/
│       │   │   ├── requests/
│       │   │   ├── staff/
│       │   │   └── settings/
│       │   └── t/[qrToken]/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── lib/
│       ├── providers/
│       └── types/
└── backend/
    └── src/
        ├── config/
        ├── middlewares/
        ├── modules/
        │   ├── auth/
        │   ├── users/
        │   ├── establishments/
        │   ├── tables/
        │   ├── table-sessions/
        │   ├── categories/
        │   ├── products/
        │   ├── service-requests/
        │   ├── consumptions/
        │   ├── bills/
        │   ├── dashboard/
        │   └── public/
        ├── routes/
        ├── sockets/
        ├── errors/
        ├── utils/
        ├── types/
        ├── app.ts
        └── server.ts
```

Cada dominio incluye, donde corresponda, `<domain>.routes.ts`, `.controller.ts`, `.service.ts`, `.model.ts`, `.validation.ts`, `.types.ts`. No crear archivos sin responsabilidad real. Separar `app.ts` (configuración Express testeable) de `server.ts` (conexión MongoDB, HTTP, Socket.IO y cierre ordenado).

- Routes: registro de endpoints y middlewares.
- Controllers: traducir HTTP a llamadas de servicio y respuestas; sin lógica de negocio.
- Services: reglas de negocio, transacciones, consultas acotadas al tenant.
- Models: esquemas, índices y persistencia Mongoose.
- Validations: esquemas Zod de body, query y params; campos permitidos explícitos.
- Sockets: autenticación, autorización y publicación de cambios persistidos.
- Frontend: componentes reutilizables, features por dominio y cliente API tipado. No acceder directamente a MongoDB ni confiar en la UI como control de seguridad.

## 5. Roles y permisos

| Acción | ADMIN | CASHIER | Cliente QR |
|---|---|---|---|
| Gestionar usuarios de su establecimiento y configuración | Sí | No | No |
| Crear, editar, desactivar, archivar mesas | Sí | Sí | No |
| Regenerar QR | Sí | Sí | No |
| Ver/descargar QR | Sí | Sí | No |
| Ver dashboard operativo y mesas | Sí | Sí | No |
| Habilitar llegada, ocupar manualmente, cerrar sesiones | Sí | Sí | No |
| Gestionar carta y categorías | Sí | No | No |
| Consultar carta publicada | Sí | Sí | Sí |
| Solicitar mozo | No (salvo acceso como cliente autorizado) | No | Sí, con sesión válida |
| Aceptar/resolver/cancelar solicitudes de atención y cuenta | Sí | Sí | No |
| Registrar/corregir consumos y consultar cuenta de cualquier mesa propia | Sí | Sí | No |
| Consultar y dividir cuenta de su sesión; pedir la cuenta | No (salvo acceso de cliente autorizado) | No | Sí |
| Consultar estadísticas e historial operativo | Sí | Sí | No |

El mozo es un actor físico sin acceso al sistema. No crear rol WAITER, cuentas, asignaciones de mozos ni interfaces personales para ellos en este MVP. La única excepción visual es el monitor compartido opcional de solo lectura, administrado desde caja. La identificación de mozos individuales podría ser una evolución futura; las métricas iniciales son del servicio de caja/salón, no de desempeño individual de mozos.

Cada usuario de personal pertenece a un único establecimiento en esta versión. ADMIN y CASHIER comparten layout con navegación y acciones condicionadas por permisos. No existe un superadmin global ni alta pública de establecimientos en el MVP. No hay seed: en desarrollo, el establecimiento y su primer ADMIN se crean con `POST /api/v1/auth/register` (por ejemplo desde Thunder Client), ruta que no existe con `NODE_ENV=production`. Los cajeros, mesas y carta se crean desde el panel.

## 6. Dashboard y gestión de mesas (primera prioridad)

### Dashboard

- Sidebar responsive, header con nombre del establecimiento, usuario, rol, estado de conexión y cierre de sesión.
- KPIs reales: mesas totales no archivadas, habilitadas, disponibles, ocupadas, inactivas, llegadas pendientes y solicitudes pendientes/en curso.
- Ocupación = ocupadas / habilitadas × 100; devolver 0 si no existen habilitadas. Las preparadas para llegada siguen libres hasta activación.
- Capacidad de mesas habilitadas, sesiones activas y actividad reciente (aperturas, cierres, solicitudes).
- Acceso rápido a mesas; actualizar tras mutaciones, eventos y reconexión. No mostrar cifras inventadas, ventas, facturación o recaudación inexistentes.

### Mesas

- Vista de tarjetas como pantalla principal del salón y listado alternativo; búsqueda por nombre/número y filtros por sector y estado.
- Alta individual, edición, habilitación/deshabilitación, archivado lógico. Alta masiva por rango como mejora después de validar alta individual; si se incorpora, limitar tamaño y usar comportamiento atómico documentado.
- Número positivo único por establecimiento, incluso en archivadas (no reutilizar inicialmente); nombre opcional, capacidad entera positiva y sector opcional.
- Acciones de QR: ver, descargar PNG/SVG, imprimir, copiar enlace y regenerar (personal, con confirmación).
- Acciones de operación: habilitar llegada (PIN), ocupar manualmente, consultar duración e historial, liberar mesa.
- Ocupación: AVAILABLE (habilitada, sin sesión activa), OCCUPIED (sesión activa), INACTIVE (deshabilitada); archivadas fuera de la operación normal. No implementar reservas.
- La ocupación se deriva de la sesión y el estado habilitado. Una llegada preparada se muestra como indicación adicional, no como ocupación. El estado de atención es independiente.
- Tarjeta de mesa: número/nombre, capacidad, sector, estado operativo, tiempo de ocupación y alerta de atención pendiente/en curso. Priorizar visualmente llamados y pedidos de cuenta con texto, icono y color accesibles. Mostrar total actualizado, abrir detalle de consumos y distinguir el tipo de alerta.

### Referencia visual de las tres vistas

Tomar como guía la maqueta de producto acordada: SaaS limpio, fondo claro, sidebar oscuro, acentos violetas, tarjetas blancas y estados de color con texto e iconos. La paleta es una referencia adaptable a la identidad del establecimiento, no un requisito que sustituya accesibilidad.

- **Cliente (mobile first):** encabezado con marca del restaurante y mesa identificada; categorías y productos con foto, descripción y precio; resumen del consumo actual y tres acciones fijas. El detalle de cuenta y el divisor se presentan en un bottom sheet o panel accesible. No mostrar botones «+», carrito ni autopedidos: únicamente caja registra consumos.
- **Cajero (desktop/tablet):** sidebar, indicadores reales, leyenda y grilla de tarjetas. Al seleccionar una mesa, mostrar comensales, tiempo de ocupación, total, consumos y solicitudes independientes. Las alertas de llamado y cuenta deben poder coexistir, sin ocultar el estado de ocupación. Solo mostrar módulos realmente implementados.
- **Monitor de mozos (opcional, sin dispositivo personal):** ruta de solo lectura para pantalla compartida cerca de caja, abierta por personal autorizado. Mostrar número de mesa, tipo de solicitud, tiempo de espera y estado, en filas grandes legibles a distancia; ordenar pendientes por antigüedad. Sin botones de mutación ni importes privados; sin login individual de mozos. Sincronizar con los mismos eventos y recuperar datos al reconectar. Caja continúa coordinando presencialmente y marcando la atención. No bloquear la primera entrega ni el MVP por esta vista opcional.
- Estados visuales sugeridos: verde disponible, ámbar ocupada, rojo/ámbar de alerta para llamado, violeta para cuenta solicitada, azul para atención en curso y gris inactiva; distinguirlos siempre con etiquetas e iconos, no solo color. Los indicadores deben concordar con los datos reales, no con cifras de la maqueta.

## 7. QR y sesión de mesa

### Identificador público

Al crear una mesa generar `qrToken` aleatorio criptográficamente seguro (por ejemplo UUID v4 con `crypto.randomUUID()`), único globalmente. El QR contiene únicamente la URL `${PUBLIC_APP_URL}/t/${qrToken}`. Generar imagen bajo demanda; no almacenar PNG/Base64 en MongoDB. No incluir credenciales ni tokens de sesión en un QR impreso. La URL debe ser accesible desde otro teléfono, no `localhost`.

El QR permanece estable hasta regeneración. Al regenerarlo, invalidar el anterior y las llegadas preparadas/credenciales de acceso del cliente; bloquear regeneración mientras haya sesión activa en el MVP, para no interrumpir un servicio. Deshabilitar/archivar invalida el acceso operativo y bloquea nuevas sesiones; mostrar mensaje público genérico y coherente. No cachear resoluciones QR ni estados de sesión de forma que sigan aceptando enlaces revocados.

### Ocupación automática segura (propuesta de implementación)

Un QR permanente identifica la mesa, pero no prueba que el cliente esté físicamente presente. **No crear sesiones por una solicitud GET o por el simple hecho de cargar el menú.** Evitar ocupaciones falsas por fotos del QR, previews, bots y recargas.

Flujo recomendado:

1. El cajero habilita la llegada de un grupo en una mesa disponible y obtiene un PIN temporal de acceso. Lo comunica presencialmente. El PIN tiene expiración corta antes de la activación, intentos limitados y se guarda protegido (hash/HMAC con secreto de servidor y separación de propósito); nunca en logs. No usar el PIN de una sesión anterior.
2. El cliente escanea el QR, accede inmediatamente a la carta pública y confirma su presencia introduciendo el PIN una vez en su navegador.
3. El backend valida mesa, establecimiento, llegada vigente y PIN; el primer POST válido abre la sesión de forma atómica. La tarjeta pasa automáticamente a OCCUPIED en caja. No requiere una segunda confirmación manual.
4. Otros comensales pueden vincularse a la misma sesión con el PIN de ese grupo durante una ventana de incorporación limitada; el backend emite credenciales individuales vinculadas a la sesión. Repetir la operación no crea otra ocupación. Permitir al cajero reabrir/rotar el PIN de incorporación si es necesario, sin crear una sesión nueva.
5. El acceso del cliente usa una credencial temporal opaca (aleatoria de alta entropía, hash almacenado) en cookie HttpOnly, Secure en producción, SameSite apropiado, con expiración máxima y verificación de sesión activa. No permitir iniciar solicitudes solo con el qrToken.
6. El cajero puede abrir/ocupar una mesa manualmente si el grupo no utiliza el QR; puede emitir un PIN para que los clientes se incorporen a esa misma sesión si luego lo desean.
7. Al liberar mesa, cerrar sesión, cancelar solicitudes no resueltas con motivo, revocar credenciales e invalidar PIN. El QR físico puede reutilizarse con otro grupo.

Esta es una decisión técnica propuesta para reconciliar seguridad con ocupación automática; requiere confirmar su UX con el equipo. No presentar un QR estático como prueba de presencia. No implementar geolocalización obligatoria. Si se decide eliminar el PIN en el futuro, documentar el mecanismo alternativo de autorización antes de hacerlo.

## 8. Carta digital

Ruta pública Next.js `/t/[qrToken]`, mobile first, sin login para consultar. Mostrar logo, nombre, mesa, categorías, productos publicados, fotografía opcional, descripción, precio en ARS, disponibilidad y barra de acciones inferior fija y accesible con tres botones visibles: «Llamar al mozo», «Pedir la cuenta» y «Dividir cuenta». Añadir acceso «Mi cuenta»/total para consultar sin generar una solicitud; «Dividir cuenta» abre directamente el panel de división sin avisar a caja. Si no hay sesión autorizada, ofrecer acceso con PIN para las acciones privadas; nunca simular que se envió una solicitud.

ADMIN gestiona categorías y productos: creación, edición, orden, disponibilidad, publicación y archivado. Validar imágenes/URLs, precios enteros no negativos en centavos ARS, pertenencia de categoría al tenant, entradas y límites de longitud. No aceptar HTML arbitrario. Para el MVP utilizar imágenes por URL HTTPS de orígenes permitidos o un almacenamiento de objetos configurado; no implementar un sistema de subida complejo sin necesidad. No exponer productos archivados ni información privada; los productos publicados no disponibles pueden verse con estado «No disponible».

Incluir estados de carga, carta vacía, mesa fuera de servicio, QR inválido, error recuperable y sesión finalizada. No desarrollar autopedidos ni carrito. El registro de consumos es exclusivo del personal.

## 9. Llamar al mozo y coordinación presencial

El cliente autorizado presiona «Llamar al mozo». Express valida su credencial y sesión activa, persiste la solicitud y notifica a caja. El dashboard identifica la mesa, resalta su tarjeta y muestra una alerta sonora, lista de llamados y tiempo de espera. El cajero comunica el llamado al mozo en persona; no existe envío al teléfono del mozo.

Estados de una solicitud:

- `PENDING`: registrada, pendiente de comunicación al mozo.
- `IN_PROGRESS`: el cajero confirma que comunicó el llamado al mozo («Enviar mozo»).
- `RESOLVED`: el cajero confirma que se atendió la mesa («Marcar atendida»), cuando el mozo lo informa.
- `CANCELLED`: el cajero/admin cancela con motivo o se cierra la sesión antes de resolver.

Transiciones válidas: PENDING → IN_PROGRESS → RESOLVED; PENDING/IN_PROGRESS → CANCELLED. No reabrir solicitudes terminales. Registrar timestamps, actor de cada transición y motivo cuando corresponda. Aceptar una única solicitud abierta por sesión y por tipo: CALL_WAITER o REQUEST_BILL. Para REQUEST_BILL, IN_PROGRESS indica que caja recibió y gestionó la solicitud; RESOLVED indica entrega/atención confirmada, no pago. Si otro comensal pulsa mientras existe una abierta, retornar la existente y mostrar su estado; no generar nuevas alertas sonoras ni registros duplicados. Limitar frecuencia de llamados incluso después de resolver.

El cliente verá «Solicitud enviada», «El mozo fue avisado» o «Solicitud atendida», según el estado real confirmado por caja. No afirmar que el mozo está físicamente en camino si el cajero no lo sabe.

Ordenar llamadas por antigüedad. Mostrar tiempo transcurrido y destacar demoras según un umbral configurable (por ejemplo 60 segundos, inicialmente ilustrativo). Permitir a caja activar/desactivar el sonido con un gesto explícito (los navegadores pueden bloquear reproducción automática), mostrar si el sonido está deshabilitado y mantener siempre alertas visuales. Al reconectar, recuperar pendientes sin emitir múltiples sonidos por el mismo evento.

## 9.1. Consumos, cuenta digital y división (obligatorio para el MVP final)

Sin autopedidos ni comandas: el mozo toma el pedido presencialmente y comunica los consumos a caja. ADMIN/CASHIER seleccionan la sesión activa y registran productos de la carta, cantidades y observaciones opcionales. Mostrar confirmación y cuenta actualizada. No permitir agregar consumos a sesiones cerradas. Permitir correcciones/anulaciones con motivo, actor y fecha; conservar historial, no eliminar físicamente. Registrar cada consumo efectivamente informado por el personal, no por el simple hecho de visualizar un producto. Evitar duplicados ante reintentos mediante clave de idempotencia por sesión para altas de consumos.

Guardar por línea productId, nombre y precio unitario histórico en centavos ARS, cantidad entera positiva, estado ACTIVE/VOIDED, timestamps, actor y motivo de anulación cuando corresponda. El backend consulta el precio real al crear la línea; no acepta precios o totales enviados por el cliente. Para corregir cantidad, anular la línea y crear su reemplazo con el precio histórico de la original en una transacción auditada. Calcular total como suma de cantidad × precio unitario de líneas activas; limitar cantidades y valores a enteros seguros. No recalcular consumos antiguos si cambia la carta. Mostrar «Sin consumos registrados» y total cero si corresponde. La cuenta no incluye propinas, recargos ni descuentos no implementados.

### Interfaz del cliente

- Barra inferior sticky, con safe area móvil y espacio suficiente para no tapar contenido: tres acciones visibles «Llamar al mozo» (icono campana), «Pedir la cuenta» (icono recibo) y «Dividir cuenta» (icono grupo). La tercera acción abre directamente el panel de división sin generar una solicitud. Mantener identidad visual del local, contraste y estados accesibles. Añadir acceso discreto «Mi cuenta» con total, sin disparar alerta.
- «Pedir la cuenta» abre un drawer/bottom sheet con el detalle real (producto, cantidad, precio unitario, subtotal), total en ARS y confirmación «Solicitar cuenta». Al confirmar, crear REQUEST_BILL de forma idempotente y alertar a caja en tiempo real. Mostrar confirmación solo después de persistencia. No confundir consultar la cuenta con pedirla, ni pedirla con pagarla.
- En el mismo panel, botón «Dividir cuenta». Permitir seleccionar número entero de comensales (por defecto guestCount registrado si existe; en su defecto 2; permitir ajustar, inicialmente de 2 a 100). División en partes iguales del total de la mesa; no requiere que todos hayan escaneado el QR ni crear perfiles de comensales.
- Calcular con centavos enteros: base = floor(totalMinor / n), resto = totalMinor % n. Asignar un centavo adicional a los primeros resto importes para que la suma coincida exactamente con el total. Mostrar monto por persona y aclarar los importes distintos si hay resto. Ejemplo: $48.500 / 3 = 2 personas × $16.166,67 y 1 × $16.166,66. No usar float para operaciones monetarias. La división es informativa y local, no registra deudas ni pagos individuales. Puede consultar el total de nuevo si cambia.
- Al recibir bill:updated, refrescar detalle y total y recalcular división si está abierta. No cachear cuentas privadas públicamente. Mostrar errores/desconexión y no presentar un total desactualizado como confirmado. Solo credenciales temporales de la sesión activa pueden consultar cuenta o solicitarla; revocar al cerrar.

### Caja

- Agregar detalle de cuenta en cada mesa ocupada: alta/corrección/anulación de consumos, total y alerta «Cuenta solicitada» diferenciada de «Llamar al mozo». Una solicitud de cada tipo puede coexistir; no sustituir una por otra. Sonido con deduplicación por evento, y avisos accesibles.
- El cajero comunica al mozo presencialmente que lleve la cuenta o atienda a la mesa, y confirma el estado. Solicitar o resolver la cuenta no libera la mesa. El cajero cierra la sesión manualmente cuando termina el servicio; el cobro se realiza por el método habitual fuera de gastroOS. Conservar consumos y total histórico; no representar una cuenta cerrada como un pago verificado.
- Serializar altas/correcciones/cierre con la misma protección de concurrencia de Table y transacciones. Rechazar consumos posteriores al cierre. Mantener actualizaciones del total y alertas consistentes entre dispositivos.

## 10. Persistencia e integridad

Colecciones iniciales (nombres físicos pueden ajustarse manteniendo significado):

| Colección | Campos principales |
|---|---|
| establishments | name, slug, timezone, logoUrl, brandColor, isActive, timestamps |
| users | establishmentId, name, email, passwordHash, role ADMIN/CASHIER, isActive, timestamps |
| tables | establishmentId, number, name, capacity, sector, qrToken, isActive, archivedAt, operationVersion, timestamps |
| tableSessions | establishmentId, tableId, status ACTIVE/CLOSED, openedAt, openedBy nullable, openingSource QR/STAFF, closedAt, closedBy, guestCount opcional, timestamps |
| tableAdmissions | establishmentId, tableId, tableSessionId opcional, pinDigest, expiresAt, attempts, state, issuedBy, timestamps |
| customerAccess | establishmentId, tableId, tableSessionId, tokenHash, expiresAt, revokedAt, timestamps |
| categories | establishmentId, name, sortOrder, isPublished, archivedAt, timestamps |
| products | establishmentId, categoryId, name, description, priceMinor, currency ARS, imageUrl, isPublished, isAvailable, archivedAt, timestamps |
| consumptions | establishmentId, tableSessionId, productId, productNameSnapshot, unitPriceMinor, currency ARS, quantity, status ACTIVE/VOIDED, idempotencyKey, createdBy, voidedAt, voidedBy, voidReason, timestamps |
| serviceRequests | establishmentId, tableId, tableSessionId, type CALL_WAITER/REQUEST_BILL, status, isOpen, requestedAt, acceptedAt, acceptedBy, resolvedAt, resolvedBy, cancelledAt, cancelledBy, cancellationReason, timestamps |
| auditEvents | establishmentId, actorType, actorId opcional, action, resourceType, resourceId, createdAt, metadata permitida |

Índices y reglas mínimas:

- Unique `establishments.slug`, `users.email` normalizado (login sin selector de tenant), `(establishmentId, number)` en mesas, `tables.qrToken` global.
- Unique parcial `(establishmentId, tableId)` en sesiones con `status: ACTIVE`.
- Unique `(establishmentId, tableSessionId, idempotencyKey)` en consumos; índice de consulta por sesión/estado. Cuenta derivada de los consumos, sin colección de pagos ni saldo duplicado.
- Unique parcial `(establishmentId, tableSessionId, type)` en solicitudes con `isOpen: true`. Actualizar `isOpen` y `status` juntos; solo estados PENDING/IN_PROGRESS son abiertos.
- Una llegada preparada vigente por mesa: invalidar la anterior al emitir otra, serializar la operación con la mesa; índices de búsqueda adecuados. Unique en hashes de credenciales; TTL donde proceda para eliminar credenciales vencidas, sin depender del borrado TTL para validar expiración.
- Índices para listar por tenant/sector/estado y para historial por fechas; justificar los índices en documentación. Crear/verificar índices antes de admitir tráfico.
- No permitir operaciones en una mesa de otro establecimiento, incluso cuando el identificador sea válido. Las referencias deben pertenecer al mismo tenant.
- No desactivar ni archivar mesas ocupadas; no borrar físicamente mesas, sesiones o solicitudes históricas.
- Control de concurrencia: utilizar MongoDB replica set y transacciones para cambios multidocumento. Serializar mutaciones de una misma mesa con una escritura/versionado del documento Table dentro de la transacción (no confiar únicamente en lecturas previas); todos los flujos conflictivos deben participar. Resolver conflictos transitorios con reintentos acotados y duplicados con respuesta coherente. Los índices parciales son última barrera de integridad. No permitir que un llamado se cree después del cierre concurrente de sesión.
- Auditoría de cambios sensibles y apertura/cierre/atención; no guardar PIN, credenciales ni contenido sensible en auditoría.

## 11. API REST orientativa

Prefijo `/api/v1`. Validar body/params/query y autorizar todos los recursos. No confiar en `establishmentId` enviado por el cliente; derivarlo del usuario autenticado, o de la mesa y credencial pública verificadas.

| Método | Endpoint | Permiso |
|---|---|---|
| POST | /auth/login, /auth/logout | Según flujo de auth |
| POST | /auth/register | Solo desarrollo (no existe en producción); crea un establecimiento y su primer ADMIN |
| GET | /auth/me | Personal |
| GET / POST | /users | ADMIN |
| PATCH | /users/:id | ADMIN |
| GET / PATCH | /establishment | Lectura personal; edición ADMIN |
| GET | /dashboard/overview, /dashboard/activity | Personal |
| GET / POST | /tables | Personal |
| GET / PATCH / DELETE | /tables/:id | Personal |
| POST | /tables/bulk | Personal, posterior al CRUD individual |
| GET | /tables/:id/qr | Personal |
| POST | /tables/:id/qr/regenerate | Personal |
| POST | /tables/:id/admissions | Personal; preparar PIN |
| POST | /tables/:id/sessions | Personal; ocupar manualmente |
| GET | /tables/:id/sessions, /tables/:id/sessions/active | Personal |
| POST | /table-sessions/:id/close | Personal |
| GET / POST | /categories, /products | ADMIN |
| GET / PATCH / DELETE | /categories/:id, /products/:id | ADMIN |
| GET | /public/tables/:qrToken | Público; mesa y marca, campos mínimos |
| GET | /public/tables/:qrToken/menu | Público; carta publicada |
| POST | /public/tables/:qrToken/join | PIN válido; credencial de sesión |
| GET | /public/tables/:qrToken/session | Cliente autorizado |
| GET / POST | /table-sessions/:id/consumptions | Personal; listar/registrar |
| POST | /table-sessions/:id/consumptions/:consumptionId/void | Personal; anular con motivo |
| POST | /table-sessions/:id/consumptions/:consumptionId/correct | Personal; corregir cantidad de forma atómica |
| GET | /table-sessions/:id/bill | Personal; cuenta calculada |
| GET | /public/tables/:qrToken/bill | Cliente autorizado; detalle de su sesión y totalMinor |
| POST | /public/tables/:qrToken/service-requests | Cliente autorizado; tipo CALL_WAITER o REQUEST_BILL |
| GET | /public/tables/:qrToken/service-requests/current | Cliente autorizado; estado por tipo |
| GET | /service-requests | Personal |
| POST | /service-requests/:id/accept | Personal |
| POST | /service-requests/:id/resolve | Personal |
| POST | /service-requests/:id/cancel | Personal |
| GET | / | Público; confirma que la API está funcionando, sin datos sensibles |

Definir DTOs explícitos. Respuestas de error consistentes y simples: `{ message }`, más `fields` con el error de cada campo cuando los datos son inválidos. Utilizar 400/422, 401, 403, 404, 409, 429 y 500 según contrato. Evitar enumeración de recursos de otros tenants (404 cuando corresponda). Listados paginados con límites y filtros seguros. No exponer IDs de empleados ni historial privado en rutas públicas.

## 12. Socket.IO y sincronización

Express y Socket.IO comparten el servidor HTTP. REST procesa las operaciones y confirma persistencia; Socket.IO notifica cambios después de completar la transacción. No usar eventos del navegador para cambiar estados saltándose servicios REST.

- Autenticar el handshake del personal y validar establecimiento/rol y vigencia de credenciales. Un cliente puede escuchar exclusivamente eventos de su propia sesión autorizada.
- El servidor decide las rooms: `establishment:<id>:staff` y `table-session:<id>:customer` (o equivalentes). No aceptar nombres arbitrarios de rooms del cliente. Revocar acceso o desconectar conexiones al cerrar sesión, revocar cuenta o vencer credenciales; comprobar autorización en reconexiones.
- Eventos orientativos: `table:updated`, `table-session:opened`, `table-session:closed`, `service-request:created`, `service-request:updated`, `bill:updated`. Payloads mínimos, separados por audiencia; no transmitir información privada al cliente.
- Frontend invalida/refresca consultas TanStack Query en eventos y tras reconexión. Usar estado real de MongoDB como fuente de verdad; deduplicar por ID/versión. Polling moderado de respaldo para recuperar eventos perdidos, con backoff y sin reproducir alertas antiguas indiscriminadamente.
- No prometer entrega exactamente una vez ni funcionamiento sin Internet. Mostrar indicador de desconexión; no confirmar mutaciones hasta que la API responda. El personal conserva su método de atención presencial si falla la red.
- MVP con una instancia backend. Si se escala horizontalmente, evaluar adapter compartido, afinidad si corresponde, estrategia de publicación fiable y pruebas específicas; no añadir Redis sin necesidad actual.

## 13. Seguridad obligatoria

- `authenticate`, `authorize`, `tenantGuard`, `validate`, `authenticateCustomerSession`, `rateLimiter`, `notFound`, `errorHandler` reutilizables. La autorización por recurso se aplica también en los servicios/consultas.
- Argon2id con parámetros revisados según guías vigentes y capacidad del servidor. Login con respuestas genéricas y limitación por IP/cuenta. No incluir passwordHash en DTOs.
- Un único JWT por sesión de personal, con duración de un turno (12 h), firma, algoritmo permitido, issuer, audience y expiración verificados. Sin refresh tokens en el MVP (decisión del equipo): al vencer, se vuelve a iniciar sesión. Comprobar en cada pedido que el usuario y el tenant sigan activos, así desactivar una cuenta la deja afuera de inmediato.
- Preferir mismo origen mediante proxy hacia Express. Cookies HttpOnly, Secure en producción, SameSite adecuado y alcance mínimo; en el MVP la protección CSRF se apoya en cookies `SameSite=Lax` y mismo origen, sin validación de origen ni token adicional (decisión del equipo). CORS restrictivo si se requiere otro origen; no usar wildcard con credenciales.
- Helmet, CSP compatible con Next.js, HTTPS, límites de body, validación de ObjectId y allowlist de campos. No pasar req.body/req.query directamente a filtros MongoDB; evitar operadores NoSQL inyectados y mass assignment.
- Rate limits independientes para auth, PIN, rutas públicas y llamados. PIN con expiración y bloqueo de intentos; no filtrar datos que permitan adivinarlo. No guardar secretos en query strings, QR, localStorage o logs.
- Variables de entorno validadas al arrancar; no hay `.env.example` en el repositorio (cada integrante arma su `.env` con las instrucciones que comparte el equipo). Sin librería de logs por ahora: usar `console` solo para errores y nunca imprimir contraseñas, PIN, tokens, cookies, el body de los pedidos ni la URI de la base. Errores internos sin stack traces públicos. Configurar trust proxy únicamente para proxies conocidos.
- Imágenes de orígenes permitidos; no realizar fetch de URLs arbitrarias desde el backend. No exponer información innecesaria en respuestas públicas.
- Aplicar principios de mínimo privilegio, aislamiento entre establecimientos, actualizaciones de dependencias y revisión de vulnerabilidades. No confundir checklist con garantía absoluta de seguridad.

## 14. UI/UX y accesibilidad

Diseño SaaS profesional inspirado en Qrolla, con marca propia, sidebar, tarjetas de mesa, filtros, modales/drawers, estados vacíos, skeletons y mensajes de error. Panel de caja orientado a desktop/tablet, con lectura rápida a distancia; menú cliente mobile first, liviano y sin descarga de apps. Dark/light si no retrasa el núcleo. Contraste, foco, teclado y estados identificables sin depender del color. La alerta sonora no reemplaza el aviso visual. Priorizar pocos clics y no mostrar módulos sin implementar.

## 15. Fases de desarrollo

| Fase | Entrega verificable |
|---|---|
| 0. Base | Repo, runtime, TypeScript, Express, MongoDB replica set, configuración validada, middlewares globales y scripts |
| 1. Acceso | Login, ADMIN/CASHIER, establecimiento, permisos y aislamiento |
| 2. Mesas + QR (primera entrega funcional) | CRUD de mesas, dashboard de métricas básicas, QR real descargable, ruta pública que identifica mesa y negocio desde un teléfono |
| 3. Carta | Categorías, productos reales, publicación, disponibilidad y menú QR |
| 4. Sesiones | PIN/llegada, activación automática autorizada, ocupación manual, cierre e historial, verificación de concurrencia |
| 5. Llamado | Botón funcional, persistencia, alertas visuales/sonoras, Socket.IO, aceptación/resolución desde caja, feedback al cliente |
| 6. Cuenta digital | Registro de consumos por caja, cuenta real sincronizada, solicitud de cuenta, división exacta en partes iguales |
| 7. Calidad | Verificación manual de flujos críticos, revisión de seguridad, accesibilidad, documentación, despliegue piloto; mejoras opcionales solo si el núcleo está estable |

No confundir la primera entrega de mesas/QR con el MVP final, que incluye carta, llamado y cuenta digital. Al terminar cada fase dejar el proyecto ejecutable. Si un flujo de seguridad posterior aún no existe, no habilitar acciones públicas que dependan de él.

## 16. Criterios de aceptación

El equipo decidió no usar pruebas automatizadas. Estos criterios se verifican manualmente (contra la base compartida de desarrollo, nunca la de producción):

- Login correcto/incorrecto, expiración y revocación de credenciales, RBAC y acceso cruzado entre establecimientos.
- Alta/edición de mesa, duplicados, capacidad inválida, archivado, descarga QR, escaneo desde otro dispositivo, QR regenerado e inactivo.
- Carta pública con productos correctos del establecimiento, precios y disponibilidad reales; sin información interna.
- GET nunca ocupa mesa. PIN inválido/vencido/bloqueado no abre sesión; primer join válido ocupa, múltiples comensales/recargas concurrentes no duplican sesión. Foto vieja del QR sin PIN no autoriza llamados.
- Apertura/desactivación/archivado concurrentes y cierre/llamado concurrentes preservan integridad. Tras cierre, credencial anterior no puede operar sobre una nueva sesión.
- Un llamado genera un único registro abierto, se muestra en caja, puede pasar a IN_PROGRESS y RESOLVED; el cliente ve el estado real. Doble clic y solicitudes concurrentes no duplican alertas.
- Consumos: precio histórico, alta idempotente, corrección/anulación auditada, total exacto, cero consumos, cierre concurrente y acceso cruzado rechazado.
- Cuenta digital: acceso limitado a sesión propia, actualización al cambiar consumos, solicitud REQUEST_BILL independiente de CALL_WAITER y sin duplicados; pedir cuenta no cierra ni paga. División exacta con restos de centavos, cambio de comensales y actualización del total.
- Cajero no puede editar configuración protegida. Cierre cancela solicitudes abiertas. Socket de otro tenant o sesión no recibe eventos privados. Reconexión recupera estado persistido.
- Dashboard calcula totales y ocupación desde MongoDB, incluidos cero mesas y archivadas. Actividad y tiempos son reales y sobreviven al reinicio.
- Alertas visuales accesibles; sonido activable mediante gesto y funcionamiento verificado en navegador real. No confundir evento entregado con atención física realizada.

**Definition of Done:** flujo real de cajero creando mesa/QR → cliente abre carta → activación autorizada ocupa mesa → cliente llama → caja recibe alerta sin recargar → cajero avisa presencialmente al mozo → confirma atención → cliente recibe estado → caja registra consumos → cliente ve total real, divide y solicita cuenta → caja recibe alerta y confirma atención → cajero libera mesa manualmente. Persistencia, aislamiento y build correctos; README coherente con el alcance; sin datos hardcodeados. El equipo debe realizar una prueba con dos dispositivos antes de declarar el MVP listo para piloto.

## 17. Convenciones de entrega

Proporcionar en `backend/` y `frontend/` (según corresponda) los scripts `dev`, `build` y `start` conforme se implementen. Las variables de cada `.env`, las instrucciones de instalación y del entorno (Atlas, arranque LAN, acceso desde teléfono) se comparten con el equipo fuera del repositorio; avisar cuando cambien.

Al finalizar una tarea, indicar: cambios realizados, archivos relevantes, chequeos ejecutados y sus resultados, decisiones y limitaciones, próxima fase recomendada. No afirmar que el producto está desplegado o probado si no se verificó.
