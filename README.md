# gastroOS

**Gestión de mesas y atención gastronómica mediante QR.**

> Digitalizar la coordinación del servicio sin perder la atención presencial.

## Qué es

gastroOS es una aplicación web para restaurantes, resto-bares y cafeterías. Conecta a los clientes con la caja para que pedir atención, ver la cuenta y dividirla sea rápido, sin cambiar la forma en que trabajan los mozos.

Cada mesa tiene un **código QR**. El cliente lo escanea con su propio celular, sin descargar nada ni registrarse, y desde ahí consulta la carta, llama al mozo, ve cuánto lleva consumido, pide la cuenta y la divide entre los comensales. Todas esas solicitudes le llegan al **cajero** en tiempo real, con aviso visual y sonoro. El cajero le avisa al **mozo** en persona qué mesa atender.

## El problema que resuelve

En un salón con muchas mesas, los clientes esperan para recibir la carta, para llamar al mozo o para pedir la cuenta, y la caja no siempre sabe qué mesas están ocupadas o cuáles necesitan atención. gastroOS centraliza esa información en una sola pantalla y le da al cliente una forma directa de pedir lo que necesita, sin reemplazar el trato humano.

## Quiénes la usan

| Actor | Qué hace |
|---|---|
| **Administrador** | Configura el local, el personal y la carta. |
| **Cajero** | Maneja el salón desde el panel: crea y administra las mesas y sus códigos QR, ve el estado de las mesas, recibe los llamados y pedidos de cuenta, avisa al mozo, registra lo que consume cada mesa y libera las mesas cuando se van los clientes. |
| **Mozo** | Atiende de forma tradicional: va y vuelve de caja. **No usa celular ni tiene cuenta en el sistema.** |
| **Cliente** | Escanea el QR de su mesa, consulta la carta y, con el PIN que le da la caja, llama al mozo, consulta, pide y divide su cuenta. |

## Cómo funciona

1. El cajero crea las mesas y obtiene un QR imprimible para cada una.
2. Cuando llega un grupo, el cajero habilita la mesa y les da un **PIN temporal**.
3. Los clientes escanean el QR y ven la carta sin necesidad de PIN. Para las acciones privadas ingresan el PIN, que confirma que están sentados en esa mesa. El primer ingreso ocupa la mesa automáticamente; los demás comensales se suman a la misma sesión.
4. El cliente toca **«Llamar al mozo»**. La mesa se resalta en el panel del cajero con una alerta.
5. El cajero le avisa al mozo, marca el llamado como «en curso» y, cuando el mozo confirma, como «atendido». El cliente ve en su celular el estado real de su solicitud.
6. El mozo toma el pedido de forma tradicional y lo informa en caja. El cajero registra los consumos y el cliente ve su cuenta actualizada al instante.
7. El cliente puede **dividir la cuenta** en partes iguales y **pedirla**, lo que genera una alerta distinta en caja.
8. Cuando el grupo se va, el cajero libera la mesa. El mismo QR queda listo para el próximo grupo.

El PIN evita que una foto del QR sirva para ocupar una mesa o hacer llamados desde afuera del local. Si un grupo prefiere la atención tradicional, el cajero también puede ocupar la mesa a mano.

## Funcionalidades

### Para el cliente (celular)
- Carta digital con categorías, fotos, descripciones, precios y disponibilidad.
- Barra fija con tres botones: **Llamar al mozo**, **Pedir la cuenta** y **Dividir cuenta**.
- Acceso a **Mi cuenta** para ver el detalle y el total sin avisar a caja.
- División exacta en partes iguales. Si el total no se divide justo, algunos pagan un centavo más para que la suma dé exacto. Por ejemplo, $48.500 entre 3 son dos pagos de $16.166,67 y uno de $16.166,66.

### Para el cajero (computadora o tablet)
- Alta, edición, desactivación y archivado de mesas, con número, capacidad y sector.
- Códigos QR para ver, descargar, imprimir y regenerar.
- Panel con indicadores reales: mesas disponibles, ocupadas, inactivas y solicitudes pendientes.
- Grilla de mesas con estados por color, ícono y texto: disponible, ocupada, llamado al mozo, cuenta solicitada, atención en curso e inactiva.
- Alertas visuales y sonoras en tiempo real. Un llamado y un pedido de cuenta pueden convivir en la misma mesa.
- Registro y corrección de consumos, con historial y total exacto.
- Historial de aperturas, cierres y solicitudes.

### Para el administrador
- Todo lo que hace el cajero, más:
- Gestión de la carta: categorías y productos, con publicación y disponibilidad.
- Gestión del personal: administradores y cajeros.

### Monitor de mozos (opcional)
Una pantalla de solo lectura cerca de la caja que muestra en grande qué mesas pidieron atención y hace cuánto. Los mozos no necesitan celular ni cuenta.

## Qué no hace

gastroOS **no** toma pedidos desde el celular, no tiene carrito ni comandas para cocina, no cobra ni factura, y no maneja reservas, inventario ni programas de fidelización. Pedir la cuenta no implica pagarla: el cobro sigue haciéndose por el método habitual del local.

## Tecnología

Aplicación web con **Next.js** y **React** en el frontend, **Node.js** con **Express** en el backend, base de datos **MongoDB Atlas** y comunicación en tiempo real con **Socket.IO**.
