# Hoja de ruta — que los avisos lleguen a los teléfonos

Fecha: 8 de diciembre de 2026. Pedida por el PO tras la [revisión de resultados del 8-dic-2026](HOJA_DE_RUTA_REATRACCION_20261106.md#revisión-de-resultados--8-dic-2026).

**Estado: PROPUESTA. Nada está programado ni publicado.** Cada punto necesita el GO del PO. Rigen las reglas de la [hoja de reatracción](HOJA_DE_RUTA_REATRACCION_20261106.md): aviso de privacidad antes de recoger datos nuevos, una sola publicación por GO, cuentas de prueba fuera de las cifras y cero contornos.

## El problema en una frase

PAZO ya sabe cuándo avisar (consejos de regreso, cuidados, mascota perdida), pero solo 1 de 23 cuentas reales tiene avisos en su teléfono. En un mes, ningún consejo salió como push y nadie volvió por uno.

## Las tres causas posibles (ninguna comprobada)

1. **La persona se queda en el navegador de Instagram o Facebook.** El enlace del correo de confirmación casi siempre se abre fuera de Meta y deja la sesión iniciada ahí. Pero la pantalla «Revisa tu correo», que sigue abierta en Instagram, tiene el botón «Ya confirmé: iniciar sesión»: quien vuelve y lo toca sigue usando PAZO donde los avisos no funcionan.
2. **Usa iPhone sin PAZO instalado.** En iPhone los avisos solo funcionan abriendo PAZO desde el icono de la pantalla de inicio. Ninguna cuenta real tiene PAZO instalado.
3. **Está en un navegador normal, pero no ve la oferta o rechaza el permiso.** Las 6 cuentas creadas con Google estaban por fuerza en un navegador normal (Google no deja entrar desde el de Meta) y ninguna activó los avisos.

Hoy no se puede saber cuál pesa más: PAZO no registra si mostró la oferta, qué respondió la persona ni en qué tipo de navegador estaba.

---

## Paso 1 — Medir dónde se pierden los avisos

**Por qué primero:** sin este dato, cualquier arreglo es a ciegas y no sabremos si funcionó.

**Qué se mide (contadores diarios, sin saber quién es cada persona):**
- En qué situación estaba el teléfono cuando PAZO quiso ofrecer avisos: navegador de Instagram o Facebook, iPhone sin instalar, navegador sin soporte, permiso ya bloqueado o listo para activar.
- Qué pasó con la oferta: se mostró, la persona tocó «Sí, avísame» o «Ahora no», el teléfono concedió o negó el permiso, y si la suscripción se guardó o falló.
- Si se mostró la sugerencia del primer cuidado y qué hizo la persona (ver el paso 5).

**Cómo:** ampliar la medición de tareas que ya existe y ya está publicada (#153). Cada tarea sigue el mismo patrón de exposición, intento, éxito y fallo, con 14 días de retención y sin identificadores, y respeta GPC y la retirada de la medición. No se guarda el navegador exacto, el modelo del teléfono ni la IP: solo las categorías cerradas de arriba.

**Antes de encenderlo:** actualizar el aviso de privacidad en español e inglés y el inventario de datos. Necesita el GO del PO.

**Cómo sabremos que funciona:** Administración muestra el embudo «situación → oferta → permiso → suscripción», con cifras reales a medida que llegan cuentas nuevas.

**Decisión del PO:** aprobar el cambio del aviso de privacidad y el encendido.

## Paso 2 — No dejar a nadie atrapado en el navegador de Meta

**Ataca la causa 1.**

- Dentro de Instagram o Facebook, la pantalla «Revisa tu correo» dirá: «Abre el enlace del correo: PAZO seguirá ahí, en tu navegador». El botón «Ya confirmé: iniciar sesión» pasa a segundo plano, pero no desaparece.
- Si la persona ya usa PAZO dentro de Instagram o Facebook, verá una tarjeta clara «Abre PAZO en Chrome o Safari para recibir avisos», con un botón que lo intente abrir directamente en Android y la opción «Copiar enlace». En iPhone, con los pasos del menú para abrirlo en Safari.
- Hoy ya existe un aviso corto («Aquí no llegan avisos. Ábrelo en Safari o Chrome.»), pero solo aparece donde se ofrecen los avisos. Se reutiliza ese aviso.

**Verificar en teléfono físico:** que el botón de Android abre Chrome desde Instagram y desde Facebook. No se da por bueno sin verlo.

**Cómo sabremos que funciona:** en la medición del paso 1, baja la proporción de ofertas en el navegador de Meta y sube la de navegadores normales.

## Paso 3 — iPhone: instalar primero, avisos después

**Ataca la causa 2.**

- Hoy, en iPhone, la invitación a instalar PAZO aparece después de la primera mascota y del primer cuidado. Para quien usa iPhone, la explicación de instalar iría junto a la oferta de avisos, con los pasos con dibujos (Compartir → Añadir a pantalla de inicio).
- Al abrir PAZO desde el icono por primera vez, ofrecer los avisos en ese mismo momento con un toque.

**Verificar en un iPhone real:** instalar, abrir desde el icono y recibir un aviso. Hoy está sin probar.

**Cómo sabremos que funciona:** aumentan las instalaciones detectadas y las suscripciones desde iPhone.

## Paso 4 — Volver a ofrecer los avisos en el momento correcto

**Ataca la causa 3.** Este paso se ajusta según los datos del paso 1.

- Si la persona empezó en el navegador de Meta y después abre PAZO en uno normal, debe ver la oferta ahí, aunque haya dicho «Ahora no» en otro teléfono o navegador.
- Si el problema es que dicen «Ahora no», mejorar el texto y el momento, sin insistir más de lo ya acordado.
- Si el teléfono niega el permiso, explicar cómo activarlo desde los ajustes.

**Cómo sabremos que funciona:** sube la proporción de «listo para activar → suscripción creada».

## Paso 5 — Entender por qué nadie crea cuidados

Hay 12 mascotas y 0 cuidados, aunque la sugerencia del primer cuidado está publicada. Sin cuidados no hay recordatorios, y sin recordatorios no hay razón para volver.

- Con la medición del paso 1, ver si la sugerencia se muestra y si la gente la omite.
- Después decidir: simplificarla (por ejemplo, un solo toque con una fecha propuesta) o mostrarla en otro momento.

## Paso 6 — Lo que espera a que lleguen los avisos

Hasta que más cuentas tengan avisos, no se encienden:
- La fase de 14 días de los consejos de regreso.
- La [bienvenida entre mascotas](MEJORA_BIENVENIDA_ENTRE_MASCOTAS.md).

**Umbral propuesto para retomarlas:** que al menos la mitad de las cuentas nuevas de un mes activen los avisos, o 10 cuentas reales con avisos, lo que llegue primero. El PO decide el número.

---

## Orden y ritmo recomendados

1. **Paso 1 solo**, publicado lo antes posible. Al ritmo actual (unas 14 cuentas nuevas al mes), el primer dato útil tarda semanas.
2. **Pasos 2 y 3** se preparan mientras se acumulan datos y se publican juntos. Son los más probables y no recogen datos nuevos.
3. **Pasos 4 y 5** se ajustan con lo que diga la medición.
4. **Paso 6** cuando se cumpla el umbral.

## Registro

| Fecha | Qué pasó |
|---|---|
| 2026-12-08 | Hoja creada a pedido del PO. Propuesta sin GO y sin código. |
