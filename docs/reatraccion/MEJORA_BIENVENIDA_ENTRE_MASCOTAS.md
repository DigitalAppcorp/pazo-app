# Mejora — Bienvenida entre mascotas

**Estado: PENDIENTE · EN DESARROLLO (diseño).** Registrada el 8-dic-2026 a pedido del PO. No hay código, migraciones ni avisos publicados. **No programar ni publicar sin el GO del PO**, y antes resolver las decisiones del final de este documento.

Este documento es para el chat que programe la idea: contiene la propuesta original del PO y la sugerencia que el PO aprobó, guardada **tal cual**, para no tener que volver a explicarla.

Forma parte de la iniciativa de reatracción: leer también la [hoja de ruta de reatracción](HOJA_DE_RUTA_REATRACCION_20261106.md) y sus reglas (una sola publicación con GO, aviso de privacidad primero, cero contornos y cuentas de prueba fuera de las cifras).

---

## Idea original del PO

Que los usuarios que ya están en PAZO le den un pequeño mensaje de bienvenida a los nuevos usuarios. Por ejemplo, enviar un push a todas las mascotas que ya están en la app con algo como «Flopy se acaba de unir a la familia PAZO igual que tú, envíale un mensaje de bienvenida para que hagas un nuevo amigo» (habría que mejorar el texto). Objetivo doble: que el nuevo usuario se sienta especial y vuelva a usar la app, y que los que ya estaban vuelvan también.

Dudas del PO al proponerla: dónde poner los mensajes de bienvenida para el nuevo y cómo pueden enviarlos los demás usuarios.

---

## Sugerencia aprobada por el PO (tal cual)

Me gusta la idea y encaja con lo que PAZO ya está buscando: que los usuarios registrados vuelvan. Le da a la gente un motivo para abrir la app que no es una tarea, sino otra mascota. Antes de diseñarla, revisé qué hay hoy en la app. Te doy mi opinión con algunos ajustes.

### Dónde poner los mensajes de bienvenida

**No usaría mensajes privados.** El módulo de mensajes de PAZO está dormido. Abrirlo para esto obligaría a moderar conversaciones privadas entre desconocidos.

**Lo pondría en el feed, con algo que ya existe.** Al registrar su primera mascota, PAZO crearía una publicación de presentación automática, algo como «¡Hola! Soy Flopy y acabo de llegar a PAZO 🐾», con su foto. Los demás le dan la bienvenida comentando esa publicación. Ya existen las publicaciones, los comentarios, los «me gusta», los reportes y el perfil público de cada mascota. Así no hay que construir un espacio nuevo, y la bienvenida queda visible en su perfil, como un muro.

### Cómo envían el mensaje los demás

Con **un solo toque**. Si les pides que escriban, casi nadie lo hace. Al abrir la publicación verían respuestas listas, como «¡Bienvenido a la familia, Flopy! 🐾» o «¡Hola, vecino!», más la opción de escribir algo propio. Firmaría el mensaje la mascota («Luna le dio la bienvenida a Flopy»), que es más tierno y va con el estilo de PAZO.

### El push

Mensajes sin «nuevo/nueva», porque no sabemos si es macho o hembra:

- Para los que ya están: **«🐾 Flopy acaba de llegar a la familia PAZO. ¿Le das la bienvenida? Un saludo puede ser el comienzo de una amistad.»**
- Para el nuevo, que es el aviso que más importa: **«💛 Luna le dio la bienvenida a Flopy. Mira lo que le dijo.»** Este es el que lo hace sentirse especial y lo trae de vuelta.

### Lo que cambiaría de tu idea original

1. **Enviar el aviso a todos solo funciona mientras hay pocos usuarios.** Hoy hay muy pocas cuentas reales, así que no pasa nada. Con 500 usuarios, cada persona recibiría varios avisos al día de mascotas desconocidas y empezaría a desactivar las notificaciones. Con eso perderías también los avisos de vacunas y de mascotas perdidas, que son los importantes. Propongo:
   - Al principio, avisar a todos, pero con un límite por persona, por ejemplo uno por semana.
   - Cuando crezca, juntar varias en un solo aviso («3 mascotas llegaron a PAZO esta semana») y priorizar las de la misma zona.
   - Respetar las reglas que ya tienen los consejos de regreso: horario de 9 a. m. a 8 p. m. y su propio interruptor para apagar este tipo de aviso.
