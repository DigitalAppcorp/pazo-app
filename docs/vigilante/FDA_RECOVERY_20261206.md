# Vigilante: recuperación de lectura FDA

Estado: candidato; no instalado ni publicado. Base: main eebe660d.

## Problema y evidencia

El 6-dic-2026 el lector Edge acumulaba 757 errores HTTP 401. La misma URL,
con los mismos encabezados públicos, respondió 200/RSS tanto desde la computadora
como desde pg_net en Supabase (diagnósticos 69349/69350; 20 ítems, 19006 bytes).
Eso demuestra una diferencia entre rutas de acceso; no identifica la causa
interna del rechazo en FDA ni demuestra que el lector Edge se haya recuperado.

El PO autorizó una prueba administrativa: el push llegó y confirmó que tocar
su tarjeta en la campana abre el Vigilante. No se creó un borrador ni una alerta
pública. No había alertas pendientes. Ninguna de las 11 mascotas de cuentas sin
marca de prueba tenía marca de comida registrada; no debe inferirse que un
retiro específico les corresponda. El código postal se guarda por hogar.

## Cambio

El lector conserva el GET directo como primera opción. Si falla, una RPC
exclusiva de service_role solicita el mismo RSS oficial por pg_net. No admite
URL, encabezados ni datos de usuario como argumentos. Mantiene un único request
pendiente bajo bloqueo de fila; el siguiente ciclo de 10 minutos recoge la
respuesta. No espera dentro de una transacción ni crea un cron nuevo.

Una respuesta pendiente no actualiza la salud de la fuente. Un error en ambas
rutas sigue contando como fallo. Respuestas sin RSS válido, mayores a 1 MB,
ausentes o de solicitudes de más de 30 minutos no se consideran lecturas
correctas. El límite de 2 minutos detecta solicitudes sin respuesta cuando
vuelve a ejecutarse el worker, normalmente en el siguiente ciclo de 10 minutos.
La deduplicación y el cálculo de audiencia existentes siguen en la ingesta.

No cambia el modo manual, NWS, AirNow, la aprobación humana ni los avisos de
usuarios. Los avisos de fallos de fuentes siguen siendo internos y únicos al
tercer fallo; un nuevo canal o frecuencia de recordatorios es una mejora aparte.
El RSS puede contener otros productos veterinarios: no se amplía su alcance ni
se cambia el cálculo vigente por marca de alimento en este arreglo.

## Privacidad y seguridad

Solo tráfico al RSS público de FDA. Sin claves ni información de mascotas en
la petición. Estado privado: identificador técnico y fecha de una solicitud;
sin historial nuevo ni cuerpo persistido en una tabla de PAZO. La respuesta
pública queda bajo la retención existente de pg_net. La RPC no está disponible
para anon ni authenticated, incluso si el usuario es administrador. La tabla
tiene RLS forzada y ningún grant directo a los roles de aplicación.

## Publicación dirigida, únicamente tras GO del PO

Validación local del candidato: Vigilante 56/56, push 47/47, integración y
seguridad en PostgreSQL 17 aislado 100/100, historial de migraciones 9/9;
hardening, arquitectura, privacidad y diff --check correctos. La integración
usa un reemplazo sintético de pg_net: prueba el contrato y sus permisos, no
la conexión HTTP del servidor. Esa conexión se contrastó por separado con los
dos GET públicos de diagnóstico; la ruta nueva completa aún no se desplegó.

1. Confirmar main/head y CI verdes; comprobar que la migración nueva no esté
   instalada. Nunca reinstalar las seis migraciones históricas ni usar db push.
2. Aplicar solo 20261206104605_pazo_vigilante_fda_fallback.sql y registrar el
   mapeo fuente → hospedada. Verificar grants/RLS y URL fija.
3. Desplegar solo pazo-vigilante-worker con su index.ts actual y el nuevo
   workerCore.mjs; mantener verify_jwt=false y la admisión por token de un uso.
   La migración debe estar instalada antes del worker nuevo.
4. Observar hasta dos ciclos: pendiente → respuesta → ingesta. Exigir avance
   de last_success_at y reinicio natural del contador tras ingesta correcta.
   Un RSS sin noticias aplicables es válido; no crear borradores artificiales.
5. No publicar ni aprobar ninguna alerta en nombre del PO.

Reversión: redesplegar workerCore.mjs de eebe660d con el index.ts original.
La tabla/RPC aditivas pueden permanecer sin uso; no borrar datos del Vigilante.
El contador no se reinicia manualmente para simular recuperación. El aviso de
revisión ya fue observado en el teléfono, pero la nueva ruta Edge → RPC → pg_net
→ ingesta seguirá pendiente de verificación alojada hasta el GO y postflight.
