/**
 * Motor Generador de Consejos y Respuestas de Wanter Copilot.
 * 
 * Regla de negocio fundamental: Siempre formula consejos prácticos, cálidos y accionables,
 * e incluye respuestas basadas en datos reales del negocio (contextoNegocio).
 */

import { INTENTS } from './dataset.js'
import { calcularTotalAbonado, calcularSaldoPendiente } from '../../utils/comprobantePedido.js'

const formatMoney = (value, symbol = '$') => `${symbol}${Number(value || 0).toFixed(2)}`

export function generarConsejoConversacional(intent, textoUsuario, contextoNegocio = {}) {
  let respuestaPrincipal
  const textoNorm = (textoUsuario || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

  switch (intent) {
    case INTENTS.PRECIOS_MARGENES: {
      const isReposteria = /\b(reposteria|pasteleria|torta|pastel|cupcake|postre|galleta|panaderia|dulce)\b/.test(textoNorm)
      const isBisuteria = /\b(bisuteria|joyeria|pulsera|collar|dije|zarcillo|arete|anillo|perla)\b/.test(textoNorm)
      const isRosasEternas = /\b(rosa(s)?\s+eterna(s)?|flores?\s+de\s+liston|liston|cinta\s+satinada)\b/.test(textoNorm)
      const isFloristeria = /\b(floristeria|flores?\s+naturales?|ramo|bouquet|arreglo\s+floral)\b/.test(textoNorm)
      const isVelasJabones = /\b(vela(s)?|jabon(es)?|cera|aromatica|esencia|pabilo)\b/.test(textoNorm)
      const isCostura = /\b(costura|confeccion|textil|tela|bolso|scrunchie|ropa|costurera)\b/.test(textoNorm)
      const isPapeleria = /\b(papeleria|topper|cajas?\s+shaker|fiesta|decoracion\s+de\s+fiesta|cartulina)\b/.test(textoNorm)
      const isExplicacionCalculadora = /\b(calculadora|como\s+funciona|como\s+se\s+usa|como\s+usar|explicame|diferencia|por\s+paquete|gasto\s+fijo|costo\s+directo|opciones)\b/.test(textoNorm)

      if (isReposteria) {
        respuestaPrincipal = `🎂 **¿Cómo calcular el precio de una Torta en Repostería?**

En **"Cantidad a Elaborar"** colocas: **1** (para 1 torta completa).

1. **📦 Por Paquete / Granel (Ingredientes fraccionados):**
   • **Harina:** Costó $1.50 (trae 1000g) ➡️ Usas 250g = **$0.38**
   • **Azúcar:** Costó $1.20 (trae 1000g) ➡️ Usas 200g = **$0.24**
   • **Huevos:** Costó $3.50 (cartón de 30) ➡️ Usas 4 huevos = **$0.47**
   • **Cacao / Chocolate:** Costó $4.00 (trae 500g) ➡️ Usas 100g = **$0.80**
2. **🎯 Gasto Fijo del Lote:**
   • **Gas / Horneado / Electricidad:** $1.00 para la torta = **$1.00**
3. **🏷️ Costo Directo por Pieza:**
   • **Domo plástico + Base de torta:** $1.50 = **$1.50**

📊 **Resumen:** Costo base: **$4.39** + Mano de obra (1h $3.00) = **$7.39**.
👉 **Con margen 50%:** Precio de venta (PVP) = **$11.09** *(Tu ganancia neta: +$3.70 por torta)*.
✨ *Tip:* Pulsa *"Convertir a Producto de Catálogo"* para publicarla en tu tienda con 1 clic.`
      } else if (isBisuteria) {
        respuestaPrincipal = `💎 **¿Cómo calcular el precio de una Pulsera o Collar en Bisutería?**

En **"Cantidad a Elaborar"** colocas: **1** (o el número de pulseras que hiciste).

1. **📦 Por Paquete / Granel:**
   • **Hilo elástico / Alambre:** Costó $2.00 (rollo de 10m) ➡️ Usas 0.25m = **$0.05**
   • **Bolsa de Perlas / Cristales:** Costó $4.00 (trae 100 unidades) ➡️ Usas 22 perlas = **$0.88**
2. **🏷️ Costo Directo por Pieza:**
   • **Dije de Acero Inoxidable:** $1.20 c/u = **$1.20**
   • **Bolsita de Organza / Empaque:** $0.40 c/u = **$0.40**

📊 **Resumen:** Costo total de materiales: **$2.53**.
👉 **Margen recomendado en Bisutería: 100% (Duplicar x2).**
💰 **Precio de venta sugerido:** **$5.06** *(Ganancia limpia: +$2.53 por pulsera)*.`
      } else if (isRosasEternas) {
        respuestaPrincipal = `🌹 **¿Cómo calcular un Ramo de Rosas Eternas / Flores de Listón?**

Ejemplo para **1 arreglo de 6 rosas eternas**:

1. **📦 Por Paquete / Granel:**
   • **Cinta / Listón satinado (3.8cm):** Costó $7.50 (rollo de 20m) ➡️ Usas 9 metros (1.5m por flor) = **$3.38**
   • **Silicones:** Costó $3.00 (paquete de 15 barras) ➡️ Usas 1.1 barras = **$0.22**
   • **Palillos de altura:** Costó $1.00 (paquete de 100) ➡️ Usas 6 palillos = **$0.06**
2. **🎯 Gasto Fijo del Lote:**
   • **Papel coreano y lazo:** $1.50 para el arreglo = **$1.50**
   • **Lámina de anime / Base:** $0.50 = **$0.50**

📊 **Resumen:** Costo de materiales: **$5.66** + Mano de obra de armado: **$2.50**.
👉 **Con margen 50%:** Precio de venta al cliente = **$12.24** *(Ganancia limpia: +$4.08)*.`
      } else if (isFloristeria) {
        respuestaPrincipal = `💐 **¿Cómo calcular un Ramo en Floristería Natural?**

1. **📦 Por Paquete / Paquete de Flores:**
   • **Paquete de Rosas / Girasoles:** Costó $12.00 (paquete de 24 flores) ➡️ Usas 12 flores = **$6.00**
   • **Follaje / Eucalipto (Paquete):** Costó $4.00 (trae 10 ramas) ➡️ Usas 3 ramas = **$1.20**
2. **🎯 Gasto Fijo o Directo:**
   • **Papel Kraft / Coreano impermeable:** $1.50 = **$1.50**
   • **Cinta decorativa + Conservante floral:** $0.80 = **$0.80**

📊 **Resumen:** Costo de flores y empaque: **$9.50** + Mano de obra de diseño ($3.00).
👉 **Con margen 40% a 50%:** PVP sugerido = **$17.50 a $18.75**.`
      } else if (isVelasJabones) {
        respuestaPrincipal = `🕯️ **¿Cómo calcular Costos en Velas o Jabones Artesanales?**

Ejemplo para **1 Vela Aromática de Cera de Soya (200g)**:

1. **📦 Por Paquete / Granel:**
   • **Cera de Soya:** Costó $10.00 (bolsa de 1000g) ➡️ Usas 200g = **$2.00**
   • **Aceite Esencial / Fragancia:** Costó $6.00 (frasco de 50ml) ➡️ Usas 15ml = **$1.80**
   • **Mechas / Pabilos:** Costó $3.00 (paquete de 20 mechas) ➡️ Usas 1 mecha = **$0.15**
2. **🏷️ Costo Directo:**
   • **Frasco de vidrio ámbar con tapa:** $1.20 = **$1.20**
   • **Etiqueta personalizada:** $0.35 = **$0.35**

📊 **Resumen:** Costo total por vela: **$5.50**.
👉 **Margen recomendado en Velas: 100% (Duplicar x2).**
💰 **Precio de venta:** **$11.00** *(Ganancia limpia: +$5.50 por vela)*.`
      } else if (isCostura) {
        respuestaPrincipal = `✂️ **¿Cómo calcular Costos en Confección & Costura (Bolso Tote o Scrunchie)?**

1. **📦 Por Paquete / Granel (Telas y Cintas por metro):**
   • **Tela Lino / Drill:** Costó $8.00 (metro de 1.5m ancho) ➡️ Usas 0.40m = **$3.20**
   • **Cinta de algodón para asas:** Costó $3.00 (rollo de 5m) ➡️ Usas 1.2m = **$0.72**
   • **Hilo:** Costo estimado por costura = **$0.20**
2. **🏷️ Costo Directo:**
   • **Etiqueta tejida de marca + Empaque:** $0.50 = **$0.50**

📊 **Resumen:** Costo de materiales: **$4.62** + Tiempo de costura (45 min $3.00) = **$7.62**.
👉 **Con margen 50%:** PVP sugerido = **$11.43**.`
      } else if (isPapeleria) {
        respuestaPrincipal = `🎨 **¿Cómo calcular Costos en Papelería Creativa & Toppers 3D?**

1. **🎯 Gasto Fijo del Lote:**
   • **Cartulinas (Metalizada, Glitter y Lisa):** 3 pliegos a $0.80 = **$2.40**
   • **Impresión en papel fotográfico:** $1.00 = **$1.00**
   • **Acetato y Shaker (Lentejuelas/Perlitas):** $0.60 = **$0.60**
2. **🏷️ Costo Directo:**
   • **Palito acrílico transparente:** $0.50 = **$0.50**

📊 **Resumen:** Costo de insumos: **$4.50** + Tiempo de diseño y corte (1h $4.00) = **$8.50**.
👉 **Con margen 40% a 50%:** PVP sugerido = **$11.90 a $12.75**.`
      } else if (isExplicacionCalculadora) {
        respuestaPrincipal = `💡 **¿Cómo funciona la Calculadora de Precios? (Guía sin tecnicismos)**

Nuestra calculadora te ayuda a saber exactamente cuánto gastas, cuánto invertir en la tienda y cuánto cobrarle a tu cliente sin perder dinero.

### 1. Los 3 Tipos de Compra:
• **📦 Por Paquete / Granel:** Lo usas cuando compras un rollo, saco de harina, paquete de 100 palillos o bolsa de perlas y solo gastas una porción. Te pide: *¿Cuánto costó el paquete?*, *¿Cuánto trae?* y *¿Cuánto usas en 1 pieza?*.
• **🎯 Gasto Fijo del Lote:** Lo usas para materiales que compraste completos para todo el pedido (una lámina de anime de $4 o una hoja de etiquetas de $2). La calculadora divide el costo automáticamente entre todas las unidades.
• **🏷️ Costo Directo por Pieza:** Lo usas para piezas individuales (un dije de $1.20, una base de torta de $1.50 o una caja de regalo).

### 2. Margen de Ganancia:
Puedes elegir con 1 solo clic: **[30%]**, **[40%]**, **[50% Recomendado]** o **[100% Duplicar x2]**.

### 3. Publicación Directa:
Al pulsar **"Convertir a Producto de Catálogo ✨"**, el precio y costo se transfieren a tu tienda online automáticamente.`
      } else {
        respuestaPrincipal = `¡Excelente pregunta! Para fijar precios justos y rentables en creaciones artesanales, te recomiendo aplicar la fórmula de 3 pilares:

1. **Costo Total de Materiales:** Registra tus insumos en la calculadora usando los 3 modos (*Por Paquete*, *Gasto Fijo* o *Costo Directo*).
2. **Tu Mano de Obra (Horas de Trabajo):** Asígnate un sueldo por hora justo. Tu tiempo y talento valen.
3. **Margen de Ganancia del Negocio (30% al 50% o 100% en bisutería):** Es la ganancia limpia de tu empresa para reinvertir y crecer.

🎯 **Regla de oro:** Nunca compitas por ser el más barato; compite por acabados impecables, empaque especial y valor de marca.

💡 *Si quieres un ejemplo paso a paso para tu rubro (Repostería, Bisutería, Rosas Eternas, Floristería, Velas, etc.), solo dime qué producto quieres calcular!*`
      }
      break
    }

    case INTENTS.STOCK_INVENTARIO: {
      const simbolo = contextoNegocio.user?.currencySymbol || '$'
      const pideProveedores = /\bproveedor(es)?\b/.test(textoNorm)
      const pideDatos = /\b(cuant[oa]s?|total|valor|resumen|estado|como\s+esta|hoy|actual|actualmente|chequea|muestrame|critico|bajo|falta[n]?|revisa|disponible|agotando|tengo|hay|registrados?|directorio|contactos?)\b/.test(textoNorm)

      // Consulta directa sobre Proveedores del taller
      if (pideProveedores) {
        const provs = contextoNegocio.proveedores || []
        const totalProvs = provs.length

        if (totalProvs === 0) {
          respuestaPrincipal = `Actualmente tienes **0 proveedores registrados** en tu directorio.

🚚 Puedes registrar a tus distribuidores y contactos de materia prima desde el módulo de **Inventario & Proveedores** para tener a mano sus teléfonos y enlaces directos de WhatsApp.`
        } else {
          const provsMuestra = provs.slice(0, 4).map(p => `• **${p.nombre || 'Proveedor'} ${p.apellido || ''}** ${p.telefono ? `(${p.telefono})` : ''} - *${p.mercancia || 'General'}*`).join('\n')
          respuestaPrincipal = `Actualmente tienes **${totalProvs} ${totalProvs === 1 ? 'proveedor registrado' : 'proveedores registrados'}** en tu directorio:

${provsMuestra}${totalProvs > 4 ? `\n• *... y ${totalProvs - 4} proveedores más.*` : ''}

💡 *Puedes ver sus datos de contacto o escribirles directo a su WhatsApp desde la pestaña de **Proveedores** en el menú Inventario.*`
        }
      } else if (pideDatos) {
        const lista = contextoNegocio.materiales || []
        const total = lista.length
        const criticos = lista.filter(m => Number(m.cantidad ?? m.stock ?? 0) <= Number(m.stockMinimo ?? 5))
        const valorTotal = lista.reduce((acc, m) => acc + (Number(m.cantidad ?? m.stock ?? 0) * Number(m.costoUnitario || 0)), 0)

        if (total === 0) {
          respuestaPrincipal = `Actualmente tienes **0 insumos o materiales registrados** en el inventario.

📦 Te recomiendo registrar tus materias primas principales en el módulo de **Inventario** para llevar control de mermas, costos y alertas de reposición.`
        } else {
          respuestaPrincipal = `Resumen de stock y materiales en tu taller:

📦 **Total de materiales registrados:** ${total} insumos
💰 **Valor estimado del inventario:** ${formatMoney(valorTotal, simbolo)}
⚠️ **Insumos con stock bajo o crítico:** ${criticos.length} ${criticos.length === 1 ? 'material' : 'materiales'}

${criticos.length > 0 ? `🚨 *Atención en:* ${criticos.slice(0, 3).map(c => c.nombre).join(', ')}` : '✅ *Todos tus insumos tienen niveles de stock saludables.*'}`
        }
      } else {
        respuestaPrincipal = `¡El control de materiales es el corazón del taller! Aquí tienes mis recomendaciones clave:

1. **Establece un Stock de Seguridad:** Define un mínimo para tus 5 insumos indispensables. Cuando el stock llegue a esa cifra, emite la orden de compra antes de que se agote.
2. **Agrupa tus compras con proveedores:** Comprar al por mayor o por rollos/paquetes completos te permitirá negociar entre un 15% y 25% de descuento en tus costos.
3. **Controla las mermas:** Lleva registro de los sobrantes. Muchos retazos o piezas secundarias pueden transformarse en accesorios pequeños o detalles de empaque.`
      }
      break
    }

    case INTENTS.CLIENTES_VENTAS: {
      const lista = contextoNegocio.clientes || []
      const total = lista.length

      const pideVentas = /\b(ventas?|pedidos?|facturacion|vendido|ordenes|compras?)\b/.test(textoNorm)
      const pideDatos = /\b(cuant[oa]s?|total|lista|quienes|registrados?|compradores|tengo|hay|resumen|base|directorio)\b/.test(textoNorm)

      // Consulta de Ventas / Pedidos concretados (prioriza tabla real de pedidos si existe)
      if (pideVentas) {
        const simbolo = contextoNegocio.user?.currencySymbol || '$'
        const pedidosReales = contextoNegocio.pedidos || []

        if (pedidosReales.length > 0) {
          const totalFacturado = pedidosReales.reduce((acc, p) => acc + (Number(p.total) || 0), 0)
          const totalCobrado = pedidosReales.reduce((acc, p) => acc + calcularTotalAbonado(p), 0)
          const totalPorCobrar = pedidosReales.reduce((acc, p) => acc + calcularSaldoPendiente(p), 0)
          const activos = pedidosReales.filter(p => p.estadoTaller !== 'entregado').length

          respuestaPrincipal = `Resumen real de tus ventas y pedidos en Wanter:

🛍️ **Total de pedidos registrados:** ${pedidosReales.length} (${activos} activos en taller)
💵 **Total facturado:** ${formatMoney(totalFacturado, simbolo)}
✅ **Total abonado / cobrado:** ${formatMoney(totalCobrado, simbolo)}
⏳ **Saldo pendiente por cobrar:** ${formatMoney(totalPorCobrar, simbolo)}

💡 *Puedes gestionar entregas, abonos y comprobantes desde el menú **Pedidos**.*`
        } else {
          const totalPedidos = lista.reduce((acc, c) => acc + (Number(c.cantidadPedidos) || 0), 0)
          const clientesConPedidos = lista
            .filter(c => Number(c.cantidadPedidos) > 0)
            .sort((a, b) => (Number(b.cantidadPedidos) || 0) - (Number(a.cantidadPedidos) || 0))

          if (totalPedidos === 0) {
            respuestaPrincipal = `Actualmente tienes **0 pedidos registrados** en tu módulo de Pedidos y Clientes.

📈 Registra tu primer pedido en **Pedidos** para controlar anticipos del 50%, fechas de entrega y saldos por cobrar.`
          } else {
            const topCompradores = clientesConPedidos.slice(0, 4).map(c => `• **${c.nombre || 'Cliente'}**: ${c.cantidadPedidos} ${c.cantidadPedidos === 1 ? 'pedido' : 'pedidos'}`).join('\n')
            respuestaPrincipal = `Resumen de ventas y pedidos registrados:

🛍️ **Total acumulado de pedidos/ventas:** ${totalPedidos} ${totalPedidos === 1 ? 'pedido' : 'pedidos'}
👥 **Clientes activos con compras:** ${clientesConPedidos.length}

${topCompradores ? `🏆 **Principales compradores:**\n${topCompradores}` : ''}

💡 *Puedes registrar nuevos pedidos o editar la cantidad en el módulo de **Clientes**.*`
          }
        }
      } else if (pideDatos) {
        if (total === 0) {
          respuestaPrincipal = `Actualmente tienes **0 clientes registrados** en tu sistema. 

👥 Puedes agregar tus primeros clientes desde el menú **Clientes** para guardar sus teléfonos de WhatsApp, historial de pedidos y direcciones de entrega.`
        } else {
          const nombresMuestra = lista.slice(0, 4).map(c => `• **${c.nombre || 'Cliente'}** ${c.telefono ? `(${c.telefono})` : ''}`).join('\n')
          respuestaPrincipal = `Actualmente tienes **${total} ${total === 1 ? 'cliente registrado' : 'clientes registrados'}** en tu base de datos:

${nombresMuestra}${total > 4 ? `\n• *... y ${total - 4} clientes más.*` : ''}

💡 *Puedes gestionarlos, ver sus pedidos o escribirles directamente por WhatsApp desde el panel de **Clientes**.*`
        }
      } else {
        respuestaPrincipal = `¡Para impulsar tus ventas y cuidar la relación con tus clientes, te aconsejo lo siguiente!

1. **Regla del Anticipo (50% previo):** En pedidos personalizados, jamás inicies la elaboración sin el 50% de abono. Esto filtra a clientes dudosos y asegura los materiales.
2. **Seguimiento post-entrega:** A los 3 días de entregado el pedido, escribe un mensaje corto: *"¡Hola! ¿Cómo llegó tu pieza? Queríamos asegurarnos de que todo esté perfecto"*. Esto genera lealtad y recompra.
3. **Fotos en uso:** Pide amablemente a tus clientes que te etiqueten en sus fotos a cambio de un detalle o descuento en su siguiente compra.`
      }
      break
    }

    case INTENTS.PEDIDOS_TALLER: {
      const simbolo = contextoNegocio.user?.currencySymbol || '$'
      const lista = contextoNegocio.pedidos || []

      if (lista.length === 0) {
        respuestaPrincipal = `Actualmente tienes **0 pedidos registrados** en tu módulo de Pedidos.

🧾 Crea un pedido en **Pedidos** para controlar el estado en taller (*Por iniciar, En taller, Listo, Entregado*), abonos del 50% y fecha de entrega.`
        break
      }

      const porIniciar = lista.filter(p => p.estadoTaller === 'pendiente').length
      const enTaller = lista.filter(p => p.estadoTaller === 'en_proceso').length
      const listos = lista.filter(p => p.estadoTaller === 'listo').length
      const entregados = lista.filter(p => p.estadoTaller === 'entregado').length
      const totalCobrado = lista.reduce((acc, p) => acc + calcularTotalAbonado(p), 0)
      const totalPorCobrar = lista.reduce((acc, p) => acc + calcularSaldoPendiente(p), 0)

      const proximos = lista
        .filter(p => p.estadoTaller !== 'entregado')
        .sort((a, b) => String(a.fechaEntrega || '9999-12-31').localeCompare(String(b.fechaEntrega || '9999-12-31')))
        .slice(0, 3)
        .map(p => `• **${p.clienteNombre || 'Cliente'}** — ${p.descripcion || 'Pedido'} (${p.fechaEntrega || 'Sin fecha'} · Resta ${formatMoney(calcularSaldoPendiente(p), simbolo)})`)
        .join('\n')

      respuestaPrincipal = `Estado actual de tus **Pedidos en Taller** (${lista.length} en total):

• 🕒 **Por iniciar:** ${porIniciar}
• 🛠️ **En taller:** ${enTaller}
• 📦 **Listos para entregar:** ${listos}
• ✅ **Entregados:** ${entregados}

💵 **Total abonado:** ${formatMoney(totalCobrado, simbolo)} · **Por cobrar:** ${formatMoney(totalPorCobrar, simbolo)}
${proximos ? `\n📅 **Próximas entregas activas:**\n${proximos}` : ''}`
      break
    }

    case INTENTS.FINANZAS_CUENTAS: {
      const listaCuentas = contextoNegocio.cuentas || []
      const movs = contextoNegocio.movimientos || []

      if (listaCuentas.length === 0) {
        respuestaPrincipal = `Todavía no tienes **cuentas o cajas registradas** en el módulo de Cuentas.

🏦 Crea tu primera caja o cuenta bancaria en **Cuentas** para registrar ingresos, egresos y ver tu saldo real en tiempo real.`
        break
      }

      const porMoneda = listaCuentas.reduce((acc, c) => {
        const m = c.moneda || 'USD'
        acc[m] = (acc[m] || 0) + (Number(c.saldoActual) || 0)
        return acc
      }, {})

      const resumenSaldos = Object.entries(porMoneda)
        .map(([moneda, saldo]) => `• **${moneda}:** ${Number(saldo).toFixed(2)}`)
        .join('\n')

      const detalleCuentas = listaCuentas
        .slice(0, 4)
        .map(c => `• **${c.nombre}** (${c.moneda || 'USD'}): ${Number(c.saldoActual || 0).toFixed(2)}`)
        .join('\n')

      const ingresos = movs
        .filter(m => m.tipo === 'ingreso')
        .reduce((acc, m) => acc + (Number(m.monto) || 0), 0)
      const egresos = movs
        .filter(m => m.tipo === 'egreso')
        .reduce((acc, m) => acc + (Number(m.monto) || 0), 0)

      respuestaPrincipal = `Resumen actual de tus **Cuentas y Caja** (${listaCuentas.length} ${listaCuentas.length === 1 ? 'cuenta' : 'cuentas'}):

💰 **Saldo total por moneda:**
${resumenSaldos}

🏦 **Detalle de cuentas:**
${detalleCuentas}${listaCuentas.length > 4 ? `\n• *... y ${listaCuentas.length - 4} cuentas más.*` : ''}

📊 **Movimientos recientes (${movs.length}):** Ingresos ${ingresos.toFixed(2)} · Egresos ${egresos.toFixed(2)}`
      break
    }

    case INTENTS.AGENDA_TAREAS: {
      const listaTareas = contextoNegocio.tareas || []
      const hoy = new Date().toISOString().slice(0, 10)

      if (listaTareas.length === 0) {
        respuestaPrincipal = `Tu **Agenda** está vacía por ahora (0 tareas registradas).

📅 Puedes agregar tareas, fechas de entrega o recordatorios recurrentes desde el módulo **Agenda**.`
        break
      }

      const activas = listaTareas.filter(t => t.estado !== 'completada')
      const paraHoy = activas.filter(t => t.fecha === hoy)
      const vencidas = activas.filter(t => t.fecha && t.fecha < hoy)
      const conRecordatorio = activas.filter(t => Boolean(t.recordatorioAt))

      const muestra = (paraHoy.length > 0 ? paraHoy : activas)
        .slice(0, 4)
        .map(t => `• **${t.titulo}** (${t.fecha || 'Sin fecha'}${t.hora ? ` ${t.hora}` : ''}) — *Prioridad ${t.prioridad || 'media'}*`)
        .join('\n')

      respuestaPrincipal = `Resumen de tu **Agenda y Recordatorios**:

📌 **Tareas activas:** ${activas.length} (${listaTareas.length - activas.length} completadas)
📆 **Para hoy (${hoy}):** ${paraHoy.length}
⏰ **Con recordatorio activo:** ${conRecordatorio.length}${vencidas.length > 0 ? `\n⚠️ **Atrasadas de días anteriores:** ${vencidas.length}` : ''}

${muestra ? `📝 **${paraHoy.length > 0 ? 'Pendientes de hoy' : 'Próximos pendientes'}:**\n${muestra}` : '✅ *No tienes tareas pendientes en este momento.*'}`
      break
    }

    case INTENTS.ESTRATEGIA_MARKETING: {
      const u = contextoNegocio.user || {}
      const listaProds = contextoNegocio.catalogo || []
      const totalProds = listaProds.length
      const negocio = u.businessName || 'tu negocio'

      const pideWebLinktree = /\b(web|linktree|pagina|sitio|vitrina|arbol|portada|banner|tienda online)\b/.test(textoNorm)
      const pideFotosPackaging = /\b(fotos?|fotografia|camara|packaging|empaque|caja|bolsa|envio|reels?|tiktok|historias?)\b/.test(textoNorm)

      if (pideWebLinktree) {
        respuestaPrincipal = `🌐 **Tu Vitrina Web y Linktree Oficiales (${negocio})**:

1. 🛍️ **Tu Tienda Web Pública:**
   • Es tu catálogo digital donde tus clientes exploran tus creaciones con fotos, precios y descripción.
   • Actualmente tienes **${totalProds} ${totalProds === 1 ? 'producto activo' : 'productos activos'}** listos para recibir pedidos directamente en tu WhatsApp.

2. 🔗 **Tu Linktree Personalizado:**
   • Es tu centro de enlaces para la biografía de Instagram y TikTok.
   • Centraliza el acceso a tu catálogo web, botón directo a tu WhatsApp y redes sociales.

3. 🎨 **Personalización y Edición:**
   • Puedes cambiar colores, textos de portada, cintas promocionales y banners desde el módulo **Web & Linktree** en tu menú administrativo.

💡 *Consejo de Oro:* Coloca el enlace de tu Linktree en la biografía de tus redes y destaca tus creaciones estrella para convertir visitas en ventas por WhatsApp.`
      } else if (pideFotosPackaging) {
        respuestaPrincipal = `📸 **Consejos de Fotografía, Packaging y Redes:**

1. **Fotografía con Luz Natural:** Usa luz indirecta de ventana y fondos neutros (tonos crema, madera o lino) para resaltar texturas y acabados.
2. **Packaging con Experiencia de Unboxing:** Incluye una tarjeta de agradecimiento escrita a mano, aroma agradable en la caja o papel seda con sellos personalizados.
3. **Muestra el Proceso de Creación en Video:** A las personas les encanta ver el "detrás de cámaras": la selección de materiales, el armado y el empaque final.`
      } else {
        respuestaPrincipal = `¡Tu vitrina digital y redes son tu mejor canal de ventas! Aquí tienes ideas clave:

1. **Muestra el Proceso de Creación:** El contenido del taller (selección de materiales, armado y pruebas de calidad) genera mucha más confianza y ventas que fotos estáticas.
2. **Colecciones Limitadas:** Anuncia fechas de lanzamiento con cupos o piezas limitadas (*"Solo 8 piezas exclusivas este fin de semana"*).
3. **Aprovecha tu Tienda Web y Linktree:** Mantén tus productos destacados actualizados en tu catálogo para que tus seguidores de redes compren en un clic por WhatsApp.`
      }
      break
    }

    case INTENTS.GESTION_TIEMPO:
      respuestaPrincipal = `¡La saturación en el taller es común cuando el negocio crece! Prueba estas pautas:

1. **Producción por Lotes:** En lugar de hacer una pieza completa de inicio a fin, agrupa tareas: corta todos los materiales el lunes, ensambla el martes y pule/empaca el miércoles.
2. **Comunica plazos holgados:** Si sabes que tardas 3 días, dile al cliente 5 a 6 días hábiles. Es mejor entregar antes de lo prometido que retrasarse.
3. **Estandariza tus productos estrella:** Aquellos modelos que más vendes deben tener medidas y procesos anotados para elaborarlos en menor tiempo.`
      break

    case INTENTS.DATOS_CUENTA_PERFIL: {
      const u = contextoNegocio.user || {}
      const tel = u.phone ? u.phone : '*(No registrado aún en Perfil)*'
      const wa = u.whatsapp ? u.whatsapp : '*(No registrado aún en Perfil)*'
      const negocio = u.businessName || 'Mi Negocio'
      const correo = u.email || 'Sin correo asignado'
      const ig = u.instagram || 'Sin Instagram configurado'
      const moneda = `${u.currencySymbol || '$'} (${u.currency || 'USD'})`

      const pideSoloWA = /\b(whatsapp|guasap|wasap)\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)
      const pideSoloTel = /\b(telefono|llamadas?|celular|numero de contacto)\b/.test(textoNorm) && !/\bwhatsapp|guasap|wasap\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)
      const pideSoloCorreo = /\b(correo|email|mail)\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)
      const pideSoloIG = /\b(instagram|ig|redes)\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)
      const pideSoloMoneda = /\b(moneda|divisa|simbolo)\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)
      const pideSoloNegocio = /\b(nombre|tienda|empresa)\b/.test(textoNorm) && !/\b(todo|todos|perfil|cuenta|resumen|datos)\b/.test(textoNorm)

      if (pideSoloWA) {
        respuestaPrincipal = `💬 Tu número de **WhatsApp de ventas** registrado es: \`${wa}\``
      } else if (pideSoloTel) {
        respuestaPrincipal = `📞 Tu **número de teléfono de contacto** registrado es: \`${tel}\``
      } else if (pideSoloCorreo) {
        respuestaPrincipal = `✉️ El **correo electrónico** asociado a tu cuenta es: \`${correo}\``
      } else if (pideSoloIG) {
        respuestaPrincipal = `📸 Tu cuenta de **Instagram** configurada es: \`${ig}\``
      } else if (pideSoloMoneda) {
        respuestaPrincipal = `💵 Tu **moneda configurada** en el sistema es: **${moneda}**`
      } else if (pideSoloNegocio) {
        respuestaPrincipal = `🏷️ El **nombre de tu negocio** registrado es: **${negocio}**`
      } else {
        respuestaPrincipal = `Aquí tienes los datos oficiales registrados en tu cuenta y perfil de negocio **${negocio}**:

📞 **Teléfono de Contacto / Llamadas:** \`${tel}\`
💬 **WhatsApp de Ventas Directas:** \`${wa}\`
✉️ **Correo electrónico:** \`${correo}\`
📸 **Instagram:** \`${ig}\`
💵 **Moneda configurada:** ${moneda}

*(Puedes actualizar cualquiera de estos datos en cualquier momento desde el menú **Configurar Perfil**).*`
      }
      break
    }

    case INTENTS.METRICAS_CATALOGO: {
      const lista = contextoNegocio.catalogo || []
      const total = lista.length
      const pideMasVendido = /\b(mas vendid[oa]s?|lo mas vendido|destacad[oa]s?|populares?|estrella|favorit[oa]s?|top|mas pedido)\b/.test(textoNorm)
      const pideMasCaro = /\b(mas car[oa]s?|mayor precio|mas costos[oa]s?|mas valios[oa]s?)\b/.test(textoNorm)
      const pideMasBarato = /\b(mas barat[oa]s?|mas economic[oa]s?|menor precio)\b/.test(textoNorm)

      if (total === 0) {
        respuestaPrincipal = `Actualmente tienes **0 productos publicados** en tu catálogo público.

🛍️ Puedes crear y publicar tus creaciones desde el módulo de **Catálogo** para que aparezcan automáticamente en tu vitrina web y Linktree.`
      } else if (pideMasVendido) {
        const destacados = lista.filter(p => !!p.destacado)
        if (destacados.length > 0) {
          const listado = destacados.map(p => `• ⭐ **${p.titulo || p.nombre || 'Producto'}** — $${p.precio || 0} *(${p.categoria || 'General'})*`).join('\n')
          respuestaPrincipal = `Tus productos **destacados y estrella** en el catálogo son (${destacados.length}):

${listado}

💡 *Estos artículos aparecen resaltados en primer lugar en tu tienda web.*`
        } else {
          const muestra = lista.slice(0, 3).map(p => `• **${p.titulo || p.nombre || 'Producto'}** — $${p.precio || 0} *(${p.categoria || 'General'})*`).join('\n')
          respuestaPrincipal = `Actualmente tienes **${total} ${total === 1 ? 'producto' : 'productos'}** en tu catálogo, pero no has marcado ninguno como **Destacado / Más vendido**.

Tus productos actuales incluyen:
${muestra}

💡 *Consejo:* Para que un producto aparezca como lo más vendido o artículo estrella en tu tienda web, edítalo en el módulo de **Catálogo** y activa la opción **"Destacar producto"**.`
        }
      } else if (pideMasCaro) {
        const ordenados = [...lista].sort((a, b) => (Number(b.precio) || 0) - (Number(a.precio) || 0))
        const top3 = ordenados.slice(0, 3).map(p => `• 💎 **${p.titulo || p.nombre || 'Producto'}** — $${p.precio || 0} *(Costo base: $${p.costo || 0})*`).join('\n')
        respuestaPrincipal = `Tus productos con **mayor precio** en el catálogo son:

${top3}`
      } else if (pideMasBarato) {
        const ordenados = [...lista].sort((a, b) => (Number(a.precio) || 0) - (Number(b.precio) || 0))
        const top3 = ordenados.slice(0, 3).map(p => `• 🏷️ **${p.titulo || p.nombre || 'Producto'}** — $${p.precio || 0}`).join('\n')
        respuestaPrincipal = `Tus productos más **económicos o accesibles** en el catálogo son:

${top3}`
      } else {
        const prodsMuestra = lista.slice(0, 4).map(p => `• **${p.titulo || p.nombre || 'Producto'}** — $${p.precio || 0}`).join('\n')
        respuestaPrincipal = `Tienes **${total} ${total === 1 ? 'producto activo' : 'productos activos'}** en tu catálogo público:

${prodsMuestra}${total > 4 ? `\n• *... y ${total - 4} artículos más.*` : ''}

✨ *Tus clientes pueden verlos y pedirlos directamente desde tu vitrina web.*`
      }
      break
    }

    case INTENTS.SALUDO_AYUDA:
      return `¡Hola! Soy **Wanter Copilot** ✨, el asesor inteligente de tu marca.

Puedo ayudarte con datos reales de tu negocio y consejos prácticos en:
• **Precios y márgenes** en la calculadora 💰
• **Inventario, alertas de stock y proveedores** 📦
• **Pedidos activos, entregas y saldos por cobrar** 🧾
• **Saldos de cuentas/caja y movimientos** 🏦
• **Tareas pendientes y recordatorios de tu agenda** 📅

¿Qué consulta o decisión tienes en mente hoy?`

    case INTENTS.DESPEDIDA_GRACIAS:
      return `¡Con mucho gusto! Aquí estaré cuando necesites otra consulta o revisión de tu negocio. ¡Mucho éxito con tus ventas hoy! ✨`

    default:
      respuestaPrincipal = `He analizado tu consulta. En los negocios artesanales, la clave para cualquier reto está en mantener claros tus números (costos fijos y variables), cuidar la calidad en cada entrega y mantener una comunicación cercana y transparente con tus clientes.

Si deseas que profundicemos en algún aspecto específico (precios, stock, ventas o tiempo), cuéntame más detalles sobre lo que estás viviendo en tu taller.`
      break
  }

  return `${respuestaPrincipal}`
}