2. **Que nadie se quede sin bienvenida.** Si nadie saluda a Flopy, el nuevo usuario ve un muro vacío y se siente peor que si la función no existiera. Para evitarlo, PAZO saludaría con su cuenta oficial: real, no usuarios inventados.
3. **Pedir permiso al nuevo.** Anunciar a todos que Flopy llegó es publicar algo sobre esa persona. Al terminar el registro preguntaría: «¿Presentamos a Flopy a la familia PAZO?», con las opciones «Sí» y «Ahora no». Sin la zona exacta ni datos privados.

### Lo que tendrías que decidir tú antes de programar

- **Aviso de privacidad:** anunciar la llegada de una mascota a otros usuarios es nuevo, así que habría que actualizarlo primero, como pasó con los puntos 4 y 5 de la hoja de ruta.
- **A quién avisar:** a todos con límite semanal, o solo a los de la misma zona.
- **Respuestas listas, texto libre o ambas.** El texto libre requiere moderación: los reportes ya existen, pero alguien tiene que revisarlos.
- **Cuándo empezar:** los consejos de regreso se publicaron el 8 de noviembre y había que revisar sus resultados a los 7 días, mirando si aumentaron las desactivaciones. Ese dato dice cuánto aguanta la gente los avisos y conviene verlo antes de sumar otro tipo.

Si te parece, el siguiente paso sería un documento corto con el flujo completo para que lo apruebes punto por punto, como hicimos con la hoja de ruta. Todavía sin programar nada.

---

## Dato a tener en cuenta (8-dic-2026)

Solo 1 de 23 cuentas reales tiene avisos push activos, y ningún consejo de regreso llegó como push en un mes. El push de bienvenida le llegaría hoy a una sola persona. Ver «Revisión de resultados — 8-dic-2026» en la [hoja de ruta](HOJA_DE_RUTA_REATRACCION_20261106.md).

## Notas para quien programe

Piezas existentes observadas en el código el 8-dic-2026 (comprobar de nuevo antes de empezar):

- **Publicaciones y comentarios del feed:** tablas `posts`, `post_comments` e `interactions`; servicio `src/services/postService.ts`; `src/components/views/HomeView.tsx`.
- **Perfil público de la mascota:** `src/components/views/PublicProfileView.tsx` y la ruta `/mascota/{id}` (`src/features/profile/sharedPetRoute.ts`).
- **Seguir mascotas:** tabla `follows`, `src/components/shared/FollowButton.tsx`.
- **Mensajes privados:** `src/components/modals/MessagesModal.tsx`, módulo dormido. No usarlo para esta mejora.
- **Avisos:** `src/features/notifications/notificationCatalog.ts`. Cada tipo nuevo necesita su entrada; la prueba de contrato falla si la base de datos o el worker conocen un tipo que el catálogo no tiene. Push: `src/features/push/` y el worker `pazo-push-worker`. Límites de los consejos de regreso en la hoja de ruta («Cierre de la hoja»).
- **Cuenta oficial de PAZO:** publicaciones oficiales en `src/features/vigilante/officialPosts.ts` y `OfficialPostCard.tsx`.
- **Reportes:** `src/features/moderation/reportingService.ts`.
- **Registro de la primera mascota:** `src/features/onboarding/`.
- **Privacidad:** `src/features/legal/legalCopy.ts`, `docs/PAZO_PRIVACY_DATA_GOVERNANCE.md` y `docs/PAZO_DATA_INVENTORY.md`.
- Usar el nombre de la mascota, nunca «el/la» ni «nuevo/nueva».

## Registro

| Fecha | Qué pasó |
|---|---|
| 2026-12-08 | Idea propuesta por el PO. Sugerencia aprobada y guardada tal cual. Estado: pendiente y en desarrollo (diseño), sin código. Siguiente paso: flujo completo para aprobar punto por punto y decisiones del PO. |
| 2026-12-08 | Revisión de resultados: el alcance del push es el bloqueo principal. Sigue pendiente, sin código. |
