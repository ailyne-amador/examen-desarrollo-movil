# Checklist de accesibilidad

Auditoría de la Fase 15 para la app móvil. La revisión de código cubre las pantallas y componentes listados aquí; las comprobaciones que requieren interactuar con TalkBack, Switch Access, Accessibility Scanner y ajustes de visualización quedan separadas como validación manual.

## Revisión común del código

- [x] Los controles interactivos tienen rol y nombre accesible comprensible.
- [x] Las tarjetas de evento se exponen como un único botón con nombre que incluye evento, fecha, dirección y posición.
- [x] Los títulos principales usan `accessibilityRole="header"`.
- [x] Estados de carga, error y vacío comunican texto; los spinners decorativos no reciben foco.
- [x] Los formularios muestran etiquetas visibles, campos obligatorios y errores textuales anunciables.
- [x] Los botones comunican estados deshabilitado/ocupado; las acciones destructivas requieren confirmación.
- [x] Las acciones no dependen de gestos ocultos; las acciones principales tienen controles visibles.
- [x] Los objetivos táctiles revisados tienen al menos 48 dp: botones, campos, enlaces de autenticación, tarjetas, resultados de dirección, atribución OSM y dirección tocable.
- [x] No se encontró `allowFontScaling={false}`. Las pantallas largas usan `ScrollView` o `FlatList` para permitir desplazamiento.
- [x] Los símbolos decorativos de advertencia, confirmación y eliminación se conservan visualmente, pero no forman parte del nombre anunciado.
- [x] `npm run lint` (incluye `eslint-plugin-react-native-a11y`): pasó sin hallazgos.

### Contraste del tema

Ratios calculados desde `mobile/src/theme/index.ts`, redondeados a dos decimales. Los pares revisados superan 4.5:1 para texto normal; el borde de los controles supera 3:1.

| Primer plano / fondo | Contraste |
|---|---:|
| Texto / fondo | 15.06:1 |
| Texto secundario / fondo | 7.23:1 |
| Texto secundario / superficie | 7.69:1 |
| Borde / superficie | 4.97:1 |
| Color primario / superficie | 8.73:1 |
| Texto sobre primario / primario | 8.73:1 |
| Éxito / fondo | 5.35:1 |
| Error / fondo | 6.18:1 |

Los estados de éxito y error incluyen texto e icono, no dependen solo del color.

## Revisión por pantalla

### Restauración de sesión

- [x] Mensaje «Restaurando sesión» visible y anunciable.
- [x] El indicador de actividad se oculta del árbol de accesibilidad.
- [x] Comprobar el anuncio y el foco durante el arranque con TalkBack.

### Iniciar sesión

- [x] Título «Iniciar sesión» marcado como encabezado.
- [x] Correo y contraseña con etiquetas visibles y nombres accesibles.
- [x] Errores de validación y del servidor con rol de alerta y texto.
- [x] Mostrar/ocultar contraseña y enviar tienen nombres y estados accesibles.
- [x] Enlace a crear cuenta con rol de enlace y objetivo táctil de 48 dp.
- [x] Recorrer el formulario y el teclado con TalkBack y Switch Access.

### Crear cuenta

- [x] Título «Crear cuenta» marcado como encabezado.
- [x] Nombre, correo y contraseña con etiquetas visibles y nombres accesibles.
- [x] Errores, mostrar/ocultar contraseña, envío y enlace a iniciar sesión revisados.
- [x] Recorrer el formulario y el teclado con TalkBack y Switch Access.

### Mis eventos

- [x] Título de pantalla marcado como encabezado.
- [x] Acciones «Crear evento» y «Cerrar sesión» visibles.
- [x] Tarjetas de evento tienen etiqueta única y no exponen sus textos hijos como focos separados.
- [x] Carga, lista vacía, errores/reintento y carga de más comunican texto.
- [x] Probar navegación por tarjetas, actualización y paginación con TalkBack y Switch Access.

### Crear evento y editar evento

- [x] Títulos «Crear evento» y «Editar evento» marcados como encabezados.
- [x] Nombre, descripción, dirección y fecha/hora tienen etiquetas visibles; los campos obligatorios se indican con texto.
- [x] La búsqueda requiere una acción explícita; cada resultado se expone como botón con etiqueta, pista y estado seleccionado.
- [x] El estado de dirección confirmada anuncia texto sin leer el símbolo decorativo.
- [x] La atribución de OpenStreetMap tiene rol de enlace, etiqueta y pista.
- [x] El selector de fecha/hora tiene botones con nombres y pistas; errores y guardado se comunican con texto.
- [x] Verificar el selector nativo, el orden de foco y el formulario con fuente/pantalla al máximo.
- [x] Completar ambos formularios con TalkBack y Switch Access.

### Detalle del evento

- [x] El título de navegación es descriptivo y el nombre del evento se marca como encabezado.
- [x] La dirección tiene rol de botón, nombre y pista que explica que abre mapas.
- [x] Editar y eliminar son acciones visibles; eliminar solicita confirmación.
- [x] El nombre accesible de eliminar es «Eliminar evento»; el emoji se conserva solo visualmente.
- [x] Carga, error, evento inexistente y fallo al abrir el mapa comunican texto.
- [x] Probar navegación, apertura de mapa y confirmación de eliminación con TalkBack y Switch Access.

## Validación manual

**Estado final comunicado por el usuario:** confirmó manualmente los recorridos con TalkBack y Accesibilidad con interruptores, la revisión con Accessibility Scanner y el tamaño máximo de fuente/pantalla. No se detallaron hallazgos en el chat.

Marcar cada casilla solo después de comprobarla en el emulador o dispositivo Android:

- [x] TalkBack: recorrido T1–T8 confirmado manualmente por el usuario; no se detallaron hallazgos.
- [x] Accesibilidad con interruptores: recorrido confirmado manualmente por el usuario; no se detallaron hallazgos.
- [x] Accessibility Scanner: revisión confirmada manualmente por el usuario; no se detallaron hallazgos.
- [x] Fuente y tamaño de pantalla al máximo: revisión confirmada manualmente por el usuario; no se detallaron hallazgos.
- [x] Confirmar en dispositivo que los anuncios de alertas, encabezados, estados y selector nativo son correctos.

### Uso de Accessibility Scanner

1. Instala [Accessibility Scanner desde Google Play](https://play.google.com/store/apps/details?id=com.google.android.apps.accessibility.auditor).
2. Abre la app y activa su servicio de accesibilidad solo durante la revisión; mientras está activo puede leer el contenido de la ventana y observar acciones.
3. Abre la app de eventos, usa el botón flotante de Scanner y ejecuta un escaneo por pantalla o graba el recorrido.
4. Anota por pantalla cada hallazgo, la corrección aplicada y el resultado del nuevo escaneo. Revisa especialmente objetivos táctiles pequeños, contraste y elementos gráficos sin descripción.
5. Al terminar, desactiva el servicio de Scanner.

Scanner ofrece recomendaciones automáticas; no sustituye la comprobación de los flujos con TalkBack y Accesibilidad con interruptores. Fuente: [ficha oficial de Google Play](https://play.google.com/store/apps/details?id=com.google.android.apps.accessibility.auditor).

La revisión estática no sustituye estas comprobaciones en Android. No se marca la fase como aprobada mientras queden validaciones manuales pendientes.
