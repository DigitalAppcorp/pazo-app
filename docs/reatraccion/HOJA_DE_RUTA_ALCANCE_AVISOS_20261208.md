# Hoja de ruta — que los avisos lleguen a los teléfonos

Fecha: 8 de diciembre de 2026. Pedida por el PO tras la [revisión de resultados del 8-dic-2026](HOJA_DE_RUTA_REATRACCION_20261106.md#revisión-de-resultados--8-dic-2026).

**Estado: PROPUESTA APROBADA EN DIRECCIÓN POR EL PO (8-dic-2026), con las decisiones de los pasos 1 y 2. Nada está programado ni publicado.** Cada punto necesita el GO del PO. Rigen las reglas de la [hoja de reatracción](HOJA_DE_RUTA_REATRACCION_20261106.md): aviso de privacidad antes de recoger datos nuevos, una sola publicación por GO, cuentas de prueba fuera de las cifras y cero contornos.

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

**Decisión del PO (8-dic-2026):** estos datos se guardan **de forma permanente**, como el resto de los datos de PAZO, y **identificados por cuenta y por mascota**, porque sirven para marketing y para funciones futuras. **No siguen la regla de 14 días** de las mediciones anónimas.

**Qué se guarda por cuenta y mascota, con fecha:**
- En qué situación estaba el teléfono cuando PAZO quiso ofrecer avisos: navegador de Instagram o Facebook, iPhone sin instalar, navegador sin soporte, permiso ya bloqueado o listo para activar.
- Qué pasó con la oferta: se mostró, la persona tocó «Sí, avísame» o «Ahora no», el teléfono concedió o negó el permiso, y si la suscripción se guardó o falló.
- Si se mostró la sugerencia del primer cuidado y qué hizo la persona (ver el paso 5).
- Si la persona pasó del navegador de Meta a uno normal (ver el paso 2).

Se guardan categorías cerradas, no el texto del navegador, el modelo del teléfono ni la IP: con las categorías basta para decidir, y es menos dato que proteger.

**Cómo:** una tabla privada nueva vinculada a la cuenta y a la mascota, no la medición anónima de #153 (que tiene 14 días y no identifica). Solo Administración puede leerla, y las cuentas de prueba y de Administración quedan fuera de las cifras.

**Lo que exige guardar datos identificados y permanentes:**
- **Antes de recoger nada,** actualizar el aviso de privacidad en español e inglés para decir qué se guarda, para qué (avisos, marketing y mejora de PAZO), que está vinculado a la cuenta y que se conserva mientras exista la cuenta. Actualizar también el inventario de datos.
- **Se borra al eliminar la cuenta,** igual que el resto de los datos de PAZO.
- Solo se usa dentro de PAZO; no se envía a Meta ni a otros terceros. Enviarlo sería otra decisión, con su propio aviso.
- No es retroactivo: empieza a contar desde que se publique.

**Cómo sabremos que funciona:** Administración muestra el embudo «situación → oferta → permiso → suscripción» y, por cuenta, en qué paso se quedó.

**Decisión del PO pendiente:** aprobar el texto nuevo del aviso de privacidad y el encendido.

### Estado del paso 1 (11-dic-2026): candidato programado en rama, sin publicar

**Aviso aprobado por el PO el 11-dic-2026**, palabra por palabra: «Apruebo el texto del aviso "Cómo llegan los avisos a tu teléfono" y respetar el interruptor de medición y GPC».

Programado en la rama `claude/pazo-welcome-messages-uay39x`. Todo empieza **apagado**: puerta SQL `push_journey_private.collection_gate` y flag `VITE_PAZO_PUSH_JOURNEY_ENABLED`.

- **Base de datos:** migración `20261211120000_pazo_push_journey.sql`. Tabla privada `push_journey_private.steps`, una fila por cuenta y resultado, con primera y última fecha y número de veces. Lista cerrada de pasos. Se borra con la cuenta y al retirar la medición. El paso del alta llega por los metadatos de Auth y se retira al momento. Administración lee totales (`pazo_admin_push_journey_summary`) y el estado por cuenta, añadido a la proyección de Usuarios.
- **App:** `src/features/push/pushJourney.ts` y `pushJourneyCore.ts`. Registra la categoría del navegador al registrarse con correo, la respuesta al permiso del alta, el estado de los avisos en cada dispositivo con la sesión iniciada, la oferta en agenda, mascota perdida y campana, y la sugerencia del primer cuidado. No envía nada con GPC, con la exclusión de medición ni con el flag apagado.
- **Administración:** tarjeta «¿Dónde se pierden los avisos?» en Resumen y línea «Avisos · …» en cada cuenta de Usuarios.
- **Aviso:** sección ES/EN añadida a `legalCopy.ts` con el texto aprobado. La frase «Vigente desde…» se añade con la fecha real al publicar. Inventario de datos actualizado.
- **Pruebas:** PostgreSQL desechable con cuentas sintéticas (`supabase/tests/push-journey-pg17.sql`, añadida al workflow `first-utility`): puerta apagada, privilegios, metadatos retirados, categorías cerradas, mascota ajena, cuentas sin confirmar o anónimas, QA fuera de cifras, retirada y borrado. Pruebas unitarias en `pushJourney.test.mjs`. `tsc`, `vite build` y `test:governance` en verde.

**Para publicar (necesita el GO del PO):** instalar la migración una sola vez con `apply_migration`, sin `db push`; publicar la app con el aviso fechado; encender la puerta SQL y el flag. Después, observar en un teléfono real que aparece la fila del dispositivo.

### Borrador del aviso de privacidad (11-dic-2026, aprobado tal cual)

Nueva sección del aviso, en español e inglés. La fecha se pone al publicar.

> **Cómo llegan los avisos a tu teléfono**
>
> Para entender por qué los avisos no llegan a algunos teléfonos, mejorar PAZO y medir nuestras campañas, guardamos con tu cuenta, y con tu mascota cuando corresponde, la fecha y el resultado de estos pasos: el tipo de navegador en el que estabas cuando PAZO te ofreció los avisos (dentro de Instagram o Facebook, iPhone sin PAZO instalado, navegador sin avisos, avisos bloqueados o navegador compatible); si viste la oferta de avisos y qué elegiste; si tu teléfono dio el permiso y si la activación funcionó; si pasaste del navegador de una red social a tu navegador habitual; y si viste la sugerencia del primer cuidado y qué elegiste. Solo guardamos esas categorías: no guardamos el nombre ni la versión de tu navegador, el modelo de tu teléfono, tu dirección IP ni lo que escribes. Estos datos se conservan mientras exista tu cuenta y se borran al eliminarla. Solo Administración puede verlos y no los enviamos a Meta ni a otros terceros. Los respaldos siguen sus propios ciclos. Respetamos tu control de medición y la señal Global Privacy Control: si los usas, no registramos estos pasos. Vigente desde [fecha de publicación].

> **How alerts reach your phone**
>
> To understand why alerts do not reach some phones, improve PAZO and measure our campaigns, we keep with your account, and with your pet where relevant, the date and outcome of these steps: the type of browser you were in when PAZO offered alerts (inside Instagram or Facebook, iPhone without PAZO installed, browser without alerts, alerts blocked or compatible browser); whether you saw the alerts offer and what you chose; whether your phone granted permission and whether activation worked; whether you moved from a social app’s browser to your usual browser; and whether you saw the first care suggestion and what you chose. We only keep those categories: we do not keep your browser’s name or version, your phone model, your IP address or what you type. This data is kept while your account exists and deleted when you delete it. Only Administration can see it and we do not send it to Meta or other third parties. Backups follow their own cycles. We respect your measurement control and the Global Privacy Control signal: if you use them, we do not record these steps. Effective from [publication date].

**Preguntas para el PO en este borrador:**
1. Respetar el control de medición y GPC, como el resto de mediciones de PAZO. Recomendado: sí. Cuesta poco, mantiene la coherencia con el resto del aviso y quienes lo usan son muy pocos.
2. Lo que se guarda sigue siendo exactamente la lista de categorías de arriba. Cualquier dato nuevo después exige otro cambio del aviso.


### Publicación (12-dic-2026 UTC) — GO del PO

El PO dio el OK el 11-dic-2026, a través de otra sesión y con su Allow: «publicar todas las mejoras de avisos ya, aunque no se hayan probado en un teléfono real».

- **Base de datos:** migración instalada una sola vez con `apply_migration`, fuente `20261211120000` → hospedada `20261212001221`. Comprobado tras instalar: puerta apagada, 0 filas, 2 disparadores, extensión de Usuarios presente, `anon` sin ejecución y `authenticated` sin lectura directa de la tabla. Después se encendió la puerta, el 2026-12-12 00:12:39 UTC.
- **App:** fusionada en `main` con el aviso vigente desde el 11-dic-2026 y los tres interruptores encendidos por defecto. **Falta desplegarla en Vercel.** Esta sesión no tiene acceso a Vercel, y el despliegue automático desde GitHub está desactivado. Mientras no se despliegue, no se registra nada, porque la app actual no llama a la medición.
- **Después de desplegar:** abrir PAZO en un teléfono con la sesión iniciada y comprobar que aparece la fila `device`. Probar el salto con Instagram y Facebook en Android y en iPhone, y mirar `social_exit` en Administración.

## Paso 2 — Sacar a la gente del navegador de Meta sin botones nuevos

**Ataca la causa 1.**

**Decisión del PO (8-dic-2026): no se agrega ningún botón.** La salida debe ir dentro del flujo natural, porque cada acción extra es fricción. PAZO busca la menor fricción posible.

Propuesta, dentro de los toques que la persona ya hace:

1. **El primer toque ya existente lleva al navegador normal.** Dentro de Instagram o Facebook, el botón que la persona ya toca para empezar («Comenzar» o «Crear cuenta») abre PAZO en Chrome (Android) o Safari (iPhone) y sigue ahí, en el mismo punto. El código de la campaña viaja en el enlace para no perder el origen del anuncio. Si el teléfono no lo permite, el registro sigue donde está, como hoy, sin errores. Así también funciona «Continuar con Google», que dentro de Meta falla.
2. **El correo de confirmación es la salida de respaldo.** Si la persona sigue dentro de Meta al registrarse, la pantalla «Revisa tu correo» solo le pide abrir el enlace del correo, que inicia la sesión en un navegador normal. Dentro de Meta se **quita** «Ya confirmé: iniciar sesión», que es lo que devuelve a la persona al navegador donde los avisos no funcionan. Es una acción menos, no una más.
3. **Fuera de Meta, nada cambia.**

**Hay que verificarlo en teléfonos físicos antes de publicar,** porque el comportamiento depende de cada app y versión: Instagram y Facebook en Android y en iPhone.

### Si Meta no deja abrir el navegador

Pedido del PO (8-dic-2026): resolver el caso en que Instagram o Facebook bloqueen la salida automática, también sin botones nuevos. Se plantea en capas: si una falla, la siguiente recoge a la persona. Ninguna capa añade un toque para quien no la necesita.

**Capa 1 — Intento automático en el primer toque.** Como arriba. PAZO comprueba si el cambio ocurrió: si a los pocos instantes la página sigue visible dentro de Meta, da el intento por fallido y continúa el registro ahí mismo, sin mensajes de error. El intento no se repite en cada toque.

**Capa 2 — El correo de confirmación saca a la persona.** Quien se registra con correo tiene que abrir el enlace de confirmación sí o sí. Ese enlace lo abre la app de correo (Gmail, Mail, Outlook), no Instagram ni Facebook, e inicia la sesión ahí. Para que la persona siga en ese navegador y no vuelva a Meta:
- Dentro de Meta, «Revisa tu correo» dice: «Abre el enlace del correo: PAZO se abrirá con tu cuenta lista para agregar a tu mascota». Hoy dice «Confirma tu correo y después inicia sesión», que invita a volver.
- Dentro de Meta se quita «Ya confirmé: iniciar sesión». Quien confirme desde otro dispositivo, como una computadora, puede seguir entrando desde la pantalla normal de inicio de sesión.
- La oferta de avisos, el primer cuidado y la tarjeta de instalar ya ocurren después de la primera mascota, así que suceden en el navegador normal.

Falta comprobar en teléfonos físicos qué navegador usa cada app de correo. En Gmail para Android suele ser una pestaña de Chrome; en iPhone puede ser Safari o el navegador interno de Gmail. Se mide en el paso 1.

**Capa 3 — Quedarse fuera de Meta para siempre: instalar PAZO.** Si la persona solo «visita» PAZO en Chrome o Safari, la próxima vez que vea un anuncio volverá a entrar por Meta. Por eso, la primera vez que esté en un navegador normal, la tarjeta de instalar (que ya existe) es la que la ancla: a partir de ahí abre PAZO desde el icono, donde los avisos funcionan. En iPhone coincide con el paso 3.

**Capa 4 — Lo que queda: cuentas que ya usan PAZO dentro de Meta.** Son quienes ya entraron con contraseña dentro de Instagram o Facebook. Hoy en ese caso PAZO solo muestra un aviso corto donde se ofrecen los avisos.
- No se añade ningún botón. Solo en los momentos en que los avisos importan (primera mascota, cuidado, mascota perdida), el texto explica cómo usar el menú propio de Instagram o Facebook: «Toca ··· arriba y elige Abrir en el navegador». Es el control de Meta, no un botón de PAZO, y solo aparece para quien está dentro de Meta.
- No se muestra en ningún otro momento, para no insistir.

**Capas descartadas por fricción:** obligar a entrar con un enlace por correo dentro de Meta (más pasos que la contraseña) y bloquear el uso de PAZO dentro de Meta (nadie llegaría a registrarse).

**Cómo se decide qué capas quedan:** la medición del paso 1 dice en qué capa sale cada cuenta. Si la capa 1 funciona en una combinación de app y teléfono, se queda; si no, se apaga ahí y quedan las capas 2 a 4.

**Cómo sabremos que funciona:** en la medición del paso 1, baja la proporción de cuentas cuya oferta de avisos ocurre dentro de Meta, y aparecen cuentas que pasaron de Meta a un navegador normal.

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

### Estado de los pasos 2 a 4 (11-dic-2026): candidato programado en rama, sin publicar

Pedido del PO (11-dic-2026): «quiero que le dé a toda la mejora que planee». Programado en la rama `claude/pazo-welcome-messages-uay39x`. **Nada está publicado** y cada parte nueva tiene su propio interruptor, apagado.

**Paso 2 — salir de Meta sin botones nuevos** (`VITE_PAZO_SOCIAL_EXIT_ENABLED`):
- **Capa 1:** dentro de Instagram, Facebook o una app parecida, los toques que ya existen («Comenzar» y «Ya tengo una cuenta») piden al teléfono abrir la misma dirección en Chrome (Android, `intent://`) o Safari (iPhone, `x-safari-https://`). La dirección conserva el código de campaña y lleva el marcador `pazo_go=signup|login`. En el otro navegador, PAZO abre directo el formulario de registro o el inicio de sesión, retira el marcador de la barra y **no cuenta una segunda visita de campaña**. Si a los 1,4 s la página sigue visible dentro de Meta, el mismo toque sigue ahí sin mensajes; el intento no se repite en esa pestaña. Código: `src/features/push/socialExitCore.ts` y `socialBrowserExit.ts`.
- **Capa 2:** dentro de Meta, «Revisa tu correo» dice «Abre el enlace del correo: PAZO se abrirá con tu cuenta lista para agregar a tu mascota» y no muestra «Ya confirmé: iniciar sesión». Va con el mismo interruptor. Fuera de Meta, nada cambia.
- **Capa 3:** sin cambios: la tarjeta de instalar ya existente. En iPhone ahora añade «los avisos solo llegan si abres PAZO desde ese ícono».
- **Capa 4:** el aviso dentro de Meta dice «Toca ··· arriba a la derecha y elige «Abrir en el navegador»». Solo aparece donde ya aparecía (agenda, mascota perdida, campana). Es solo texto y no tiene interruptor.
- **Medición:** nuevo paso `social_exit` (`opened` / `stayed`). Lo cubre el texto ya aprobado. Administración lo ve en «Salto automático desde Instagram o Facebook».

**Pasos 3 y 4 — ofrecer los avisos cuando sí pueden llegar** (`VITE_PAZO_ALERTS_HOME_OFFER_ENABLED`):
- **Tarjeta única de avisos** (`AlertsHomeOffer.tsx`) en la pestaña de la mascota. Aparece cuando los avisos pueden activarse con un toque en ese teléfono: PAZO abierto desde el ícono del iPhone, o Chrome/Safari tras salir de Meta. El permiso nunca respondido, no apagados ahí, el servidor de avisos encendido y ninguna otra tarjeta de primer uso visible. Se recuerda **por teléfono**: un «Ahora no» en otro teléfono no la oculta. Tras responder, no vuelve. Botones: «Activar avisos» y «Ahora no», el mismo patrón que la tarjeta del primer cuidado.
- **Avisos bloqueados:** en vez de «Actívalos en los ajustes», PAZO dice dónde tocar según el teléfono: iPhone (Ajustes → Notificaciones → PAZO), app instalada en Android (ícono → Información de la app → Notificaciones) o navegador (ícono junto a la dirección → Permisos). Ahora también aparece en agenda, mascota perdida y campana, no solo en la campana.
- **Medición:** la oferta `home` entra en la tarjeta de Administración como «Oferta de avisos · Tarjeta única».

**Dibujos de instalar en iPhone (paso 3), hechos el 11-dic-2026 a pedido del PO («que ya esté todo listo»):** `IphoneInstallSteps.tsx` muestra tres pasos dibujados, cada uno con su texto: Compartir, «Añadir a pantalla de inicio» y abrir PAZO desde el ícono. Usa superficies, sin contornos. Aparecen junto a la oferta de avisos en iPhone sin instalar (agenda, mascota perdida y campana) y en «Cómo instalar» de la tarjeta de instalación cuando es Safari en iPhone. Revisados en captura; falta verlos en un iPhone real.

**No hecho y por qué:** el paso 5 depende de los datos del paso 1 y el paso 6 espera al umbral.

**Pruebas:** `test:push` 57/57, PostgreSQL desechable `push-journey-pg17.sql` PASS con los pasos nuevos, `tsc -b`, `vite build`, `test:governance`, `test:closure`, `test:marketing`, `test:first-use`, `test:pwa` y otras suites en verde. El lint no tiene errores nuevos; los de `App.tsx` y `OnboardingView.tsx` ya estaban.

**Sin probar, imprescindible antes de encender el paso 2:** el salto en teléfonos reales con Instagram y Facebook, en Android y en iPhone. Hay que ver si Chrome o Safari se abren, si el registro sigue en el punto correcto y si la página de Meta queda intacta cuando el salto falla. `intent://` y `x-safari-https://` dependen de cada app y versión. Si una combinación falla, la capa 1 sigue sola en el sitio, pero la medición `stayed` lo dirá.

**Para publicar (necesita el GO del PO):** primero el paso 1 (migración, aviso fechado, puerta y flag). Después, encender `VITE_PAZO_SOCIAL_EXIT_ENABLED` y `VITE_PAZO_ALERTS_HOME_OFFER_ENABLED`, por separado si se prefiere. Apagar uno no afecta al otro.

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
2. **Pasos 2 y 3** se preparan mientras se acumulan datos y se publican juntos. Son los arreglos más probables.
3. **Pasos 4 y 5** se ajustan con lo que diga la medición.
4. **Paso 6** cuando se cumpla el umbral.

## Registro

| Fecha | Qué pasó |
|---|---|
| 2026-12-08 | Hoja creada a pedido del PO. Propuesta sin GO y sin código. |
| 2026-12-08 | El PO decidió: medición del paso 1 permanente e identificada por cuenta y mascota (no 14 días), y salida del navegador de Meta sin botones nuevos. De acuerdo con el resto. |
| 2026-12-08 | El PO pidió resolver el caso en que Meta no deje abrir el navegador. Plan por capas en el paso 2, sin botones nuevos. Aún sin GO para unir a `main` ni empezar el paso 1. |
| 2026-12-11 | El PO ordenó empezar el plan. Paso 1: borrador del aviso de privacidad ES/EN para su aprobación. Sin código ni recogida hasta aprobarlo. |
| 2026-12-11 | El PO aprobó el aviso y el respeto del control de medición y GPC. Paso 1 programado y probado en rama, apagado y sin publicar. Falta el GO de publicación. |
