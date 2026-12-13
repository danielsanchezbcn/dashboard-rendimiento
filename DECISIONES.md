# Registro de decisiones

## Decisiones del usuario

| Id | Decisión | Estado | Fecha |
|---|---|---|---|
| D1 | Pila: JavaScript con módulos ES sin compilar el código propio; librerías con versión fija | Aprobada | 2026-10-31 |
| D2 | Navegador de uso: Chrome o Edge, con copia a carpeta elegida | Decidida | 2026-10-31 |
| D3 | Alojamiento: GitHub Pages en su cuenta actual, sin publicar otros sitios en ella | Decidida | 2026-11-01 |
| D4 | Manifestación de la fuerza a nivel de variable (un test, una sesión) | **Cerrada (2026-11-07):** es atributo de cada variable | 2026-11-07 |
| D5 | Resultado de sesión en perfiles de carga, RM, Iso-Hold y Nordic | **Cerrada el 8/11/2026 (ver cambio 40 del registro);** antes: **Decidida, con fórmulas del Excel del usuario registradas y puntos por confirmar (2026-11-06):** **Nordic:** media de cada sesión, con total, derecha e izquierda. **RM e Iso-Hold:** únicamente la carga máxima movilizada hasta el momento (carga externa añadida en 3 series de 20 s en el Iso-Hold), sin Average. **Iso-Hold (según el Excel, ver la guía):** MVIC iso-push (kg), %PIMA = carga ÷ MVIC y %BW = carga ÷ peso corporal (Hip usa SW en vez de BW). **Confirmado el 6 de noviembre:** Hip usa SW y Knee y Ankle usan BW; el Iso-Push se calcula con el average de todas las repeticiones realizadas (de ambos lados); «Single Leg Ankle Iso-Push» y «RSAIP» (Run-Specific) son el mismo test. **Gravedad: siempre 9,80665 (confirmado).** El resultado de la sesión de Iso-Push es el average de todas las repeticiones; el de Iso-Hold es la carga máxima y se usa solo como referencia para monitorizar la carga. **Confirmado el 6 de noviembre (14:08):** el usuario introduce la carga externa del Iso-Hold y la aplicación calcula las variables en relación al average de Iso-Push, sin depender de la fecha del Iso-Hold; «average de Iso-Push» = **Personal Average** del Iso-Push del jugador (todas las repeticiones válidas de todas sus sesiones, sin las excluidas, con el periodo seleccionable como en D12a); peso corporal: para la MVIC, el peso de cada sesión de Iso-Push (D27); para %BW, la medición más reciente dentro de la ventana contada hasta hoy, y si no hay, no disponible; el Iso-Push e Iso-Hold de tobillo sentado funcionan igual que los demás (BW, mismas variables MVIC, %PIMA y %BW) y tienen su Iso-Hold correspondiente. **Confirmado el 7 de noviembre:** el 1RM estimado se deja como en el Excel: (kg movilizados + peso) × 1,4, en la elevación de talones de pie de 12 repeticiones; es una variable calculada. El usuario precisa (7/11) que el 1,4 se usa para el test de 12 repeticiones (12RM). El factor 1,4 es empírico y no he verificado su fuente; falta fijar qué peso se usa (se propone la misma regla que el resto de variables con peso, D27). | 2026-11-06 |
| D6 | El lado (izquierdo/derecho) como atributo de la repetición | **Cerrada (2026-11-07):** el lado se guarda como atributo de cada **valor** (no de la repetición) | 2026-11-07 |
| D7 | Cifrado de copias con contraseña | Opcional al crear la copia | 2026-10-31 |
| D8 | Forma de guardar los datos de cada sesión | **Cerrada (2026-11-07):** una fila por sesión; por variable se guardan el valor de cada lado (media de la sesión) y su número de repeticiones. Encaja con VALD y con el Excel, que solo traen resúmenes; la Máxima repetición solo existirá si se importan repeticiones sueltas, que podrán añadirse más adelante sin cambiar lo anterior (no se crean repeticiones artificiales a partir de resúmenes) | 2026-11-07 |
| D9 | Orden de las posiciones (y de los grupos) | **Decidida (2026-11-02): el orden es configurable por el usuario; no se fija ningún orden definitivo.** En la fase 1c cada posición tiene un orden editable (las nuevas se añaden al final) | 2026-11-02 |
| D10 | Contenido por defecto de la vista comparativa de un test | **Aprobada (2026-11-04), actualizada el 2026-11-05:** inicialmente el Average de la última sesión válida de cada jugador, con opciones para consultar el Personal Best o el histórico completo. En las vistas históricas se muestra la fecha y se usa la posición principal vigente en la fecha de cada sesión | 2026-11-05 **Modificada por D33 (7/11/2026): el valor inicial pasa a ser el Personal Average.** |
| D11 | Posición para agrupar y comparar | **REVISADA el 2026-11-07 (usuario): la posición ya no lleva fechas.** Cada jugador tiene una única posición principal; si la cambia, el cambio se aplica a todo su histórico. Lo que sigue sobre «posición en la fecha de la sesión» queda sustituido por esto (decisión original: **Decidida (orientación del usuario, 2026-11-02):** cada sesión se compara según la posición principal registrada para el jugador en la fecha de esa sesión. Las posiciones secundarias no lo incluyen automáticamente en varios grupos; solo podrán usarse como filtro o grupo de comparación si se define expresamente | 2026-11-02 |
| D12a | Average de sesión y Personal Average | **Cerrada (2026-11-05):** Average de sesión = media de las repeticiones válidas de esa sesión; Personal Average = media de todas las repeticiones válidas del mismo jugador, test, protocolo y variable durante el periodo seleccionado; si el origen contiene resúmenes de sesión, cada Average de sesión se pondera por `Reps` | 2026-11-05 |
| D12b | Personal Best y Máxima repetición | **Cerrada (2026-11-05):** Personal Best = el resultado de la sesión cuyo Average sea el mejor según la dirección de la variable (más alto es mejor: el mayor; más bajo es mejor: el menor; con rango objetivo no se define hasta configurar el criterio, D23). «Max» no es nombre de ningún indicador. Máxima repetición = repetición individual más alta, dato aparte; se conservan las repeticiones originales | 2026-11-05 |
| D13 | Modo inicial del selector | **Decidida (2026-11-02):** el selector empieza en Average. En la vista comparativa, «Average» es el Average de la última sesión válida de cada jugador (D10) | 2026-11-02 |
| D14 | Color de los valores y de las referencias | **Parcialmente decidida (2026-11-06):** el color se aplicará en función de las referencias bibliográficas que se añadirán a cada test; para «La Liga» se mostrará además el percentil exacto y para la Premier League el rango de percentil (los rangos de cada test están por aportar). **Pendiente:** (a) la regla documentada que convierte una referencia bibliográfica en color (qué colores, qué cortes, si se usa el código de seis bandas de percentil u otro), porque la guía prohíbe convertir umbrales en colores sin regla; (b) el color cuando un rango de la Premier League abarca varias bandas **Cerrada en lo esencial (2026-11-07):** se usan las seis bandas de percentil de rendimiento de la guía; los umbrales bibliográficos se muestran sin color hasta que aportes una regla. Sigue pendiente (b): el color cuando un rango de la Premier League abarca varias bandas. **Cerrada del todo (2026-11-07/08):** Natera con color (Por debajo de Normal en rojo) y Premier con las seis bandas en orden (opción A); el caso de «un rango que abarca varias bandas» desaparece porque cada zona entre cortes lleva una banda. | 2026-11-06 |
| D15 | Umbrales de bibliografía y targets individualizados: formato de alta, alcance (jugador, test, variable, posición), fuente y limitaciones | **Decidida (2026-11-07): «A + valor por defecto por posición»** e implementada en 6g-0.1.0: target individual (jugador + variable, por lado) y por defecto de posición; el individual manda sobre el de la posición y, en variables I/D, un solo valor para ambos lados (confirmado); línea en el gráfico y distancia (unidades y %) con «alcanzado» según la dirección de la variable; sin color. Los umbrales bibliográficos van por D14 (Natera, Premier) | |
| D16 | Normalización del perfil radial (por ejemplo, percentiles) y selección de variables | **Decidida (2026-11-08) con la imagen aportada por el usuario e implementada en 7c-0.1.0:** radar «FAST DYNAMIC STRENGTH» del CMJ con seis variables (JH (imp-mom), CON PEAK POWER/BM, CON IMPULSE 100ms, RSI MOD, ECC DECEL RFD = «EDRFD/BM», ECC PEAK POWER/BM). Línea lila = jugador (Personal Average, o última medida a petición); amarilla = P50 de La Liga; blanca punteada = P50 in-season de la Premier League. Normalización (mía, deducida de que el hexágono amarillo de la imagen es regular): cada eje = valor ÷ P50 de La Liga, con La Liga = 100 %; los valores originales y sus unidades van en una tabla. | 2026-11-08 |
| D17 | Método de cálculo de F0, V0 y potencia óptima, y número mínimo de cargas y repeticiones | **Decidida (2026-11-07), a implementar en la fase 8:** regresión lineal por mínimos cuadrados de la velocidad media frente a la carga (media de sesión por carga); V0 = velocidad con carga 0; F0 = carga con velocidad 0 (extrapolada, en kg); carga de potencia máxima = F0/2 y potencia máxima = F0·V0/4 (kg·m/s), válidas solo con el modelo lineal; mínimo **3 cargas distintas** (con 2 puntos se marcaría «sin ajuste»); se muestran siempre R² y número de cargas y se avisa de la extrapolación. Los umbrales de R² y de rango de cargas **no** se fijan sin verificación en la literatura; unidades en N/W solo con un criterio de masa del sistema por definir | |
| D18 | Variables de cada eje y límites de zonas de los cuadrantes DSI/EUR | **Decidida (2026-11-07), a implementar en la fase 8:** ejes DSI (por lado, D38) y EUR (D39); cortes por defecto = **mediana de la referencia «La Liga»** (N ≥ 10, mismas reglas que los percentiles), editables por valores fijos del usuario; etiquetas descriptivas (por encima/por debajo de la mediana), sin prescripciones; un punto por lado para el DSI; sin zona neutra (no hay estimación del error de medida; se avisa en pantalla). Sin valores de la literatura: no son comparables con nuestras definiciones. Antecedentes: siglas ya definidas (2026-11-07: DSI = Dynamic Strength Index, EUR = Eccentric Utilization Ratio; fórmulas en D38 y D39). Siguen pendientes las variables de cada eje y los límites de zonas (condiciona G8) | |
| D19 | Qué incluye «La Liga» | **Decidida (2026-11-06):** «La Liga» usa las referencias que el sistema calcule a partir de los percentiles de la base de datos propia. Se aplican los filtros pertinentes (posición, periodo, grupo). Los datos sintéticos quedan **excluidos** de forma explícita. Queda por definir la unidad estadística (D28) | 2026-11-06 |
| D20 | Biblioteca de gráficos | **Cerrada (2026-11-06):** Chart.js 4.6.1 (solo líneas, dispersión, barras y radar) y SVG propio con Preact para las escalas de referencia (G4) y los cuadrantes (G8); uPlot reservada como alternativa solo para G7. Verificada la versión, la licencia, el tamaño y la ausencia de violaciones de la política de seguridad en Chromium 153; **sin verificar:** rendimiento con volumen real, Chrome real, tema claro y accesibilidad (se comprueban en la fase 5a; si fallan, se reabre) | 2026-11-06 |
| D21 | Estadístico de referencia mostrado | **Parcialmente decidida (2026-11-06):** «La Liga»: percentil exacto del valor del jugador; Premier League: rango de percentil. **Pendiente:** qué estadístico se dibuja como marcador en las escalas y radares (los informes usan la mediana, P50) y el método de cálculo del percentil exacto (interpolación y tratamiento de empates) **Cerrada (2026-11-07):** marcador de referencia = mediana (P50); percentil exacto por **rango medio** (% de valores menores + la mitad de los iguales). | 2026-11-06 |
| D22 | Empates en el Personal Best | **Cerrada (2026-11-06):** si dos sesiones comparten el mejor Average, se muestra la más reciente. Sin definir el caso de dos sesiones con la misma fecha | 2026-11-06 |
| D23 | Personal Best en variables con rango objetivo | **Cerrada (2026-11-06), opción 1:** no se define. El Personal Best figura como «no definido» y se muestran el Personal Average y la distancia al rango. Se reabre si aparece una variable concreta que lo necesite | 2026-11-06 |
| D24 | Rango de cada escala de referencia (G4) | **Decidida en esencia (2026-11-06):** MIN y MAX se definirán con el mínimo y el máximo existentes en la base de datos propia o en las referencias que el usuario aporte (se interpreta que «el MAX igual» se refiere al MIN). **Pendiente:** con valores extremos, un dato erróneo estira la escala; y si el valor del jugador cae fuera del rango, hay que decidir si se amplía la escala o se marca | 2026-11-06 |
| D25 | Signo de la asimetría en pantalla | **SUSTITUIDA el 2026-11-08 (41): ahora como en VALD, magnitud y letra del lado más alto, sin signo en pantalla.** Histórico: **Cerrada (2026-11-06):** negativo si domina la izquierda y positivo si domina la derecha; «dominante» = el lado con los valores más elevados. La fórmula pasa a ser **(derecha − izquierda) / max(izquierda, derecha) × 100**, equivalente a tu regla y con el signo contrario a la anterior; el dato guardado y el rotulado coinciden. Guía actualizada. Aún no hay datos ni código que dependan de la fórmula | 2026-11-06 |
| D26 | «Personal healthy average» | **Eliminada por el usuario (2026-11-06):** el concepto se retira. Lo que describía (el average del jugador en los periodos sin lesión) ya lo cubre el Personal Average (D12a) calculado sin las sesiones excluidas; no se crea ningún indicador nuevo | 2026-11-06 |
| D27 | Unidades relativas (BW, SW, Nm/kg, W/kg, N/s/kg) | **Cerrada (2026-11-06):** SW = System Weight, solo para Run specific Iso-Push e Iso-Hold; es el 29 % del peso del jugador (100 kg de peso dan un SW de 29 kg), calculado automáticamente. Altura (cm), peso (kg) y longitud de la extremidad inferior (cm) alimentan todas las fórmulas relativas, como **mediciones fechadas** (confirmado): se usa la más próxima a la fecha del test dentro de la ventana antropométrica; sin medición dentro de la ventana, no se calcula. La guía ya define SW (N) = 0,29 × peso corporal (N), con g = 9,80665, y valor relativo = media de la fuerza del lado (N) ÷ SW (N). **Confirmado:** SW se aplica solo a Hip (Iso-Push e Iso-Hold); Knee y Ankle usan BW. El 29 % es un parámetro configurable y versionado; no lo he podido verificar con fuente. **Confirmado el 7 de noviembre tras ver los CSV de Hip:** se mantiene el 29 % del peso corporal. En los CSV de Hip, la columna BW [KG] no coincide con el peso corporal (mediana 16,6 % del peso del mismo jugador, rango 3,5–34 %, un valor de −1 kg; en Knee y Ankle coincide, cociente 1,00); su significado exacto en VALD es una inferencia no verificada, y esa columna no se usa para calcular SW. **Precisión del 7 de noviembre:** en Hip, SW = 29 % del **último peso corporal medido anterior o igual a la fecha de la sesión** (cada sesión conserva su valor aunque el peso cambie después). Queda por aclarar si la ventana antropométrica sigue limitando este caso: la regla de ventana de arriba y «el último peso medido» no coinciden si la última medición es muy antigua | 2026-11-06 |
| D28 | Unidad estadística de la distribución de «La Liga» | **Decidida con dos puntos por confirmar (2026-11-06):** un único valor por jugador (media de todos sus tests válidos en todas las temporadas); con 54 jugadores distintos hay 54 referencias. Se aplica por test, protocolo y variable, siguiendo el Personal Average (D12a), y sin las sesiones excluidas. **Tests unilaterales:** dos referencias, una por extremidad, y el percentil se calcula para cada extremidad. **Mínimo por jugador:** con una sola sesión ya cuenta. **Pendiente:** (a) si el jugador evaluado entra en su propia referencia (recomiendo excluirlo; si no, su percentil sale sesgado hacia el centro); (b) con filtro de posición, qué valores de un jugador que cambió de posición cuentan **(a) Cerrada (2026-11-07): el jugador evaluado se excluye de su propia referencia.** Sigue pendiente (b). **(b) Cerrada por obsoleta (2026-11-07):** la posición ya no lleva fechas, así que cada jugador cuenta con su única posición. | 2026-11-06 |
| D29 | Filas del mismo jugador y día en una exportación de VALD | **Cerrada (2026-11-07):** se **fusionan** en una sola sesión (media de cada lado ponderada por sus repeticiones; repeticiones sumadas; hora de la primera). **La salvaguarda de 60 minutos que añadí fue eliminada por el usuario (D46): se fusiona todo lo del mismo jugador, test y día.** Cada fusión queda en el informe. Aviso de método: los valores de VALD vienen redondeados, así que la media fusionada es aproximada; en tus 4 ficheros solo hay 2 casos (Ankle), ambos con una fila de 1 repetición de un lado a 2 y 5 minutos de la primera | |
| D30 | Peso corporal del fichero de VALD (BW [KG]) | **Cerrada (2026-11-07):** se ignora en Hip, Knee y Ankle; los relativos usan las mediciones antropométricas propias (D27) | |
| D31 | Etiquetas (Tags) de VALD | **Cerrada (2026-11-07):** no se importan (incluyen nombres de lesiones; si luego se necesitan, se añadirán con una decisión nueva) | |
| D32 | Perfil de importación de VALD | **Cerrada (2026-11-07):** RSHIP = Run-Specific Hip Iso-Push, RSKIP = Knee, RSAIP = Ankle, SLHNNI = Supine Isometric 90°/90° Leg Curl Test; «Peak Vertical Force [N]» = Peak Force, «Force at 100ms [N]» = Force at 100 ms, «RFD - 100ms [N/s]» = RFD at 100 ms. Se importan los valores por lado (L/R); las asimetrías y la media sin lado no (se calculan, D25) | |
| D33 | Personal Average como valor de las tablas y acceso al longitudinal | **Decidida (2026-11-07):** (1) en la tabla de un test (todos los jugadores) y en la tabla de un jugador (todos sus tests) el valor mostrado por defecto es el **Personal Average**; (2) un **filtro superior** permite pasar las tablas a **Personal Best**; (3) pulsar un resultado o el nombre del jugador abre el **gráfico longitudinal** (G1) de ese test con toda su evolución individual y el resto de datos. Sustituye a «Average de la última sesión» como opción inicial de D10. **Pendiente:** (a) **posición de agrupación:** un Personal Average junta sesiones de distintas posiciones y D11 agrupa por la posición vigente en la fecha de cada sesión; el usuario no expresó preferencia; opciones: posición principal actual, posición de la última sesión válida, o una fila por posición ocupada (mi recomendación, porque no mezcla posiciones; provisional hasta que lo confirmes); (b) si el «histórico completo» de D13 y la «última sesión» siguen en el filtro (no se mencionaron); (c) periodo por defecto (propuesta: todo el historial, como D12a) **(a) Cerrada (2026-11-07): una fila por posición ocupada. (b) Cerrada: se mantienen las cuatro opciones de valor.** (c) sigue en propuesta (todo el historial). | 2026-11-07 |
| D34 | Qué test de tobillo corresponde a cada Iso-Push e Iso-Hold, para precargar las variables de Iso-Hold (MVIC, %PIMA, %BW/%SW, D5) | **Parcialmente cerrada (2026-11-07):** «Ankle Iso-Hold 20 s» y «Run-Specific Ankle Iso-Hold 20 s» son el mismo test; queda «Ankle Iso-Hold 20 s» (mismo patrón que Hip y Knee). Todos los Iso-Hold pertenecen a Max Isometric Strength. Siguen sin precargarse las variables de Iso-Hold, Nordic, RM ni 1RM (se configuran desde la pantalla del catálogo). Las bases ya sembradas conservan el test duplicado y la manifestación antigua: se corrigen a mano (archivar/eliminar y cambiar la manifestación) | |
| D35 | Generador del conjunto sintético de aceptación (`REQUISITOS.md`, sección 5) **Decidida (2026-11-07): va dentro de la fase 5c.** | Propuesta (pendiente de confirmar): **moverlo a la fase 5a**, porque necesita datos a nivel de repetición y exclusión de sesiones, que el importador de la fase 3 no crea (una sesión es una media, D8). En la fase 3 se entrega en su lugar `ejemplo_importacion_sintetico.xlsx` para probar el asistente | |
| D36 | Variables y unidades de CMJ, SL CMJ, Squat Jump, Hop Test, Drop Jump e Iso-Push | **Cerrada (2026-11-07):** el usuario subió PDF de VALD con las variables definitivas. Se precargan nombres y unidades tal como figuran en los PDF (el RSI flight/contact no tiene unidad en el PDF y queda sin definir); asimetrías de VALD en %; tipo de valor «único» (CMJ, Squat Jump, Hop, Drop Jump) o «por lado» (SL CMJ, Iso-Push) según el PDF. Variable nueva en CMJ y SL CMJ: ECC PEAK VELOCITY (m/s); Squat Jump: 4 variables; Hop Test: 11; Drop Jump: 12 (mismas para 30 y 45 cm, porque el PDF no indica la altura: **supuesto a confirmar**); SL CMJ: 16. Run-Specific Iso-Push: RFD at 100 ms = N/s y nueva variable Force at 100 ms (N), ambas en Explosive Strength (confirmado); se aplican a Hip, Knee y Ankle aunque el PDF solo es de Hip. **Ampliación (7/11, tarde):** las mismas 5 variables del Iso-Push (Peak Force, relativo, asimetría, RFD at 100 ms, Force at 100 ms) se aplican también a «Supine Isometric 90°/90° Leg Curl Test» (relativo SW, 29 %) y «Single-Leg Seated Calf Raise» (relativo SW con **5 %** del peso corporal; variante indicada por el usuario, sin fuente verificada). «Seated Isometric 90°/90° Knee Extension Test» y «Standing Isometric 90°/20° Hamstring Test» no se incluyeron. **Cerrado (7/11, 12:17):** ambos SW (29 % y 5 %) siguen las mismas reglas: último peso corporal medido anterior o igual a la fecha de la sesión; cada sesión conserva su valor aunque el peso cambie después. Direcciones y fórmulas relativas siguen sin definir. Las bases ya cargadas se actualizan con una migración única que solo rellena vacíos. Avisos para el importador: contacto en s (Drop Jump) y en ms (Hop Test); valores negativos o casi nulos en el PDF de Squat Jump; signo de las asimetrías de VALD | 2026-11-07 |
| D37 | Equivalencia con VALD del test de salto unilateral | **Cerrada (2026-11-07):** «Single Leg Jump» de VALD es el SL CMJ del catálogo. Su perfil de importación no está hecho: falta un fichero de ejemplo | |
| D38 | Ratio DSI (Dynamic Strength Index) | **Definida con puntos abiertos (2026-11-07):** se muestra junto a Knee Iso-Push. **Por lado:** DSI izquierdo = SL CMJ «CONCENTRIC PEAK FORCE / BM» izquierdo ÷ Knee Iso-Push Peak Force relativo (BW) izquierdo, y lo mismo a la derecha. Cada término es el **Personal Average** del jugador en su test (no se empareja por sesión). Con percentil sobre toda la base de datos. Uso **solo orientativo** (palabras del usuario). **Confirmado el 2026-11-07:** el ratio **no tiene unidad** (ambos términos en múltiplos de BW; N/kg ÷ 9,80665) y la fuente de peso corporal es la misma que la de SW (mediciones propias fechadas, D27). **Cerrado el 2026-11-07:** el SL CMJ usa la medida relativa al peso que aporta el Excel de VALD (N/kg con su masa); el Knee Iso-Push se relativiza con el peso propio de la aplicación. Ventana: **toda la historia siempre** (el ratio no cambia con el filtro de pantalla) | |
| D39 | Ratio EUR (Eccentric Utilization Ratio) | **Definida con puntos abiertos (2026-11-07):** se muestra junto a CMJ / Jump Height. EUR = **Personal Average** del Jump Height del CMJ ÷ **Personal Best** del Jump Height del Squat Jump (JH imp-mom en ambos, misma definición). Con percentil sobre toda la base de datos. Uso solo orientativo. Advertencia metodológica: dividir una media entre un mejor valor sesga el EUR a la baja frente a la forma habitual del cociente (valores comparables de ambos tests) y no es comparable con valores de la bibliografía; el «mejor» se calcula sobre las medias de sesión (no hay repeticiones sueltas). **Confirmado el 2026-11-07:** sin unidad (el cociente de alturas es adimensional). Ventana: **toda la historia siempre** (cerrado el 2026-11-07). Sin puntos abiertos | |
| D40 | Pestaña de conclusiones del jugador | **Registrada (2026-11-07), sin definir:** en Hip una conclusión por manifestación de la fuerza; en Fast Dynamic Strength, conclusiones del tipo explosivo / propulsivo, etc., siguiendo instrucciones que dará el usuario más adelante. Hasta que las dé, no se programa ninguna regla: toda conclusión será determinista (reglas explícitas del usuario), nunca texto inventado | |
| D41 | Perfil VALD para todos los tests | **Propuesta aplicada (2026-11-07):** SLSEICR, SLJ, CMJ, SJ, HJ y DJ se importan igual que Iso-Push (por lado o valor único, sin BW ni Tags). Un fichero puede mezclar tests: un lote por test. | |
| D42 | Filas no importadas | ABCMJ, LCMJ y LSJ (significado no confirmado, no se asume), filas con carga adicional > 0 y Drop Jump de alturas ≠ 30/45 cm (aparecen 0 y 40): se omiten y se listan. Confirmado el 2026-11-07 para ABCMJ/LCMJ/LSJ (seguir omitiéndolos); 0 y 40 cm dejarán de existir (D47). | |
| D43 | Asimetrías de Hop y Drop Jump | **Cerrada (2026-11-07):** la letra de «11 L» / «3.8 R» es el lado con el valor más alto (confirmado por el usuario). Se importan con el signo de D25 ((R−L)/máx; R → +, L → −; «0» sin letra = 0; una cifra distinta de 0 sin letra se rechaza). Magnitud redondeada por VALD. | |
| D44 | SL CMJ en N/kg | Despegue y aterrizaje pasan a «/ BM» (N/kg) porque el CSV real así lo trae (el PDF mostraba N). Semilla v3. | |
| D45 | Alineación de unidades al migrar | Las unidades de variables del catálogo inicial escritas a mano que difieran de la definitiva se alinean al actualizar y cada cambio queda auditado (`catalogo-unidad-alineada`). Sustituye a la regla anterior de no pisar unidades, a petición del usuario («Puedes actualizar también las unidades»). | |
| D46 | Salvaguarda de fusión de 60 minutos | **Eliminada por el usuario (2026-11-07):** D29 se aplica sin tope horario. | |
| D47 | Drop Jump 30/45 cm y Optimal Reactive Zone (ORZ) | **Cerrada (2026-11-07):** solo existen DJ de 30 y 45 cm. En la interfaz irán seguidos y se indicará la ORZ: es la altura cuyo **RSI Personal Average** es mayor. Si el jugador solo tiene una altura testada, **no se muestra nada**. El catálogo del DL Drop Jump tiene un único RSI (RSI Flight Time/Contact Time), así que no hay variante que elegir. Sin regla propia para empate exacto (se mostrará sin ORZ, a confirmar). Se construye en la fase 6. | |
| D48 | Importación de la lista de atletas de VALD | **Decidida (2026-11-07):** solo nombre completo (queda como nombre en camiseta) y alias de la fuente VALD, sin cambios de esquema; posiciones solo con confirmación (equivalencia + fecha de inicio, sin pisar las existentes). Fecha de nacimiento, altura, peso y vald-id no se guardan. | |
| D50 | Dirección por defecto del Personal Best y asimetría en todos los tests por lado | **Decidida (2026-11-07):** (1) «Personal Best: más alto es mejor» para todas las variables sin dirección, excepto las asimetrías (%) con signo, donde un «mejor» no tiene sentido (excepción mía, a confirmar); migración de la semilla a v4 que no pisa direcciones ya definidas; (2) la asimetría D25 se calcula y muestra en **todos** los tests con valor izquierdo y derecho, no solo en Run-Specific Iso-Push | |
| D51 | Elecciones provisionales de la fase 5b | **Aplicadas el 2026-11-07, a confirmar:** (a) D33a: Personal Average con una fila por posición ocupada (mi recomendación); (b) D33b: se mantienen las cuatro opciones (Personal Average, Personal Best, última sesión, histórico) hasta que decidas; (c) D33c: periodo por defecto = todo el historial; (d) en tests por lado, el grupo de posición de un Personal Best usa la fecha más reciente de los dos lados; (e) «Contact time: más bajo es mejor» queda aplicado a las variables cuyo nombre contiene «CONTACT TIME» (D50) | |
| D52 | Tamaño mínimo de muestra para mostrar un percentil como fiable | **Decidida (2026-11-07): N ≥ 10 jugadores en la referencia** (decisión del usuario; la guía no daba umbral). Es un ajuste configurable; con menos de 10 se muestra «muestra insuficiente» con el N y sin color. Con N pequeño la estabilidad del percentil es baja: se mostrará siempre el N | |

## Requisitos funcionales obligatorios (registrados el 2026-11-02, actualizados el 2026-11-05)

Dos recorridos complementarios y la navegación entre ambos, con criterios de aceptación en `REQUISITOS.md`:

- **RF-01:** desde un jugador, perfil completo por bloques; al entrar en un test, evolución por sesiones: un punto por sesión, con el Average de esa sesión, y el Personal Best y el Personal Average señalados por separado.
- **RF-02:** desde un test, vista comparativa de todos los jugadores que lo tienen, agrupados por posición, inicialmente con el Average de la última sesión válida de cada jugador y opciones de Personal Best e histórico completo, con la fecha de cada resultado. Se usa la posición principal vigente en la fecha de cada sesión, no la actual.
- **RF-03:** navegación en ambos sentidos entre el perfil del jugador y la vista del test, conservando el contexto.

El orden de las posiciones es configurable (D9). Plan de fases en `PLAN_DE_FASES.md`: **la fase 5 se divide en 5a, 5b y 5c (aprobado el 2026-11-04 y reconfirmado el 2026-11-05)**; el historial de posiciones con vigencia se implementó en la fase 1c.

## Definiciones de valores de seguimiento (D12, cerrada el 2026-11-05)

Solo cuentan las repeticiones y sesiones válidas; se excluyen las marcadas como inválidas, eliminadas o excluidas. Un único resultado importado cuenta como una repetición. Se conservan siempre las repeticiones originales.

| Nombre | Definición |
|---|---|
| Average de sesión | Media de las repeticiones válidas de esa sesión. |
| Personal Average | Media de todas las repeticiones válidas del mismo jugador, test, protocolo y variable durante el periodo seleccionado. Si el origen contiene resúmenes de sesión, cada Average de sesión se pondera por `Reps`. |
| Personal Best | El resultado de la sesión cuyo Average sea el mejor según la dirección de interpretación de la variable: con más alto es mejor, el Average de sesión más alto; con más bajo es mejor, el más bajo. Con rango objetivo no se define hasta que el criterio esté configurado (D23). No es la repetición individual más alta. |
| Máxima repetición | La repetición individual más alta de una sesión. Dato aparte, mostrable en el detalle de la sesión; nunca llamado «Max» ni confundido con el Personal Best. |

Reglas derivadas:

- **VALD «All Average»** permite calcular el Personal Best comparando los Average de sesión y el Personal Average ponderando por `Reps`; **no** permite recuperar la Máxima repetición (no disponible; nunca se deriva del Average).
- **Gráfico longitudinal:** un punto por sesión, con el Average de esa sesión; el Personal Best y el Personal Average se señalan por separado. No existe un selector que sustituya la serie por otra.
- **Vista comparativa:** opciones Average de la última sesión válida (inicial), Personal Best e histórico completo.
- **«Max»** no es el nombre de ningún indicador.

Trazabilidad: el 2026-11-04 se había definido además un indicador «Max histórico» (la sesión con el Average más alto); el 2026-11-05 se eliminó y su función la cubre el Personal Best. Los criterios de aceptación y los documentos se han sincronizado. La fase 1c no se ve afectada: aún no hay sesiones.

## Decisiones de gráficos pendientes antes de programarlos

Estilo y biblioteca (D20) cerrados el 6 de noviembre de 2026. Ese mismo día se cerraron D19, D22, D23, D25 y D27, se eliminó D26 y se decidieron, con puntos por confirmar, D14, D21, D24 y D28. D15 se aplaza por decisión del usuario. D16 y D23 siguen sin decidir (el mensaje del 6 de noviembre repitió su enunciado sin criterio).

| Antes de | Pendiente | Qué falta |
|---|---|---|
| 5c | D14 | Regla documentada de color por referencia bibliográfica; rangos de la Premier League por test (los aporta el usuario); varias bandas |
| 5c | D16 | Normalización del radar y variables |
| 5c | D21 | Estadístico dibujado en escalas y radares; método del percentil exacto |
| 5c | D24 | Valores extremos y valores fuera de rango |
| 5c | D28 | Dos puntos: jugador evaluado dentro o fuera de su referencia; cambios de posición |
| 5c | Umbral mínimo de muestra y valor de la ventana antropométrica | Cuándo hay «suficientes datos comparables» y qué mediciones se usan |
| más adelante | D15 | Targets (aplazada por el usuario) |
| antes de la fase 4 (importador VALD) | D29, D30, D31, D32 | **Cerradas el 7/11/2026** |
| antes de la fase 2 | D4, D6, D8 y los puntos de D5 | Manifestación por variable, lado de la repetición, forma de guardar, detalle de Iso-Hold |
| 8 (condicionada) | D5 y D17 (G6), D18 (G8), y datos con señales (G7) | Método fuerza-velocidad, ejes y zonas de cuadrantes, modelo de señales |

**Observación para D17 (no se copia ningún valor):** en los dos informes, la «F0» mostrada coincide con la intersección de la recta con el eje de carga (por ejemplo, 1,465 / 0,0093 ≈ 157,5), es decir, una carga en kg, aunque se rotula en newtons; y la «potencia óptima» mostrada no equivale a la mitad de esa intersección, como cabría con un perfil lineal. El método, las unidades y el mínimo de cargas deben definirse antes de implementar G6; no se reproduce la lógica de los informes.

## Evidencia de la prueba de viabilidad (Chrome 156, Windows, GitHub Pages)

- Datos conservados al reabrir (más de 19 horas entre creación y apertura); la carpeta recordada se conserva entre sesiones (el permiso puede volver a pedirse).
- Ciclo copia → borrar → restaurar → verificar correcto con y sin gzip + cifrado; restauración desde fichero real correcta.
- La política de seguridad de la página bloquea cualquier conexión.
- Persistencia solicitada cuatro veces: denegada. Se trata el almacenamiento como no persistente.
- D8: a 142.500 valores, filas largas 20,2 s y filas anchas 1,6–2,4 s de escritura; a 13.500 valores, 1,4 s frente a 0,4–0,5 s. Recomendación pendiente de decisión: una fila por repetición con objeto por identificador de variable.

## Decisiones técnicas de la fase 1c

- El historial de posiciones guarda intervalos `[validFrom, validTo]`; la principal no se solapa. Sin registro vigente en una fecha, el jugador figura sin posición (no se reasigna a la actual).
- Las posiciones secundarias se guardan y se muestran aparte; no agrupan (D11).
- El orden de las posiciones es un número editable por el usuario; las nuevas se añaden al final. No se precarga ninguna posición ni orden (D9).
- La ventana antropométrica es un ajuste del usuario sin valor por defecto; sin ella, o fuera de ella, los relativos no están disponibles. Dos mediciones equidistantes se marcan como ambiguas, no se elige una.
- Las unidades de antropometría las indica el usuario en cada valor (no hay unidades por defecto); la interfaz recuerda las últimas usadas. Las unidades de los datos sintéticos son rótulos de demostración.
- Los datos sintéticos se marcan con `synthetic = 1`; su eliminación se niega si un dato real depende de uno sintético.
- Los jugadores no se borran (solo se desactivan); los registros de alias, historial y antropometría sí se pueden eliminar, con confirmación y constancia en el registro de acciones.
- El esquema pasa a la versión 2 con migración automática desde la 1; las copias del esquema 1 se aceptan con un aviso por cada tabla nueva.

## Decisiones técnicas de la fase 1b

- La interfaz usa Preact con htm; la base de datos, Dexie sobre IndexedDB (ver `LIBRERIAS.md`).
- La lista de tablas de la copia se obtiene del esquema: las tablas futuras entran automáticamente salvo `local`.
- La restauración reemplaza (no fusiona), es atómica y se verifica dentro de la transacción.
- No hay copias automáticas silenciosas: guardar en disco exige una acción del usuario. Existe un recordatorio configurable (sin valor por defecto) y un aviso cuando nunca se ha creado una copia.
- Los ajustes solo existen si el usuario los define.
- La auditoría guarda acción y alcance, nunca valores de datos.
- Rutas de la aplicación por hash (`#copias`), compatibles con alojamiento estático.
- Estructura plana: todos los archivos en la raíz del repositorio, sin carpetas, porque la subida web de GitHub del usuario sube los archivos sueltos. Los módulos se importan con rutas `./nombre.js`. El origen de las librerías se llama `libs-fuente.js` para que no colisione con el compilado `libs.js`.
- No hay inicio de sesión: la protección de acceso es la del perfil de usuario del equipo.

## Cambios

- 2026-11-09 (68): 7y-0.1.0, decisiones de percentiles confirmadas por el usuario. (a) Con dos lados, referencia única (ambas piernas juntas) y un solo P50 de La Liga; el percentil de cada pierna se calcula por separado comparándola con ese total de piernas (perfil, tabla de todos los jugadores y radar). (b) El resultado actual se compara con el Personal Average de los demás jugadores, igual que el Personal Average; el Personal Best, con sus Personal Best. (c) Direcciones: «más bajo es mejor» en ECC DECEL PHASE DURATION, CONCENTRIC DURATION, CONTRACTION TIME, DEPTH, ECC PEAK VELOCITY (valores negativos), y los tiempos de contacto; «más alto es mejor» en COM STIFFNESS, FORCE AT 0 VELOCITY y las rigideces activas del Hop Test y del Drop Jump. Migración de la semilla (v8) que las aplica a lo ya sembrado, con registro de auditoría. (d) Nueva línea de referencia «P75 Premier League» (corte P75 de la tabla, en el orden de rendimiento de la fuente) en el gráfico lineal, en morado.
- 2026-11-09 (67): 7x-0.1.0. Incoherencia de percentiles corregida: el perfil del jugador comparaba cada pierna con la referencia de ambas piernas juntas (decisión del 9/11 de un único P50 de La Liga) pero la tabla «todos los jugadores» comparaba la izquierda solo con izquierdas y la derecha con derechas (mismo valor, distinto percentil: 8/11 frente a 6/14 en un caso real). Ahora la tabla usa la misma referencia única con las dos piernas juntas (un valor por jugador y lado, sin el propio jugador, sin sintéticos) y añade Personal Best; comprobado que perfil y tabla dan los mismos percentiles en Personal Average, Personal Best y Última sesión. Pendiente de decisión del usuario: ver la lista de decisiones de percentiles propuesta en el chat (referencia por lado o conjunta, referencia de la misma base o única, direcciones «más alto/bajo es mejor» de las variables de duración/profundidad).
- 2026-11-09 (66): 7w-0.1.0. Error mío corregido (D50): la regla «tiempo de contacto: más bajo es mejor» se aplicaba por texto a cualquier variable con «contact time» en el nombre, y los RSI («FLIGHT TIME / CONTACT TIME») quedaron en «más bajo»; ahora solo CONTACT TIME y MEAN CONTACT TIME son «más bajo» y los RSI «más alto». Migración (semilla v7) que corrige los RSI ya sembrados (6 variables), con registro de auditoría. Aclaración sobre percentiles distintos para un mismo valor (resultado actual / Personal Best / Personal Average): cada fila se compara con la misma base de los demás jugadores (como pide la guía: dos percentiles, sobre el Personal Average y sobre la última sesión; el Personal Best se añadió igual); queda explicado en la nota de la tabla. Alternativa pendiente si el usuario la prefiere: una única referencia para las tres filas.
- 2026-11-09 (65): 7v-0.1.0, perímetros. El usuario da las 5 medidas (THIGHT PERIMETER (1 CM UNDER FOLD GLUTE), MIDDLE THIGHT PERIMETER, 10 CM ABOVE PATELLA PERIMETER, 5 CM ABOVE PATELLA PERIMETER, MAXIMUM CALF PERIMETER; nombres tal como los escribió, incluido «THIGHT») y confirma: por lado (izquierdo y derecho), en cm y una medición por sesión. Se crean como UN test «Perímetros» con 5 variables en el bloque Perímetros (semilla del catálogo v6; migración que no toca nada de lo ya editado), de modo que usan lo existente: importación por Excel, gráfico I/D, asimetría, percentiles La Liga y perfil. Sin dirección (no se ha dicho que más alto sea mejor): percentil estadístico sin color; la regla de «más alto es mejor por defecto» (D50) no se aplica a Perímetros. Sin referencia Premier. La importación desde imagen de perímetros queda a la espera de ver una imagen con esas columnas.
- 2026-11-09 (64): 7v-0.1.0, importación de imágenes de antropometría (tabla con nombre, dorsal, peso y altura), pedida por el usuario. Lectura (OCR) 100 % local con Tesseract.js 5.1.1 (Apache-2.0; ocr-tesseract.js, ocr-worker.js, ocr-core.js con SIMD, eng.traineddata.gz; ~7 MB) sin cambiar la política de seguridad (CSP intacta; probado en Chromium sin errores). Dos pasadas (imagen entera y tiras de peso/altura con lista de caracteres). En la imagen de ejemplo del usuario: 26/27 pesos y 26/27 alturas acertados tras fusionar; el resto se detecta por revisión. Es una PROPUESTA: revisión obligatoria con el recorte original de cada fila, valores fuera de rango (45–130 kg, 140–215 cm) se dejan vacíos y las alturas con cifra inicial perdida se proponen marcadas como «corregidas»; no se guarda sin confirmar que se ha comparado cada fila. Peso → peso de referencia del jugador; altura → medición fechada (fecha elegida en la importación). Jugadores que no existen (p. ej. no están en VALD) se crean con el nombre de la imagen como alias; nombres mal leídos se proponen por parecido. Percentil estadístico (sin color) de peso y altura frente a la base en la ficha del jugador. Pendiente: perímetros/pliegues (no se ha visto ninguna imagen con esas columnas).
- 2026-11-09 (63): 7u-0.1.0. Al ser la medida relativa la variable por defecto, el aviso «sesiones sin masa» salía siempre en amarillo y, si el jugador no tenía ninguna masa, la pantalla quedaba vacía. Ahora la variable por defecto es la primera que tenga algún valor calculado (si la relativa no tiene ninguno, se muestra la absoluta) y el aviso es una nota breve, sin color de alerta, con la ayuda de dónde añadir la masa.
- 2026-11-09 (62): 7t-0.1.0, el usuario pide que el color de la banda de percentil se vea como color, sin escribir su nombre: las etiquetas muestran solo el número del percentil sobre el color de su banda; el nombre de la banda (y su rango) queda en la ayuda al pasar el cursor.
- 2026-11-09 (61): 7s-0.1.0, código de color único a petición del usuario: valores del jugador SIEMPRE blancos (se distinguen con línea continua/discontinua/punteada o, en barras, con una escala de grises sin connotación: #FFFFFF, #B3B3B3, #7A7A7A), Premier League SIEMPRE morado (#B8A2C9, el lila del radar de los documentos), La Liga SIEMPRE amarillo (#FEC900). Se aplica a la escala de percentiles, barras, gráfico lineal, radar y perfil F-V (la referencia «Balanced» pasa a gris discontinuo para que el amarillo sea solo La Liga). Se mantienen el azul y el naranja de izquierda/derecha cuando un gráfico representa los dos lados a la vez (identidad del lado, no del origen del dato) y el verde del target; si el usuario quiere también esos en blanco, se diferenciarían por trazo y marcador.
- 2026-11-09 (60): 7r-0.1.0, a petición del usuario: todos los gráficos (Chart.js, SVG de escala, cuadrantes y radar) usan la tipografía Agency FB como los documentos. Es una fuente comercial (Office): no se incluye en la app (licencia); se usa la instalada en su equipo y, si falta, una condensada de respaldo (Arial Narrow). El texto de los gráficos de Chart.js sube de 12 a 14 px porque Agency FB es estrecha.
- 2026-11-09 (59): 7q-0.1.0. Confirmado por el usuario: el DSI se mantiene adimensional (D38) y hay 2 por jugador (izquierdo y derecho, con SL CMJ). Auditoría de la Premier: las 50 referencias se enlazan con el catálogo inicial y el Hop Test RSI muestra su marca y zona en un catálogo limpio. Como el usuario vio el Hop Test RSI sin marca de la Premier (catálogo propio con posibles nombres distintos), el enlace test/variable pasa a ser tolerante (mayúsculas, acentos, espacios, signos y prefijo «Double-Leg»/«DL»).
- 2026-11-09 (58): 7p-0.1.0, el usuario aporta la masa corporal de la Premier (kg: P5 72,0 · P25 76,6 · P50 81,8 · P75 88,2 · P95 97,1; edad 19/20/22/27/35). Con ella se ESTIMAN los cortes relativos (BW/SW) de la Premier: la Premier no publica la relación fuerza–masa, así que se calculan dos límites (cada corte de fuerza ÷ masa del mismo percentil = dispersión mínima; ÷ masa mediana = dispersión máxima); la mediana coincide en ambos y el valor central es la media. Sustituye a la comparación con el valor absoluto equivalente de (57). Se etiqueta como estimada y se muestra el rango. Pendiente de validar si el usuario conoce la correlación real.
- 2026-11-09 (57): 7o-0.1.0, a petición del usuario: en los tests isométricos (los que tienen variable relativa BW/SW) la medida relativa es la variable por defecto en «Resultados por bloque» y en la vista de todos los jugadores, y va antes que el valor absoluto en el desplegable; gráficos, percentiles de La Liga y referencias se calculan sobre ella (la referencia usa la medida relativa de cada jugador con su masa más cercana, regla del 8/11). El valor absoluto sigue disponible en el desplegable. La Premier League solo publica valores absolutos (N): su zona se calcula con el valor absoluto equivalente del jugador y el P50 de la Premier no se dibuja sobre ejes relativos (no se convierte con masas inventadas). Ejemplo del usuario verificado: 77 kg y 2762 N = 3,66 BW.
- 2026-11-09 (56): 7n-0.1.0, a petición del usuario. (a) Gráfico lineal: casillas «Líneas de referencia» (P50 La Liga, P50 La Liga por posición, P75 La Liga, P75 La Liga por posición y P50 Premier League); la referencia usa el Personal Average de cada jugador, sin el propio jugador, ambos lados juntos y con el mínimo de N configurado; «por posición» usa la posición principal del jugador. El P75 es de RENDIMIENTO: con «más bajo es mejor» es el cuantil estadístico P25 (elección mía, coherente con el percentil de rendimiento). Interpolación lineal. (b) Al pasar el cursor por un punto de sesión, por una barra del gráfico de barras o por un marcador de la escala aparecen el percentil de La Liga (contra el Average de la última sesión de cada jugador) y la zona de la Premier League. No se aplica a asimetría, radar, carga-velocidad ni cuadrantes (no tienen esa referencia). (c) Se quita el P95 de la Premier de los cuadros. (d) «Convertir la segunda imagen en el gráfico lineal habitual» se ha interpretado como llevar las referencias del cuadro (P50 La Liga y P50 Premier) al gráfico lineal como líneas opcionales.
- 2026-11-09 (55): 7m-0.1.0, a petición del usuario. (a) Modo oscuro: mi regla `.chip` de la leyenda de asimetría pisó los botones de test (texto oscuro sobre fondo oscuro); la leyenda usa ahora clases propias. (b) Vista del jugador por test: un único gráfico con ambos lados (azul/naranja; Personal Average discontinua y Personal Best punteada por lado) y un único cuadro con tres filas (Resultado actual, Personal Best, Personal Average) y, por lado, valor + percentil de La Liga + zona de la Premier League. Aplica a todos los tests (es el mismo componente). El percentil del Personal Best es nuevo: la referencia usa el Personal Best de cada jugador (solo con dirección más alto/más bajo); la guía solo definía percentil para Personal Average y última sesión, esto es una ampliación pedida por el usuario. (c) La Premier no publica percentiles sino cinco cortes: se muestra la zona entre cortes, sin interpolar. (d) Un único P50 de La Liga para ambas piernas: con dos lados la referencia junta los valores izquierdo y derecho de todos los jugadores (un jugador aporta dos valores) y se evalúa cada lado contra ella. Consecuencia: los percentiles por lado de esta vista ya no coinciden con los de la vista «todos los jugadores» (que sigue por lado) ni con el radar.
- 2026-11-09 (54): 7l-0.1.0, a petición del usuario: (a) el perfil radial solo aparece al abrir su test dentro de «Resultados por bloque» (CMJ por defecto; si eliges otro test en el radar, aparece en ese); ya no cuelga del final del perfil. (b) En Resultado actual, Personal Best y Personal Average (y en las columnas homónimas de la tabla de Target y de la vista de test) se ve solo valor y unidad; fecha, periodo, sesiones, repeticiones, empates y la distancia al target van al pasar el cursor (atributo title; en pantalla táctil no hay cursor). Consecuencia: «alcanzado / no alcanzado» del Target ya no se ve a simple vista.
- 2026-11-09 (53): perfil del jugador y gráficos (7k-0.1.0), a petición del usuario. (a) «Resultados por bloque» pasa arriba del perfil. (b) Percentiles: una sola tabla con «La Liga» (percentil de rendimiento, N, P50; sin percentil estadístico ni periodo del valor) y «Premier League» (P50, P95 y ubicación; sin P5, P25 y P75; el usuario citó también P90, que no existe en las tablas de la Premier: se interpreta que se conserva el P50 y el P95 publicados). La ubicación sigue calculándose con los cinco cortes. (c) Asimetría horizontal como en VALD: eje central en 0, azul (izquierda) hacia la izquierda y naranja (derecha) hacia la derecha, con leyenda LEFT/RIGHT. (d) Clic en cualquier gráfico → «Copiar imagen» (portapapeles; exige HTTPS o localhost; si el navegador no lo permite se descarga el PNG) o «Descargar PNG». (e) Escala de percentiles con el logo de La Liga + «P50» y el de la Premier + «P50» (iconos aportados por el usuario, incrustados como data:), y bandera de Target (icono aportado) en la escala y en la línea de target de la evolución. (f) Alta rápida de target individual junto a los gráficos (un valor, igual en ambos lados si la variable es por lado). (g) Colores: medidos sobre las páginas de los PDF del usuario (modo de píxeles planos; el PDF está en JPEG, ±1–2 por canal): fondo #040612, izquierda #31B3FE, derecha #FC912F, La Liga #FEC900, target #B2D581; coral #ED6265 para el jugador sin lado, lila #B8A2C9 (radar) para Personal Best, Premier en blanco (como en sus radares). Los gráficos de Chart.js y la escala adoptan el fondo oscuro de los informes. No se han tocado el radar ni el gráfico carga-velocidad (ya seguían sus documentos), ni los cuadrantes ni la dispersión (solo ganan «copiar imagen»). Elecciones mías: asignación de coral/lila/blanco a series sin color definido en los PDF.
- 2026-11-09 (52): confirmado por el usuario: (a) varias mediciones del mismo jugador, test y día se fusionan siempre en una sola sesión (no se separan por horas); (b) el informe de importación de VALD indica en el Resumen cuántas filas del fichero no se importaron por pertenecer a un test sin perfil de importación.
- 2026-11-09 (51): nombre completo + alias y sugerencia de vínculo por parecido (7j-0.1.0), a petición del usuario. Los jugadores muestran «nombre completo (alias)»: el completo es el de VALD (`fullName`), el alias es el nombre en camiseta de sus Excel (`jerseyName`). Sin cambio de esquema. Búsqueda de candidatos reescrita: sin acentos ni signos, por palabras (nombre y apellido, en cualquier orden), ignorando partículas (de, del, van…), con tolerancia a erratas leves, y comparando contra alias, nombre completo y alias de VALD. Niveles: alta (mismo nombre, o todas las palabras del nombre más corto aparecen en el otro), media (una sola palabra, o con inicial «A. Fati») y baja (solo una de varias palabras; se oculta si hay alguna alta). Solo se preselecciona un único parecido alto, y siempre hay que confirmarlo. Al confirmar un nombre de Excel sobre un jugador que aún no tiene alias distinto, ese texto pasa a ser su alias (queda en el informe); un jugador nuevo creado desde VALD guarda el nombre completo. Cambio de comportamiento: los alias de VALD ya se proponen también al importar un Excel. Los umbrales de parecido son heurísticos míos (sin referencia publicada): por eso solo sugieren.
- 2026-11-07 (37): D14b cerrada con la opción A: seis zonas de la Premier (P5/P25/P50/P75/P95) con las seis bandas en orden; asimetrías con signo sin color (D25 abierta, prudente por defecto al no haber indicación); Nordic en valor absoluto sí se colorea. Referencias de Iso-Push y SL CMJ confirmadas por lado. Criterio estadístico de la vista de relaciones confirmado (Spearman principal, Pearson, N mínimo 10, pares del mismo jugador y día). «Por debajo de Normal» de Natera en rojo.
- 2026-11-08 (50): prueba real del Excel de Hip Iso-Hold del usuario (sin fila de encabezados: títulos en C1/C2 y datos desde la fila 3): el importador tomaba la primera fila de datos como encabezado y perdía esa fila. Corregido en 7i-0.1.0: casilla «Mi fichero no tiene fila de encabezados» con «Primera fila de datos» (columnas «Columna A, B, C…») y aviso cuando la fila elegida como encabezado contiene números. Además, el alta manual de carga admite 0 (= sin carga añadida, dato válido como en sus Excel).\n- 2026-11-08 (49): primera prueba en Chrome real (7g): único aviso de la consola = 404 de `favicon.ico`. Corregido en 7i-0.1.0 con un icono incrustado (data:) que respeta la CSP (`img-src 'self' data:`); sin peticiones nuevas.
- 2026-11-08 (48): confirmadas por el usuario tres elecciones mías: (a) corte DSI de los cuadrantes = una única mediana con los dos lados juntos; (b) umbrales de pendiente y línea Balanced del perfil carga-velocidad = los de su Excel (siguen sin fuente publicada y así se rotulan en pantalla); (c) empate de distancia en la masa más cercana → la medición anterior.
- 2026-11-08 (47): normalización del radar (valor ÷ P50 de La Liga, La Liga = 100 %) confirmada por el usuario; deja de ser elección pendiente.
- 2026-11-08 (46): G8 implementado (7i-0.1.0) según D18: cuadrantes DSI (vertical, un punto por lado) × EUR (horizontal) en la tarjeta «Relaciones», con los demás jugadores de La Liga en gris (sin sintéticos), cortes = mediana de La Liga (N ≥ mínimo de percentiles) o valores fijos del usuario (ajuste `quadrantCuts`), etiquetas descriptivas «por encima / por debajo», sin zona neutra (valor igual al corte = «por encima») y con aviso en pantalla. Elección mía a confirmar: el corte DSI es una única mediana con los dos lados juntos (un valor por jugador y lado).
- 2026-11-08 (45): carga-velocidad (7f-0.1.0): a petición del usuario, «Force profile» se muestra también como «déficit de fuerza con cargas ligeras» y «Velocity profile» como «déficit de fuerza con cargas elevadas» (BALANCED sin alias); Vo = intercepto (decisión metodológica delegada en mí); nueva tabla «Frente a La Liga» con Vo, Fo ÷ masa y potencia óptima (percentil con color, «más alto es mejor») y pendiente (solo percentil estadístico): un valor por jugador = su perfil válido más reciente del mismo ejercicio, sin sintéticos ni el propio jugador, mínimo de muestra de los ajustes de percentiles. La clasificación por umbrales de pendiente queda rotulada «de tu Excel, no validada» (la pendiente = V0 ÷ L0 depende del nivel de fuerza) y se muestra cuánto se extrapola Fo sobre la mayor carga probada. G7 (curvas fuerza-tiempo) aplazado por decisión del usuario: no se trabaja en este informe.
- 2026-11-08 (44): G6 implementado (7f-0.1.0, esquema 6, tabla `fvProfiles`) a partir del Excel «PERFIL F V DS» aportado por el usuario: tarjeta «Perfil carga-velocidad (VBT)» con el gráfico de su ejemplo (fondo negro, jugador en verde con recta y ecuación, «Balanced» en amarillo), entrada manual o desde su Excel (filas CARGA y VMP), corrección y baja. Cálculos comprobados contra su hoja con los datos de Ansu Fati (pendiente, Fo, FDM, R²). Dos puntos a confirmar: (1) su «Vo» es a + b y D17 fija el intercepto: se usa el intercepto (0,7 % de diferencia con Ansu); (2) los umbrales de pendiente y la línea Balanced son los de su Excel, sin fuente publicada; la línea es fija (no depende de la masa) y editable. La fuerza relativa usa la regla de masa (medida más cercana o peso de referencia) en lugar del BW tecleado.
- 2026-11-08 (43): mejoras pedidas por el usuario (7d-0.1.0): (a) **Corregir… una sesión guardada** (fecha, hora, valores de la variable que se ve y repeticiones; sustituye en la misma fila, rechaza colisiones y valores no numéricos; auditoría con los campos cambiados, sin valores); (b) **elegir las variables del radar** desde la aplicación (test y de 3 a 8 variables de un solo valor con «más alto es mejor», orden de marcado; ajuste `radarConfig` en este navegador, botón para volver al perfil por defecto); (c) **alta manual de la carga** de Iso-Hold y RM (opción A de D5: crea una sesión con «Carga externa (kg)» o «Carga máxima (kg)», origen «manual», sin repeticiones). G6 (fuerza-velocidad) y G7 (señales) siguen a la espera del ejemplo del usuario; D51/D50 y D24 confirmadas.
- 2026-11-08 (42): D16 decidida e implementada (7c-0.1.0): tarjeta «Perfil radial» en la ficha del jugador con el aspecto de la imagen aportada y descarga en PNG. Elecciones mías a confirmar: normalización por cociente con la P50 de La Liga, el conjunto de variables fijo en el código (el que indicaste), un nombre y la base de valor en el lugar de la foto del jugador y una línea de leyenda lila para el jugador.
- 2026-11-08 (41): corregido un defecto de la versión 7a: la tarjeta «Relaciones: DSI, EUR y ORZ» de la ficha del jugador no se mostraba por un `import` que faltaba (`withReferenceWeights`); lo detectó el ensayo en navegador, no las pruebas automáticas; nueva prueba `prueba-importaciones` que busca este tipo de error. **D25 sustituida:** todas las asimetrías funcionan como en VALD (decisión del usuario, que anula instrucciones previas y el Excel): magnitud |D − I| ÷ máx × 100 y letra del lado con el valor más alto, sin signo en pantalla ni CSV (dos columnas). Fórmula comprobada con 135 filas de SL CMJ de VALD. Alcance: tablas, evolución, escala G4, percentiles, Premier y exportación; internamente se conserva el signo (R +, L −). Las asimetrías con signo de la tabla Premier siguen sin ubicar al jugador (no se conoce la convención de signo de esa tabla) y la del Nordic, en valor absoluto.
- 2026-11-08 (40): D5 cerrada: sin Personal Average en RM e Iso-Hold; 1RM estimado solo en 12RM con factor 1,4 parametrizado (coincide con Epley a 12 repeticiones, inferencia no verificada); regla de masa común a todos los cálculos = masa corporal medida más cercana a la fecha (antes o después, empate → la anterior, elección mía) y, sin mediciones, peso de referencia del jugador (campo nuevo en antropometría); ventana antropométrica cerrada (ya no existe). Variables de Nordic, RM, Iso-Hold y calculadas precargadas (semilla 5); pareja «Single-Leg Seated Calf Raise Iso-Hold 20 s» ↔ «Single-Leg Seated Calf Raise»; todas las asimetrías con signo (Nordic incluida; Premier en valor absoluto).
- 2026-11-07 (39): fase 7 (7-0.1.0): revisión de seguridad, acceso y copias con ciclo copia → borrar → restaurar en navegador (plana y cifrada), sin conexiones externas, exclusión/eliminación verificadas. Corregido el informe CSV de importación (inyección de fórmulas). Target: el individual manda sobre el de la posición y es un único valor para ambos lados (confirmado por el usuario).
- 2026-11-07 (38): D15 cerrada («A + posición») e implementada en 6g-0.1.0 (esquema 5, tabla targets); D17 (OLS, mínimo 3 cargas) y D18 (mediana de La Liga, editable) decididas para la fase 8. Confirmado por el usuario: el individual manda sobre el de la posición y es un único valor para ambos lados.
- 2026-11-07 (36): confirmadas tus equivalencias (CON PEAK POWER/BM, ECC DECEL PHASE DURATION, asimetrías de aterrizaje del DJ; 55 enlaces) y añadida la clasificación de Natera del Iso-Push relativo (6e-0.1.0). Confirmado por ti (7/11, con «Por debajo de Normal» en rojo): uso los colores de la fuente (amarillo, verde claro, verde) con las bandas existentes, lo que matiza D14b solo para Natera; intervalos continuos; umbrales aplicados por lado. Nordic: cortes cargados, pendiente de crear variables en el catálogo.
- 2026-11-07 (35): Premier League incorporada (6d-0.1.0) con las 6 imágenes del usuario, solo la columna In Season; regla del usuario: lo que no aparece no tiene percentil Premier League. Solo coincidencia exacta de nombre de métrica; zona entre cortes sin colorear ni interpolar (D14b abierta); asimetrías con signo sin ubicar (convención de signo sin verificar). Equivalencias que NO he supuesto y que puedes confirmar: «Peak Power / BM» de la tabla con «CON PEAK POWER/BM» del catálogo; «Landing RFD Asymmetry» y «Peak Landing Force Asymmetry» del Drop Jump con «DROP LANDING RFD ASYMMETRY» y «PEAK DROP LANDING FORCE ASYMMETRY»; «Eccentric Duration» con «ECC DECEL PHASE DURATION».
- 2026-11-07 (34): implementadas las fases 6b y 6c (6b-0.1.0). Valores relativos al vuelo con la última masa en o antes de la sesión (sin ventana). Vista de relaciones con criterio **provisional** (pendiente de confirmar): transversal con una observación por jugador (Personal Average), Spearman principal + Pearson, IC de Fisher (Bonett y Wright para Spearman); intra-jugador con correlación de medidas repetidas (Bakdash y Marusich; IC de Fisher con n = gl + 2); sin valores p; muestra mínima = la de percentiles; pares intra-jugador = mismo jugador y mismo día.
- 2026-11-07 (33): implementada la fase 6a (6a-0.1.0): DSI por lado, EUR, ORZ y exportación CSV. D38, D39 y D47 aplicadas tal como están cerradas. Elecciones mías a confirmar: (a) peso del Knee para el DSI = última masa medida en o antes de la sesión, sin ventana antropométrica (la ventana sigue abierta); (b) empate exacto en la ORZ → sin ORZ; (c) percentil del DSI/EUR sin color (sin dirección).
- 2026-11-07 (32): decisión del usuario: la posición no lleva fechas (D11 revisada; D33a y D28b dejan de aplicar: un jugador, una posición). Cambio de posición = cambio en todo el histórico. Implementado: migración idempotente `collapsePositions` (conserva la principal vigente, una secundaria por posición, quita fechas; audita solo recuentos; se aplica al abrir y al restaurar copias), formulario de jugador y importador de atletas sin fecha. D24, D50 y D33c confirmadas.
- 2026-11-07 (31): implementada la fase 5c (percentiles, bandas, G2, G4 completa, ajuste `percentileMinN`). Elecciones provisionales a confirmar: D24 (la escala se amplía si el valor queda fuera del rango), D28b (el filtro de posición usa la posición en la fecha de cada sesión), asimetrías sin dirección (D50) y D33c (periodo = toda la historia). Radar G3 no construido (D16).
- 2026-11-07 (30): decisiones cerradas para la 5c: D14 (seis bandas), D21 (mediana, rango medio), D28a (se excluye al evaluado), D33a/b, D35 (dentro de la 5c), D52 (N ≥ 10). Siguen abiertas: D14b, D15, D16, D17, D18, D24 (extremos), D28b, D33c y la ventana antropométrica.
- 2026-11-07 (29): fase 5b construida (5b-0.1.0): `comparativa.js`, `pages-test.js`, `rutas.js`; D51 con las elecciones provisionales; contact time «más bajo es mejor» (D50).
- 2026-11-07 (28): D50 (dirección por defecto «más alto» y asimetría en todos los tests por lado); semilla del catálogo v4.
- 2026-11-07 (27): fase 5a construida (5a-0.1.0): `evolucion.js`, `pages-evolucion.js`, Chart.js 4.6.1 en `libs.js`; D20 verificada en Chromium (tema claro/oscuro, política de seguridad); el «Cargando…» inicial ya no queda debajo de la página.
- 2026-11-07 (26): D47 cerrada (ORZ por RSI Personal Average; una sola altura = nada); DSI y EUR sin unidad, peso como SW; DSI (peso: N/kg de VALD para SL CMJ, peso propio para Knee) y ventana «toda la historia» cerrados.
- 2026-11-07 (25): asimetrías de Hop y Drop Jump importadas con signo (D43 cerrada).
- 2026-11-07 (24): importador de la lista de atletas de VALD (D48, `atletas.js`); 27 archivos de aplicación.
- 2026-11-07 (23): importador de VALD ampliado a todos los tests de los CSV reales (D41 a D46); versión 4-0.1.0 (la semilla del catálogo pasa a v3). Resueltas D42 y D46; D43 confirmada: la letra indica el lado con valor mayor (como D25), falta aplicarlo; D47 nueva.
- 2026-11-07 (22): registrados D37 a D40 (equivalencia «Single Leg Jump» de VALD = SL CMJ; ratios DSI y EUR con Personal Average / Personal Best y percentil, uso orientativo; pestaña de conclusiones del jugador, sin definir). D18 con las siglas expandidas. Sin cambios de código.
- 2026-11-07 (21): fase 4 construida (versión 4-0.1.0, esquema 4 sin cambios, solo en copia de trabajo): importador de VALD (CSV de ForceDecks) dentro del asistente «Importar» con el origen «VALD». D29 a D32 cerradas (ver la tabla). Reutiliza el plan, los duplicados, los conflictos, el informe y la confirmación de jugadores del importador de Excel, con alias de la fuente VALD. Las sesiones fusionadas guardan `mergedRows`. Comprobado con tus 4 ficheros (Hip 87, Knee 178, Ankle 128 → 126 sesiones y Hamstring 1; 0 errores) sin copiar sus datos a la documentación. Aplazado: perfil de CMJ y otros tests de VALD (no hay fichero de ejemplo; el perfil actual solo admite los cuatro códigos listados).
- 2026-11-07 (20): fase 3 construida (versión 3-0.1.0, esquema 4, solo en copia de trabajo hasta el punto de control): importador de Excel propio. Decisiones de modelado: (1) formato **una fila por jugador y una columna por variable** (elegido por el usuario); (2) cada fila es una sesión con la media por lado y sus repeticiones (D8), 1 repetición supuesta si no hay columna; (3) nada se vincula en silencio: cada nombre distinto se confirma en cada lote, el alias se guarda solo si se marca; (4) una sesión idéntica se omite; con mismos jugador, test, fecha y hora y valores distintos hay que elegir entre omitir y guardar como nueva, y nunca se sobrescribe (**«corregir/reemplazar» queda aplazado**); (5) filas contradictorias dentro del fichero no se importan; (6) celdas vacías = sin dato; solo variables de origen; (7) lectura de `.xlsx` con read-excel-file 9.3.12 (MIT, dentro de `libs.js`) y `.csv`; `.xls` no se admite; (8) cada lote guarda huella SHA-256 del fichero y se avisa si se repite el mismo fichero; (9) informe CSV sin valores de datos; (10) D35 propuesta de mover a la fase 5a. Un fallo real hallado por las pruebas (el selector de fichero no recibía el evento) quedó corregido antes de este punto.
- 2026-11-07 (19): añadida D36: variables y unidades definitivas de CMJ, SL CMJ, Squat Jump, Hop Test, Drop Jump e Iso-Push según los PDF de VALD (catálogo inicial: 100 variables, incluyendo las del Iso-Push en el Leg Curl 90/90 y el calf raise sentado; semilla versión 2 con migración para bases ya cargadas). Solo en copia de trabajo.
- 2026-11-07 (18): catálogo inicial corregido por indicación del usuario (34 tests: Iso-Hold en Max Isometric Strength; un solo Ankle Iso-Hold). Corrección: la unidad de una variable calculada con operación la fija la operación (BW, SW o %) y el campo se bloquea; antes se podía cambiar solo la unidad y quedaban etiqueta, fórmula y unidad incoherentes. Solo en copia de trabajo.
- 2026-11-07 (17): fase 2 construida (versión 2-0.1.0, esquema 3, solo en copia de trabajo hasta el punto de control). Decisiones de modelado a confirmar: (1) Run-Specific Iso-Push es **un** test con Peak Force y RFD at 100 ms en manifestaciones distintas, siguiendo la regla de la guía de no duplicar tests; (2) el test conserva además la manifestación de su listado para clasificar los tests sin variables; (3) el catálogo inicial se carga una sola vez, al abrir la nueva versión o al restaurar una copia antigua; (4) la variable indica si sus valores son por lado o únicos, y el lado concreto es atributo del valor (D6); (5) no se precargan las variables de Iso-Hold, Nordic, RM ni 1RM (D34); (6) plantilla de Excel provisional y generador sintético movido a la fase 3 (D35). Correcciones menores: la tabla con muchas columnas ya no desborda la página en el móvil (el texto oculto para lectores de pantalla se posicionaba fuera del contenedor) y los enlaces usan el color de acento.
- 2026-11-07 (16): D33 precisada: Personal Average por defecto en las tablas de test y de jugador, filtro superior para pasar a Personal Best, y clic en el dato o el jugador abre el longitudinal. Sin preferencia del usuario sobre la posición de agrupación (queda pendiente, con recomendación provisional). Solo documentación.
- 2026-11-07 (15): cerradas D4 (atributo de cada variable), D6 (lado como atributo del valor) y D8 (una fila por sesión). 1RM estimado como en el Excel. SW de Hip = 29 % del último peso corporal medido anterior a la sesión. Nueva D33: el Personal Average pasa a ser el valor inicial de la vista de un test, pulsable para abrir el gráfico longitudinal del jugador. Solo documentación.
- 2026-11-07 (14): visto el CSV de Hip, el SW de Hip se mantiene en el 29 % del peso corporal; la columna BW [KG] de Hip no se usa. Solo documentación.
- 2026-11-06 (13): confirmado que «average de Iso-Push» es el Personal Average; regla de peso corporal aceptada (MVIC: peso de cada sesión de Iso-Push; %BW/%SW: medición más reciente en la ventana hasta hoy, si no, no disponible); el tobillo sentado funciona igual que los demás Iso-Push/Iso-Hold. Sigue abierto solo el 1RM estimado. Solo documentación.
- 2026-11-06 (12): el usuario introduce la carga externa del Iso-Hold y la aplicación calcula las variables frente al average de Iso-Push, sin depender de la fecha del Iso-Hold. Anotada una interpretación y una duda sobre el peso corporal. Solo documentación.
- 2026-11-06 (11): gravedad siempre 9,80665; el resultado de Iso-Hold es la carga máxima, solo como referencia de monitorización. Sigue sin responderse qué sesión de Iso-Push se usa en las relaciones. Solo documentación.
- 2026-11-06 (10): confirmado: SW solo en Hip (D27 cerrada); Iso-Push con el average de todas las repeticiones; RSAIP = Single Leg Ankle Iso-Push. Solo documentación.
- 2026-11-06 (9): leído el Excel del usuario (hojas de Hip, Ankle y Knee Iso-Hold): fórmulas de MVIC iso-push (kg), %PIMA y %BW/%SW registradas en la guía; D5 actualizada (se sustituye la propuesta de convertir la carga a newtons: el Excel trabaja en kg y resta el peso corporal). Solo documentación.
- 2026-11-06 (8): D5 decidida con puntos por confirmar (Nordic: media de sesión con total, derecha e izquierda; RM e Iso-Hold: carga máxima; relaciones del Iso-Hold). Analizado el ejemplo de exportación de VALD para Run-Specific Ankle Iso-Push (`DICCIONARIO_DE_DATOS.md`); nuevas decisiones D29 a D32. Solo documentación.
- 2026-11-06 (7): corregida una incoherencia de la guía: la sección «Relativización» (fórmula, ejemplo de Excel y signos de la tabla de ejemplos) seguía con la fórmula de asimetría antigua; ahora coincide con D25. D27 pasa a «con un punto por confirmar»: ámbito de SW (Hip solo, o más zonas e Iso-Hold). Solo documentación.
- 2026-11-06 (6): D23 cerrada con la opción 1 (Personal Best no definido con rango objetivo). No queda ninguna decisión pendiente antes de la fase 5a. Solo documentación.
- 2026-11-06 (5): D26 eliminada por el usuario (su función la cubre el Personal Average sin sesiones excluidas). D23 sigue pendiente a la espera de explicación. Solo documentación.
- 2026-11-06 (4): decisiones del usuario: D27 cerrada (SW = 29 % del peso; mediciones fechadas confirmadas); D28: dos referencias en tests unilaterales y un jugador con una sola sesión ya cuenta. Solo documentación.
- 2026-11-06 (3): decisiones del usuario: «dominante» = lado con valores más altos, lo que cierra D25 con la fórmula (derecha − izquierda) / máx × 100 (guía actualizada); D28 decidida (un valor por jugador); D27 ampliada (altura, peso y longitud de extremidad inferior; SW = 29 % del peso). Solo documentación.
- 2026-11-06 (2): decisiones del usuario: D22 y D19 cerradas; D14, D21, D24, D25, D26 y D27 decididas con puntos por confirmar; D15 aplazada; D16 y D23 sin criterio; nueva D28 (unidad estadística de «La Liga»). La fórmula de asimetría de la guía **no** se ha modificado hasta confirmar D25. Solo documentación.
- 2026-11-06: revisados los dos informes de ejemplo. D20 cerrada (Chart.js 4.6.1 más SVG propio) y estilo de gráficos cerrado en la guía; nuevas decisiones pendientes D24 a D27; D22 y D23 siguen pendientes. Solo documentación: el código no cambia (1c-0.1.0).
- 2026-11-05: D12 cerrada con las definiciones de Average de sesión, Personal Average, Personal Best y Máxima repetición (sin selector longitudinal: un punto por sesión); D10 actualizada (opciones Personal Best e histórico completo); reconfirmado el orden de fases 5a, 5b y 5c; D22 reducida a empates en el Personal Best. Guía, requisitos, criterios de aceptación y plan sincronizados. Solo documentación: la fase 1c no cambia.
- 2026-11-04: decisiones del usuario: D12 resuelta (variante de la opción C); D10 aprobada; orden de fases 5a, 5b y 5c aprobado; nuevas decisiones pendientes D22 y D23. Guía, `REQUISITOS.md`, criterios de aceptación y `PLAN_DE_FASES.md` actualizados. Solo documentación: la fase 1c no cambia.
- 2026-11-02 (3): fase 1c entregada para revisión (versión 1c-0.1.0, esquema 2): jugadores, alias por fuente, posiciones con orden configurable (D9) y historial con fechas de vigencia, regla D11 de posición principal por fecha, antropometría fechada con ventana configurable sin valor por defecto, datos sintéticos marcados y eliminables. No usa D12b (no hay sesiones en esta fase). Ninguna decisión de significado de datos se resolvió por cuenta propia.
- 2026-11-02 (2): guía actualizada con los requisitos de gráficos (`guia_dashboard_performance_claude.md`); decisiones D9, D11, D12a y D13 aceptadas y D10 como propuesta; D12b registrada como pendiente (resuelta el 2026-11-04); nuevas decisiones pendientes D14 a D21. Solo documentación en esta parte.
- 2026-11-02: solo documentación (sin cambios de código; la versión de la aplicación sigue en 1b-0.1.1): requisitos funcionales RF-01 a RF-03 y criterios de aceptación (`REQUISITOS.md`), plan de fases actualizado (`PLAN_DE_FASES.md`), decisiones pendientes D9 a D13 y nota de datos previstos en el diccionario.
- 2026-11-02: estructura plana para publicar con la subida web de GitHub. Versión de aplicación 1b-0.1.1 (solo cambian las rutas de importación, el punto de entrada y el número de versión; lógica, esquema 1, política de seguridad y copias, sin cambios).
- 2026-11-01: fase 1b (esqueleto, navegación, copias de seguridad). Versión de aplicación 1b-0.1.0, esquema 1.

## (69) Importador de Excel: segunda fila de encabezado, lado visible, peso y altura (9/11/2026)
- Si la fila siguiente al encabezado contiene casi solo palabras de lado/asimetría (LEFT, RIGHT, ASYMMETRY, izq, der…), se propone usarla como segundo encabezado (casilla editable): el nombre se repite hacia la derecha y se compone «nombre + lado». Las columnas de asimetría se ignoran (se calculan).
- Variable y lado van apilados en la misma celda de la tabla de mapeo, para que el lado no quede fuera de pantalla.
- Nuevos roles de columna: «Peso de referencia del jugador (kg)» y «Altura del jugador (cm)». Peso → peso de referencia del jugador (sustituye al anterior; el resumen cuenta nuevos / sustituidos / iguales y el informe anota cada cambio). Altura → medición antropométrica fechada con la fecha de la fila (si ya existe igual, se omite). Rangos admitidos 45–130 kg y 140–215 cm: fuera de ellos la fila no se importa (suele ser otra unidad).
- Una fila con solo peso/altura no crea sesión. Un fichero puede traer solo peso y altura.
- Versión 7z.

## (70) DSI/EUR por pantalla de test, orientación de fuerza, textos desplegables, test siempre visible (9/11/2026)
- Línea de Personal Best eliminada del gráfico de evolución (el punto más alto ya lo muestra).
- Textos largos de método y notas (percentiles, variable relativa/calculada, asimetría, datos del gráfico): desplegables y cerrados por defecto.
- DSI solo en las pantallas de Knee Iso-Push y SL CMJ; EUR solo en CMJ y Squat Jump. La tarjeta «Relaciones» conserva ORZ y los cuadrantes DSI × EUR. Tabla: Lado · valor · percentil (mismas bandas de color y número que en el resto) · orientación. El detalle y la comparación con La Liga solo aparecen con el cursor.
- Percentil de DSI y EUR: un único conjunto con las dos piernas (un P50); cada pierna se compara con el total. El color indica la POSICIÓN en La Liga (no «mejor/peor»: DSI y EUR no tienen dirección de rendimiento).
- Orientación de fuerza (cortes del usuario 0–40 / 40–60 / 60–100; <40, 40–60 inclusive, >60): DSI → Ballistic / Concurrent / Maximal; EUR → Plyometric / Concurrent / Maximal. Aviso si el percentil de Knee Iso-Push Peak Force (BW, Personal Average, mismo conjunto de dos piernas) es < 40: en DSI bajo (misma pierna) y EUR alto (cualquier pierna). Si no se puede comprobar, se dice. No se decide cuál sería la orientación alternativa.
- Barra fija con jugador y test al bajar por la pantalla (ficha del jugador y «todos los jugadores»).
- Versión 8a.

## (71) Todo percentil lleva color; ORZ solo en Drop Jump; fuera el cuadrante DSI × EUR (9/11/2026)
- Todo percentil calculado en el dashboard lleva color. Con dirección «más alto/más bajo es mejor» el color es de rendimiento. Sin dirección (perímetros, % variables, pendiente F–V, peso y altura, rango objetivo) el color indica la POSICIÓN en La Liga (percentil bajo = banda roja, alto = verde) y el tooltip lo dice (`positional`). Los perímetros siguen sin dirección (no se asume que un perímetro mayor sea «mejor»).
- ORZ solo en las pantallas de DL Drop Jump 30 cm y 45 cm. La tarjeta «Relaciones» de la ficha del jugador desaparece.
- Eliminado el cuadrante DSI × EUR (las funciones de cálculo se conservan para los cuadrantes nuevos, pendientes de definir ejes).
- Pendiente de datos del usuario: tests de tobillo (inversión/eversión) y cadera (aducción 45°, aducción 0°, abducción 0°): perfil de importación VALD, variable única Peak Force y relativa (BW; longitud de pierna y BW en cadera).
- Versión 8b.

## (72) Cuadrantes DSI y EUR por separado (9/11/2026)
- Cada uno va justo después de su tabla de resultados, en las pantallas de Knee Iso-Push y SL CMJ (DSI) y de CMJ y Squat Jump (EUR).
- DSI: x = Knee Iso-Push Peak Force (BW), y = SL CMJ Peak Force (BW), un punto por pierna. EUR: x = Squat Jump JH imp-mom (Personal Best, cm), y = CMJ JH imp-mom (Personal Average, cm).
- Cortes: mediana de La Liga de cada eje (sin sintéticos ni el propio jugador; DSI con las dos piernas juntas; mínimo N de Ajustes). Sin zona neutra; el texto solo dice «por encima / por debajo» de la mediana, sin etiquetas interpretativas.
- Se eliminan el cuadrante DSI × EUR, sus cortes fijos y su prueba.
- Versión 8c.

## (73) Radar: referencias seleccionables (9/11/2026)
- Diez referencias que se activan o desactivan (se recuerdan en este navegador): P50 y P75 de La Liga, P50 y P75 de La Liga por posición, P50 y P75 de la Premier League, primera medida, Personal Average, Personal Best y última medida del jugador. Por defecto: P50 La Liga, P50 Premier League y Personal Average.
- Todas se dibujan como valor ÷ P50 de La Liga (todas las posiciones; el P50 por posición ya no cambia el denominador). Una referencia solo se dibuja si la tienen todos los ejes dibujados; si no, aparece desactivada con el motivo (posición sin elegir o con menos jugadores que el mínimo, Premier sin dato, jugador sin dato).
- La Liga excluye al propio jugador y a los sintéticos; mínimo de jugadores el de Ajustes. P75 de la Premier = cuarto corte in-season.
- Colores: La Liga amarillo, Premier lila, jugador blanco (PA, PB), grises para primera y última medida; trazos distintos y leyenda en la imagen (también en el PNG). Los valores rotulados en los ejes son los de la primera medida del jugador activada (PA, última, PB, primera).
- Versión 8d.

## (74) Rediseño visual de la interfaz (9/11/2026)
- Solo apariencia (hoja de estilo `style.css`, bloque «Tema visual»): sin cambios de funciones, textos ni estructura, y sin tocar el diseño de ningún gráfico (lienzos Chart.js, SVG de gráficos, paletas y tipografías de los gráficos).
- Tema oscuro azul marino (coherente con el fondo de los gráficos) y tema claro refinado, según el sistema. Navegación lateral siempre oscura con iconos (máscaras SVG incrustadas, compatibles con la CSP), marca en la cabecera, tarjetas con relieve y título con marca de acento, botones, campos, tablas (cabecera en versalitas, filas resaltadas), pestañas tipo segmentado, chips, desplegables y barra fija del test con desenfoque.
- Los colores de las seis bandas de percentil no cambian.
- Versión 8e.

## (75) Sesiones ausentes del fichero al importar (9/11/2026)
- Al importar periódicamente todos los tests, las sesiones guardadas que ya no vienen en el fichero (p. ej. pruebas de readaptación borradas en VALD) se listan en el Resumen, **sin marcar**. Solo se eliminan las que el usuario marca; al guardar, el borrado es permanente.
- Alcance de lo que se ofrece: mismo origen (VALD o Excel; nunca sesiones manuales), mismo test y protocolo, y fechas dentro del rango del propio fichero (un fichero corto no ofrece borrar lo anterior). Se excluyen las que coinciden con el fichero (idénticas o en conflicto).
- Rastro: el lote guarda una copia de cada sesión eliminada (`deletedSessions`), el informe CSV lo anota y la auditoría guarda solo ids y fechas. No hay botón de restaurar: recomendar copia de seguridad antes.
- Aviso si el fichero tiene filas sin resolver o con error (la sesión podría estar en ellas).
- Versión 8f.

## (76) Natera en el mismo cuadro de percentiles (9/11/2026)
- La clasificación de Natera (Run-Specific Iso-Push, Peak Force relativo) deja de ser una tabla aparte: es una tercera columna por lado («Natera») en el cuadro junto al percentil de La Liga y la zona de la Premier, para las tres filas (Resultado actual, Personal Best, Personal Average). Umbrales y fuente pasan a las notas desplegables. Sin cambios en los cálculos.

## (77) Ajustes de lectura, radar, cuadrantes y fichas de jugador (9/11/2026)
- Premier League: zonas con texto corto (≤P5, P5-P25, P25-P50, P50-P75, P75-P95, ≥P95). Cabecera «La Liga» en lugar de «Percentil La Liga».
- Cuadro de percentiles: filas Personal Best, Personal Average y, abajo, el último resultado rotulado con su fecha.
- Radar: sin texto de jugador/medida arriba a la derecha; valores en letra más pequeña; rótulos separados de la línea más alejada de cada eje; leyenda centrada abajo; la posición para las referencias «por posición» se preselecciona con la posición principal actual del jugador (si no tiene, siguen deshabilitadas hasta elegir una).
- Cuadrantes DSI y EUR con el diseño de los demás gráficos (fondo negro, La Liga en amarillo, título dentro de la imagen).
- Textos largos de método/notas, desplegables y cerrados por defecto en todas las pantallas.
- Jugadores: «Unificar fichas» (todo pasa a la ficha que se conserva; nada se sobrescribe; los nombres de la eliminada quedan como alias; si hay sesiones repetidas se conservan y se avisa) y «Eliminar jugador» solo si no tiene sesiones, mediciones, perfiles ni targets. Auditoría con ids, sin valores.
- Versión 8g.

## (78) Cadera y tobillo: variables, fórmula relativa y longitud de pierna (9/11/2026)
- Excel aportado por el usuario (hojas GROIN y ANKLE). Fórmula de cadera del Excel: relativo = (Peak Force N × longitud de palanca m) ÷ masa corporal kg (unidad N·m/kg). Se comprobó con el primer jugador de la hoja (356 × 0,84 ÷ 78 = 3,8338, igual que en el Excel).
- Catálogo (versión de semilla 9): Hip Adduction 0° (Long Lever), Hip Abduction 0° (Long Lever) y Hip Adduction 45° (Short Lever) con «Peak Force» (N, valor único) y «Peak Force relativo (N·m/kg)» (nueva operación REL_LEVER); Supine Isometric Ankle Inversion y Eversion con «Peak Force» (N, por lado) y «Peak Force relativo (BW)» (N ÷ (masa × 9,80665); el Excel no trae fórmula relativa del tobillo: se aplica la misma que a los demás tests en BW). Dirección «más alto es mejor» (percentiles con color habitual).
- La longitud de pierna / palanca es la medida «Longitud de extremidad inferior» de la antropometría (más cercana a la fecha, como la masa). Sin ella no hay valor relativo (se cuenta y se explica). La importación de Excel tiene un rol nuevo «Longitud de pierna / palanca (m)» (rango 0,4–1,4 m, fuera de rango no se importa) y reconoce «BODYWEIGHT».
- Pendiente: perfil de importación VALD (necesita los CSV) y los ratios Add:Abd (cadera, palanca larga) e Inversión:Eversión (tobillo) del Excel: sin implementar hasta que el usuario indique en qué pantalla y con qué medida (el Excel usa el valor máximo).
- Radar: sin el título del perfil (cuadro y texto); layout ajustado. Versión 8h.

## (79) Importación VALD NordBord y ratios de cadera y tobillo (9/11/2026)
- NordBord (Nordic Hamstring): VALD no exporta tobillo ni cadera, que siguen entrando siempre desde el Excel propio. El CSV de NordBord (columnas «Test», «Date UTC», «Time UTC», «L/R Max Force (N)»…) se reconoce junto a ForceDecks (misma pantalla «fichero VALD»). Se importan Max Force y Torque por lado con sus repeticiones; fecha dd/mm/aaaa y hora AM/PM. Misma fusión por jugador y día que en ForceDecks (D29).
- «Max Force Asymmetry» se calcula (D25: (D − I) ÷ máx × 100, positivo si domina la derecha); coincide con «Max Imbalance (%)» de VALD en las 62 filas del fichero aportado, también tras fusionar sesiones. El resto de columnas (fuerza media, impulso, RFD, tiempo al pico, por kg) no se importan.
- Ratios del Excel (Personal Best ÷ Personal Best, el Excel usa el valor máximo): cadera aducción 0° ÷ abducción 0° (palanca larga, N, valor único; comprobado: 297 ÷ 244 = 1,21721 igual que el Excel); tobillo inversión ÷ eversión por lado, con asimetría entre ratios (D25). Se muestran en la pantalla del test (inversión, eversión, aducción 0°, abducción 0°) con percentil de La Liga y color de posición (sin dirección «mejor/peor»; tobillo con las dos piernas juntas). Interpretación mía de «tercera columna Left / Right / Asimetría»: bloque propio bajo los percentiles, con filas Izquierda, Derecha y Asimetría.
- Versión 8i.

## (80) Importador de Excel con libros grandes (9/11/2026)
- Fallo: al elegir el Excel de cadera el asistente no avanzaba. Causa: la lectura del .xlsx usaba una descompresión en Web Worker (blob:) cuando la hoja es grande, y la política de seguridad de la página la bloquea (sin mensaje de error visible).
- Solución sin relajar la política: `libs.js` recompilado con descompresión síncrona (`fflate-sync.js`, alias de fflate). Comprobado con el Excel de cadera y tobillo del usuario: se leen las dos hojas, se reconocen «Jugador», «Longitud de pierna / palanca» y «Peso». Prueba automática: el paquete no contiene workers desde blob.
- Versión 8j.

## (81) Ajustes de pantalla (10/11/2026)
- Jugadores: «Nuevo jugador» pasa debajo de la lista. El texto sobre targets queda plegado («Qué es un target»).
- Eliminar jugadores: en «Unificar o eliminar» del perfil se puede eliminar también un jugador con datos; borra sus sesiones, antropometría, perfiles carga-velocidad, targets, alias y posiciones (doble confirmación con recuentos; auditoría solo con ids y recuentos).
- Selector de tests: manifestaciones en 1–5 columnas y, debajo de cada una, los tests en filas ordenados Hip, (Groin), Knee, Ankle; los que no tienen zona, al final. (El orden de Groin entre Hip y Knee es decisión mía; no lo pediste expresamente.)
- Líneas de referencia: el Personal Average (I/D o único) deja de dibujarse siempre y pasa a ser una casilla más. Marcadas por defecto: P50 La Liga y P50 Premier League (si hay dato). Se guarda en la dirección de la página (rl=none = ninguna).
- Asimetría: se elimina el texto «Última: …» bajo el gráfico (los valores salen en el gráfico y el tooltip).
- Versión 8k.

## (82) Jurdan Test, primer sub-apartado de NME (10/11/2026)
- Catálogo (versión de semilla 10): sub-apartado «Jurdan Test» en el bloque NME con un test «Jurdan Test» y 5 variables, con los nombres de las cabeceras de tu Excel: TOE-TOUCH TEST (valor único, sin unidad: el Excel solo dice «fingers-floor distance»), JURDAN HAMS, JURDAN PSOAS, JURDAN RECTUS FEMORIS y JURDAN RESULTS (por lado, en °). Sin dirección «mejor/peor» (no la indicaste): los bloques Perímetros y NME quedan fuera de la asignación automática de «más alto es mejor».
- JURDAN RESULTS se importa tal como viene calculado en el Excel (izquierda = Hams izq − Psoas der; derecha = Hams der − Psoas izq). Las columnas ASYMMETRY del Excel (derecha − izquierda, en grados) no se importan; la aplicación calcula la suya.
- Importador: la segunda fila de cabecera con textos como «LEFT HAMS» / «RIGHT SHIN vs LEFT THIGH» / «ASYMMETRY» se reconoce y propone todas las columnas solas (solo hay que indicar la fecha única).
- Asimetría de variables en grados: derecha − izquierda en grados (como en tu Excel), también con ángulos negativos (en % no se puede con valores negativos). Positivo = mayor a la derecha (convención del dashboard); tu comentario de la celda dice «a favor de la IZQUIERDA será +», que contradice tu fórmula D−C; pendiente de confirmar.
- Nuevos tests de ángulos: se crean en el bloque NME desde el catálogo; importación y ficha del jugador ya los admiten. La conexión con la aplicación de medición de ángulos queda pendiente de recibir esa aplicación.
- Versión 8l.

## (83) Medir ángulos dentro del dashboard (10/11/2026)
- La aplicación de ángulos del usuario se incorpora tal cual (misma geometría; sus 55 pruebas pasan) como página aislada `angulos.html` dentro de un marco del mismo origen, en NME → «Medir ángulos» (`#nme-angulos`). Solo se añade `frame-src 'self'` a la política del dashboard; la página tiene su propia política (sin red).
- Se guarda una sesión del Jurdan Test por jugador, fecha y hora (origen «angulos»), con los ángulos a 1 decimal y JURDAN RESULTS calculado como en el Excel. Las fotos no se guardan. Sin sobrescribir.
- Se eligió el marco (y no reescribir la herramienta en el dashboard) para no tocar su geometría ni sus invariantes y poder seguir actualizándola con sus archivos.
- Detección automática (MediaPipe): el dashboard no permite internet, así que el detector busca sus archivos en la misma carpeta. Sin ellos, la foto pasa a MANUAL. No verificada (no se pudo descargar el modelo); documentado en ANGULOS.md.
- Nuevos tests de ángulos: archivo del test en la herramienta + test y variables en el catálogo NME + entrada en `angulos-mapa.js` (ANGULOS.md). AKET queda sin destino hasta que se cree en el catálogo.
- Versión 8m.

## (84) Toe-Touch como sub-apartado propio de NME y comprobación del medidor (10/11/2026)
- «Toe-Touch Test» deja de ser variable del Jurdan Test y pasa a ser su propio sub-apartado y test de NME (una variable, TOE-TOUCH TEST, en cm, valor único, sin dirección). Unidad confirmada por el usuario. El Jurdan Test queda con 4 variables en °. Desde el mismo Excel se importan en dos pasadas: una con el test Jurdan y otra con el Toe-Touch (cada test solo propone sus columnas).
- Medidor de ángulos: comprobada la equivalencia con la aplicación original adjunta (archivos del motor idénticos byte a byte; misma conducta en una prueba de 10 pasos). Detalle en ANGULOS.md. Guardado en el jugador comprobado de punta a punta (sesión creada y visible en la pestaña NME del jugador).
- Versión 8n.

(85) 10/11/2026 — Ficha del jugador en cuatro bloques: Edición (Datos básicos, Alias por fuente, Posición y Unificar/Eliminar), Manifestaciones de la fuerza, Datos antropométricos (antes Perímetros; con Percentil de peso y altura, Añadir medición y Antropometría con historial plegados) y NME. Los tests se listan todos, una línea cada uno, con las manifestaciones resaltadas; los sin sesiones quedan desactivados salvo Iso-Hold/RM (abre Alta manual de carga) y perfiles Force–Velocity (abre Perfil carga-velocidad). «Añadir medición» va solo en Datos antropométricos (la petición lo citaba dos veces).
(86) 10/11/2026 — Escala: marcadores opcionales (Resultado actual, PB, PA, P50/P75 La Liga, por posición, P50/P75 Premier; por defecto PA, P50 La Liga y P50 Premier; parámetro `sm`). Eliminado el gráfico de barras. Orden: escala, tabla de percentiles, líneas de referencia, target, asimetría.
(87) 10/11/2026 — Ángulos: signo de asimetría como el resto del dashboard; AKET solo calcula (sin registro); archivos de ejecución de MediaPipe incluidos, falta el modelo .task.

(88) 10/11/2026 — Escala: marcas escalonadas sin solapes (la de la izquierda sube sobre las que se le solapan); «Resultado actual» se muestra con la fecha del test; marcas opcionales de Natera (Normal/Good/Excellent, solo Iso-Push). El cuadro «Resultados y percentiles» pasa a imagen SVG copiable/descargable (tabla accesible oculta debajo). Orden de zonas: Ankle, Knee, Hip, Groin. Tests sin datos pero con herramienta (Iso-Hold/RM y perfiles F–V) en gris «sin datos aún», clicables. Encabezados de sección destacados.

(89) 10/11/2026 — Nordic Hamstring Exercise: añadida «Max Force relativo (BW)» (fuerza por pierna ÷ masa corporal × g, como el Peak Force relativo de los Iso-Push; la absoluta se conserva por las referencias Premier y los umbrales publicados, que son absolutos). Semilla v11, idempotente. Radar: «primera/última medida» se rotulan con su fecha (intervalo si las variables difieren). Gráfico de evolución: «Comparar dos medidas» (clic en dos puntos o selección): p, IC 95 %, cambio mínimo detectable y SWC con el error de medida estimado con la plantilla (cambio.js; PROVISIONAL).

(90) 10/11/2026 — El Jurdan Test se puede abrir desde la ficha del jugador (NME) aunque no tenga sesiones: muestra la herramienta de ángulos con el jugador ya elegido. Enlace a «Medir ángulos» también en el detalle del test del catálogo y encima de la lista en NME. Criterio de significancia estadística aceptado como válido por ahora (el usuario lo afinará).

## 91. Rediseño de títulos y orden del perfil, y percentil Premier en «todos los jugadores» (10/11/2026)
- Orden en cada test del perfil: Normative Benchmarking (tabla de resultados y percentiles) → Benchmark-Contextualized Positioning (escala) → Longitudinal Performance Relative to Benchmarks → … → Interlimb Asymmetry Over Time. Los cuatro títulos usan el mismo estilo destacado (`.sec-titulo`; la regla `.refs h4` lo pisaba en los dos que se veían distintos).
- «Izquierda/Derecha» pasan a «Left/Right» en estas pantallas. El título de la imagen del cuadro lleva solo la variable.
- Tabla de todos los jugadores: añade la zona de la Premier League (sin interpolar; estimada en medidas relativas, igual que en el perfil), sin columna de repeticiones (pasa bajo el nombre) y con celdas compactas: sin desplazamiento horizontal. El CSV incluye la zona de la Premier.
- Iso-Hold: MVIC iso-push, %PIMA, %BW/%SW ya estaban implementados (isohold.js); comprobado con los valores del Excel (78 kg, 420/396 N, 12,5 kg → 18,98 kg · 65,84 % · 55,26 %). Se calculan al abrir el test y exigen sesiones de Iso-Push emparejadas y masa.

## 92. Percentil medio por posición y requisitos del Iso-Hold visibles (10/11/2026)
- «Todos los jugadores»: cada tabla por posición lleva en el encabezado el percentil medio de La Liga por lado (media aritmética de los percentiles de rendimiento de los jugadores con muestra suficiente, con su n). Es descriptivo: la media de percentiles no es el percentil de la media. La Premier no se promedia (son zonas, no percentiles).
- Iso-Hold: las variables derivadas existen en el catálogo pero solo aparecen en el selector tras guardar la primera carga (y requieren Iso-Push emparejado y masa); se avisa en el formulario de alta de carga.

## 93. Importación de cargas desde Excel y etiquetas de la escala (10/11/2026)
- Importar → «Cargas Iso-Hold / RM (Excel)»: lee las hojas con una columna de nombres (A) y una cabecera de carga («ADDED EXTERNAL LOAD», «EXTERNAL LOAD ADDED», «Carga externa»); asigna cada hoja a un test (propuesta por el nombre HIP/KNEE/ANKLE), pide UNA fecha para toda la importación (el Excel no la trae) y guarda una sesión manual por jugador con addManualLoad. Solo se leen valores, no fórmulas. Vinculación automática solo con coincidencia completa única; el resto, a elegir o se omite (y el nombre elegido a mano queda como alias «Excel»). Cargas vacías o no válidas se omiten; 0 kg es válido; repetir la importación no duplica.
- Escala (Benchmark-Contextualized Positioning): las etiquetas PA / PB / fecha van a la izquierda, a la altura de los marcadores.

## 94. Tabla de un solo valor, lupa nítida y nombres de los puntos en el digitalizador (10/11/2026)
- El cuadro «Normative Benchmarking» ya no se estira al ancho de la pantalla cuando hay un solo valor (tamaño natural, se reduce solo si no cabe).
- Digitalizador: la lupa toma el recorte de la foto ORIGINAL (no del lienzo reducido) y usa un lienzo interno a doble resolución. Cada punto lleva su nombre (Hip / Knee / Ankle) en pantalla; se quitan al exportar PNG/SVG/copiar, que conservan la apariencia de siempre.
- Thigh/RF: el cálculo no intercambia ángulos (comprobado: muslo = cadera→rodilla; RF = rodilla→tobillo invertido). Si salen cambiados, es que algún punto está en la articulación equivocada; los nombres permiten verlo y corregirlo.

## 95. Panorama del test: CMJ y Perímetros (10/11/2026)
- En el perfil del jugador, CMJ y Perímetros llevan arriba del todo un cuadro con UNA COLUMNA POR VARIABLE (mismo orden que el selector; CMJ sin variables de asimetría; solo variables con datos). Base elegible: Personal Average, Personal Best o Actual (con la fecha); en Perímetros no hay Personal Best (sin dirección).
- CMJ: filas Valor · Percentil La Liga · Zona Premier League (la Premier publica cortes, no percentiles: se indica la zona, estimada en medidas relativas). Perímetros: Valor (L/R) · Asimetría · UN percentil La Liga del promedio de ambas piernas frente al promedio de las dos piernas de los demás jugadores (solo los que tienen ambos lados; N mínimo = el de La Liga).
- Pulsar el nombre de una variable la selecciona y lleva al detalle (gráfico longitudinal y demás análisis de esa variable, siempre desplegados debajo).
- Orden en CMJ: cuadro → radar → EUR (con su cuadrante) → resto. La página se ensancha (92 rem) cuando hay cuadro, para que quepan 15 columnas sin desplazar.

## 96. Tema monocromo y panel lateral estrecho (10/11/2026)
- Solo apariencia de la interfaz: negros y grises, sin azul (acento blanco, botón principal blanco sobre negro, secundarios con borde fino). Solo tema oscuro. Se mantienen los colores de significado (verde/rojo/ámbar de avisos y las bandas de percentil) y los colores de lado de los datos.
- Panel lateral de 16,5 a 12,25 rem; el panel principal pasa de 62 a 92 rem de máximo. Los gráficos NO se tocan: conservan tamaño (tope 55 rem = el ancho que tenían), fondos, paletas y tipografías; los que leían variables de color de la página las tienen fijadas a su valor anterior.
- El digitalizador de ángulos (marco aparte) conserva su propio diseño.

## 97. Menú consolidado y percentil de asimetría de perímetros (10/11/2026)
- Menú lateral de 10 a 5 entradas. «Inicio» agrupa Resumen, Copias de seguridad y Configuración; «Catálogo de tests» agrupa Manifestaciones de la fuerza, NME, Datos antropométricos y Catálogo y edición. Las rutas (#copias, #nme, etc.) no cambian; solo se añade una franja de pestañas en las pantallas de lista.
- Panorama de perímetros: nueva fila «Percentil asimetría». Se usa |asimetría| (el signo no importa), cada perímetro se compara solo consigo mismo entre jugadores, dirección «menor es mejor» (mayor asimetría = percentil de rendimiento más bajo). Es orientativo: con muestra < mínimo se muestra «n<…».

## 98. Personal Best de la mejor sesión (RSI) y tabla de columnas en Reactive Strength (10/11/2026)
- En CMJ, SL CMJ, Double-Leg Hop Test y DL Drop Jump 30 y 45 cm, el Personal Best de CUALQUIER variable es su valor en la sesión válida (dentro de los filtros de fechas/protocolo) con el RSI máximo del test (CMJ y SL CMJ: RSI MOD; Hop: MEAN RSI; Drop Jump: RSI). Así las variables relacionadas (RSI, altura, contacto, rigidez, fuerzas) salen de la misma ejecución. Empate de RSI: la sesión más reciente (D22). SL CMJ: cada lado con su mejor sesión.
- Si la mejor sesión no tiene una variable, esa variable no tiene PB (no se sustituye por otra sesión). Las variables sin dirección (más alto/bajo) ahora sí tienen PB en estos tests, porque ya no depende de la dirección.
- Un único punto de cálculo (`personalBestFor`): lo usan el gráfico longitudinal, Normative Benchmarking, percentiles, radar, comparativa y la tabla de columnas. El criterio se calcula al leer el catálogo (no se guarda). **Squat Jump** (pedido después): mismo mecanismo, con criterio = mejor Jump Height (JH imp-mom). El resto de tests mantienen el PB clásico por variable.
- La tabla de columnas («todas las variables», percentil La Liga y zona Premier) se aplica también a Hop Test y Drop Jump 30/45 cm. SL CMJ no la tiene (lo pediste para Reactive Strength).

## 99. Asimetrías en color, Inicio sin «Resumen» y bloque «Asimetrías» del jugador (10/11/2026)
- Perímetros (cuadro de columnas): el orden de filas pasa a Valor · Percentil La Liga (media de ambas piernas) · Asimetría · Percentil asimetría.
- Texto de asimetría en color en todo el dashboard (tabla de columnas, todos los jugadores, sesiones, cuadro de Benchmark, Relaciones): naranja de Right si domina la derecha, azul de Left si domina la izquierda, sin color con 0 %. Los gráficos de lienzo (canvas) no se tocan: sus barras ya eran azul/naranja. El módulo `asim-ui.js` concentra el color.
- Inicio: el contenido de «Resumen» (estado de la copia, almacenamiento y estado de la base) va dentro de «Copias de seguridad»; desaparece la pestaña Resumen. #inicio y #copias muestran la misma pantalla.
- Nueva pestaña «Asimetrías» en el perfil del jugador (pestañas de bloque): bloque → subcategoría (manifestación) → test → variables, con barra desde el eje central (azul a la izquierda si domina Left, naranja a la derecha si domina Right). Escala común ±X % (múltiplo de 5, mínimo 10); las medidas en grados usan su propia escala en °. Incluye las variables por lado (L/R, sin las relativas BW/SW, que repetirían la asimetría) y las variables «ASYM» de VALD (valor con signo). Base elegible: Personal Average, Personal Best o Actual.

## 100. Ajustes de la pestaña Asimetrías y nombres en minúscula/mayúscula (10/11/2026)
- Pestaña Asimetrías, por ahora fuera: el test Nordic Hamstring Exercise completo (Max Force, Max Force Asymmetry, Torque; interpreté «Nordic Hamstring / torque» así), y las variables Torque, Force at 100 ms y RFD at 100 ms (Run-Specific Iso-Push). Solo afecta a esa pestaña; los datos siguen en el catálogo.
- Las 5 asimetrías de CMJ (ECC DECEL RFD, CON IMPULSE 100ms, CON IMPULSE, ECC DECEL IMPULSE, PEAK LANDING FORCE) aparecen cuando el jugador tiene su valor importado (no se pueden calcular a partir de otras columnas). Si falta alguna, la pestaña lo avisa bajo el test («Sin valores en este jugador: …»).
- Nombres en pantalla: variables y tests en minúscula; bloques y subbloques (manifestaciones) en mayúscula (pestañas, encabezados y selectores). Solo presentación (`nombres.js`): no cambia el catálogo, los datos, las importaciones ni la coincidencia por nombre. Los gráficos dibujados en canvas conservan sus rótulos.

## 101. Red de seguridad de pruebas (paquete B, 10/11/2026)
- `prueba-cobertura.test.mjs` (dentro de `npm test`): todas las pruebas están encadenadas; CSP de `index.html`, `angulos.html` y `angulos-pruebas.html` sin cambios; el código propio no usa eval/new Function/XMLHttpRequest/WebSocket/sendBeacon ni fetch externo; `innerHTML` y `createObjectURL` solo donde ya estaban; los módulos de cálculo no importan pantallas. Comprobado que falla al introducir un `eval` o relajar `connect-src`.
- `prueba-navegador.cjs` (`npm run e2e`): prueba de extremo a extremo en Chromium con datos sintéticos que ya no vive solo en mi carpeta de trabajo. Cubre menú y pestañas, Perímetros (orden de filas, percentil de asimetría), tablas de columnas y Personal Best de la mejor sesión (CMJ, Hop Test, Drop Jump), pestaña Asimetrías (exclusiones, colores, barras), minúsculas/mayúsculas, política de seguridad y ausencia de errores de consola. Comprobado que falla si el PB vuelve a calcularse por variable.

## 102. Paquete A: reglas por propiedad y definiciones únicas (10/11/2026)
- Tres comportamientos que dependían del nombre exacto del test pasan a ser propiedades del test, editables en el catálogo (tarjeta «Comportamiento en el perfil del jugador»): criterio del Personal Best (`pbCriterioVariableId`: variable o PB clásico), tabla «todas las variables» (`panelColumnas`) y exclusión de la pestaña Asimetrías (`excluirAsimetrias`, también por variable). Valores por defecto = lo que ya hacía el dashboard (CMJ, SL CMJ, Hop Test, Drop Jump 30/45 cm con criterio RSI; Squat Jump con Jump Height; tabla en CMJ, Hop Test, Drop Jump y Perímetros; Nordic y Torque/Force at 100 ms/RFD at 100 ms excluidos).
- Sin migración con versión: `ensurePerfiles` se ejecuta en cada arranque y solo rellena campos que NO existen (undefined). Lo que el usuario ponga (incluido «PB clásico» = null o «no» = false) nunca se pisa. Si faltan los campos (base antigua o copia restaurada de antes), se usan los valores por defecto por nombre: el comportamiento no cambia. Renombrar un test ya no lo rompe. Comprobado con base existente simulada, idempotencia y renombrado.
- Definiciones únicas: `valorBase` (evolucion.js) = valor de un jugador por base (PA/PB/Actual/Primera); lo usan percentiles (`playerValue`), tabla de columnas y pestaña Asimetrías. `esGrados`/`asimetriaLR` (catalogo.js) = criterio único para variables en grados. Equivalencia con el código anterior comprobada en 19.200 comparaciones aleatorias con semilla fija.
- Pendiente detectado, sin cambiar (no cambia lo que ves sin que lo decidas): en la vista «todos los jugadores» (comparativa) la asimetría de las variables en grados se calcula en %, mientras que en el perfil (gráfico y pestaña Asimetrías) va en grados (R − L).

## 103. Corrección: el radar de CMJ desapareció en la 9b (10/11/2026)
- Causa: al pasar los nombres a minúscula (decisión 100) se transformó también `testName=${test.name}` del radar, que es un identificador (se compara con el test del perfil radial, «CMJ»), no un texto visible; el radar recibía «cmj» y no se pintaba. También se había minusculizado el nombre de archivo de las descargas de los gráficos (`nombre=`): revertido.
- Revisados todos los reemplazos: solo esos dos usos eran de lógica, el resto son rótulos.
- Nueva comprobación en `prueba-navegador.cjs`: el radar aparece en CMJ (verificado que falla con el error reintroducido). Lección: los nombres en minúscula son solo para mostrar; nunca para comparar.

## 104. Asimetrías del CMJ en el importador y «completar sesión» al reimportar (9f)
- Fallo: las 5 asimetrías del CMJ (ECC DECEL RFD, CON IMPULSE 100ms, CON IMPULSE, ECC DECEL IMPULSE, PEAK LANDING FORCE) estaban en el catálogo y en la pestaña Asimetrías, pero `vald.js` no las mapeaba: se ignoraban al importar y la pestaña decía «Sin valores en este jugador». Ya se importan (`parseAsym`: L negativo, R positivo).
- Las sesiones ya guardadas no tienen esas variables. Reimportar el CSV las habría tratado como «conflicto» (y «guardar como nueva» duplicaría la sesión). Nuevo estado del plan `ampliable`: si la sesión existente es un subconjunto exacto de la del fichero (mismas variables con los mismos números y el fichero trae más), se completa añadiendo solo las variables que faltan. Lo ya guardado manda; no se crea sesión nueva; conserva id y lote. Si cambia algún valor existente sigue siendo conflicto.
- Prueba: `prueba-cmj-asimetrias-import.test.mjs`.

## 105. Asimetrías angulares en grados también en «todos los jugadores» (9g)
- Confirmado por el usuario (10/11/2026): la asimetría de variables angulares va en grados (R − L, letra del lado mayor). La comparativa usaba el % D25 para todo; ahora usa `asimetriaLR` como el perfil del jugador. Tabla y CSV: «Asimetría (°)». Resto de variables sin cambios (% D25).
- Convención de signo (comprobada): VALD «11 L» = lado izquierdo con el valor más alto; internamente L = −, R = +; en pantalla y exportaciones siempre «magnitud % + letra», sin signo (guía, línea de la asimetría; no se usa el signo del Excel). Es la misma `parseAsym` para todos los tests de VALD.

## 106. Jurdan Test con tabla de columnas por lado (9h)
- Petición del usuario (10/11/2026): mismo tipo de cuadro que Perímetros. Una columna por variable; filas: Valor (L y R lado a lado) · Percentil La Liga de cada lado (L · R) · Asimetría en grados (R − L, letra del lado mayor, color del lado).
- El percentil de cada lado se calcula frente a la misma referencia que el cuadro «Normative Benchmarking» (valores de ambos lados de todos los jugadores juntos), para que coincidan. Los ángulos no tienen dirección: sin Personal Best y percentil sin color de rendimiento.
- No incluye «Percentil asimetría» (no se pidió; la asimetría en grados no tiene referencia comparable). Si lo quieres, se añade.
- Implementación: `PERFILES_POR_DEFECTO['jurdan test'] = { panel: true, porLado: true }` y `usaPercentilPorLado(test)` en catalogo.js; solo cambia `pages-panorama.js` con ese indicador. Perímetros, CMJ y Reactive Strength no cambian. `ensurePerfiles` marca `panelColumnas` en el test existente sin tocar tus datos; se puede quitar desde el Catálogo como en el resto.
- Prueba: 4 comprobaciones nuevas en `prueba-navegador.cjs` (con Jurdan sintético).

## 107. Cuadrantes arriba, RSI por defecto, gráfico carga-velocidad y etiquetas de ángulo (9i, 10/11/2026)
- Squat Jump (cuadrante EUR) y SL CMJ (cuadrante DSI): el cuadrante pasa a ser lo primero de la pantalla del test. CMJ y Knee Iso-Push no cambian.
- Fast Dynamic Strength y Reactive Strength: la variable mostrada por defecto es el RSI si el test tiene alguno con datos (no se toma una asimetría de RSI); si no hay, la de siempre (Squat Jump). Solo es el valor inicial: lo elegido por el usuario o en la URL manda. Se aplica en el perfil del jugador y en «todos los jugadores». `defaultVar(vars, sessions, preferRsi)` y `prefiereRsi(test, catalog)` en relativos.js.
- Gráfico carga-velocidad (petición directa del usuario, único gráfico tocado): línea Balanced en el amarillo de La Liga (`PAL.laLiga`); ecuación «y = …» arriba a la derecha, 12 px y sin negrita; la conclusión del perfil pasa de etiqueta gris a un bloque destacado («Conclusión del perfil», texto blanco grande). Mantiene el aviso «clasificación de tu Excel, no validada».
- Herramienta de ángulos: la caja del ángulo ya no va sobre la pierna; se coloca en la perpendicular del segmento, en el lado más despejado, con una línea guía fina (`placeLabel`, función pura, probada con 1000 piernas aleatorias en angulos-pruebas-geometria.js).

## 108. Conclusión ORZ destacada y primera en Drop Jump 30/45 cm (9j)
- El bloque ORZ pasa a ser lo primero de la pantalla del test (encima del cuadro de columnas) y su conclusión («Conclusión ORZ: 30 o 45 cm») se muestra con el mismo estilo destacado que la conclusión del perfil carga-velocidad. Si no hay datos de ambas alturas o hay empate, no se destaca (mensaje normal). El cálculo no cambia. Prueba: comprobación nueva en prueba-navegador.cjs.

## 109. Tabla de columnas en todos los tests (9k, 10/11/2026)
- Respuesta del usuario a las variables del «mapa de calor»: todas las variables de cada test en una fila (una columna por variable), debajo el percentil La Liga con sus colores habituales y, en la tercera fila, la asimetría. Es la tabla de columnas de Perímetros, que pasa a ser el valor por defecto de TODOS los tests (`usaPanelColumnas` devuelve true salvo que el test tenga `panelColumnas: false`).
- Por defecto solo se dibuja con 2 o más variables con datos (una sola columna repetiría el cuadro de percentiles); si el usuario la marca a mano en el Catálogo, se dibuja siempre. Se puede quitar test a test.
- Sin opción Personal Best cuando no hay criterio (RSI…) ni dirección en ninguna variable. Mantiene: Jurdan (percentil por lado, asimetría en °), Perímetros y el resto de comportamientos.
- Herramienta de ángulos: Thigh/RF cerrado (fue un error de referencias, ya resuelto); foto por jugador descartada; el detector sigue configurado para `pose_landmarker_heavy.task` (el modelo más preciso de MediaPipe); sin ese archivo en la carpeta, los puntos se colocan a mano.

## 110. Modelo de pose «full» en lugar de «heavy» (9l)
- El modelo `pose_landmarker_heavy.task` pesa 29,2 MB y la subida por navegador de GitHub admite 25 MB por archivo; el usuario elige el modelo `full` (~9 MB) para poder subirlo arrastrando. Es algo menos preciso que `heavy` (compromiso aceptado por el usuario). La calidad de cada detección se sigue marcando AUTO / REVISAR y siempre se puede corregir a mano. Ruta no probada con el modelo real (no se puede descargar desde el entorno de trabajo); si el archivo no está, la foto pasa a MANUAL como antes.

## 111. Normative Benchmarking unificado y causa del error «68 vs 60/68» (9m)
- Se fusionan en un solo componente (`pages-normativo.js`, `NormativeBenchmarking`) la antigua tabla «todas las variables» y la tabla de Normative Benchmarking. Filtros únicos: Personal Average, Personal Best y Actual. Cada variable es una columna con enlace directo (al pulsar su nombre, todos los gráficos pasan a esa variable). `pages-panorama.js` se elimina.
- Filas: Valor (% de variación) · Valor (percentil La Liga) · Valor (percentil Premier League) · Valor (Natera, solo si aplica) · Asimetría · Asimetría (percentil La Liga). Con dos piernas, cada pierna va por separado, izquierda a la izquierda y derecha a la derecha.
- Variación %: Actual → frente a la sesión válida anterior; Personal Average → frente a su PA; Personal Best → frente a su PB. (Supuesto: en PA/PB se compara la última sesión con ese PA/PB; pendiente de confirmación del usuario.)
- CAUSA DEL ERROR (68 frente a 60/68): la tabla antigua calculaba UN percentil con la media de las dos piernas frente a una distribución de medias por jugador; Normative Benchmarking calculaba UN percentil por pierna frente a la distribución con ambas piernas mezcladas. Eran dos referencias distintas para la misma variable. Además la Premier solo se calculaba cuando había una pierna (`sides.length===1`), por eso faltaba en la imagen 1.
- CORRECCIÓN ESTRUCTURAL: existe una sola función que evalúa un valor contra La Liga (`refContext(...).evalValor`) y la usan todas las vistas; la referencia es un valor por jugador, sin sintéticos ni el propio jugador, piernas mezcladas. Se eliminan `usaPercentilPorLado` y `porLado`. Guardas: `prueba-normativo.test.mjs` (determinismo y referencia) y comprobaciones e2e (percentil por pierna, Premier presente, izquierda/derecha, sin scroll horizontal).
- Se pierde la opción «copiar como imagen» de la antigua tabla SVG (la escala G4 sigue siendo copiable). La casilla del catálogo «panelColumnas» ahora significa: marcada = todas las variables; desmarcada = solo la variable seleccionada.
- Los textos explicativos largos pasan a desplegables (`Desplegable`), incluidas las definiciones de Personal Best, Average y Actual y con qué se compara cada una.

## 112. Imagen PNG de Normative Benchmarking y método de percentiles confirmado (9m)
- La tabla se puede copiar al portapapeles o descargar como PNG (botones sobre la tabla; `domToBlob` en `copiar.js` dibuja fondos, bordes y texto de lo que se ve sobre un canvas: sin SVG/foreignObject, compatible con la CSP). Incluye todos los bloques y un título con jugador, test, base y fecha.
- Método de percentiles (sin cambios, revisado): percentil por rango medio = (nº de valores menores + ½ de los iguales) ÷ N × 100; referencia = un valor por jugador y pierna, piernas mezcladas, sin sintéticos, sin sesiones excluidas y sin el jugador evaluado; N mínimo configurable (10 por defecto); color según el percentil de rendimiento (más bajo es mejor → 100 − percentil). Limitaciones asumidas: (1) sin dato de pierna dominante, izquierda/derecha anatómicas se evalúan contra la misma referencia; (2) cada jugador aporta dos valores correlacionados: el percentil es descriptivo y no lleva intervalo de confianza; (3) «Actual» (una sesión) se compara con la distribución de Personal Average de los demás, que tiene menos ruido: tiende a dar percentiles algo más extremos.

## 113. Textos de los gráficos en inglés (9n)
- Todo el texto que se dibuja dentro de los gráficos pasa a inglés: leyendas y tooltips del gráfico longitudinal (Session average, Excluded session, reps, L/R), barras de asimetría (Asymmetry, L/R), perfil F-V (Balanced (reference), Regression line), escala de percentiles (Asymmetry, Latest result, La Liga percentile, Premier League …), cuadrantes DSI/EUR (títulos, puntos L/R) y radar (by position, Player first/latest measurement).
- Se mantienen en español los textos fuera del gráfico (tablas, desplegables, avisos) y las descripciones accesibles (aria-label). Los números conservan el formato español (coma decimal); cambiarlo es una decisión aparte.

## 114. Pestaña Asimetrías: columna de fecha/base y centrado (9n)
- Nueva 5.ª columna: con «Actual» muestra la fecha de cada asimetría (la más reciente de los dos lados); con Personal Best, «PB · fecha»; con Personal Average, «PA · periodo». Asimetría, Valores y esta columna van centradas bajo su título.

## 115. Perfiles carga-velocidad en la lista de tests, pareja del Iso-Hold y suma de verificación de las copias (9n)
- Un test de perfil carga-velocidad con perfil guardado ya no aparece como «sin datos aún»: la lista usa el mismo criterio que el color del botón (sesiones **o** perfil F–V).
- Al guardar, corregir, borrar o asignar un perfil F–V se refresca toda la ficha del jugador (`bump()` global), no solo el panel: antes la lista seguía mostrando el test en gris hasta recargar la página. Era la causa del aviso del 11/11/2026 sobre «back squat force–velocity profile».
- La pareja Iso-Hold → Iso-Push se busca con `pairNameOf`, que normaliza el nombre (`normIsoName`): sin distinguir mayúsculas, espacios sobrantes ni el prefijo «Run-Specific» que llevan los Iso-Hold de la base del usuario («Run-Specific Hip Iso-Hold 20 s» es el mismo test que «Hip Iso-Hold 20 s»). Con el nombre largo no encontraba su Iso-Push, así que el MVIC iso-push y el %PIMA salían vacíos y solo se calculaba el %SW/%BW (aviso del 11/11/2026, hip). Esos nombres NO se añaden a `ISO_PAIRS`, porque esa lista también define qué tests y variables crea el catálogo inicial: un nombre sin test dejaba una variable «Carga externa (kg)» huérfana (sin `testId`), que fue justo lo que destapó el fallo de la suma de verificación.
- `canonicalStringify` omite los campos con valor `undefined`, como JSON: con uno solo, la copia de seguridad cambiaba de suma de verificación al guardarse y leerse y se avisaba de «fichero dañado» sin estarlo. Además, el catálogo inicial ya no crea variables sin test (eran las que producían ese `undefined`). Pruebas nuevas en `prueba-copias` y `prueba-isohold`.
- Normative Benchmarking en los Iso-Hold: ya era lo primero del test desde 9m (carga externa, MVIC iso-push, %PIMA y %BW/%SW, cada una con su percentil). Cubierto ahora por la prueba de navegador, que siembra un Iso-Hold completo.

## 116. Normative Benchmarking en inglés, orden de columnas del Iso-Hold y perfiles F–V sin test asignado (9n)
- Todo el contenido del cuadro «Normative Benchmarking» pasa a inglés: filtros (Value shown · Personal Average · Personal Best · **Latest**, antes «Actual»), «La Liga reference / All positions», botones «Copy image» y «Download PNG», rótulos de fila (Value (% latest session vs …), Value (La Liga percentile), Value (Premier League percentile), Value (Natera), Asymmetry, Asymmetry (La Liga percentile)), ayudas emergentes y el desplegable «Notes and percentile method». El resto del dashboard sigue en castellano. Los nombres de las variables salen del catálogo tal cual (p. ej. «carga externa (kg)»): cambiarlos es editar el catálogo.
- Texto dentro de los gráficos que quedaba en castellano: eje de las barras de asimetría («Interlimb asymmetry (…) · left ◄ ► right»), «Value» en tests de un solo lado y «Target (position/individual)».
- Iso-Hold y RM: orden de columnas pedido por el usuario — MVIC iso-push, carga externa, %PIMA, %SW/%BW (`ordenIsoHold`). Solo afecta a los tests con variables calculadas de Iso-Hold.
- Perfiles carga-velocidad guardados sin test asignado: ya NO se muestran en todos los tests de perfil F–V (parecía que los datos del back squat se copiaban al trap bar, RDL o hip thrust). No cuentan como datos de ningún test y se ofrecen con un aviso y un botón para asignarlos al test que se esté viendo.

## 117. Borrar las sesiones de un test y reemplazar en vez de duplicar (9n)
- Nuevo bloque plegado «Borrar sesiones de este test» al final de la vista «todos los jugadores» de cada test (`#test-<id>`): tabla de fechas con sesiones, jugadores y origen; se puede borrar una fecha o todas; exige escribir el nombre del test tal cual (mismo criterio que el borrado de una sesión suelta) y avisa de que no se puede deshacer. No toca el catálogo, otros tests ni la antropometría. Auditoría: cantidad, jugadores y fechas, sin valores (`deleteTestSessions`, `testSessionsSummary`).
- Importación: los conflictos (mismo jugador, test, fecha y hora con valores distintos) admiten una tercera opción, «Reemplazar los valores guardados», para cuando se corrige el Excel y se vuelve a subir la MISMA medición. Sustituye los valores de la sesión guardada sin crear otra ni cambiar su fecha, y queda en el informe del lote. Antes solo se podía omitir o guardar como sesión nueva.
- Motivo (11/11/2026): al corregir el Excel y volver a subirlo con la fecha de hoy, cada fila entra como sesión nueva. Es correcto —una fecha distinta es una medición distinta—, así que la solución es conservar la fecha original de la medición y elegir «Reemplazar», o borrar primero las sesiones del test.

## 118. Repetición de la misma medición con otra fecha y Single-Leg Seated Calf Raise de VALD (9n)
- La importación detecta ahora una tercera situación: **valores idénticos a los de una sesión ya guardada del mismo jugador, test y protocolo pero con OTRA fecha** (estado `repetida`, `valuesKey` como huella de todas las variables y lados). Por defecto NO se importa —es el caso de volver a subir el mismo Excel con la fecha de hoy— y el resumen la lista con la fecha con la que coincide, con la opción «Guardar igualmente» por si la medición se repitió de verdad con el mismo resultado. También vale dentro del propio fichero (dos fechas con los mismos valores): se queda la más antigua. Vale igual para los ficheros de VALD.
- Esto NO sustituye al duplicado exacto (mismo día) ni al conflicto (mismo día, valores distintos), que siguen igual.
- Verificado con el fichero real del usuario (SEATED_CALF_RAISE.csv, 85 filas): el importador de VALD ya reconocía el código SLSEICR y lo lleva a «Single-Leg Seated Calf Raise» con Peak Force, Force at 100 ms y RFD at 100 ms por lado; no hacía falta tocar nada. Añadida prueba de regresión con ese formato, incluida una fila con un solo lado. La columna BW de este test no es peso corporal (son kilos de carga) y, como en el resto de VALD, se ignora.

## 119. Enlace a «todos los jugadores» en la cabecera y conflictos explicados (9n)
- El botón «Ver todos los jugadores en este test» pasa de estar bajo Normative Benchmarking a la cabecera fija del test (a la derecha del nombre), así que se ve siempre al desplazarse. El ancla `#detalle-variable` (a la que salta Normative Benchmarking al pulsar una variable) pasa a la fila de filtros.
- El resumen de importación dice ahora EN QUÉ cambia cada conflicto: variable, lado, valor guardado → valor del fichero (`diferencias`), y cuántas sesiones hay ya guardadas ese día y cuántas filas trae el fichero para esa sesión.
- CAUSA del conflicto repetido al subir ficheros grandes de VALD (12/11/2026): cuando un jugador tiene VARIAS filas el mismo día, el importador las fusiona en una sola sesión (media ponderada por repeticiones, hora de la primera). Las sesiones que se guardaron cuando la fusión solo abarcaba 60 minutos quedaron separadas; hoy el fichero las fusiona y el valor fusionado no coincide con ninguna de las dos, de ahí el conflicto (y la sesión sobrante, que aparece en «sesiones que no aparecen en este fichero»). Se resuelve con «Reemplazar los valores guardados» y marcando la sesión sobrante para borrarla. Reproducido en `prueba-vald` con dos filas del mismo día importadas por separado.

## 120. Radar de salto reactivo, fondo negro de las imágenes, extensión de rodilla 90/90 y jugadores sin peso (9n)
- «Cómo se calcula» pasa DEBAJO de la tabla o el gráfico en los cuadros de DSI, EUR, ratio tobillo, ratio cadera y ORZ, para que una captura del cuadro no lo incluya.
- Fondo de las imágenes copiadas o descargadas: negro puro en tema oscuro (y blanco en claro), en vez del tono de la tarjeta; `PAL.fondo` pasa de `#040612` a `#000000` y las cajas `.chart-box.doc`/`.doc-panel` también. Así, al pegarlas en una diapositiva negra no se ve el recuadro.
- Radar también en Hop Test y Drop Jump 30 y 45 cm, con RSI, altura de salto y tiempo de contacto (`profileForTest`). El tiempo de contacto es «más bajo es mejor»: su eje se dibuja INVERTIDO (P50 ÷ valor) y se marca con ↓, para que hacia fuera siga siendo mejor; antes esas variables se excluían del radar. Una variable sin dirección se sigue excluyendo. El perfil que el usuario guarde manda en su propio test.
- «Seated Isometric 90°/90° Knee Extension Test» se quedó sin variables en el catálogo: se le añaden Peak Force (N, por lado) y Peak Force relativo (BW), como en los iso del tobillo, con `CATALOG_SEED_VERSION` 12 para que entren en las bases ya creadas. Con eso, el Excel del usuario (columnas LEFT y RIGHT, nombre en la primera columna) se importa con el asistente manual eligiendo fecha fija.
- Importación: una fila con jugador pero sin ningún valor ya no cuenta como error; se cuenta aparte («filas con jugador pero sin ningún valor: se ignoran»). Es lo normal en plantillas donde solo se mide a unos pocos.
- Jugadores sin masa utilizable (ni medición de peso ni peso de referencia): se listan por nombre en la página Jugadores y, en la vista de todos los jugadores de un test, bajo una variable relativa al peso, con los que tienen datos de ese test (`playersWithoutMass`). Antes solo se decía cuántos valores faltaban, no quiénes.

## 121. Natera en más sitios, media de las dos piernas, tabla centrada y bloque «Déficits» (9o)
- Gráfico longitudinal: las referencias de Natera (Normal, Good, Excellent) se pueden marcar como cualquier otra línea, con los colores de sus bandas. Solo aparecen en el Peak Force relativo de los Run-Specific Iso-Push, que es donde la clasificación aplica.
- Relaciones entre variables: además de izquierda y derecha, cada variable por lado ofrece «media de las dos piernas». Es la media de izquierda y derecha DE LA MISMA SESIÓN; una sesión con un solo lado no entra, porque no es la media de las dos.
- Tabla de todos los jugadores de un test: todo centrado bajo su título (salvo el nombre del jugador), tipografía y márgenes más compactos para que quepa sin desplazamiento horizontal, y columna de Natera por pierna junto a los percentiles. Las columnas de la Premier se muestran siempre que haya percentiles, con «—» cuando esa variable no está en sus tablas.
- Nuevo bloque «Déficits» en la ficha del jugador: lista todo aquello cuyo percentil de La Liga sea igual o inferior a un umbral (35 por defecto, editable), ordenado de peor a mejor, con enlace al test y a la variable. Incluye las asimetrías (percentil bajo = asimetría grande). No entran las variables sin dirección «mejor/peor» ni las que no llegan a la muestra mínima.
- Para que un dato no pueda salir distinto en dos sitios, el cálculo de columnas de Normative Benchmarking se extrae a `columnasNormativas` y lo usan el cuadro y el bloque de Déficits. La prueba de navegador comprueba que el percentil de la primera fila de Déficits coincide con el que muestra Normative Benchmarking de ese test.

## 122. Qué entra en el bloque «Déficits» (9p)
- Cuando una variable tiene su versión relativa al peso CON DATOS (Peak Force → Peak Force relativo, Max Force → Max Force relativo), Déficits lista solo la relativa: es la que permite comparar entre jugadores y, juntas, serían el mismo déficit contado dos veces. Si la relativa no se puede calcular (sin peso), se mantiene la absoluta.
- Fuera por defecto, en todos los tests: Torque (Nordic) y Force at 100 ms / RFD at 100 ms («por el momento», petición del usuario del 12/11/2026). Son las mismas que ya quedaban fuera de Asimetrías, así que el criterio pasa a una función común (`variableAuxiliarPorDefecto`).
- Cada variable se puede marcar o desmarcar a mano desde el Catálogo («Variables que no se tienen en cuenta en Déficits»), igual que en Asimetrías (`excluirDeficits`).
- Estabilidad de las pruebas: `prueba-importacion-ui` leía el CSV del informe antes de que terminara de generarse y fallaba de vez en cuando (igual que `prueba-vald-ui` el 11/11). Se le da el mismo margen de espera.

## 123. Los nombres de test se comparan normalizados (9q)
- Aviso del usuario (13/11/2026): el CSV de VALD del Single-Leg Seated Calf Raise no se podía importar, «el test no existe en el catálogo». En su base ese test se llama «SL Seated Calf Raise», y la búsqueda era por nombre exacto.
- `normTestName` (en `nombres.js`) iguala al comparar: minúsculas, sin acentos, espacios colapsados, «Single-Leg»→SL, «Double-Leg»→DL y sin el prefijo «Run-Specific». `mismoTest(a, b)` compara dos nombres así. Solo afecta a las COMPARACIONES; el nombre guardado no se toca.
- Se usa en: importación de VALD, pareja Iso-Hold → Iso-Push (sustituye a `normIsoName`), perfiles del radar (así «DL Hop Test» encuentra el suyo), definiciones de relaciones (DSI, EUR) y referencias de Natera. El catálogo inicial y sus migraciones siguen comparando por nombre exacto: ahí el nombre define qué se crea.
- Los avisos de la importación distinguen ahora los tres casos: el test existe pero está ARCHIVADO (desarchívalo), no existe (créalo o renombra el tuyo), o se encontró. Antes todo era el mismo mensaje.

## 124. Radar legible con pocos ejes (9r)
- Aviso del usuario (13/11/2026): en el radar de Hop Test y Drop Jump todas las líneas se superponían y el título del centro pisaba el polígono.
- El radio ya NO es proporcional al cociente con el P50 (una diferencia del 5 % eran 6 px). Se ajusta al rango de lo dibujado, repartido entre el 42 % y el 100 % del radio exterior, con amplitud mínima del 10 % para no agrandar el ruido. El pie del gráfico dice de qué % a qué % del P50 va el radio, y el desplegable lo explica. RREF pasa de 130 a 165.
- Dos series con los MISMOS valores en todos los ejes se dibujan una sola vez y comparten rótulo en la leyenda («primera» y «última medida» coinciden cuando solo hay una sesión; antes parecían dos datos distintos superpuestos).
- Una referencia que se sale de la mitad o el doble del P50 (casi siempre, una unidad distinta en la tabla de la Premier) ya no se dibuja pegada al borde: se omite y se nombra en el pie. Pegada al borde sugería un rendimiento que no es real.
- Título del centro: tamaño calculado para caber dentro del polígono más interior (apotema), partido en dos líneas si hace falta; si ni a 12 px cabe, sube a la cabecera del gráfico en vez de pisar las líneas.
- CORRECCIÓN de fondo: en un eje invertido, «P75 La Liga» usaba el cuantil 0,75 de los valores, que en «más bajo es mejor» es PEOR que el P50 y se dibujaba hacia dentro. Ahora usa el cuantil 0,25 (y el corte P25 en la Premier), así que «P75» significa «mejor que el 75 %» en todos los ejes.

## 125. Filtros en cuatro filas y selector de variable bajo cada título (9s)
- Petición del usuario (13/11/2026). Tres cambios de navegación y uno de contenido; ningún cálculo cambia.
- **Filtros de referencias en cuatro filas** en «Benchmark-Contextualized Positioning», «Longitudinal Performance Relative to Benchmarks» y las referencias del radar, en el orden pedido: 1) medidas del jugador (Latest, Personal Average, Personal Best; en el radar, al final, la primera medida), 2) La Liga (P50, P50 posicional, P75, P75 posicional), 3) Premier League (P50, P75), 4) Natera (Normal, Good, Excellent; solo en los Run-Specific Iso-Push). El reparto lo hace una sola función, `agruparFiltros` en `componentes.js`, compartida por los tres sitios: así no pueden quedar en órdenes distintos. Una clave que nadie haya clasificado no desaparece: va a una fila final. Las etiquetas bajan a 0,78 rem y no se parten, para que cada fila quepa en una línea; si la pantalla es estrecha la fila salta de línea en vez de obligar a desplazarse en horizontal.
- **Selector de variable bajo el título** de «Benchmark-Contextualized Positioning» y «Longitudinal Performance Relative to Benchmarks» (`SelectorVariable`, en `componentes.js`). Es el mismo parámetro `v` de la dirección que el selector de arriba, así que cambia la variable de TODA la página; con el foco puesto, las flechas recorren las variables una tras otra sin subir a «Normative Benchmarking».
- **Asimetrías dentro del test**: «Interlimb Asymmetry Over Time» ya no depende de que la variable elegida arriba tenga dos lados. Lista todas las asimetrías del test con datos —las calculadas a partir de izquierda/derecha y las que VALD ya trae calculadas (las 5 del CMJ, Hop, Drop Jump)— y se elige con un selector propio, **independiente** del de la página, con su propio parámetro `va` en la dirección (decidido así con el usuario). Por defecto muestra la de la variable seleccionada arriba si la tiene; si no, la primera del test.
- Las asimetrías ya calculadas por VALD se dibujan tal cual, sin recalcularlas: se guardan como un valor con signo (derecha positiva) y su serie la construye `asymmetryValueSeries` (`evolucion.js`), con la misma forma que `asymmetrySeries` para que el gráfico sea el mismo. En ellas el tooltip no enseña L/D, porque el fichero no trae los dos valores.
- **Radar**: la tabla «Valores originales y normalización» pasa a ser un desplegable cerrado, como los textos explicativos.
- Pruebas: `prueba-filtros.test.mjs` (orden de las cuatro filas, lados juntos, alias de Natera, clave desconocida y serie de las asimetrías de VALD) y seis comprobaciones nuevas en el navegador (filas en orden, selector bajo el título que cambia toda la página, desplegable del radar cerrado, selector de asimetría independiente con las 5 del CMJ).

## 126. El radar vuelve a su escala de siempre; la ampliada pasa a ser una opción (9t)
- Decisión del usuario (13/11/2026) tras ver el radar del CMJ: «quiero los radares como antes; el del CMJ ya se visualizaba bien y solo te había pedido solución para Hop Test y Drop Jump».
- **Vuelve el radio proporcional al cociente con el P50, empezando en cero** (y RREF a 130): el polígono de La Liga queda en el radio de referencia y, si un eje pasa del 112 %, se reduce todo para que quepa. Así la forma de dos radares se puede comparar de un vistazo, que es lo que se perdía con la escala ajustada: el CMJ iba del 86 al 153 % y el Drop Jump del 93 al 105 %, con lo que la misma distancia en pantalla valía 12 puntos en un gráfico y 67 en el otro, y cambiaba sola al añadir una sesión.
- **«Zoom the radius to the data range» es ahora una casilla**, apagada por defecto y recordada en este navegador (ajuste `radarZoom`). Es la solución para Hop Test y Drop Jump, donde las líneas se superponen: con ella el radio se ajusta al rango dibujado y deja de empezar en cero, y el pie del gráfico lo advierte. Al estar apagada, el pie no aparece.
- Se conservan de la 9r las correcciones que no dependían de la escala: series idénticas dibujadas una sola vez, referencias en otra unidad fuera de escala (no se dibujan y se nombran en el pie) y título del centro ajustado al polígono interior (ahora hasta 34 px, como antes, cuando cabe).
- **La leyenda ya no se pisa con el rótulo del eje de abajo.** La altura del gráfico y la posición de la leyenda se calculan a partir de hasta dónde llegan de verdad los rótulos de los ejes, en vez de una altura fija: con 6 ejes siempre hay uno apuntando hacia abajo, y al agrandar el radio en la 9r su rótulo caía encima de la leyenda.
- **El gráfico dice de qué serie son los números de los ejes**: línea «Axis values: …» (Personal Average, Personal Best, última o primera medida, en ese orden de prioridad). Ese texto estaba calculado en el código desde hacía fases y no llegaba a dibujarse.
- **Todo el bloque del radar pasa a inglés** (título, controles, leyenda, pie, tabla y explicaciones), como «Normative Benchmarking»: antes mezclaba el pie en inglés con el resto en español. El resto de la aplicación sigue en español.
- Pruebas de navegador: el P50 de La Liga cae en el radio de referencia y no hay pie de escala por defecto; la casilla activa la escala ampliada (la separación entre polígonos se multiplica) y la desactiva; ningún rótulo de eje invade la leyenda ni el pie; el título del centro cabe dentro del polígono más interior; y el gráfico declara la serie de los números.

## 127. Bloque COMPOSITE PROFILE SCORE (9u)
- Encargo del usuario con especificación cerrada v0.3 (13/11/2026). Bloque nuevo en la ficha del jugador: tabla de las 7 cualidades con su puntuación en el color del percentil, radar de las 7 en percentil 0–100, filtros de valor (Latest · PA · PB) y de referencia de La Liga (P50 · P50 posicional · P75 · P75 posicional), desglose por cualidad y botones de imagen. La carta FIFA no entra en este encargo.
- **La puntuación es una media ponderada de PERCENTILES DE LA LIGA**, y esos percentiles los calcula `columnasNormativas`, la misma función de «Normative Benchmarking» y de «Déficits»: un número de este bloque se puede rastrear hasta la tabla de su test. Aquí solo se decide cómo se combinan, nunca cómo se calcula un percentil. La lógica está en `composite.js` (pura, sin pantalla ni base de datos) y la pantalla en `pages-composite.js`.
- **Impulsos relativizados** (3.3): con impulse, con impulse 100 ms y ecc deceleration impulse se usan en N·s/kg, también en la referencia de La Liga. Se calculan al vuelo como variables VIRTUALES con id negativo (`expandirImpulsos`): no se guardan en el catálogo, así que ningún otro bloque cambia y los impulsos absolutos se siguen mostrando igual. La masa es `massNearest`, la misma función que el resto del dashboard.
- **«No aplicable» y «—» son estados distintos**: el primero lo provoca una regla y anula solo su cualidad; el segundo es falta de datos y nunca se dibuja como 0. Si falta la variable principal de una cualidad (las cinco que nombra el documento) la cualidad sale «—»; si falta otra, el peso se reparte y se avisa con «calculado con N de M». Una regla sin datos no se evalúa y el desglose lo dice.
- **Drop Jump**: se usa la altura de la ORZ (misma función que «Relaciones»); con una sola altura testada, esa; con empate exacto, la media de los percentiles de las dos, y el desglose lo explica. Las interpretativas son de la misma altura.
- **DSI, EUR y perfil carga-velocidad** usan las funciones y las etiquetas que ya existían (`ratioReferences`, `strengthOrientation`, `fitLoadVelocity`): no se inventan textos nuevos. La regla del DSI se aplica por pierna, con el percentil del Knee Iso-Push de ESA pierna, porque las dos medidas son por lado; anula solo la fila del DSI.
- **Radar aparte**: el del CMJ no se toca. El nuevo tiene los ejes en percentil 0–100 con el centro en 0 (los ejes ya son percentiles, así que no se normaliza por el P50) y por eso el P50 y el P75 de La Liga son polígonos regulares; las referencias posicionales combinan, con los mismos pesos, el percentil de La Liga del P50 (o P75) de la posición del jugador. Un eje sin puntuación deja un hueco en el polígono y su etiqueta sale en gris con «n/a» o «—».
- **Pesos y umbrales editables** en Ajustes (`compositeConfig`), con los valores del documento por defecto y un botón para volver a ellos.
- De paso: «Déficits» leía el mínimo de jugadores de un ajuste que no existe (`minN` en vez de `percentileMinN`), así que siempre usaba 10 y se saltaba lo configurado en Ajustes. Corregido.
- Pruebas: `prueba-composite.test.mjs` recorre las comprobaciones de aceptación del documento (§4) con datos sintéticos —media ponderada a mano, JH p30, percentiles iguales en los dos impulsos, Knee p70 y el DSI, faltas de datos, pesos de Ajustes, altura del Drop Jump e impulsos por kilo— y 16 comprobaciones nuevas en el navegador verifican la tabla, el radar, el desglose y los filtros sobre la aplicación real.

## 128. COMPOSITE PROFILE SCORE: radar abajo y referencias como columnas (9v)
- Pedido por el usuario (13/11/2026). El radar pasa al final del bloque, detrás de la tabla y de los desgloses, con la nota «Cómo se calcula» debajo del todo para que no salga en las capturas (como en el radar del CMJ).
- La tabla gana una columna por cada referencia marcada en el filtro (P50 La Liga, P50 posicional, P75 La Liga, P75 posicional) y la columna de la puntuación lleva el nombre de la base elegida (Latest, PA o PB). La tabla y el radar se construyen a partir de **la misma lista de referencias**, así que una columna y su polígono no pueden decir cosas distintas.
- Prueba nueva, de las importantes: el percentil que usa COMPOSITE para una variable tiene que ser **exactamente** el que muestra «Normative Benchmarking» de ese test con la misma base. Si algún día alguien duplica el cálculo de percentiles, esa prueba lo caza. Equivale a la que ya existía para Déficits.

## 129. El Hop Test del bloque COMPOSITE no se encontraba, y una prueba que caza esa clase de fallo (9w)
- Revisión de nombres pedida por el usuario (14/11/2026). El bloque COMPOSITE buscaba el test «Hop Test» y en el catálogo se llama **«Double-Leg Hop Test»**: `mismoTest` convierte «Double-Leg» en «DL», así que no casaban. Consecuencia: Short GCT Reactive Strength puntuaba **solo con el Drop Jump** (la mitad del peso) y marcaba «calculado con 1 de 2» en todos los jugadores, sin dar ningún error. Corregido.
- Un nombre mal escrito no rompe nada: deja de encontrar el dato y el jugador ve «sin datos» donde sí los hay. Por eso ahora hay `prueba-nombres.test.mjs`, que siembra el catálogo inicial y comprueba que **todos** los nombres literales del código resuelven: los 10 de `locate()` (DSI, EUR, ORZ, fuerza del Knee), los tests y ejes de los perfiles del radar, los tres tests de Natera, las referencias de la Premier League, las parejas iso-hold/iso-push y los 12RM, y los tests, variables, interpretativas y reglas de las 7 cualidades. Comprueba además que el catálogo no tiene dos tests activos con el mismo nombre normalizado ni dos variables con el mismo nombre dentro de un test, porque las búsquedas por nombre se quedarían con la primera en silencio.
- En el bloque COMPOSITE los nombres de variable pasan a compararse **sin distinguir mayúsculas** y los de test con `mismoTest`, como en el resto de la aplicación: renombrar cambiando una mayúscula ya no deja una cualidad sin datos.
- En el navegador, dos comprobaciones nuevas verifican que Short GCT usa de verdad sus dos mitades (Drop Jump de la ORZ y Double-Leg Hop Test) con valor y percentil, y que las interpretativas del Hop traen dato.

## 130. Renombrar tests sin romper nada: un solo normalizador de nombres (9x)
- El usuario quiere renombrar sus tests: quitar el «Run-Specific» de los tres iso-push y pasar «Double-Leg» a «DL». Comprobado con un experimento sobre el catálogo sembrado: **tal como estaba, quitar «Run-Specific» dejaba a los tres iso-push sin referencia de la Premier League**, sin dar ningún error. Natera, Relaciones, el radar, los iso-hold y COMPOSITE sí aguantaban el cambio.
- Causa: `premier.js` tenía **su propio** normalizador de nombres de test, que quitaba el «DL/Double-Leg» del principio pero no el «Run-Specific». Dos normalizadores distintos en la misma aplicación. Ahora `keyTest` se apoya en `normTestName`, el de todos los demás, y conserva además la tolerancia con el «DL» inicial que ya tenía.
- Las actualizaciones del catálogo (`catalogo-inicial.js`) localizaban los tests **letra a letra**: una futura versión del catálogo no habría encontrado un test renombrado y se habría saltado sus variables nuevas en silencio (nunca lo habría duplicado: todos los puntos tienen `if (!t) continue`). Pasan a usar `mismoTest`. La excepción, a propósito, es el bloque que quitó el duplicado de «Run-Specific Ankle Iso-Hold 20 s»: ahí los dos nombres normalizan igual y la comparación tiene que ser exacta.
- `prueba-nombres.test.mjs` renombra ahora el catálogo como lo hará el usuario y comprueba que **después** siguen resolviendo la Premier League, Natera, los 10 de `locate()`, los perfiles del radar, las parejas iso-hold/iso-push y las 7 cualidades. Verificado que la prueba falla sin el arreglo.

## 131. SL Hop Test y SL Drop Jump 30 cm, y lo que rompieron los renombrados del calf raise (9y)
- **Dos renombrados del usuario sí rompieron cosas, en silencio**: «Single-Leg Seated Calf Raise» → «Seated calf raise iso-push» y su Iso-Hold. No son abreviaturas ni prefijos, así que el normalizador no los absorbe: el Iso-Hold se quedó **sin pareja** (sin MVIC iso-push, %PIMA ni %SW) y su importación de VALD habría fallado con «el test no existe». Además, el cuadro del **DSI desapareció** de la pantalla del Knee Iso-Push al quitarle el «Run-Specific», porque `RelacionTest` comparaba el nombre letra a letra.
- Arreglado de tres formas, de la más general a la más concreta: (1) `normTestName` admite una tabla de **alias** —nombre anterior → nombre actual— que vale para TODO lo que busca por nombre; (2) los nombres de fábrica del calf raise pasan a ser los del usuario («Seated Calf Raise Iso-Push» y «Seated Calf Raise Iso-Hold 20 s»), con los anteriores como alias; (3) los cuadros que solo salen en ciertos tests (DSI, EUR, ratios de tobillo y cadera, ORZ) y la colocación del radar y los cuadrantes comparan ya con `mismoTest`.
- **Tests nuevos: «SL Hop Test» y «SL Drop Jump 30 cm»** (ficheros de VALD del usuario). Vienen por pierna, con columnas (L) y (R) como el SL CMJ, así que la asimetría la calcula el dashboard y no se importan las columnas «(Asym)». Códigos de VALD: `SLHJ` y `SLDJ` (este último solo con 30 cm de caída; otra altura se descarta con su motivo). El RSI de estas dos pruebas es **altura de salto / tiempo de contacto**, no tiempo de vuelo / tiempo de contacto, así que la variable se llama distinto y no se puede comparar con la de las pruebas de dos piernas.
- No se dan de alta «Effective Drop» ni «Peak Impact Force»: no tienen un «mejor» claro y el catálogo habría acabado asignándoles «más alto es mejor», que sería falso. Pendiente de decisión del usuario.
- Los dos tests nuevos **no entran en COMPOSITE** (decisión del usuario). Sí entran solos en Asimetrías y Déficits, por tener los dos lados.
- El catálogo sube a la versión 13 y la actualización **crea los tests que falten** en bases ya sembradas (antes solo añadía variables a tests existentes), sin duplicar los que el usuario ya tenga con otro nombre equivalente.
- Pruebas nuevas: importación de los dos ficheros de una pierna (códigos, variables por lado, asimetrías no importadas, 45 cm descartado), los nombres anteriores del calf raise, los tests de los cuadros DSI/EUR/ratios/ORZ dentro de `prueba-nombres`, y en el navegador que el DSI sigue apareciendo tras renombrar el Knee Iso-Push (verificado que falla sin el arreglo).

## 132. Variables definitivas de SL Hop Test y SL Drop Jump 30 cm (9z)
- El usuario envió los ficheros de VALD definitivos: las columnas no eran las del primer envío. El **RSI de las dos pruebas es tiempo de vuelo / tiempo de contacto**, el mismo de sus pruebas de dos piernas, así que las variables se llaman igual que allí (`MEAN RSI (FLIGHT TIME / CONTACT TIME)` y `RSI (FLIGHT TIME / CONTACT TIME)`), con la misma unidad y dirección, y se pueden leer igual. Queda sin efecto el aviso de la 9y sobre que no eran comparables.
- SL Hop Test (7, por pierna): RSI, jump height, contact time, peak power (W), peak force (N), active stiffness (N/m) y landing RFD (N/s). SL Drop Jump 30 cm (7, por pierna): RSI, jump height, contact time, eccentric impulse, concentric impulse, active stiffness y drop landing.
- **«DROP LANDING» se guarda SIN dirección** a propósito: el fichero la da con unidad [s] pero con valores de dos y tres cifras, así que no está claro qué mide. Se importa el número tal cual y no entra en los percentiles de rendimiento ni en Déficits hasta que el usuario lo confirme. Para que la actualización del catálogo no le ponga «más alto es mejor» por defecto, existe la lista `SIN_DIRECCION`.
- El catálogo sube a la versión 14 y la actualización **retira las variables que creó la versión 13** y ya no corresponden: si no tienen ningún dato las borra, y si el usuario llegó a importar algo con ellas las **archiva**, para no perder nada. Comprobado con las dos ramas.

## 133. Aviso al renombrar y comprobación de nombres (10a)
- Cierre de lo que se vio con el calf raise: el nombre es la única unión entre el código y el catálogo, y hasta ahora romperla no avisaba.
- **`usos.js`** centraliza el inventario de qué parte del dashboard localiza cada test y cada variable por su nombre: Relaciones (DSI, EUR, ORZ y ratios), el radar, Natera, la Premier League, el emparejamiento iso-hold/iso-push, la estimación de 1RM y COMPOSITE. Las listas de tests de los cuadros del DSI, el EUR, los ratios y la ORZ se mueven de `pages-relaciones.js` a `relaciones.js` para que la pantalla y el inventario miren la MISMA lista.
- **Aviso al renombrar** (Catálogo → datos del test): debajo del nombre se dice qué partes lo usan. Si el nombre nuevo no es equivalente para el dashboard, sale un aviso y el primer «Guardar» NO renombra: explica qué dejará de encontrarlo y hay que pulsar otra vez. Un nombre equivalente (mayúsculas, acentos, «Single-Leg»→«SL», «Double-Leg»→«DL», quitar «Run-Specific») se guarda a la primera y sin aviso.
- **Tarjeta «Comprobación de nombres»** (Configuración): pasa contra el catálogo REAL del usuario las mismas comprobaciones que la prueba hace contra el de fábrica, y lista lo que no encuentre, con qué parte lo busca y por qué. Detecta también dos tests con el mismo nombre, dos que el dashboard considera el mismo, y dos variables con el mismo nombre dentro de un test.
- Pruebas: en `prueba-nombres` que la comprobación da cero avisos con el catálogo de fábrica y también después de los renombrados del usuario; en el navegador, que el aviso aparece, que el primer «Guardar» no renombra, que un nombre equivalente se guarda a la primera y que la tarjeta de Configuración no encuentra problemas.

## 134. COMPOSITE v0.4, %BW en los iso-holds y DEPTH «más alto es mejor» (10b)
- **Las 7 cualidades puntúan siempre que haya datos.** Desaparece el mecanismo de «No aplicable»: ninguna regla anula una cualidad. Lo que antes anulaba es ahora un **texto de orientación** en la columna «Orientation» del desglose (decisión del usuario del 14/11/2026, documento PROFILING_FIFA). El radar solo deja hueco cuando **falta el dato**; nunca dibuja un 0.
- **Desglose con seis columnas**, centradas bajo su encabezado: Variable | Percentil La Liga | Valor | Orientation | Fecha | Peso / etiqueta. La columna «Orientation» reúne los textos de las variables, las conclusiones del DSI, el EUR y el perfil carga-velocidad, y la comparación propulsivo / explosivo.
- **Pesos nuevos**: Dynamic Strength 60 / 20 / 20 (jump height, con peak power, con impulse/BM); Reactivity 80 / 20; Propulsive 80 / 20; Explosive / Snappy 80 % con impulse 100 ms/BM + 20 % contraction time (antes el documento no daba peso a contraction time). Isometric 100 %, Short GCT 50 / 50, Deceleration tres tercios.
- **Textos**: jump height < p35 → «Prioritize foundational dynamic strength», > p35 → «Acceptable output»; depth y contraction time < p10 → «Prioritize Dynamic strength depth», > p65 → «Propulsive strategy»; Knee Iso-Push < p35 → «Prioritize max isometric strength»; force at 0 velocity < p35 → «Prioritize LML isometric strength»; Dynamic Strength > p65 → «Prioritize Power», < p35 → «Prioritize Strength»; Reactivity > p65 → «Reactive strategy». La comparación propulsivo / explosivo se decide con **percentiles**, nunca con valores, y se enuncia como tendencia.
- **DSI**: con el Knee Iso-Push de esa pierna por debajo del **percentil 35** de La Liga, la orientación es siempre «Iso max strength training orientation», sea cual sea el ratio (el usuario lo considera cualidad de base previa al trabajo de CEA). Vale en TODOS los sitios donde aparece el DSI, no solo en COMPOSITE, porque lo decide `strengthOrientation`.
- **Base por defecto «Latest»** en COMPOSITE, y «Latest» compara con el **Personal Average** del resto de jugadores; PA con PA y PB con PB (ya era así desde el 9/11).
- **Iso-holds: fuera el %SW, en todos %BW** (carga ÷ masa corporal), para que se puedan leer y comparar entre ellos. La migración cambia la fórmula y el nombre de las cuatro variables; son calculadas, así que no hay ningún dato que convertir.
- **DEPTH (CMJ y SL CMJ): más alto es mejor.** El valor es negativo, de modo que −40 cm queda en un percentil más bajo que −20 cm: así el que baja mucho sale en Déficits, que es lo que el usuario quiere detectar, y bajar poco no se penaliza salvo que sea excesivo (< p10 → «Prioritize Dynamic strength depth»). Sale de `LOWER_IS_BETTER` y la migración lo corrige en las bases ya sembradas. Catálogo en la versión 15.
- Pruebas: `prueba-composite` reescrita (pesos, textos de orientación de variable y de cualidad, tendencia, nada de «No aplicable»); en `prueba-perimetros`, la migración de DEPTH; en el navegador, las seis columnas en orden y centradas, que no aparece «No aplicable» en ninguna parte del cuadro ni del desglose, y que los textos de «Orientation» son los del documento.

## 135. La comparación con la base, al lado del valor, en Asimetrías, Déficits y COMPOSITE (10c)
- El usuario pide llevar el concepto de la fila «Value (% latest session vs …)» del cuadro «Normative Benchmarking» a las tres pestañas: **una columna junto a Valor** con el **título diciendo qué compara**, que cambia con la base elegida: Personal Average → «% latest session vs Personal Average»; Personal Best → «% latest session vs Personal Best»; Actual / Latest → «% change vs previous session».
- **Definición única en `evolucion.js`** (`variacionBase`, `fmtVar`, `fmtPuntos`, `ROTULO_COMP`/`rotuloComp`, `TIP_COMP`): la usan los cuatro sitios, y `pages-normativo.js` la re-exporta para no romper lo que ya la importaba de allí. Así el mismo dato no puede salir distinto en dos cuadros.
- En **Asimetrías** la comparación va **por lado** (L en azul, R en naranja), como los valores. En **Déficits** y en **COMPOSITE** va por fila, que ya es de un lado.
- **Puntos porcentuales (p.p.) donde la magnitud ya es un porcentaje**: filas de asimetría de Déficits y variables «ASYM» de VALD. Una asimetría que pasa del 2 % al 4 % no ha subido «un 100 %»: ha subido 2 puntos. En esos casos se compara la MAGNITUD (de −6 % a +4 % son −2 p.p., menos asimetría aunque cambie de lado).
- **Lado en color**: la columna «Lado» de Déficits sale en el azul (izquierda) y el naranja (derecha) de siempre. En Asimetrías los lados ya salían coloreados.
- **Anchos**: las tres tablas pasan a `table-layout: fixed` con anchos en % y texto a varias líneas. Asimetrías 6 columnas, Déficits 7 y el desglose de COMPOSITE 7. La prueba de navegador mide ahora el desbordamiento a **1840, 1440 y 1280 px** (antes solo en la ventana ancha de la prueba) y se puede fijar otro ancho con `VW=<px>`.

## 136. Corrección de los textos de orientación de COMPOSITE (10d) — sustituye a los de la decisión 134
El usuario corrige el 14/11/2026 por la tarde tres instrucciones que había dado mal. Las bandas que da (90-100, 65-100, 0-35) **incluyen su extremo**, así que las reglas pasan a usar «≥» y «≤» (antes todas eran estrictas).
- **CMJ DEPTH, en todos los bloques donde aparece** (Dynamic, Reactivity, Propulsive y Explosive): percentil **90-100** → «Prioritize Dynamic increase strength depth»; percentil **0-35** → «Propulsive strategy». Se invierte respecto a la 134, y así es coherente con que DEPTH sea «más alto es mejor»: percentil alto = baja poco = hay que ganar profundidad; percentil bajo = baja mucho = estrategia propulsiva. Desaparece el texto «Prioritize Dynamic strength depth».
- **CMJ CONTRACTION TIME, en todos los bloques** (lo que el usuario llama «CMJ contact time»): percentil **65-100** → «Snappy»; percentil **0-35** → «Prioritize decrease contraction time». Coherente con que sea «más bajo es mejor»: percentil alto = tiempo corto.
- **Comparación propulsivo / explosivo** (fila de CMJ PEAK POWER/BM en Propulsive y de CON IMPULSE 100ms/BM en Explosive): si el percentil de CON IMPULSE 100ms es **mayor** que el de PEAK POWER/BM → «**Explosive tendency**»; si es **menor** → «**Propulsive tendency**». Antes se enunciaba como «A > B». Con los dos percentiles iguales sigue diciendo «Explosive = Propulsive tendency». Se escribe «Explosive» (el usuario escribió «Explossive»).
- **Umbrales**: el antiguo **p10 desaparece** y entra **p90**. En Configuración quedan p35 (bajo), p65 (alto) y p90 (muy alto), con su explicación actualizada.
- **Déficits**: cada columna alineada con su título (todo centrado, encabezados y celdas, como el desglose de COMPOSITE). Lo pidió al ver que «Valor» y la columna de comparación no cuadraban con su encabezado.

## 137. El texto de DEPTH en la banda alta (10e)
El usuario mantiene las reglas de la decisión 136 y corrige solo el texto: `DEPTH` de percentil **90 a 100** muestra «**Prioritize increase depth**» (antes, «Prioritize Dynamic increase strength depth»). De percentil **0 a 35** sigue mostrando «Propulsive strategy» (el usuario dice «de 1 a 35»; se mantiene el 0 incluido, porque un percentil 0 es el caso más claro de esa banda).

## 138. COMPOSITE v0.6: 6 cualidades, DSI y EUR definitivos y COMPOSITE como bloque de entrada (10f)
Documento COMPOSITE.pptx del usuario (15/11/2026). Sustituye lo que contradiga de las decisiones 134, 136 y 137.
- **Dynamic Strength y Propulsive se UNIFICAN** en «Propulsive / Dynamic Strength» (el usuario las considera demasiado parecidas): `JH (imp-mom)` **55 %** (crítica) · `CON PEAK POWER/BM` **35 %** · `CON IMPULSE/BM` **10 %**. Interpretativas: depth, contraction time, puntuación de Energy Storage / Reactivity (> p65 → «Reactive strategy») y perfil carga-velocidad. Orientación de la cualidad: > p65 «Prioritize Power», < p35 «Prioritize Strength».
- **Reactivity pasa a llamarse «Energy Storage / Reactivity»** y **Deceleration a «Eccentric Deceleration»**. Quedan **6 cualidades**, en este orden: Isometric Strength · Propulsive / Dynamic Strength · Eccentric Deceleration · Energy Storage / Reactivity · Explosive / Snappy · Short GCT Reactive Strength. El radar pasa a 6 ejes.
- **Interpretativas nuevas, sin texto**: `ECC DECEL PHASE DURATION` en Eccentric Deceleration y `ECC DECEL RFD` en Energy Storage / Reactivity.
- **Textos**: depth 90–100 → «Prioritize increase **functional** depth». Contraction time 0–35 → «Prioritize decrease contraction time**, improve SSC utilization**» en Energy Storage / Reactivity y en Explosive / Snappy; texto corto en Propulsive / Dynamic Strength. Jump height y force at 0 velocity usan la banda 0–35 con el extremo incluido.
- **Tendencia**: texto CORTO en Propulsive / Dynamic Strength («Explosive tendency» / «Propulsive tendency», en la fila de peak power) y LARGO en Explosive / Snappy («Explosive tendency > Propulsive tendency» y al revés, en la fila del impulso a 100 ms). Las dos salen de la misma comparación de percentiles.
- **Las cualidades se miran entre sí** (Propulsive lee Energy Storage y Energy Storage lee Propulsive), así que `calcular` hace **dos pasadas**: primero puntúa las seis y después resuelve las interpretativas que apuntan a otra cualidad. Ninguna puntuación depende de ellas.
- **DSI (normas definitivas)**: 0–40 «SSC training orientation» · 40–60 «Concurrent strength training» · 60–100 «Max isometric strength training orientation». Knee Iso-Push en el percentil **0–35** (extremo incluido) → «**Iso maximal strength training orientation**», sea cual sea el ratio.
- **EUR (normas definitivas)**: 0–40 «SSC training orientation» · 40–60 «Concurrent strength training» · 60–100 «Strength training orientation without SSC». Sin regla del Knee Iso-Push.
- **Desaparece el aviso** «la orientación puede variar» cuando el Knee Iso-Push estaba por debajo del percentil 40: lo sustituye la regla del percentil 35, que decide en vez de avisar.
- **Al escoger un jugador se abre el bloque COMPOSITE PROFILE SCORE**, no «Manifestaciones de la fuerza».

## 139. El desglose se abre desde el nombre de la cualidad (10g)
- Las seis pestañas sueltas que había debajo de la tabla desaparecen: el nombre de cada cualidad es ahora un **botón** y su desglose se despliega **como una fila más de la tabla**, justo debajo de la suya (15/11/2026, pedido del usuario). Se abren y cierran de forma independiente y empiezan todas cerradas; `aria-expanded` y `aria-controls` mantienen el teclado y los lectores de pantalla.
- Como el desglose pasa a estar DENTRO de `table.composite`, todas las reglas CSS y los selectores de las pruebas de esa tabla se escriben ahora con `>` (hijo directo), o pisarían la tabla anidada.
- La regla general de botones del tema (`button:not(.secondary):not(.tab)…`) pintaba el nombre como un botón con fondo claro: se añade `:not(.fila-abre)`, como ya se hacía con `.tab`, `.chip` y `.pano-th`. Hay una comprobación de navegador que verifica que el nombre se ve como texto (sin fondo, sin borde y del color de la fila).
- Detalle: «Copy image» de la tabla captura lo que se ve, así que si hay un desglose abierto, saldrá también en el PNG.

## 140. Configuración ISO-rack, alta manual de resultados, referencias posicionales y bajada al Normative Benchmarking (10h)
Cuatro encargos del usuario del 15/11/2026.
- **Pestaña «Configuración ISO-rack»**, detrás de «Relaciones entre variables». Un jugador por fila, por orden alfabético, con la altura que el sistema saca de su antropometría (la medición de altura MÁS RECIENTE) y, por cada iso-push (knee, ankle y seated calf raise), la altura a la que se configura el rack y si el test se hace descalzo o con zapatillas. Es un **registro permanente**: un apunte por jugador, **sin fecha y sin historial**, que se sustituye al editarlo. Tabla nueva `isoRack` (esquema 7); entra en las copias de seguridad sola, porque las copias recorren las tablas de la base.
- La altura del rack se guarda como **texto libre** (un número de agujero, «32 cm»…): el usuario no fijó unidad y el dashboard no la usa en ningún cálculo, así que inventarle una sería inventar un dato. Lo escrito se guarda al salir de la casilla; si se escribe la altura y se toca el desplegable del calzado sin salir antes, se guardan las dos cosas (hay un borrador por casilla para que no se pierda).
- **Alta manual de resultados** (`alta-manual.js`), al final de la pantalla del test: fecha, hora opcional y una casilla por variable (dos si la variable tiene lados). Crea una sesión normal, que entra en percentiles, asimetrías y déficits como cualquier otra. La tienen los **seis tests isométricos** de la lista del usuario y **todos los tests de los bloques NME y Perímetros**, de modo que un test de NME que se cree mañana la tendrá sin tocar código. Rechaza duplicados de jugador, test, fecha y hora, y no guarda las casillas vacías. Un test con alta manual se puede abrir aunque todavía no tenga ningún dato.
- **COMPOSITE: solo referencias posicionales.** Desaparecen «P50 La Liga» y «P75 La Liga» (en un radar de percentiles eran polígonos regulares que no decían nada que no dijera ya el eje). Si el jugador **no tiene posición principal** no hay referencia: no se añade una columna de guiones y se explica en el propio selector.
- **Al elegir un test, la pantalla baja sola hasta «Normative Benchmarking»** (marca `data-ancla="normativo"`, que se busca en el DOM porque el cuadro se vuelve a crear al cambiar de test).

## 141. Déficits por bloques, textos a todo el ancho, «Latest» en todas las pantallas y retoques de COMPOSITE (10i)
Cuatro encargos del usuario del 16/11/2026.
- **Déficits agrupado.** Las filas del mismo test y variable (izquierda, derecha y asimetría) van juntas, con el nombre del test y de la variable escritos una sola vez y un separador entre bloques. Los **grupos** se ordenan por su percentil más bajo, así que lo peor sigue arriba del todo, y dentro del grupo el orden es izquierda, derecha y asimetría.
- **Los textos ocupan el ancho del cuadro.** Se quita el corte a 70 caracteres (`.card p`), que alargaba las pantallas sin necesidad. Hay una comprobación de navegador que lo vigila. Nota: entre 45 y 75 caracteres por línea es lo que mejor se lee según la investigación tipográfica, así que en pantallas muy anchas los párrafos largos cuestan algo más de seguir; es el precio de que las pantallas sean más cortas, y lo pidió así.
- **«Latest» en todas las pantallas y marcado por defecto.** Desaparecen «Actual», «Resultado actual» y «Última sesión válida»: en Déficits, Asimetrías, Normative Benchmarking, la escala de percentiles, la comparativa entre jugadores y la tabla de targets ahora se dice «Latest», va primero en el selector y viene marcado al abrir la pantalla.
- **COMPOSITE (documento del 16/11/2026)**: el texto de contraction time 0–35 es «Prioritize decrease contraction time, improve SSC utilization» en las **tres** cualidades donde sale (antes Propulsive llevaba uno más corto); cada cualidad lee la puntuación de la otra en **las dos bandas** («Poor/Good reactive characteristics» y «Poor propulsive characteristics. Prioritize Dynamic strength / concentric emphasis» / «Good propulsive characteristics»), en lugar del antiguo «Reactive strategy» en una sola banda; y la **tendencia** propulsivo/explosivo se enuncia corta también en Explosive / Snappy (antes, larga).

## 142. La tabla de «Configuración ISO-rack» cabe en pantalla (10i-0.2.0)
Pedido del usuario del 16/11/2026: ver las tres columnas de iso-push sin desplazarse a la derecha.
- La tabla pasa a **anchos en porcentaje con `table-layout: fixed`** (20 % el jugador, 11 % su altura y 23 % cada iso-push), como ya hacían Déficits, Asimetrías y el desglose de COMPOSITE. Así se ajusta sola al ancho disponible en vez de crecer con el contenido.
- Dentro de cada casilla de iso-push, la altura del rack y el calzado van en un contenedor **flexible** (`div.rack-par`): la altura mantiene un ancho fijo pequeño y el desplegable ocupa lo que queda, en la misma línea. Medido a 1280 px, «Con zapatillas» sigue entrando entero sin recortarse.
- El nombre del jugador **parte en dos líneas** si hace falta, en lugar de ensanchar la tabla (antes era `white-space: nowrap`).
- Comprobaciones de navegador nuevas: que no hay desplazamiento horizontal a 1840, 1440 y 1280 px y que la altura y el calzado siguen en la misma línea dentro de su columna.

## 143. Radar de COMPOSITE con varias bases a la vez y pantalla de DSI y EUR de toda la plantilla (10i-0.3.0)
Dos encargos del usuario del 16/11/2026, más la revisión de dos comprobaciones que fallaban en pantallas estrechas.
- **El radar de COMPOSITE puede dibujar Latest, Personal Average y Personal Best a la vez.** Las capas son un selector **aparte** del de «Valor» (elegido por el usuario entre tres opciones): «Valor» sigue mandando sobre la tabla de cualidades y sobre el desglose, que solo pueden enseñar una base a la vez. Los tres polígonos van en blanco y se distinguen por el trazo (continuo, a rayas, de puntos), porque el color está reservado a izquierda y derecha; la leyenda los nombra. Los números junto a cada eje son los de la primera capa marcada y, con más de una, el pie del gráfico lo dice («Axis values: …»), igual que ya hacía el radar de cada test. Nunca se quedan las tres sin marcar: la última casilla marcada se apaga (si solo se ignorara la pulsación, la casilla se vería desmarcada y la capa seguiría dibujada).
- Por dentro, el cálculo del perfil pasa a ser una función de la base (`perfilDe`), y cada base pedida se calcula **una sola vez** por pantalla aunque salga a la vez en «Valor» y en las capas. Las referencias posicionales se siguen calculando con la base de «Valor», que es la que enseña la tabla.
- **Pantalla «DSI y EUR · todos los jugadores»** (`#dsi-eur`), con un botón «Ver todos los jugadores» en el bloque del DSI y en el del EUR. Un jugador por fila y cuatro columnas: jugador, DSI izquierda, DSI derecha y EUR; cada casilla con el valor, el percentil de La Liga en su color y la orientación de fuerza debajo. Se puede ordenar por jugador, por DSI o por EUR, y exportar a CSV.
- Los números son **los mismos** que en la ficha de cada jugador: `dsieur.js` calcula las relaciones de todos una sola vez, junta una referencia común y deja que `evaluate` excluya a cada jugador de la suya, que es exactamente lo que hace `ratioReferences` jugador a jugador. El coste pasa de N × N a N y hay una prueba que compara las dos vías jugador a jugador.
- **Dos comprobaciones de navegador estaban atadas a monitores anchos** y fallaban a 1280 px sin que la aplicación tuviera nada malo: la del ancho de los textos exigía un número fijo de píxeles (ahora compara cada párrafo con el ancho útil de SU cuadro) y la que cruza el percentil de COMPOSITE con el de Normative Benchmarking miraba solo la primera tabla del panorama (en pantallas estrechas el panorama parte las variables en varias). La suite pasa ahora a 1280, 1440 y 1840 px.

## 144. Las fotos del Jurdan Test se exportan a resolución de verdad, y la herramienta tiene pantalla completa (10i-0.5.0)
Aviso del usuario del 18/11/2026: «cuando descargo o copio las fotos, reducen muchísimo la calidad».
- **Diagnóstico medido, no supuesto.** No era compresión (el PNG no pierde nada): era resolución. La exportación entregaba el lienzo de pantalla, y ese lienzo es la foto reducida para caber en el área de trabajo. Con una foto de 3024×4032 (12,2 Mpx): herramienta sola a 1600×900 → 541×722 (0,39 Mpx); **dentro del dashboard a 1600×900 → 458×612 (0,28 Mpx), 43 veces menos píxeles**. Dentro del dashboard sale peor porque el área es más estrecha (558 px frente a 684 px).
- **Solución.** Al exportar, la composición se redibuja a **2000 px de lado largo**, sin pasar nunca de la resolución real de la foto. Se usa la misma técnica que ya tenía la lupa: tamaño visible fijo en CSS y una transformación de escala, de modo que trazos, tipografías y cajas crecen con la imagen y el resultado es idéntico, solo que nítido. Comprobado: la composición exportada, reducida al tamaño de pantalla, difiere del lienzo en 1,27 niveles de gris de media (el 0,27 % de los píxeles por encima de 40: los bordes suavizados).
- `angulos-exportar.js` **no se toca**: sigue siendo el archivo del usuario y sigue leyendo «el lienzo tal como está». El único cambio es en `angulos-engine.js`, y queda anotado en ANGULOS.md, que ya no puede decir que ese archivo sea byte a byte el original.
- **Pantalla completa** (`pages-angulos.js` + `style.css`): el marco se superpone a todo mientras se mide; se sale con el botón o con Esc, que se escucha también dentro del marco (mismo origen) porque si no, tras tocar la herramienta, Esc no haría nada. A 1920×1200 el área de trabajo pasa de 584×779 a 797×1062: no es solo estética, es precisión al colocar los puntos (un píxel de pantalla pasa de valer 5,2 píxeles de foto a 3,8).
- Con fotos verticales el tamaño en pantalla lo limita la **altura** de la ventana, no el ancho; por eso la ganancia en pantalla es moderada y la de la exportación no depende ya de la ventana.
- Pruebas nuevas de navegador: el lienzo de pantalla no cambia de tamaño, la foto grande sale a 2000 px de lado largo, una foto menor que el tope sale a su resolución real (no se amplía), el lienzo vuelve a su tamaño tras exportar, y el modo a pantalla completa entra, sale con Esc y no se queda pegado al cambiar de pantalla. El 404 del modelo de pose (que sube el usuario aparte) deja de contar como error de consola; cualquier otro 404 sigue contando.

## 145. Leg Press 45° 8RM: medida bilateral y por pierna, las dos relativas al peso (10i-0.6.0)
Petición del usuario del 23/11/2026, con su Excel de ejemplo (hoja KNEE: nombre, peso, DOUBLE LEG, relativo, IZQIUERDA, DERECHA, asimetría, relativo).
- **Los dos tests que ya existían en el catálogo.** «Double-Leg Leg Press 45° 8RM» guarda la carga bilateral y «Single-Leg Leg Press 45° 8RM» pasa a guardarla **por pierna** (antes era de valor único), así la asimetría sale sola. Decisión del usuario entre esa opción y meterlo todo en un solo test: los nombres siguen diciendo la verdad y los dos tests ya estaban juntos en Rodilla → Heavy Dynamic Strength.
- **Variable relativa nueva, `%BW` en los dos tests**, con un operador nuevo **LOAD_BW**: carga (kg) ÷ masa corporal (kg) × 100. No se divide por g porque el origen son kilos, no newtons. La masa es la **medida más cercana a la fecha de la sesión**, o el peso de referencia del jugador (criterio elegido por el usuario), a diferencia del `%BW` de los Iso-Hold, que usa a propósito la masa más cercana a hoy. Vale para carga única y por pierna.
- El operador se añade a `REL_OPS`, así que todo lo que ya sabía tratar una variable relativa (asimetrías, déficits, normativo, orden de variables) lo trata sin cambios. La estimación de referencias Premier queda explícitamente desactivada para él: convierte newtons a múltiplos del peso y no tendría sentido con una carga.
- **Migración de la base existente** (semilla 16): la carga del unilateral pasa a por pierna **solo si no hay ningún valor guardado**; si lo hay, no se puede saber de qué pierna era, así que se deja como está y se avisa en el recuento. Los `%BW` se crean en los dos casos.
- **Alta manual por pierna**: `addManualLoad` acepta izquierda y derecha (basta una), y el formulario del jugador muestra dos campos cuando la variable de carga del test es por lado. El bilateral sigue pidiendo un solo valor.
- **Importación del Excel**: pestaña nueva «Cargas bilateral y por pierna (Excel)», con su lector (`parseTwoWaySheet`). Reconoce «DOUBLE LEG»/«BILATERAL» y «IZQUIERDA»/«DERECHA» (y «LEFT»/«RIGHT»), incluida la errata «IZQIUERDA» del libro del usuario. Cada hoja alimenta los dos tests a la vez. **No se leen** las columnas de relativo ni de asimetría (el dashboard las calcula, y en el libro varias vienen vacías aunque haya cargas) **ni la de peso**: la masa sale de la antropometría o del peso de referencia, como pidió el usuario. El libro no trae fecha: se elige una para toda la importación, como en la importación de cargas de Iso-Hold / RM.
- «Ver todos los jugadores en este test» no necesitaba nada: aparece solo en cualquier test con sesiones.
- Pruebas nuevas: 25 unitarias del lector, del volcado y del cálculo (incluida la errata de la cabecera y el caso de una sola pierna), 2 de la migración con y sin datos previos, y 6 de navegador que importan un libro de punta a punta y comprueban que 40 y 38 kg con 75 kg de peso de referencia salen como 53,33 % y 50,67 % sin tocar nada más.

## 146. Todos los tests de RM con la misma estructura, y los kilos junto al %BW (10i-0.7.0)
Petición del usuario del 24/11/2026: «esta misma estructura para todos los tests RM de Heavy Dynamic Strength, y si en un futuro añado test de RM, copiar la misma estructura. Todos funcionarán igual, se importarán igual y querré visualizarlos de la misma forma».
- **Estructura única para los siete RM** (Hamstring Bridge 30 cm 8RM, Single-Leg Knee Flexion 8RM, los dos Leg Press 45° 8RM, RFESS 45° 8RM, Single-Leg Standing Calf Raise 12RM y Single-Leg Seated Calf Raise 6RM): «Carga máxima (kg)» **por pierna en todos menos en el Double-Leg Leg Press**, que es el único bilateral (criterio del usuario), más un **%BW** calculado sobre esa carga, con los mismos lados. En los 12RM, el «1RM estimado (kg)» sigue a la carga y también pasa a calcularse por pierna.
- La regla vive en `ensureRM`, que recorre la lista de tests de RM: **un test de RM nuevo recibe la estructura sin tocar código**, basta con añadirlo a esa lista al crearlo.
- **Los kilos movilizados aparecen junto al %BW en «ver todos los jugadores en este test»**, como pidió: la tabla muestra siempre la variable elegida y su pareja (si miras el %BW, los kilos; si miras los kilos, el %BW), en el CSV también. La pareja se encuentra **por la fórmula**, no por una lista de tests, así que cualquier test con un %BW calculado sobre una carga la tendrá. El percentil, la asimetría y las referencias siguen siendo los de la variable elegida.
- La pestaña «Cargas Iso-Hold / RM (Excel)» lee una sola columna, así que ya no ofrece los tests cuya carga va por pierna y lo explica: esos se importan en «Cargas bilateral y por pierna (Excel)».
- **Dos fallos encontrados por el camino y corregidos**: 1) al elegir el fichero antes de que terminara de cargar el catálogo, la propuesta de tests salía en blanco sin decir por qué (las dos pestañas de importación leen ahora el catálogo en ese momento, no del estado de la pantalla); 2) en el digitalizador de ángulos, el ancho útil se calculaba como «clientWidth − 8», y en pantallas estrechas el lienzo salía unos píxeles más ancho que su hueco: el navegador lo encogía con `max-width` y lo dibujado dejaba de coincidir con lo que se ve, con un desvío de ~1 % al colocar los puntos. Ahora se mide el relleno real. Comprobado a 1280, 1440 y 1600 px.
- Migración (semilla 17): la carga pasa a por pierna **solo si el test no tiene ningún valor guardado**; si lo tiene, se deja como está y se avisa, porque no se puede saber de qué pierna era.

## 147. Calf raise: una pierna vale por las dos, y 1RM estimado también en el 6RM sentado (10i-0.8.0)
Petición del usuario del 25/11/2026.
- **Una sola pierna se aplica a las dos** en «Single-Leg Standing Calf Raise 12RM» y «Single-Leg Seated Calf Raise 6RM»: en esos tests la carga es la misma en los dos lados, así que aportar un solo lado significa «lo mismo en el otro». Vale igual por importación y a mano. Solo se copia cuando falta el otro lado; si se aportan los dos, se respetan tal cual. **No se aplica a ningún otro test**: el Leg Press con una sola pierna sigue guardando solo esa.
  - Consecuencia que conviene tener presente: en esos dos tests la asimetría será siempre 0 y el jugador aporta dos valores iguales a la referencia de La Liga. Es lo correcto si la carga se pone igual en los dos lados, pero no se puede distinguir después de «medí las dos y salieron iguales».
- **1RM estimado en los dos calf raise**, con parámetros distintos: de pie (carga + masa corporal) × 1,4, como hasta ahora; **sentado (carga + 5 % de la masa corporal) × 1,2**, porque el tronco descansa en el asiento y solo participa una parte pequeña de la masa. Para esto, el operador RM_EST gana un parámetro `massFactor` (1 por defecto, así que lo que ya existía no cambia).
- Los dos factores y el 5 % son criterio del usuario; no proceden de una fuente aportada, y así queda escrito en la nota de la variable.
- Los dos calf raise tienen además su `%BW`, que ya llegó con la estructura común de los RM del 24/11/2026.
- La lista de tests con 1RM estimado pasa a llevar sus parámetros (`RM_EST_TESTS`), en lugar de ser una lista de nombres con un factor fijo: añadir otro test con estimación es añadir una línea.

## 148. Corregido: Déficits comparaba contra la posición del jugador, no contra La Liga (10i-0.9.0)
Lo encontró el usuario el 25/11/2026: un jugador con **percentil 9 en %BW** del Double-Leg Leg Press **no aparecía** en Déficits pese a estar muy por debajo del umbral 35.
- **Causa.** La ficha del jugador le pasaba a Déficits su **posición principal**, y `columnasNormativas` calculaba entonces el percentil **solo entre los jugadores de esa posición**. En un test que pocos jugadores han hecho, esa muestra no llega al mínimo (10), el percentil no se puede calcular y la fila **desaparecía de la lista sin decir nada**. Mientras tanto, «Normative Benchmarking» mostraba el percentil de toda La Liga (9), de ahí la contradicción.
- Era un fallo, no una decisión: la **decisión 121** dice «percentil de La Liga», y la propia tarjeta promete «el mismo percentil de La Liga que muestra Normative Benchmarking de ese test: es la misma función de cálculo, no una copia». Era la misma función, pero llamada con la posición. COMPOSITE no estaba afectado: ahí el percentil se pide explícitamente sin posición.
- **Arreglo.** Déficits ya no recibe ni usa la posición: compara siempre contra toda La Liga. Y lo que no se puede evaluar **ya no desaparece en silencio**: debajo de la tabla se dice qué variables se han quedado fuera por muestra insuficiente, con su N y el mínimo.
- **Por qué no lo cazó ninguna prueba.** `deficitsDeTest` no tenía prueba unitaria —solo la de navegador, cuyos jugadores sintéticos no tienen posición—, así que el camino posicional no se ejecutaba nunca. Ahora existe `prueba-deficits.test.mjs`, con jugadores **con posición principal** y pocos por posición: reproduce el caso del usuario y comprueba además que el percentil de la fila es exactamente el de Normative Benchmarking.

## 149. Una sola referencia de plantilla para todas las pantallas, y pruebas en los tres bloques de decisión (10i-0.10.0)
Después del fallo 148 fui a buscar fallos **de la misma familia**: una pantalla que calcula por su cuenta algo que dice tomar de otro sitio. Dos bloques de decisión no tenían prueba unitaria propia (Asimetrías y el cuadro «Normative Benchmarking»), y la tabla de «ver todos los jugadores en este test» repetía a mano las dos líneas que construyen la referencia de La Liga.
- **`referenciaPlantilla(...)` (percentiles.js).** Única función que construye la referencia con **los dos lados juntos** y que traduce la base: «Latest» se compara con el **Personal Average de los demás**. La usan ahora `refContext` (ficha del jugador: Normative Benchmarking, escala y cursores), `columnasNormativas` y la tabla de todos los jugadores. Antes esa regla estaba escrita **tres veces**; si una copia se quedaba atrás, el mismo valor daba percentiles distintos según la pantalla. No cambia ningún número: las tres copias eran idénticas hoy. Lo que cambia es que ya no pueden dejar de serlo.
- **`prueba-normativo.test.mjs` (nueva).** Fija el contrato de `columnasNormativas`: valor de cada base, el jugador fuera de su propia referencia (N = 11 de 12), PB del CMJ que necesita RSI MOD y lo explica, sesiones excluidas, jugadores sintéticos fuera, muestra insuficiente con su razón, referencia posicional que estrecha la muestra (**por eso Déficits pide siempre la de toda La Liga**), referencia única para L y R, percentil de asimetría y %BW tratado como cualquier variable.
- **Invariantes entre pantallas**, que es lo que habría cazado el fallo 148: la asimetría que enseña Asimetrías es la misma que la de Normative Benchmarking y la de Déficits (valor, magnitud y percentil); y el «Percentil La Liga» de «ver todos los jugadores en este test» es exactamente el de la ficha del jugador, en las tres bases y en los dos lados, con el mismo N.
- **`prueba-asimetrias.test.mjs` ampliada**: cargas por pierna de los tests RM, el %BW que no duplica la fila, el signo (R − L)/máx × 100, cargas iguales = 0 %, sesiones excluidas y variables en grados.
- Total: **1396 comprobaciones** unitarias (antes 1308), 216 de navegador y 6 de migración. Sin cambios de comportamiento en pantalla.

## 150. Los archivos grandes también se comprueban: presencia y tamaño, sin descargarlos (10i-0.11.0)
`manifiesto.json` cubría 94 archivos de código pero **ninguno de los grandes**, así que `comprobar.html` daba **luz verde** con el modelo de IA o los núcleos wasm ausentes o subidos a medias, y el fallo solo aparecía al usar la herramienta de ángulos o el OCR. Decisión del usuario (25/11/2026): **comprobar presencia y tamaño, no la huella**.
- **Por qué el tamaño y no la huella.** La huella es exacta, pero obligaría a descargar ~19 MB cada vez que se abre la página de comprobación. Los dos fallos reales de una subida por el navegador de GitHub son que el archivo **no esté** o que **se haya subido a medias**: el tamaño detecta los dos. Además es la única opción para `pose_landmarker_full.task`, cuya huella no tenemos porque lo sube el usuario a mano.
- **Cómo se pregunta el tamaño sin descargar.** Primero `HEAD`: el servidor responde el tamaño y **nada** de contenido. Si lo envía comprimido (`Content-Encoding`), ese tamaño no sirve para comparar, así que se pide **un solo byte** con `Range: bytes=0-0` y se lee el total de `Content-Range` (`bytes 0-0/9423986`), que ya es el tamaño sin comprimir. Si el servidor no admite `HEAD` (405), se va directo al rango. Si nada de eso funciona, se dice «tamaño no comprobable» en vez de inventar un error. El cuerpo de la respuesta **nunca** se lee: se cancela.
- **Comprobado en los cinco escenarios** con `probe-comprobador.cjs` (servidor local): con `HEAD` (0 bytes servidos), sin `HEAD` (va por rango, 1 byte), con el archivo comprimido (solo ese pide rango), con un archivo ausente y con un archivo servido a la mitad. Los dos últimos se detectan por los dos caminos.
- **Un archivo grande que falta avisa en ámbar, no en rojo**: ninguno rompe el dashboard, cada uno deja de funcionar una cosa concreta, y el manifiesto guarda **qué se pierde** para poder decirlo en pantalla. Teñir de rojo toda la comprobación por el modelo de IA haría que el rojo dejara de significar nada.
- **Los tres archivos de código que faltaban** (`vision_bundle.mjs`, `vision_wasm_internal.js`, `vision_wasm_nosimd_internal.js`) sí entran con huella: son 557 KB, no 19 MB. El manifiesto pasa de 94 a **97 archivos con huella** y 4 grandes.
- **El manifiesto se genera solo**, con `generar-manifiesto.mjs` (`npm run manifiesto`), descubriendo los archivos del directorio en vez de una lista escrita a mano: así no puede olvidarse ninguno. La lista de lo que no se publica (`libs-fuente.js`, `fflate-sync.js`, pruebas, documentación) está en un único sitio.
- **`prueba-manifiesto.test.mjs` (nueva, 23 comprobaciones).** Vigila lo que hasta ahora se repasaba a mano: que el manifiesto esté **al día** (huella y tamaño de los 97), que su versión sea la de `db.js`, que **ningún archivo publicable se quede fuera**, que todo nombre de archivo que el código referencia esté cubierto (97 referencias reales), que cada archivo grande declare su tamaño y qué función se pierde, y que `comprobar.html` no lea el contenido de los grandes. Si edito un archivo y olvido regenerar el manifiesto, `npm test` se pone en rojo **antes** de empaquetar.

## 151. Déficits: en los tests de carga solo el %BW · ISO-rack desplegable · importación del 90°/20° (10i-0.12.0)
Tres peticiones del usuario del 25/11/2026.
- **Déficits, tests de carga → solo %BW.** En los iso-hold y en **todos** los tests de RM, la lista muestra únicamente el **%BW**. Los kilos no se pueden comparar entre jugadores de distinto tamaño, y el **MVIC iso-push**, el **%PIMA** y el **1RM estimado** se calculan a partir de esa misma carga: listarlos era el mismo déficit contado tres o cuatro veces. La asimetría del test **sigue apareciendo**, calculada sobre el %BW, que es exactamente la misma que la de los kilos. La regla se aplica **por estructura, no por una lista de nombres** (`esTestDeCarga`: el test tiene una variable de carga medida), así que cualquier test de carga que se añada en el futuro entra solo. Observación que queda anotada: el **%PIMA** también es un cociente comparable entre jugadores (carga ÷ MVIC); queda fuera por petición expresa, no porque no sirva.
- **Configuración ISO-rack:** los dos párrafos de explicación pasan a un desplegable «Qué se guarda aquí», cerrado por defecto, como en el resto de pantallas.
- **Standing Isometric 90°/20° Hamstring Test (código `SLHNTI` de VALD).** El test estaba en el catálogo **desde el principio pero sin una sola variable**, así que su fichero no se podía importar y nadie se había dado cuenta. Recibe las mismas cinco variables que el Supine 90°/90°: Peak Force por pierna, **Peak Force relativo (SW)** con el 29 % (elección del usuario: SW y BW son proporcionales, así que el percentil y la asimetría salen idénticos y solo cambia la escala del número), asimetría calculada, RFD at 100 ms y Force at 100 ms. Catálogo a la versión **19**; la migración las crea en las bases ya existentes sin tocar nada más.
  - **No se importa «Peak Vertical Force / BM [N/kg]»**: VALD la divide por un «BW [KG]» que en el fichero del usuario va de 6,8 a 12,2 kg y **no es la masa corporal de ningún jugador** (el mismo jugador aparece con 11,4 y con 10,0 en dos sesiones). El relativo lo calcula el dashboard con la antropometría (D30).
  - **No se importa «Start Time to 80% Net Peak Force [s]»** (decisión del usuario): en el fichero va de −0,019 s a 5,275 s con saltos muy grandes entre piernas del mismo jugador.
  - Comprobado contra el fichero real: **44 filas, todas al test correcto, ninguna omitida**.
- **Pruebas:** `prueba-hams-9020.test.mjs` (nueva, 23 comprobaciones: variables, importación con las cabeceras exactas del fichero, lo que queda fuera y por qué, y la migración de una base ya sembrada); `prueba-deficits.test.mjs` +5 (RM e iso-hold solo con %BW, y un test que no es de carga sin tocar). Totales: **1384** unitarias, 216 de navegador, 6 de migración.
- Una comprobación del navegador dependía del fixture: afirmaba que la primera fila del DSI dice «strength training», y la orientación depende de en qué banda de percentil caiga el dato sintético, que cambió al añadir cinco variables al catálogo (los valores sintéticos se derivan del `id` de cada variable). Ahora exige que **las dos** filas lleven una orientación válida, sin fijar cuál.

## 152. Déficits organizada por bloques, como Asimetrías (10i-0.13.0)
Petición del usuario del 26/11/2026: la lista de Déficits pasa de ir **del percentil más bajo al más alto** a organizarse **por categorías**, con la misma estructura que «Asimetrías»: bloque → subcategoría (manifestación) → una tabla por test, con las zonas en el orden tobillo → rodilla → cadera → aductores.
- **Motivo:** con muchos déficits, el orden por percentil mezcla tobillo con cadera y salto con fuerza isométrica, y no se ve de qué va el problema. Por categorías se ve de un vistazo dónde se concentra.
- **La información es exactamente la misma.** El nombre del test pasa de columna al título de su tabla (sigue siendo el mismo enlace a su pantalla, y mantiene la zona al lado, como en Asimetrías), así que la tabla queda con percentil, variable, lado, valor, comparación y fecha. Dentro de cada test, las variables van en el orden del catálogo —el mismo que usa Normative Benchmarking— y las filas de una variable siguen juntas: izquierda, derecha y asimetría.
- Los encabezados de bloque y subcategoría (`.asim-h-bloque`, `.asim-h-sub`) dejan de estar dentro de `.asimetrias` y pasan a ser de uso común: una sola definición para las dos pantallas.
- **Pruebas:** la comprobación del navegador pasa a recorrer **todas** las tablas (antes solo la primera), verifica que cada tabla lleva su test en el título con enlace, que hay encabezados de bloque y de subcategoría, y que ningún test aparece en dos tablas. 218 comprobaciones de navegador (antes 216), 1384 unitarias, 6 de migración.

## 153. Jerarquía, plegables y barras fijas (10i-0.14.0)
Seis puntos del usuario del 26/11/2026 sobre la imagen y el manejo. Lo que **no** se hace: los cuadros de métricas y los subtítulos de panel que propuse ese mismo día; el usuario los descartó porque no añadían información de valor. Sí se conserva la parte visual de aquella propuesta que sí le gustó: la **cabecera de panel** con banda y línea, y las cifras tabulares.
- **«Parece que todo es un continuo».** Tres niveles con peso visual claaramente distinto: **bloque** (banda con barra blanca, versalitas, 1,02 rem), **subcategoría** (rótulo pequeño y apagado con regla fina) y **test** (caja cerrada con su cabecera y la tabla dentro). Las cabeceras de columna bajan a versalitas de 0,71 rem para que no compitan con el nombre del test.
- **Todo plegable** (`<details>` nativos, sin una línea de JavaScript): se abre todo de inicio y se pliega pulsando el título del bloque, de la subcategoría o del test, como en COMPOSITE. El estado de cada uno sobrevive a los repintados. El enlace «ver test» va en la cabecera del plegable con `stopPropagation`, para que abrir el test no lo pliegue.
- **Barras fijas.** `BarraFija` (nuevo componente) deja pegados arriba el **nombre del jugador y los mandos del panel** en Déficits (base + umbral), Asimetrías (base) y COMPOSITE (base). En la pantalla de un test, la barra que ya existía con el jugador y el test se queda arriba y los mandos de Normative Benchmarking justo debajo.
  - Al hacerlo salió un fallo viejo: el margen de `.card h3` (1,4 rem) se colaba en `.test-sticky` y la dejaba en **73 px** de alto en vez de 49. Por eso el segundo panel fijo quedaba tapado. Arreglado, y la barra pasa a ser de una sola línea con el nombre del test recortado si no cabe, para que su alto sea predecible.
- **Navegación:** la sección activa pasa de un gris apenas visible a fondo claro, texto blanco, barra blanca a la izquierda y un punto a la derecha.
- **Pruebas:** dos nuevas de navegador que comprueban que, al bajar por la pantalla, la barra sigue a la vista con el jugador y los mandos, y que **las dos barras del test no se tapan entre sí** (es la que habría cazado el fallo del margen). Las comprobaciones que leían el nombre del test en `<caption>` ahora lo leen en el título del plegable, y las que comparaban textos de cabecera lo hacen sin distinguir mayúsculas, porque ahora van en versalitas. 220 de navegador (antes 218), 1384 unitarias, 6 de migración.

## 154. Seis cambios del 26/11/2026 (10i-0.15.0)
- **Comparar dos medidas, sin análisis estadístico.** Fuera el valor de p, el intervalo de confianza, el cambio mínimo detectable y el cambio mínimo importante (SWC), con su frase de conclusión: el usuario dice que no le aportan información útil. Quedan cinco filas: medida anterior, medida posterior, **diferencia entre las dos**, **diferencia con el Personal Average** y **diferencia con el Personal Best**, cada una en unidades y en porcentaje. `cambio.js` y su prueba se eliminan: era el único sitio que los usaba.
- **Asimetrías, tests de carga: solo %BW**, igual que en Déficits. Lo había visto el usuario: la carga en kilos, el 1RM estimado y el %PIMA se calculan desde la misma medida, así que su asimetría es **idéntica** y la tabla repetía la misma fila con tres nombres. Una comprobación nueva lo fija: la asimetría del %BW tiene que ser la misma que la de los kilos, y Asimetrías solo lista la primera.
- **«Benchmark-Contextualized Positioning» pasa a ir justo después de «Interlimb Asymmetry Over Time»** en la pantalla de cada test (antes iba detrás de Normative Benchmarking).
- **Targets eliminados de todo el dashboard, con sus datos** (decisión expresa del usuario, con la advertencia de que no tiene vuelta atrás). Se van el cuadro de edición, el alta rápida, la línea y la bandera de los gráficos, la marca de la escala, el icono, el color de la paleta y el módulo `targets.js`. El **esquema de la base sube a 8** y borra la tabla `targets`; la prueba de migración comprueba que desaparece **esa y solo esa** (21 tablas después, con los datos de antes intactos).
- **Normative Benchmarking:**
  - Fuera el selector **«La Liga reference»**: el percentil de toda La Liga y el de la **posición principal del jugador** se enseñan ahora **los dos a la vez**, cada uno en su fila. Si el jugador no tiene posición principal, la fila lo dice en una sola celda.
  - Fuera el selector de **«Variable»** y el rango **«Desde/Hasta»** de la fila de filtros: la variable se elige en los cuadros de referencias y el rango de fechas no se usaba. Se conserva el selector de protocolo en los tests que lo tienen.
  - Rótulos de fila definitivos: Value (% change vs …) · La Liga percentile · La Liga (position) percentile · Premier League percentile · Natera benchmarks · Asymmetry · Asymmetry (La Liga percentile).
- **El listado de sesiones pasa a ser un apartado con encabezado, «Timeline».**
- **Pruebas:** tres nuevas de navegador sobre el comparador (las cinco filas, la diferencia aritmética y las filas de PA y PB) y las comprobaciones de Normative Benchmarking dejan de localizar las filas **por su posición** para hacerlo **por su rótulo**: añadir una fila ya no rompe seis comprobaciones. 1359 unitarias, 223 de navegador, 8 de migración.

## 155. «Players» y «Team-Wide Analysis» (10i-0.16.0)
- **Nombres de sección:** «Jugadores» pasa a **Players** y «Relaciones entre variables» a **Team-Wide Analysis**, en el menú, en el título y en las migas. Las rutas internas (`#jugadores`, `#relaciones`) no cambian, para no romper los enlaces guardados.
- **Dispersión con el alias del jugador** en lugar de un punto (`aliasOf`: el nombre corto, «J. BOÑAR»), para poder copiar la imagen y leerla directamente. En el análisis **dentro del jugador** cada jugador aporta varios días unidos por una línea: ahí solo se rotula el **último** punto de cada línea y los demás quedan como un punto pequeño, porque repetir el alias en cada día taparía el gráfico. El alias lleva un halo del color del fondo para que se lea sobre la rejilla.
- **Base de toda la sección: Latest / Personal Average / Personal Best.** Antes el análisis entre jugadores usaba siempre el Personal Average, sin poder cambiarlo. El valor de cada jugador se calcula con **las mismas funciones que el resto del dashboard**: `personalBestFor` (que respeta el criterio «mejor sesión» de los tests que lo tienen) para el Personal Best, la media ponderada por repeticiones para el Personal Average y la última sesión válida para Latest. En el lado «media de las dos piernas» no existe `personalBestFor`, así que ahí el PB es el mejor valor según la dirección de la variable; queda dicho en el código. En el análisis **dentro del jugador** el selector se desactiva: ahí cada observación es un día concreto, no un resumen del jugador. El resumen de población dice con qué valor se ha calculado.
- **Comparar dos medidas:** los rótulos llevan la fecha, que es lo que faltaba para saber qué se compara con qué: «Diferencia (06/03/2026) vs Personal Average», «Diferencia (06/03/2026) vs Personal Best» y, en la primera, «Diferencia (06/03/2026) vs (06/10/2025)».
- **Pruebas:** tres nuevas de navegador sobre Team-Wide Analysis (el alias escrito y ningún punto en la dispersión, las tres bases y el resumen que cambia con ellas) y la del comparador pasa a exigir la fecha en los rótulos. 1359 unitarias, 226 de navegador, 8 de migración.

## 156. Tres cuadros nuevos en Team-Wide Analysis (10i-0.17.0)
Elegidos por el usuario el 26/11/2026, con el valor de cada celda **y** el color del percentil («las dos cosas»). Los tres comparten la base (Latest / PA / PB), la población, el periodo y la exclusión de sintéticos del cuadro «Selección», y viven en `teamwide.js`, aparte de la pantalla.
- **Mapa de calor de percentiles.** Una fila por jugador y una columna por variable y pierna del test elegido: el número es el valor en sus unidades y el color, la banda del percentil de La Liga; debajo va el percentil escrito, porque **el color nunca es el único canal**. Los jugadores se ordenan del percentil medio más bajo al más alto: es una pantalla de cribado, lo que hay que mirar primero va arriba.
- **Ranking de la plantilla en una variable.** Una barra por jugador con su alias, el mejor arriba **según la dirección de la variable** (no siempre es «más alto»), el valor y el percentil escritos al final de la barra, y las líneas del P50 y el P75 de la referencia.
- **Matriz de correlaciones.** Spearman ρ entre cada variable de un test (filas) y cada una de otro (columnas); con el mismo test en los dos selectores sale la matriz del test consigo mismo. Las celdas por debajo de la muestra mínima no se calculan y dicen cuántos jugadores hay.
- **No se ofrece el lado «media de las dos piernas»** en estos tres cuadros: la referencia de percentiles junta izquierda y derecha, así que el percentil de una media no sería comparable con el que enseña el resto del dashboard. Cada pierna lleva su columna.
- **Lo que vigilan las pruebas** (`prueba-teamwide.test.mjs`, 30 comprobaciones): que el valor y el percentil de cada celda del mapa de calor sean **los mismos** que muestra «Normative Benchmarking» de ese jugador, en las tres bases y en las dos piernas —es decir, que estos cuadros no sean un cálculo paralelo—, que las tres bases den de verdad valores distintos, el orden de cribado, el orden del ranking según la dirección, los cuantiles de la misma referencia, la simetría de la matriz y la exclusión de los sintéticos. Cuatro comprobaciones más de navegador. 1389 unitarias, 230 de navegador, 8 de migración.

## 157. Un solo nombre para cada cosa, y el orden cronológico (10i-0.18.0)
Lista de errores de rótulo que vio el usuario el 26/11/2026 («haz búsqueda en busca de todo este tipo de errores»). No cambia ningún cálculo: cambia **cómo se llaman las cosas** y **en qué orden se enseñan**.
- **«Personal Average» y «Personal Best», siempre con el nombre completo.** Desaparecen «PA» y «PB» de la pantalla: selector de capas y cuadro del Composite, escala de Benchmark-Contextualized Positioning, filas del comparador de dos medidas y rótulos de Asimetrías. La escala de percentiles calcula ahora su margen izquierdo a partir del rótulo más largo, porque con el nombre completo el texto se salía del gráfico.
- **Las referencias con fecha, siempre cronológicas, la más antigua a la izquierda:** leyenda del radar, columnas de la tabla «Original values and normalisation» y también la **lista de filtros** de referencias (antes: última medida, PA, PB, primera medida; ahora la primera medida abre la fila). `ordenCronologico` solo mueve las que llevan fecha; las demás se quedan donde estaban.
- **La referencia posicional se llama igual en todo el dashboard: «P50 La Liga (External Midfielder)».** Antes había tres nombres para la misma línea: «P50 posicional» en el filtro del Composite, «P50 External Midfielder» en su leyenda y «P50 La Liga by position» en el radar del test. Una sola función (`etiquetaRefPos`) compone el rótulo; sin posición principal dice «(by position)» y nunca «posición» en español.
- **Normative Benchmarking:** la fila del percentil por posición dice el nombre de la posición —«La Liga External Midfielder percentile»— con el mismo tipo y tamaño que las demás filas; sin posición asignada, «La Liga (position) percentile».
- **Radar con «Zoom the radius to the data range»: el título del centro sale ARRIBA siempre.** Al ampliar el radio los polígonos pasan por el centro, así que cualquier título dentro queda encima de las líneas aunque el cálculo del hueco diga que cabe: era el caso de «Drop Jump 30 cm», que salía encogido y pisado. El gráfico crece en alto para dejarle sitio, no se encoge.
- **Los gráficos «Longitudinal Performance Relative to Benchmarks» usan la escala de toda la base de datos.** El eje va del valor **mínimo** al **máximo** que ha registrado cualquier jugador en ese test (`rangoGlobal`, sin sintéticos y sin filtros), igual que ya hacía Benchmark-Contextualized Positioning. Antes el eje se ajustaba solo a los datos del jugador y una diferencia del 2 % llenaba la pantalla: parecía un cambio enorme. Si el valor del jugador se sale de ese rango, la escala se amplía para mostrarlo.
- **Pruebas:** `rangoGlobal` y `ordenCronologico` con sus casos límite (sin datos, un solo valor, referencias sin fecha), el nombre único de la referencia posicional, y tres de navegador: el título del radar ampliado ni se encoge ni se solapa, el rótulo de la escala no pisa la barra y los nombres completos en Asimetrías. Se corrigió además un **fallo de la propia prueba**: medía los solapamientos con `getBBox`, que no cuenta la traslación del grupo del gráfico, y daba por bueno un título encogido dentro del polígono. 1398 unitarias, 234 de navegador, 8 de migración.
- **Dos decisiones del usuario sobre esta misma tanda (26/11/2026):** en la escala de Benchmark-Contextualized Positioning los marcadores **siguen abreviados** (`P50 pos.` / `P75 pos.`), porque el nombre completo pisaría los valores vecinos y el filtro de esa pantalla ya lo dice entero; y el **Timeline de sesiones se queda de más reciente a más antigua** — la regla cronológica («la más antigua a la izquierda») es para leyendas y columnas horizontales, no para el listado vertical de sesiones.

## 158. «Hip»: exploración clínica de la cadera en NME (10i-0.19.0)
Tercer sub-apartado de NME, a partir del Excel «GENERICO.xlsx» del usuario (27/11/2026). Es el primer bloque del dashboard que **no se evalúa por percentil**: son grados clínicos ordinales y un test dicotómico, no medidas comparables entre jugadores.
- **Siete variables** (`catalogo-inicial.js`, siembra 20): impingement (L/R), rotación interna y externa de cadera en **supino** y en **prono** (L/R cada una), flexión de cadera (L/R) y **Bent Knee Over, un único valor bilateral** —así está en su Excel y así lo confirmó: no se anota por pierna—.
- **Escala 0 a 3 y solo enteros**, confirmado por el usuario: 0 sin déficit, 1 leve, 2 moderada, 3 severa. **No existe el 4 ni los medios puntos.** El 0,5 que trae su Excel (PORTU) **no se importa**: se señala con su fila y su columna y el resto de la fila sí entra. Impingement: «+» positivo, «✓» negativo, celda vacía = no explorado (nunca 0).
- **Déficits**: entran los **impingement positivos** y todo **rango articular ≥ 2** (decisión del usuario: «todo lo que sea ≥ 2», no solo el 2 y el 3, para que un 2,5 o un 4 imposibles no se cuelen sin avisar). En las **rotaciones** se anota el origen según la postura: supino → *compromiso articular*; prono → *origen muscular*. La flexión y el Bent Knee Over **no llevan anotación de origen** (decisión expresa). Se mira siempre la **última valoración**, con su fecha, al margen del selector Latest / Personal Average / Personal Best: un grado clínico es la foto de un día, no una media ni un «mejor». El bloque va aparte, con su propia tabla (hallazgo, test, lado, grado, anotación), sin columna de percentil ni de comparación.
- **Una anotación de texto libre por valoración** (por fecha, no por test ni por pierna): se escribe en el alta manual o en la propia importación y se enseña en Déficits.
- **Fuera de los percentiles y de las asimetrías, a propósito**: las variables van sin dirección «mejor/peor», marcadas como excluidas de asimetrías y del déficit por percentil, y el cuadro «Normative Benchmarking» **no se dibuja** para ellas. Un percentil de La Liga sobre un juicio clínico ordinal no significa nada y se leería como si lo significara. La migración del catálogo, que asigna «más alto es mejor» a las variables sin dirección, las deja en paz: hay una comprobación que lo vigila.
- **Alta manual con desplegables** en lugar de casillas numéricas: cada grado se elige con su texto («2 · Limitación moderada»), así no se puede escribir un valor que la escala no admite y no hay que recordar qué significa cada número. «Sin explorar» no guarda nada.
- **Importación** (`hip-excel.js`, pestaña «Exploración de cadera (Excel)»): lee la cabecera de **tres filas con celdas combinadas** arrastrando los grupos y las posturas hacia la derecha, vincula los nombres con los jugadores con las mismas reglas que el resto de importaciones (candidatos, alias, nada en silencio), pide una fecha para toda la importación y enseña **los valores leídos de cada fila** antes de guardar, para poder comprobarlos de un vistazo. Se acepta además la grafía «IMPIGMENT» del libro; en el dashboard la variable se llama «IMPINGEMENT».
- **Una sola regla de validación**: `validarValorEscala` vive en `hip.js` y la usan tanto el alta manual como el importador. No hay dos sitios que puedan discrepar.
- **Pruebas**: `prueba-hip.test.mjs` (65 comprobaciones: la escala y sus rechazos, los símbolos, la postura y el origen, la regla de ≥ 2, que una pierna sin explorar no cuenta como 0, que se mira la última valoración y no una media, la cabecera combinada del Excel, el 0,5 y el 4 señalados sin romper el resto de la fila, y que lo importado da exactamente el mismo déficit que la ficha) y 14 de navegador (el bloque en Déficits con sus cinco hallazgos y sus anotaciones, los desplegables y el espacio de texto del alta manual, que no se dibuja el cuadro de percentiles, y la pestaña de importación). Se comprobó además la cadena entera en el navegador con el Excel real. 1466 unitarias, 252 de navegador, 8 de migración.

## 159. El Excel de cadera no se puede subir por el importador genérico (10i-0.19.1)
Error que dio el usuario al subir `GENERICO.xlsx` por la pestaña «Datos de tests (Excel / VALD)»: una línea de error **por celda** («“✓” no es un número», «columna 3: “+” no es un número»…). Aquel importador exige números y el fichero trae símbolos y grados, así que parecía que el fichero estuviera mal cuando lo que estaba mal era la puerta de entrada. Tres cierres:
- Los tests cuyas variables llevan **escala cerrada** ya no aparecen en la lista de tests de ese importador, y sus variables no se pueden asignar a ninguna columna. El resto de NME (Jurdan, Toe-Touch) sigue igual.
- Al cargar un fichero cuya cabecera contiene «impigment / impingement», «hip internal/external rotation» o «bent knee», la pantalla avisa en el acto y **dice a qué pestaña ir**, en lugar de dejar pelear con el mapeo.
- Pruebas: en `prueba-hip.test.mjs`, que el test «Hip» no está en la lista del importador genérico, que ninguna de sus variables es asignable y que los demás tests de NME sí siguen estando; y de navegador, que el aviso sale al cargar ese Excel en la pestaña equivocada.

## 160. La exploración de cadera, en rejilla (10i-0.19.2)
Pedido del usuario (28/11/2026) al ver el alta manual como una lista de trece casillas sueltas.
- **Una sola rejilla para escribir y para ver**: cinco filas (impingement, rotación interna, rotación externa, flexión, bent knee over) y cuatro columnas de valor (izquierda / derecha en **supino**, izquierda / derecha en **prono**). La estructura vive en `FILAS_REJILLA` (`hip.js`), así que la pantalla de escritura y la de lectura no pueden separarse. Los tests que se anotan en una sola postura marcan las dos últimas columnas como «no aplica», y el bent knee over ocupa una celda única, bilateral. Cabe entera en pantalla sin desplazarse.
- **Enter pasa a la celda siguiente** en orden de lectura y, tras la última, al cuadro de anotación. Dentro de un formulario, Enter en un desplegable lo enviaría, así que se corta y se mueve el foco a mano. Con el desplegable enfocado se puede teclear el grado (0–3) y pulsar Enter: la exploración se anota seguida, sin tocar el ratón.
- **La tabla de la valoración es la primera sección** de NME → Hip, con desplegable para elegir la fecha cuando hay varias, la escala explicada debajo y la anotación de texto. En **negrita y con una marca lateral**, los valores que salen en Déficits (impingement positivo, rango articular ≥ 2), con la misma función `esHallazgo` que usa Déficits: lo que se ve marcado aquí es exactamente lo que sale allí.
- **Fuera de NME → Hip**: «Interlimb Asymmetry Over Time» y «Benchmark-Contextualized Positioning» (pedido del usuario; la asimetría entre dos grados clínicos no es un porcentaje y la escala de percentiles no aplica). Se quitan además los **filtros de referencia** del gráfico longitudinal (P50/P75 de La Liga y de la Premier), que eran del mismo tipo: se conserva el gráfico, que sí sirve para ver cómo evoluciona el grado entre valoraciones.
- Pruebas de navegador nuevas: la rejilla tiene cinco filas con su cabecera y sus «no aplica», el recorrido completo con Enter acaba en la anotación y no envía el formulario a medias, la tabla de la valoración es la primera sección, no están las dos secciones retiradas, los cinco hallazgos se marcan y al cambiar de fecha cambia la tabla.

## 161. Color en la exploración de cadera y nuevo test de tobillo (10i-0.20.0)
Dos peticiones del usuario del 28/11/2026, con su Excel de tobillo delante.

**Código de color en NME → Hip.** Los grados se pintan con las MISMAS bandas que ya usa el resto del dashboard (`.band-*`, nada de una segunda paleta): **0 verde, 1 amarillo, 2 naranja, 3 rojo**, e **impingement positivo rojo y negativo verde** (lo segundo lo confirmó el usuario; no venía en su mensaje). El color sale de `bandaDeGrado` (`hip.js`), así que lo que se ve coloreado en la ficha es exactamente lo que el criterio manda a Déficits.

**«Weight Bearing Ankle Dorsiflexion», cuarto sub-apartado de NME** (siembra de catálogo 21). Es el test de la estocada en carga, medido en **centímetros**, no un grado cerrado; aun así se evalúa **por criterio y no por percentil de La Liga** (decisión del usuario), igual que la cadera: sin dirección «mejor/peor», fuera de Asimetrías, sin «Normative Benchmarking» ni «Benchmark-Contextualized Positioning», y sin filtros de referencia en el gráfico longitudinal.
- **Cortes de color** (`tobillo.js`): rojo por debajo de 7 cm · naranja de 7 a menos de 9 · amarillo de 9 a menos de 10 · verde de 10 en adelante. Los que dio el usuario se solapaban («9 cm amarillo» y «7-9 naranja» a la vez); se le preguntó y eligió esta lectura, con el **10 exacto en verde**.
- **Déficits**: cada pierna **por debajo de 9 cm**, y la **asimetría a partir de 2 cm** de diferencia. Dijo «asimetría en grados», pero su Excel solo trae centímetros y el umbral que dio también es en centímetros: preguntado, confirmó **diferencia en centímetros**, no porcentaje. Por eso este test NO usa la asimetría porcentual del resto del dashboard. La fila de asimetría dice además **qué pierna se queda corta**.
- **Se anota y se ve como la cadera**: rejilla con Enter de celda en celda, anotación de texto por valoración, tabla de lectura con color como primera sección de la página y desplegable de fecha cuando hay varias.
- **Validación**: distancia negativa o mayor de 40 cm se rechazan con su motivo, en el mismo sitio que la escala de cadera (`validarValorEscala`), así que el alta manual y el importador no pueden discrepar. Los decimales sí se admiten: 12,5 cm es un valor normal de este test.

**Un solo lector de Excel para las dos hojas.** El importador reconoce **solo** el fichero que se le da: se probó con el Excel real del usuario y detecta la hoja de tobillo («47 filas con nombre», tres jugadores sin datos omitidos). Se corrigió de paso una trampa: el grupo «HIP FLEXION» se buscaba con `/flexion/`, que también casaba con «ANKLE DORSIFLEXION» y hacía que la hoja de tobillo se leyera como si fuera de cadera. Ahora es `/hip\s*flexion/`, con una prueba que lo vigila.

**Pruebas**: `prueba-tobillo.test.mjs` (56 comprobaciones: los doce casos de los cortes, incluidos los bordes 6,99 / 7 / 8,99 / 9 / 9,99 / 10; la asimetría y la pierna corta; el 9/9 que NO entra y el 11/9 de 2 cm exactos que SÍ; una sola pierna medida; el rechazo de valores imposibles; la detección de hoja y que lo importado da el mismo déficit que la ficha) y 13 de navegador. 1525 unitarias, 284 de navegador, 8 de migración.

## 162. «Passive Ely's Test», NME en dos columnas y correlación con el Jurdan (10i-0.21.0)
Tanda del 28/11/2026, con el Excel de Ely's del usuario delante.

**NME en dos columnas**: *Flexibility* (Jurdan Test, Toe-Touch Test, Passive Ely's Test) y *Range of Motion* (Hip, Weight Bearing Ankle Dorsiflexion). Es solo agrupación de pantalla (`GRUPOS_NME`), no toca el catálogo. Una prueba vigila que los cinco sub-apartados estén repartidos y ninguno se quede fuera.

**«Passive Ely's Test», quinto sub-apartado de NME** (siembra 22). Distancia talón-glúteo en centímetros. A diferencia de la cadera y del tobillo, **este sí entra en los percentiles de La Liga** y su **déficit lo decide el percentil**, como el resto del dashboard (decisión del usuario, que corrigió su primer mensaje al preguntárselo). Lleva por tanto dirección: **más centímetros es peor**. Queda fuera de la asimetría en porcentaje porque el usuario la quiere **en centímetros**, en su propio cuadro; esa diferencia se enseña pero no manda nada a Déficits.

**Texto por pierna en lugar de resultado.** En Ely's —y solo en Ely's, decisión expresa— se puede escribir un texto corto («LCA») cuando esa rodilla ha tenido una lesión y la medida no es relevante. Se guarda en `sesion.textos`, **nunca dentro de `values`**: una cadena donde el resto del dashboard espera un número sería un fallo silencioso en cada cuenta. Esa pierna se queda sin valor: fuera del percentil (una prueba comprueba que la referencia de La Liga tiene 12 valores a la izquierda y 13 a la derecha), fuera de la diferencia entre piernas y fuera de Déficits, pero se ve en pantalla. Máximo 40 caracteres; en los demás tests un texto sigue siendo un error.

**Correlación con el Jurdan**: en la pantalla del Toe-Touch se enseña debajo el **Jurdan hams (shin angle)**, y en la de Ely's el **Jurdan rectus femoris (fémur vs tibia)**, con su diferencia entre piernas. Se coge la valoración del Jurdan del mismo día si la hay y, si no, la más cercana en el tiempo, **diciendo la fecha**, en lugar de dar a entender que se midieron a la vez.

**Corrección del usuario**: en el dorsiflexión de tobillo, la pierna con menos centímetros no es «la más corta», sino la de **menor amplitud de flexión dorsal**. Cambiado en la ficha y en Déficits.

**Un fallo real que salió al hacerlo**: el lector de Excel calculaba el comienzo de los datos como «al menos tres filas de cabecera», que es lo que tiene la hoja de cadera. Con una cabecera de **dos** filas —tobillo y Ely's— se comía la primera fila de datos **sin decir nada**. Ahora los datos empiezan justo después de la fila de LEFT/RIGHT, con una prueba que lo vigila. Se verificó además contra los tres Excel reales del usuario: cadera 15 filas, tobillo 47, Ely's 81.

**Pruebas**: `prueba-ely.test.mjs` (35 comprobaciones) y 13 de navegador. 1561 unitarias, 297 de navegador, 8 de migración.

## 163. Color de percentil en las tablas de correlación de NME (10i-0.21.1)
Tres correcciones del usuario sobre lo entregado ayer (29/11/2026).
- **Cada dato se pinta con el color de su percentil de La Liga**, en las dos tablas (Toe-Touch y Passive Ely's) y también en la fila del Jurdan. No es un color nuevo: sale de `referenciaPlantilla` + `evaluate`, exactamente el mismo percentil que enseña «Normative Benchmarking», con los dos lados en la misma distribución y el jugador fuera de su propia referencia. **Sin muestra suficiente no se pinta**: un color sin respaldo es peor que ninguno. Una prueba de navegador compara el color de la tabla con el que enseña Normative Benchmarking para el mismo valor, para que no puedan separarse.
- **La pierna la dice la columna**: izquierda en «Left», derecha en «Right». Ahora que el color significa percentil, la posición es lo único que distingue una pierna de otra. El valor **bilateral** del Toe-Touch ya no se centra entre las dos columnas (parecía de la derecha): ocupa las dos, alineado a la izquierda y con la palabra «bilateral» al lado.
- **Si no hay medida del Jurdan de la misma fecha, se usa la última**, no la más cercana en el tiempo: con la regla anterior se podía estar enseñando una medida vieja habiendo otra más reciente. Se sigue diciendo la fecha cuando no coincide.

## 164. Asimetrías de NME, umbrales nuevos e importación de antropometrías (10i-0.22.0)
Tanda del 29/11/2026.

**Bloque Hip de Déficits, sin columna de anotación.** El origen se dice en el propio grado: «2 · Limitación moderada **articular**» (supino) o «… **muscular**» (prono). La flexión y el bent knee over siguen sin origen. La explicación larga se conserva como título emergente de la celda.

**Asimetrías de NME en diferencia absoluta.** Todos los tests de NME menos el Toe-Touch (que no tiene dos piernas) entran ahora en la pestaña «Asimetrías», y lo hacen en **diferencia absoluta**, no en porcentaje: Jurdan en grados, Ely's y tobillo en centímetros, cadera en puntos de su escala. Un «33 % de asimetría» entre un grado 1 y un grado 2 no significa nada clínicamente. El reconocimiento no va por nombre sino por lo que la variable lleva escrita en el catálogo (`escala`, `textoPorLado`), así que no hay dos listas que puedan separarse; los grados (°) del Jurdan ya iban así. El **impingement** queda fuera: es dicotómico, y «positivo a la izquierda y negativo a la derecha» no es una asimetría de amplitud. Cada unidad tiene su propia escala de barras.

**Umbrales de asimetría a Déficits** (`nme-asimetrias.js`, un solo sitio): **Jurdan 10°** en cualquiera de sus variables, **Ely's 3 cm**, **tobillo 3 cm**. El del tobillo **sube de 2 a 3 cm** por indicación expresa del usuario en este mensaje. La **cadera no manda nada**: no dio umbral y no me lo invento. La asimetría del tobillo deja de salir en su bloque de valores y pasa a este, para que las tres estén juntas y con la misma regla.

**Importación del libro de antropometrías del club** (`antropometria-excel.js`, pestaña «Antropometrías (Excel)»). Lee la hoja **«BDD ANTROPOMETRIES»** —se reconoce sola— con FECHA, NOM, ALTURA (m) y los diez perímetros.
- Los **perímetros** se guardan como sesiones del test «Perímetros» **con su fecha**; los cinco nombres de la hoja coinciden uno a uno con los del catálogo.
- La **altura** viene en metros y se guarda en centímetros: es la **definitiva** y sobrescribe cualquier otra. Si un jugador trae varias alturas distintas, manda la de la fecha más reciente y la pantalla avisa de cuántas había (en el fichero real: 13 jugadores).
- Antes de escribir, la pantalla **pregunta** qué hacer con lo anterior de esos jugadores: conservarlo o **borrar sus perímetros y su historial de alturas**. Si se borra, se dice cuántos registros y los demás jugadores no se tocan.
- **Donde no hay dato, no se guarda nada**: una celda vacía nunca es un 0. Un valor que no es un número, una altura fuera de 1,3–2,3 m o un perímetro fuera de 15–90 cm se señalan con su fila y no se importan. No se importan la temporada (ya está en la fecha) ni la lateralidad (el dashboard no guarda todavía el pie dominante); se dice en pantalla para que no parezca que se han perdido.
- Probado con el fichero real: 526 filas, 524 con dato, 53 jugadores, 2 filas sin fecha señaladas, y la importación verificada en el navegador de punta a punta.

**Pruebas**: `prueba-nme-asimetrias.test.mjs` (28) y `prueba-antropometria.test.mjs` (30), más 9 de navegador. 1620 unitarias, 313 de navegador, 8 de migración.

## 165. Iso-push frente a los perímetros, ratio knee ÷ ankle y limpieza de tablas (10i-0.23.0)
Tanda del 29/11/2026 (segunda del día).

**«Strength vs. Perimeters» en Knee y Ankle Iso-Push.** Cuadro nuevo entre «Benchmark-Contextualized Positioning» y «Timeline», con la misma forma que la tabla del Passive Ely's: una fila por medida, la izquierda en su columna y la derecha en la suya, y el color de la celda es el percentil. Arriba, la **medida relativa al peso** del iso-push (Peak Force relativo (BW), elegida por el usuario); debajo, los perímetros del mismo segmento — **muslo** en el knee (middle thight, 10 cm above patella, 5 cm above patella) y **gemelo** en el ankle (maximum calf). Cada celda enseña el percentil y, en pequeño, el valor con el que se ha calculado, y cada fila lleva su propia fecha: el iso-push y los perímetros casi nunca se miden el mismo día. El percentil sale de `referenciaPlantilla`, la misma función que «Normative Benchmarking», así que no puede salir distinto aquí que allí. Se usa la base que esté elegida arriba (Latest / Personal Average / Personal Best); con Personal Best los perímetros salen vacíos, porque **no existe un perímetro «mejor»**.

**El color de un perímetro no significa «bueno».** Los perímetros van sin dirección en el catálogo, a propósito: un muslo más grueso no es un muslo mejor. Su color indica solo **dónde cae el jugador en la plantilla**. Está escrito en la nota del cuadro, porque un verde al lado de un verde de fuerza se lee solo como «bien» si nadie lo advierte. La lectura útil es la comparación entre filas y entre piernas; es descriptivo y no sustituye a una ecografía ni a una DEXA.

**«Knee : Ankle Iso-Push Ratio».** Justo antes de «Timeline», en las dos pantallas y con el mismo número en ambas. Medida relativa (BW) del knee ÷ medida relativa (BW) del ankle, **pierna por pierna**; las dos están en múltiplos del peso, así que el cociente no tiene unidad. De cada test se usa el **Personal Average** de esa pierna, como en el DSI: los dos iso-push casi nunca se miden el mismo día y emparejar dos «últimas sesiones» separadas por meses daría un cociente que no describe a nadie. El color es el percentil del ratio en la plantilla y dice **posición, no calidad**: ni el usuario ni la bibliografía han fijado un valor óptimo para este cociente. Si falta una de las dos medidas, la celda se queda vacía y dice cuál falta; un ankle de 0 no se divide.

**Hip assessment.** El texto explicativo pasa a desplegable, como el resto. El grado se lee igual que en Déficits, con el origen dentro: «2 · Limitación moderada **articular**» / «**muscular**», solo en las rotaciones. Y se **unifica el color de línea**: la marca del hallazgo iba en `currentColor`, el color del texto de cada banda, así que salía **blanca sobre el rojo** y oscura sobre el amarillo — una línea distinta en cada celda. Ahora es la misma línea que separa las filas (`--line`); el hallazgo se sigue distinguiendo por la negrita y por el color de la celda.

**«Menor flexibilidad en la X» en Ely's y Toe-Touch.** La diferencia entre piernas deja de decir cuál es «mayor» (un número mayor no significa lo mismo en un ángulo que en una distancia) y dice cuál tiene menos flexibilidad. El sentido de cada variable lo dio el usuario y vive en un solo sitio (`ely.js`): **hams, rectus femoris y jurdan results, más grados = más flexible; psoas, más grados = menos flexible; Ely's, más centímetros = menos flexible**. En una variable sin sentido declarado no se escribe un lado: decir el lado equivocado sería peor que no decirlo.

**Dos columnas fuera, por redundantes** (pedido del usuario): «Detalle» en el bloque de dorsiflexión de tobillo de Déficits (decía «por debajo de 9 cm (naranja)», que es lo que ya dicen el criterio y el color) y «Diferencia» en el bloque de asimetrías de NME (con las dos medidas delante, la resta la hace el lector; y la fila solo está ahí porque supera el umbral, que se escribe debajo). En los dos casos el texto se conserva como título emergente de la celda.

**Eje de «Longitudinal Performance Relative to Benchmarks».** La regla no cambia, pero deja de estar suelta dentro de la pantalla: pasa a `ejeLongitudinal` (percentiles.js) con sus pruebas, porque una regla que no se puede probar no se puede garantizar. Sigue siendo: **tope superior = el mejor resultado registrado en toda la base** para esa variable y **tope inferior = el más bajo registrado**, no los de ese jugador; se amplía si una línea de referencia dibujada cae fuera, y se deja un 6 % de margen para que los extremos no queden pegados al borde. Es una sola función y esta pantalla es la única que dibuja ese gráfico, así que vale para todos los tests, NME incluido.

Al quitar esa columna quedó a la vista que las dos celdas de medida del bloque de asimetrías de NME pintaban el número **en crudo** («10.5 cm»): pasan a escribirse con coma decimal, como el resto del dashboard.

**Textos explicativos plegados en todo NME.** Además del Hip, se pliegan los del Passive Ely's, el Toe-Touch y la dorsiflexión de tobillo, y los dos cuadros nuevos nacen ya plegados. **No se pliega** el aviso de que falta la medida del Jurdan para correlacionar: eso no es una explicación, es la razón de que la tabla tenga una fila menos, y escondido no se vería.

**Pruebas**: `prueba-iso-perimetros.test.mjs` (55 comprobaciones nuevas), 4 más en `prueba-nme-asimetrias.test.mjs` y 18 de navegador. 1679 unitarias, 335 de navegador, 8 de migración, todas en verde.

## 166. Relleno entre piernas en el gráfico longitudinal (10i-0.24.0)
Pedido del usuario el 29/11/2026, con una imagen de referencia: en «Longitudinal Performance Relative to Benchmarks», el hueco entre las dos piernas se **rellena con el color de la que va por encima**, en tono suave. Donde la izquierda domina, azul; donde domina la derecha, naranja. Es una sola superficie entre las dos líneas, no dos áreas apiladas: se monta sobre la serie de la izquierda con la de la derecha como objetivo (`fill.target`), y `above`/`below` deciden el color de cada tramo. Los índices se buscan **por el lado** y no por su posición en el array, porque entre una serie y otra puede haberse colado la de las sesiones excluidas.

**Transparencia, no un color sólido más claro.** El relleno es el mismo color de la pierna al 18 % (`colorLadoSuave`, un solo sitio): así la rejilla y la línea de la otra pierna se siguen viendo a través. Con un relleno opaco el gráfico se convierte en un mosaico y las líneas dejan de leerse, que es justo lo contrario de lo que se busca.

**Hubo que ampliar el paquete de librerías.** El relleno entre series lo hace el plugin `Filler` de Chart.js, que no estaba registrado (el paquete lleva solo lo necesario, D20): sin registrarlo, la opción `fill` se ignora **en silencio**, sin error ni aviso. Se añade a `libs-fuente.js` y se recompila `libs.js` (+7 KB). Misma versión de Chart.js, 4.6.1.

**Cómo se comprueba.** No basta con mirar que haya color: si los dos colores estuvieran cambiados, seguiría habiendo azul y naranja. La prueba de navegador busca en la propia base **dos** variables de dos piernas, una en la que la izquierda va siempre por encima y otra en la que va siempre la derecha, y lee los píxeles del lienzo: cada una tiene que teñirse de un solo color, y las líneas tienen que seguir a pleno color por encima del relleno. El lienzo es transparente, así que la línea (alfa 255) y el relleno (alfa ≈ 46) se distinguen por la transparencia; mirar el píxel ya mezclado no valdría, porque el fondo lo pone el CSS. Para que la franja se vea, los datos sintéticos del Ankle Iso-Push pasan a tener tres sesiones y una separación mayor entre piernas.

**Pruebas**: 4 nuevas en `prueba-colores.test.mjs` y 9 de navegador. 1683 unitarias, 344 de navegador, 8 de migración, todas en verde.

## 167. NME en un solo bloque, orden de los grupos, criterio del ratio y «todos los jugadores» (10i-0.25.0)
Cuarta tanda del 29/11/2026, sobre cuatro capturas del usuario.

**Déficits: NME en UN bloque y cada test una sola vez.** Había cuatro bloques —«NME», «NME · Exploración de cadera», «NME · Dorsiflexión de tobillo» y «NME · Asimetrías»— y un mismo test podía salir en dos: el Jurdan aparecía arriba por percentil 28 y otra vez abajo por 11° de diferencia entre piernas. Ahora hay un solo bloque «NME», con los dos grupos del usuario dentro (Flexibility y Range of Motion) y **un apartado por test**, y debajo de cada test van sus hallazgos, **una tabla por criterio**, con el criterio escrito encima: «Por percentil de La Liga igual o inferior a N», «Por criterio clínico · valoración del …», «Por diferencia entre piernas · …». No se mezclan en una sola tabla porque no son lo mismo —un percentil dice dónde cae en La Liga; un grado clínico o una diferencia en grados no dependen de nadie más— y mezclarlas obligaría a inventar columnas vacías.

**Asimetrías y Déficits: los apartados de NME son los grupos del usuario.** En el catálogo, cada test de NME tiene una manifestación con su mismo nombre, así que salía un apartado por test y, además, en el orden en que estuvieran creados: jurdan, hip, ely's, tobillo, mezclados. Ahora el apartado es el grupo (Flexibility, Range of Motion), en su orden, y dentro los tests en el orden en que el usuario los listó. `grupoNme` y `ordenNme` viven en `catalogo-inicial.js`, junto a `GRUPOS_NME`, y los comparten las tres pantallas (menú, Asimetrías y Déficits) para que no puedan discrepar.

**El ratio knee ÷ ankle pasa a colorearse por criterio, no por percentil.** Cortes dados por el usuario: **verde ≥ 1,50 · amarillo 1,35–1,49 · naranja 1,25–1,34 · rojo < 1,25**. Se escriben con el límite inferior cerrado y el superior abierto para que no quede ningún hueco (un 1,345 tiene que caer en algún sitio); con esa lectura 1,34 sigue siendo naranja y 1,49 sigue siendo amarillo, que es lo que él escribió. **No es un estándar publicado**: son cortes de trabajo suyos, derivados en otra conversación a partir de unos rangos de «normal» y «good» que no se han podido contrastar aquí. Por eso viven en un solo sitio (`TRAMOS_RATIO`) y están escritos como tales en la pantalla. El percentil del ratio en la plantilla se sigue calculando y aparece al pasar el ratón, pero ya no decide el color.

**«Ratio knee ÷ ankle iso-push · todos los jugadores».** Pantalla nueva en `#ratio-knee-ankle`, hermana de «DSI y EUR · todos los jugadores» y con su mismo patrón: un jugador por fila, el ratio de cada pierna con el color de su criterio, orden por jugador o por ratio, exportación a CSV y migas de pan de vuelta a la ficha. Enlace «Ver todos los jugadores» desde el cuadro del ratio. Usa las mismas funciones que la ficha, así que un jugador no puede tener dos números distintos según dónde se mire; la prueba de navegador lo comprueba comparando las dos pantallas. A diferencia de los percentiles, aquí **sí** salen los jugadores sintéticos: es la lista de la plantilla, no una referencia estadística.

**Un fallo de CSS que salió de camino.** El resaltado de la fila bajo el ratón (`tbody tr:hover > td`) borraba el color de banda de la celda. Estaba corregido, pero **test a test**, nombrando dos tablas concretas; la tabla nueva no estaba cubierta y perdía el color. Ahora la corrección va por la clase de la banda y no por el nombre de la tabla, así que vale para cualquier tabla, también las que se hagan más adelante.

**Pruebas**: 23 unitarias nuevas (criterio del ratio y sus bordes, ratio de toda la plantilla, orden, grupos de NME) y 21 de navegador. 1706 unitarias, 362 de navegador, 8 de migración, todas en verde.

## 168. 1RM estimado, potencia óptima con su unidad, segunda opinión por ecuación de grupo y superposición de fechas (10i-0.26.0)

**De dónde viene.** El usuario trajo su perfil de back squat y el de un compañero, calculado por otro sitio con los mismos datos, y los números no se parecían: Fo 215,0 kg frente a L0 212,9 kg, Vo 1,505 frente a 1,515 m/s, y sobre todo «potencia óptima» 80,9 frente a 106,4. Preguntó dónde estaba el error.

**No había ningún error de cálculo, en ninguno de los dos.** Las dos diferencias tienen explicación exacta:

1. **Fo y Vo.** Los dos ajustan una recta a las mismas 8 cargas, pero por ejes contrarios: aquí `v = a·L + b` (velocidad en función de la carga) y allí `L = a + b·v`. Con datos perfectos darían lo mismo; con datos reales no, y la distancia depende solo del R². De hecho **la razón entre las dos pendientes es exactamente el R²** (0,9837), y eso explica el 1 % de diferencia en Fo y el 0,65 % en Vo. Ninguna de las dos es «la buena»: se mantiene la de siempre (`v = a·L + b`) porque es la que usa el Excel del usuario y la que permite leer la carga a una velocidad dada, que es lo que hace falta para el 1RM.
2. **80,9 frente a 106,4.** No son el mismo concepto. **106,4 kg es una carga** (Fo ÷ 2, la carga a la que se alcanza la potencia máxima) y **80,9 es una potencia** (Fo × Vo ÷ 4, en kg·m/s; multiplicada por g son 793 W). El fallo real estaba en este panel: el número salía **sin unidad**, y un 80,9 sin unidad al lado de unos kilos se lee como kilos. Ahora salen los tres: `80,9 kg·m/s = 793 W · con 107,5 kg a 0,75 m/s`.

**1RM estimado, por dos caminos a la vez.** El usuario pidió verlo, y se calcula de las dos maneras que existen, con la discrepancia a la vista, porque esa discrepancia es información:

- **Por la recta del propio jugador**: la carga que su recta predice a la **velocidad mínima (MVT)** del ejercicio. Con la MVT por defecto de media sentadilla (0,33 m/s) salen **167,9 kg**. Es el mismo número que ya daba la FDM a 0,33 m/s: la FDM de este panel **ya era** un 1RM estimado, solo que sin llamarse así.
- **Por la ecuación de grupo**: cada carga del test se convierte en un %1RM con la ecuación publicada del ejercicio, y cada una implica un 1RM. Salen **162,5 kg** de media, con las 8 cargas de acuerdo en un margen de 16,7 kg. Los dos métodos concuerdan **dentro del 3 %**.

**El ejercicio de referencia es un ajuste, no una constante escondida.** El usuario confirmó que su protocolo es **media sentadilla o paralela**, no sentadilla profunda, y eso cambia el resultado por completo. Con la ecuación de media sentadilla de **Conceição et al. 2016** (`load = −80,372·VMP + 125,19`, R² 0,96; DOI 10.1080/02640414.2015.1090010) salen los 162,5 kg con 16,7 kg de dispersión. Con la cuadrática de sentadilla profunda de **Sánchez-Medina et al. 2017** (`−5,961·v² − 50,71·v + 117,0`; DOI 10.1055/s-0043-102933) saldrían **126,9 kg con 51,9 kg de dispersión**: un 32 % de discrepancia con su propia recta. Es decir, **el «déficit con cargas ligeras» que marcaban los dos paneles era en buena parte un artefacto de usar la referencia equivocada**. Por eso la referencia es un ajuste visible (`fvEjercicioRef`), cada ejercicio lleva su MVT, su fuente, su DOI y su protocolo escritos al lado, y **la propia dispersión entre cargas sirve de detector**: cuando la referencia no es la del test, las 8 cargas dejan de ponerse de acuerdo y se avisa a partir del 10 % de diferencia entre métodos.

**Dos salvedades que el usuario debe conocer**, porque afectan a cómo leer el número:

- El **resumen** del artículo de Conceição da unas desviaciones típicas (0,29 ± 0,05 y 0,21 ± 0,06) que **no coinciden** con las del cuerpo del artículo y la Tabla 1 (0,30 ± 0,04 · 0,33 ± 0,04 · 0,21 ± 0,04). Se han tomado **las de la Tabla 1**, que es la fuente primaria.
- Su protocolo incluía **pausa de 3–4 s** entre la bajada y la subida, con n = 15. Si el test del usuario se hace **sin pausa**, las velocidades salen más altas para la misma carga y la ecuación **subestima** el %1RM (y por tanto sobreestima el 1RM). No es motivo para no usarla, sí para no leerla al kilo.

**Percentil solo donde significa algo.** A petición del usuario, la comparación con la plantilla queda en cuatro métricas: **1RM estimado, Fo ÷ masa, Vo y potencia óptima**, todas con «más alto es mejor». **La pendiente sale de la tabla**: no tiene «mejor» ni «peor» y, al ser Vo ÷ Fo, un jugador más fuerte la tiene menor sin ser «más de fuerza», así que colorearla era inducir a error. El 1RM de todos los jugadores se calcula con **la misma MVT** —la del ejercicio, no la de cada sesión—, porque si no el percentil compararía peras con manzanas.

**Superponer fechas.** Cuando hay más de un perfil del mismo test, se pueden superponer sus curvas en el mismo gráfico, cada una con su fecha. El perfil elegido va siempre primero y en blanco; los demás, en colores claros distintos. **Los marcadores de 1RM y potencia óptima solo se dibujan para el perfil elegido**: con varias fechas a la vez el gráfico se llenaba de puntos y dejaba de leerse.

**Avisos de fiabilidad.** La carga más pesada del test del usuario (120 kg a 0,69 m/s) es solo el **71 % del 1RM estimado**, y Fo queda un **79 % por encima** de esa carga. Las dos cosas se dicen ahora en la ficha, con el aviso de que para estimar el 1RM por velocidad conviene llegar al **85–90 %**: por debajo de ahí, el 1RM es una extrapolación larga. Esto no es una opinión sobre su test, es la razón por la que los dos métodos pueden separarse.

**Pruebas**: 55 unitarias nuevas (`prueba-fv-1rm.test.mjs`, con las 8 cargas reales del usuario y los coeficientes publicados comprobados uno a uno) y 15 de navegador. **1761 unitarias, 377 de navegador, 8 de migración, todas en verde.**

## 169. Conclusiones automáticas, una sola estructura en Déficits y la dominancia por movilidad (10i-0.27.0)

**1. «Strength vs. Perimeters»: percentil de la asimetría y conclusión escrita.** Cada medida lleva ahora una **cuarta columna con el percentil de su asimetría**, con color: como «menos asimetría es mejor», un percentil bajo significa una asimetría grande para la plantilla. Es lo que pedía el usuario para poder relativizar: *un 2 % de fuerza y un 2 % de perímetro pueden ser un P40 y un P8*, la misma cifra con importancia muy distinta. El cálculo no es nuevo: es el mismo que ya usaba «Normative Benchmarking», y se ha movido a `percentiles.js` (`entradasAsimetria`) para que las dos pantallas compartan una sola cuenta en vez de tener una copia cada una.

Debajo de la tabla sale una **conclusión por perímetro**. Lo que dice —y lo que deliberadamente **no** dice— es la parte importante: **con un solo jugador no existe correlación**. Una correlación necesita una muestra; aquí hay dos números por pierna. Así que la conclusión afirma solo lo comprobable: (a) si la pierna con menos fuerza es también la de menor perímetro (**concordancia de lado**), (b) cuánto vale cada asimetría **con su percentil**, y (c) si en una misma pierna coinciden fuerza baja con perímetro bajo, o fuerza baja con perímetro alto. Cortes de «bajo» y «alto»: **P35 y P65**, los mismos del resto del dashboard. El usuario eligió expresamente esta opción —solo la ficha— frente a una pantalla de plantilla con un Spearman entre jugadores, que queda pendiente si algún día la quiere.

**2. Orientación automática del ratio knee ÷ ankle.** Regla del usuario, literal: *«Si el percentil de ankle y knee están por debajo de 35, será mejorar fuerza máxima isométrica de ambos. Una vez situados por encima de 35, será mejorar la fuerza máxima isométrica que sea deficitaria para lograr un buen ratio.»* Sale **una orientación por pierna**, con el titular en el estilo que él escribió (`Max KNEE isometric strength orientation`) y, debajo, los dos percentiles con los que se ha decidido.

Su frase dejaba dos huecos y los dos están escritos en el código, no resueltos en silencio:

- **El P35 exacto**: «por debajo» es `< 35` y «una vez situados por encima» es `≥ 35`, para que un P35 clavado caiga en algún sitio.
- **El caso mixto** (uno por debajo y otro por encima) **no estaba en su criterio**. Se resuelve dando prioridad al que está por debajo de P35 —es un déficit absoluto frente a La Liga— y **la pantalla dice que eso es una extensión**, no su regla.

Con los dos niveles por encima de P35 y el ratio por debajo de 1,50, el término que se sube es **el knee**, que es el numerador. Nunca se sugiere «bajar el ankle»: no es un objetivo de entrenamiento y su criterio no tiene techo (verde es 1,50 o más, sin límite superior).

**3. Déficits: una sola estructura para todos los criterios.** Había cuatro tablas con columnas distintas —percentil, cadera, tobillo y asimetrías de NME— y el lector tenía que reaprender dónde está cada cosa en cada bloque. Ahora todas tienen las **mismas siete columnas**: percentil, variable, lado, valor, asimetría, variación y fecha. Lo que cambia es qué columnas tienen contenido:

- **Percentil**: círculo **con** número cuando hay percentil de La Liga; círculo **solo de color** cuando el hallazgo va por criterio clínico (cadera, tobillo), que no tiene percentil; raya cuando el criterio es una diferencia entre piernas. El color nunca queda como único canal: el grado o la medida se leen en «Valor» y el círculo lleva su título emergente.
- **Cadera**: en «Variable» va el test (`hip internal rotation · supine position`) y en «Valor» el grado con su texto (`2 · Limitación moderada articular`) o `Impingement positivo`.
- **Lado**: en las filas de asimetría pone «Asimetría», con el **color del lado mejor**, y el número va en la columna «Asimetría». El usuario eligió **fila propia de asimetría** frente a repetir la diferencia en las dos filas de pierna.
- **Fecha y variación** también en los bloques clínicos: la cadera en puntos de grado y el tobillo en centímetros, siempre contra la **valoración anterior**.

De paso salió un fallo real: el comparador que ordena las valoraciones comparaba `b.time` consigo mismo (`localeCompare(String(b.time))`), así que **la hora no desempataba nunca** entre dos valoraciones del mismo día. Corregido.

**4. La dominancia, por movilidad y no por número más alto.** En las asimetrías, toda la interfaz pintaba como «dominante» el lado con el número **más alto**. En fuerza es correcto; en **movilidad** es justo al revés, y marcaba como dominante a la pierna peor. Decisión del usuario: *«el lado dominante es el que tiene mejor movilidad»*. Se invierte en **cadera** (más puntos = más limitación), **Passive Ely's** (más centímetros = menos flexible) y **jurdan psoas** (más grados = menos flexible, sentido que él mismo dio el 29/11). El resto no se toca.

La trampa, que estuvo a punto de colarse y la cazó una captura de pantalla: la **dorsiflexión de tobillo lleva escala clínica propia pero se mide en centímetros, y ahí más es mejor**. Si se mira la escala antes que el sentido del test, se invierte al revés de lo que toca. Por eso `signoDominancia` mira **primero** el sentido que el usuario dio test a test y solo después la escala, y hay una prueba unitaria dedicada a ese caso.

Queda **pendiente de decisión suya**: las variables con dirección «más bajo es mejor» fuera de NME (tiempo de contacto, contraction time, ECC decel phase duration) tienen exactamente el mismo problema. No se han tocado porque no lo ha pedido. Tampoco se ha tocado el **gráfico** de asimetría de la pantalla de evolución, por su norma de no modificar gráficos sin pedirlo: hoy sigue con el signo crudo.

**5. «Ver todos los jugadores en esta cualidad» (Composite).** Pantalla nueva en `#composite-cualidad`, hermana de «DSI y EUR» y del ratio: un jugador por fila con su **puntuación** de esa cualidad (con el color de su banda), el **percentil de esa puntuación dentro de la plantilla** y su **puesto**, ordenable y exportable a CSV, con selectores de cualidad, base y orden. Los enlaces salen debajo de la tabla del Composite, **fuera** del bloque que se exporta como imagen.

Lo importante es de dónde sale el número: se han extraído de `pages-composite.js` dos funciones (`testsDelComposite` y `medidasNormales`) para que **cada jugador se puntúe con las mismas funciones que su propia ficha**. Una prueba de navegador compara el número de la lista con el de la ficha del jugador: es la garantía de que no hay dos cuentas distintas. Conviene no confundir las dos columnas y la pantalla lo explica: la **puntuación** ya es una media ponderada de percentiles de La Liga; el **percentil** dice dónde cae esa puntuación entre los compañeros.

**Pruebas**: 41 unitarias nuevas (`prueba-dominancia-conclusiones.test.mjs`: dominancia por movilidad con la trampa del tobillo, todas las ramas de la orientación del ratio sin huecos, la conclusión de perímetros y el orden y los puestos de la pantalla de cualidad) y 21 de navegador. **1802 unitarias, 408 de navegador, 8 de migración, todas en verde.**

## 170. Conclusiones dentro de la tabla, colores por pierna y la dominancia alineada en todo el dashboard (10i-0.28.0)

Segunda vuelta sobre la 169, con el usuario mirando las capturas.

**1. «Strength vs. Perimeters»: la conclusión, corta y dentro de la tabla.** Los tres párrafos que colgaban debajo del cuadro se sustituyen por una **columna «Conclusión»**: una línea por perímetro —«La pierna menos fuerte es la de menor perímetro» / «…NO es la de menor perímetro» / «Sin lado menor que comparar»— y, debajo, el aviso de nivel cuando lo hay («Izquierda: fuerza y perímetro bajos»). **El detalle completo no se pierde**: sigue entero en el título emergente de la celda, con los percentiles de asimetría y el aviso de que una concordancia de lado no es una correlación.

**2. Los valores pequeños, con el color de su pierna.** En cada celda, el valor bajo el percentil va en **azul en Left y naranja en Right**, y el porcentaje de asimetría con el color del lado al que apunta. Hubo que resolver un problema de legibilidad real: sobre las bandas **claras** (amarillo, naranja, verde suave) el azul `#31B3FE` y el naranja `#FC912F` de la paleta no se leen —quedan por debajo de 2:1 de contraste—, así que ahí se usan sus versiones oscuras (`#0a5490` y `#8a4000`, ambas por encima de 4,5:1) y sobre las bandas **oscuras** (rojo y verde intensos) las claras. Se siguen leyendo como azul y naranja, que es lo que el usuario quería distinguir.

**3. El ratio knee ÷ ankle: la orientación, en una segunda fila.** Deja de ir en bloques debajo de la tarjeta y pasa a una fila **«Orientación»** dentro de la propia tabla, cada pierna en su columna y con su color. En la celda va el titular (`Max KNEE isometric strength orientation`, `Ratio achieved · maintain`) y un resumen de una línea con los números que han decidido (`knee P45 · ankle P36 · ratio 1,76, criterio cumplido`); el razonamiento largo queda en el título emergente.

De paso, las dos tablas pasan a **columnas de ancho fijo**. Sin eso, el texto largo de una conclusión estiraba su columna y empujaba la pierna derecha fuera de la tarjeta: se vio en la primera captura.

**4. El caso mixto del ratio ya no es «una extensión mía».** El usuario confirmó el criterio: el P35 exacto cuenta como «por encima» y, con uno por debajo y otro por encima, manda el que está por debajo (déficit absoluto frente a La Liga). Se quita de la pantalla la coletilla que avisaba de que esa parte no era suya; en el código queda la nota de dónde salió.

**5. La dominancia, alineada en TODO el dashboard.** Decisión del usuario: «quiero todos alineados». La inversión deja de ser una lista de tests y pasa a mirar **la dirección de la variable**: cualquiera con «más bajo es mejor» —tiempo de contacto, contraction time, ECC decel phase duration…— se invierte, igual que ya lo hacían cadera, Passive Ely's y jurdan psoas. El orden de decisión sigue siendo: **primero** el sentido que el usuario dio test a test, **después** la escala clínica, **después** la dirección del catálogo. Ese orden es el que evita que la dorsiflexión de tobillo —escala clínica propia pero medida en centímetros, donde más es mejor— se invierta al revés.

También se alinea el **gráfico «Interlimb Asymmetry Over Time»** de Evolución, que era lo único que quedaba con el signo crudo: la barra se va ahora al lado dominante, como las tablas. Se respeta la excepción de siempre: en las variables de asimetría de VALD el signo **ya es** el lado, no una calidad, así que esas no se tocan.

**Pruebas**: 7 unitarias nuevas y 7 de navegador (la orientación en su fila con el color de cada pierna, la conclusión corta con el detalle en el título, los colores por pierna incluidos los oscuros sobre banda clara, y la dominancia de las variables «más bajo es mejor»). **1809 unitarias, 414 de navegador, 8 de migración, todas en verde.**

## 171. Déficits sin ruido, el ratio como equilibrio y la referencia con su diferencia (10i-0.29.0)

Tercera vuelta sobre Déficits y los dos cuadros de iso-push, con el usuario revisando capturas.

**1. Color de pierna en todas las filas de Déficits.** El lado y el **valor** van con el color de su pierna —azul izquierda, naranja derecha— también cuando la fila es de **una sola pierna**, que era donde salía en blanco. La palabra **«Asimetría» pasa a blanco**: el color del lado dominante se queda donde informa, en el número de la columna «Asimetría». Vale para todos los criterios, cadera incluida; una fila bilateral (Bent Knee Over) no inventa color.

**2. Lo que está bien no se menciona.** Déficits es una lista de déficits: fuera las notas de «dorsiflexión correcta» y «cadera sin hallazgos» del cuerpo de la lista. Lo explorado que salió limpio se cuenta en el desplegable, dentro de su criterio («Esta vez no hubo ninguno: 14 medidas exploradas, todas por debajo del criterio»).

**3. Una tabla por test, criterios al final.** El Passive Ely's enseñaba dos cuadros —percentil y diferencia entre piernas— y el Jurdan podía enseñar tres. Ahora **cada test tiene una sola tabla** con todos sus hallazgos seguidos, y cada fila lleva su criterio en la clase (`fila-crit-…`) y en el color de su círculo. Los rótulos de criterio dejan de repetirse encima de cada tabla y se listan **juntos en el desplegable del final**, con su fecha de valoración y su umbral.

**4. El ratio knee ÷ ankle pasa a ser un EQUILIBRIO.** Antes era «cuanto más alto, mejor»: verde desde 1,50, sin techo. El usuario señaló el fallo de concepto: *«si está muy por encima de 1,50 estará muy desequilibrado en la dirección contraria y también puede ser algo negativo»*. Los tramos nuevos son **simétricos alrededor de la zona 1,30–1,50**: amarillo 1,20–1,29 o 1,51–1,60, naranja 1,10–1,19 o 1,61–1,70, rojo por debajo de 1,10 o por encima de 1,70.

Hay que decir de dónde salen: del punto medio de los rangos *Good* de su imagen de referencia (knee 4,35 × BW, ankle 3,12 × BW → 1,39), con escalones de 0,10 a cada lado. **No son valores normativos publicados** —no hay, que sepamos, umbrales de riesgo para este cociente— y así se dice en pantalla y en el desplegable.

Esto obliga a cambiar la **orientación del entrenamiento**, y es el cambio de fondo: por debajo de 1,30 el término corto es el **knee** (numerador); por encima de 1,50 el que se queda atrás es el **ankle**. Nunca se propone bajar un término: perder fuerza no es un objetivo, un ratio alto se corrige subiendo el ankle.

**5. El ratio entra en Déficits.** Las piernas en **naranja o rojo** salen como hallazgo dentro del bloque de **max iso strength, detrás de los iso-push**, con el círculo solo de color (no hay percentil: es un cociente entre dos tests), los dos términos en «Valor» y por qué lado se sale de la zona. Se calcula con el **Personal Average** de cada test, igual que en su cuadro.

**6. Concordancia fuerza/perímetro en Déficits.** Si la pierna menos fuerte es también la de **menor perímetro en la mayoría** de los perímetros medidos de ese segmento, se dice bajo la tabla de perímetros. La mayoría es **estricta**: 1 de 1 en el gemelo y 2 de 3 en el muslo valen; **1 de 2 es empate y no se afirma nada**. Sigue sin ser una causa —un perímetro incluye grasa, hueso y edema— y el texto lo enuncia como coincidencia de lado.

**7. «Strength vs. Perimeters»: la conclusión, más corta todavía.** Los avisos de nivel van con el color de su pierna, y las cabeceras **Left y Right** llevan azul y naranja en los dos cuadros.

**8. Composite.** La columna de referencia enseña su puntuación y, **entre paréntesis, cuánto se separa del jugador**: `70 (−5)` significa que el P50 de su posición está 5 puntos por debajo de él (signo de referencia − jugador, el del ejemplo que dio). Y los enlaces «ver todos los jugadores en…» bajan **al final de la tarjeta**.

**Pruebas**: 9 unitarias nuevas y 19 de navegador, incluidas dos que el sembrado sintético no daba y que ha habido que provocar a propósito (un jugador con la mayoría de perímetros del muslo del lado débil, y una plantilla con posición principal para que exista columna de referencia posicional). **1820 unitarias, 432 de navegador, 8 de migración, todas en verde.**

## 172. Load Monitoring y la exportación nueva de CMJ y SL CMJ (10i-0.34.0)

**1. Pestaña «LOAD MONITORING» en la ficha del jugador.** Recrea el método del Excel `CMJ_FATIGA_XAVI_RECHE`: cada sesión de CMJ se compara con la propia normalidad del jugador, no con la plantilla. El concepto es el del usuario; los cálculos están revisados. Especificación completa en el documento del proyecto `claude/especificacion_load_monitoring_v0.1.md`.

**2. Cinco bandas, no iconos.** `ALERT / LOW / SLIGHT / NORMAL / ABOVE`, elegidas por el usuario entre tres opciones, sobre los mismos cortes del Excel (−1, −0,5, −0,25, +0,25) aplicados a la Z **ya orientada**. La dirección sale del catálogo, así que la inversión de iconos de la duración excéntrica no es un caso especial: es la misma regla reflejada. El nombre de la banda va siempre escrito; el color nunca es el único canal.

**3. Cuatro correcciones al Excel, todas demostrables.** La sesión que se juzga **no entra** en su propia referencia (regla D28a); desviación con **n − 1**; **mínimo de sesiones** de referencia (5 por defecto, orientativo por debajo de 10); y **síntesis por sesión**. El motivo del mínimo no es estético: con desviación poblacional y la sesión dentro, |Z| no puede pasar de √(n−1), y con **dos sesiones las dos salen con |Z| = 1 exactamente, siempre**, así que la peor marca ALERT y la mejor ABOVE aunque sean casi idénticas. La mediana del usuario son 3 sesiones por jugador.

**4. La síntesis promedia TRES informaciones, no siete series.** Medido sobre los datos reales del propio Excel (11 jugadores, 119 sesiones): el impulso, sus dos piernas, el RSI y la duración excéntrica se mueven juntos (|r| 0,85–0,97); la altura va suelta (r 0,09–0,22 con todo); el aterrizaje, aparte (r 0,06–0,19 con el impulso). Promediar las siete le daría al impulso cinco votos contra uno. Y hacía falta síntesis: una bandera suelta aparece por azar en el **18 %** de las sesiones normales, y «al menos una de las ocho» en el **42–62 %**; la síntesis por bloques baja al **6 %**.

**5. Dos lecturas de la normalidad.** Por defecto, **solo las sesiones anteriores** —sin mirar al futuro, que es lo que hace un sistema de monitorización y lo que describió el usuario, «a medida de ir acumulando su normalidad»—; opcional, **todas sus demás sesiones**, que es lo que hace el Excel. En la última sesión las dos coinciden.

**6. Señal y ruido, que el Excel calculaba y no usaba.** Sus filas CV, CV\*2 y SWC no las usaba ningún icono, y no podía: sacaba las dos cosas de la misma desviación. Bien planteado (Kennedy y Drake, J Strength Cond Res 2021), el criterio compara el ruido **dentro** del jugador con 0,2 × la desviación **entre** jugadores. Se muestra como IDEAL / BUENO / JUSTO y **no** bloquea la banda: informa.

**7. La fuerza de aterrizaje, solo por asimetría.** ForceDecks solo le deja exportar 20 variables, así que sigue enviando la asimetría ya calculada. Se vigila en magnitud, y se dice en pantalla lo que eso **no** detecta: que las dos piernas bajen juntas.

**8. Exportación nueva del usuario (3/12/2026).** El CMJ gana el impulso concéntrico de 100 ms **por pierna** y deja de enviar su asimetría hecha: **la calcula el dashboard** con la fórmula D25, (derecha − izquierda) ÷ la mayor × 100, en la **misma variable de siempre** para que la serie histórica no se corte. Verificado sobre las 481 sesiones que están en los dos ficheros: mediana de diferencia **0,06 puntos**, máximo 0,65, y el lado solo cambia en 2 sesiones de asimetría casi nula. De paso queda confirmado que la fórmula de VALD es esa y no la de dividir por la media.

**9. El bilateral y las piernas no son la misma medida.** Medido sobre las 497 filas de su fichero, bilateral ÷ (izquierda + derecha) = **0,619 ± 0,047**, con filas donde el bilateral es **menor que cada pierna por separado**. Por eso `CON IMPULSE 100ms PER LIMB` es una variable aparte y no el bilateral repartido. Queda fuera de Asimetrías y de Déficits por defecto, para no duplicar la asimetría que ya existe.

**10. El importador admite una variable por pierna dentro de un test de valor único.** ForceDecks da en la misma fila el bilateral y las dos piernas; hasta ahora el lado se decidía por test entero. El SL CMJ gana `CON IMPULSE` y `ECC DECELERATION IMPULSE`. Las variables que dejan de exportarse (`ECC PEAK VELOCITY` en el CMJ, `TAKEOFF PEAK FORCE / BM` en el SL CMJ) **se quedan** en el catálogo, al final, por sus datos históricos. El orden de las variables de los dos tests es el de sus ficheros, renumerado también en las bases ya existentes sin mover ninguna variable de otro test.

**Pruebas**: 74 unitarias nuevas (`prueba-fatiga.test.mjs`) y un bloque propio de navegador, con las ocho sesiones de historial sembradas a propósito y la Z esperada recalculada en la prueba a partir de los valores sembrados. Más una verificación de los dos ficheros reales del usuario de punta a punta: 497 filas de CMJ y 141 de SL CMJ, **cero filas con error**.

## 173. «Completar» una sesión ya guardada al importar, y decidir en bloque (10i-0.35.0)

**1. El caso.** Al cambiar la plantilla de exportación de ForceDecks, el fichero nuevo trae variables que antes no existían (el impulso de 100 ms por pierna) y deja de traer otras que sí están guardadas (`ECC PEAK VELOCITY` en el CMJ, `TAKEOFF PEAK FORCE / BM` en el SL CMJ). Eso no es una medición corregida ni una sesión distinta: es **la misma sesión exportada con otro juego de columnas**, y el importador lo marcaba como conflicto. Ninguna de las tres opciones servía: «omitir» deja fuera lo nuevo, «guardar como nueva» duplica cientos de sesiones en las mismas fechas, y «reemplazar» **borra** las variables que el fichero ya no trae.

**2. La cuarta opción, en dos variantes.** *Completar: añadir lo que falta y actualizar lo que el fichero trae* y *Completar sin tocar nada: solo añadir las variables que faltan*. **Las dos conservan siempre lo que el fichero no trae**, que es la diferencia con «reemplazar». La primera deja toda la serie histórica de asimetría calculada con el mismo criterio en lugar de mezclar los redondeos antiguos de VALD con los nuevos.

**3. Decidir en bloque.** Con 475 conflictos del mismo tipo, elegir uno a uno no es una opción. Un selector al pie de la tabla aplica la misma decisión a todos; si luego se cambia alguno a mano, el selector deja de mostrar un valor único.

**4. Y decir lo que de verdad va a pasar.** El recuento del pie solo contaba las sesiones que se CREAN, así que con los 475 conflictos puestos en «completar» la pantalla decía «0 sesiones se guardarán» mientras 475 sesiones estaban a punto de cambiar: literalmente cierto y justo lo contrario de lo que iba a ocurrir, con el botón de guardar debajo. Ahora cada acción se cuenta por separado, se avisa de que cambiar sesiones guardadas NO se puede deshacer, y «reemplazar» añade que borra lo que el fichero no trae. El cálculo vive en una función aparte () con 17 comprobaciones propias: el fallo entró por un texto sin pruebas.

**Comprobado sobre los ficheros reales del usuario** (el CMJ nuevo importado encima del antiguo): 469 sesiones completadas, 13 nuevas, 0 duplicadas, **469 de 469 conservando `ECC PEAK VELOCITY`** y las 482 con el impulso por pierna. Más 6 comprobaciones unitarias nuevas, incluida la que demuestra la diferencia con «reemplazar».

## 174. Copia de imágenes, nombres de fase en inglés, Cohen en un solo bloque y evolución del grupo (10i-0.37.0)

**1. Los alias del gráfico de dispersión salían NEGROS al copiar la imagen.** Se dibujan con relleno claro y un borde grueso del color del fondo —un halo para que se lean sobre la rejilla— y eso depende de `paint-order: stroke`, que pinta el borde ANTES del relleno. Al exportar, el SVG se clona y se dibuja aislado, y solo se le copian las propiedades de una lista en la que `paint-order` no estaba: volvía el orden por defecto y un borde de 2,5 px tapaba por completo unas letras de 9 px. **Medido en un navegador: 0 píxeles visibles antes, 540 después.** Entran `paint-order`, `stroke-linejoin`, `stroke-linecap`, `stroke-miterlimit`, `font-style` y `letter-spacing`, y una prueba nueva comprueba que la lista cubre TODAS las propiedades SVG que usa la hoja de estilos, para que el fallo no vuelva por otra distinta.

**2. Los nombres de las fases, en inglés** (pedido del usuario: así es como vienen en los documentos de VALD y en los ficheros que importa). `Eccentric · Deceleration`, `Concentric · First 100 ms (P1)`, `Concentric · Full (P1 + P2)`, `Landing`; y en el dibujo `Rest`, `Unloading`, `Braking`, `Deceleration`, `P1 (100 ms)`, `P2`, `Flight`, `Landing`, con `ECCENTRIC PHASE` / `CONCENTRIC PHASE`, `Peak takeoff force (velocity 0)` y `1 BW` / `3 BW`. La explicación de cada fase sigue en español, y los nombres ya no se pasan a minúscula al meterlos en una frase: son nombres propios.

**3. El cuadro de asimetrías y el mapa de fases pasan a ser UN bloque.** El usuario señaló que la tabla no aportaba gran cosa más allá de las columnas de SD. Ahora manda la curva —cada marca lleva encima su valor y su pierna, a dos alturas alternas para que las marcas cercanas no se pisen— y debajo queda una tabla compacta solo con lo que el dibujo no puede dar: media de la plantilla, +0,5 SD, +1 SD y N. Las explicaciones de fase van al desplegable.

**4. La frase de «no marcado» ya no afirma algo cierto por vacío.** Decía «todas las apreciables apuntan a la misma pierna» incluso cuando solo había UNA asimetría apreciable, lo que suena a hallazgo y no dice nada. Ahora cuenta los hechos y solo afirma lo que ha comprobado.

**5. Sobre el código de colores de las bandas (pregunta del usuario).** Se mantiene verde → amarillo → rojo. Las bandas miden la MAGNITUD de la asimetría, no al jugador: NORMAL es poca y HIGH es mucha, y más asimetría nunca es mejor. Invertir la escala haría que el rojo marcara al jugador más simétrico. Lo que sí se ha hecho es dejarlo explícito: la columna se llama «Magnitud de la asimetría» y el desplegable abre con «HIGH no significa alto en el sentido de bueno».

**6. Bloque nuevo «Evolución del grupo» en Team-Wide Analysis**, a partir de un informe que trajo el usuario. Dos tablas: primer registro contra último (cambio medio con IC 95 %, p, q) y tendencia con todas las fechas (pendiente anual media). Especificación completa en `claude/especificacion_evolucion_grupo_v0.1.md`. Toda la aritmética está **comprobada contra SciPy** y vive en `contrastes.js`; los modelos mixtos quedan fuera a propósito.

**Dos fallos propios de esta tanda, anotados porque dicen dónde está la red.** Se creó un módulo llamado `estadistica.js` **sobre uno que ya existía** (el de las correlaciones), y se recuperó íntegro del zip de la 0.36.0; el módulo nuevo se llama `contrastes.js`. Y se usaron dos funciones de otros módulos sin importarlas, que no da error hasta ejecutarse: lo cazó la prueba «ningún módulo usa funciones exportadas de otro sin importarlas». La primera la cazó la batería de navegador, más tarde y de forma más ruidosa.


## 175. «CMJ asymmetries by jump phase»: nombre, sitio y vocabulario (10i-0.38.0)

**1. El bloque se llama «CMJ asymmetries by jump phase»**, en inglés, igual que los nombres de las fases y los documentos de VALD del usuario.

**2. Sube a JUSTO DESPUÉS de «Interlimb Asymmetry Over Time»** (pedido del usuario del 3/12/2026). Antes estaba al final del CMJ, detrás de la Timeline. **Esto empuja «Benchmark-Contextualized Positioning» una posición hacia abajo**: el 26/11 el usuario pidió que ese fuera el que siguiera a las asimetrías, y la petición nueva es posterior. El orden queda: Interlimb Asymmetry Over Time → CMJ asymmetries by jump phase → Benchmark-Contextualized Positioning → Timeline.

**3. La columna se llama «Magnitud de la asimetría»**, no «Banda de Cohen»: nombra lo que la escala mide y quita la ambigüedad de leer «HIGH» como «alto en el sentido de bueno».

**Pruebas nuevas**: que el título esté, que el término viejo no vuelva, y que el bloque esté EXACTAMENTE entre esas dos secciones. El orden de una página se rompe en silencio al mover cualquier cosa y hasta ahora no había nada que lo vigilara.

## 176. Auditoría: red de seguridad ante un fallo de pantalla y pruebas de contrato (10i-0.39.0)

**Qué se pidió.** «Revisar todo en busca de errores, ver si hay alguna mejoría en la estructura que dé robustez, y comprobar que no vamos acumulando errores antes de seguir adelante.»

**Lo que se midió.** 107 módulos, 17.846 líneas, **0 ciclos de importación**, 0 bloques `catch` vacíos. Y por primera vez, la aplicación se recorrió con los **datos reales** del usuario (626 sesiones, 84 jugadores, importados en Node y volcados en IndexedDB): **38 pantallas, 0 errores**, incluido un jugador con una sola sesión. Copia de seguridad de ida y vuelta: **626 de 626** sesiones idénticas. Almacenamiento denegado: ya estaba resuelto.

**El fallo grave encontrado.** Cualquier excepción al dibujar una pantalla dejaba la aplicación **completamente en blanco**: 0 nodos, sin menú, sin mensaje y sin forma de navegar. Para alguien cuya única copia de los datos vive en el navegador, eso no se lee como «esta pantalla ha fallado» sino como «he perdido los datos», y la reacción natural —borrar datos del sitio, reinstalar— es la peligrosa.

**Decisión.** `RedDeSeguridad` (límite de error de Preact) en `componentes.js`, envolviendo la pantalla en `app.js` con `key` por ruta, de modo que se reinicia al navegar y un fallo en una pantalla no bloquea las demás. Lo primero que se lee es **«Tus datos no se han tocado»**, con botón de reintentar, enlaces al inicio y a las copias, y el detalle técnico plegado. **No escribe en la consola a propósito**, para que una prueba pueda provocar un fallo sin ensuciar la comprobación de «sin errores de consola».

**Tres huecos de vigilancia, ahora con prueba** (`prueba-contratos.test.mjs`):

1. **Un módulo podía perder sus funciones sin que nada avisara.** Ese mismo día se creó un módulo llamado `estadistica.js` encima del que ya existía (correlaciones: Spearman, rmcorr, Fisher), destruyendo sus siete funciones. La sintaxis pasaba y la aplicación arrancaba; el fallo solo apareció después, difícil de atribuir. Se recuperó del zip anterior y el nuevo se llama `contrastes.js`. **Guarda:** registro de las 487 exportaciones de los 27 módulos del núcleo. Añadir es libre; quitar falla la prueba.
2. **Un cambio en el catálogo podía no llegar nunca a las bases existentes.** Si se añade una variable y no se sube `CATALOG_SEED_VERSION`, las bases nuevas la tienen y las que ya existen no la reciben jamás, sin error alguno. **Guarda:** huella de todo lo sembrado, atada a la versión.
3. **La red era ciega a la prosa.** Dos palabras salían pegadas en pantalla («magnitud**con**»): cortar la línea detrás de un `</strong>` se come el espacio en las plantillas. Ninguna de las 2.700 comprobaciones lo vio, porque todas miran qué datos salen, no cómo se lee el texto. **Guarda:** lint de texto pegado, acotada a los ficheros que usan `html` de `libs.js` (en HTML construido a mano el salto de línea sí es espacio, y una prueba que avisa de cosas correctas acaba ignorándose).

**Lo que queda y no se ha hecho.** No hay **copia automática antes de importar**. Una importación puede modificar cientos de sesiones existentes (la de hoy tocaba 475) y no se puede deshacer. Es el riesgo vivo más alto del dashboard, y la propia auditoría lo ilustra: lo que salvó `estadistica.js` fue una copia anterior. También quedan 108 exportaciones que solo se usan dentro de su propio módulo y 6 nombres exportados por dos módulos distintos (`ANKLE_TESTS`, `G`, `RANGO_ALTURA`, `RANGO_PESO`, `ROLES`, `proposeLinks`): riesgo bajo, pero es el mismo tipo de ambigüedad que costó un módulo entero.

**Conclusión.** No se están acumulando errores. Lo acumulado es **vigilancia desigual**: muy buena sobre los cálculos, más floja sobre lo que ve el usuario cuando algo va mal.

## 177. Nombres de VALD en el dibujo y «Compensation or capacity?» en lugar de la tabla de bandas (10i-0.40.0)

**Lo que pidió el usuario (4/12/2026).** Dos cosas. Una: que la leyenda del mapa de fases use la terminología de su catálogo («ecc decel rfd asym») y no la descripción en castellano. Dos: quitar la tabla de bandas —«la magnitud ya aparece en el dibujo y en asimetrías»— y poner en su lugar un cuadro que compare esos cinco parámetros en CMJ y en SL CMJ «para concluir si se pueden asociar a Compensación (CMJ) o Capacidad (SL CMJ)».

**La leyenda.** Ahora nombra cada medida con la variable de VALD. La descripción en castellano no se pierde: sigue en el tooltip de cada marca y en el desplegable de fases. `dn()` es una función de JavaScript y no `text-transform` de CSS: si fuera CSS, la minúscula no sobreviviría a la copia de imagen, porque el exportador solo clona las propiedades de `PROPS`.

**Antes de construir el cuadro, se midió su idea con sus datos.** 49 jugadores con CMJ y SL CMJ a 14 días o menos, 5 parámetros, 245 casos. El acuerdo sobre QUÉ PIERNA entre las dos pruebas es **Kappa 0,00 a 0,19** («slight»): casi nunca señalan la misma pierna. Reparto: 63 % ni una ni otra · 16 % solo CMJ · 15 % solo SL CMJ · 6 % las dos misma pierna · 1 % las dos pierna CONTRARIA. O sea: la idea tiene fundamento justo PORQUE las dos pruebas no coinciden, y existen dos casillas que su esquema no nombraba.

**Respaldo y freno en la literatura.** Cabarkapa y cols. (2025, doi 10.1080/23335432.2025.2554589), en 70 profesionales, encuentran diferencias en todas las métricas de asimetría entre CMJ y salto unilateral y concluyen que las dos pruebas «should not be used interchangeably but rather in conjunction with one another»: es el respaldo directo. Bishop y cols. (2019, doi 10.3390/sports7030058) dan un CV entre sesiones del 3,7 al 13,7 %, que es por qué solo cuenta lo que pasa de media + 0,5 SD. Y el freno: Orishimo y cols. (2025, doi 10.1519/JSC.0000000000005066) encuentran que las asimetrías del unilateral son «mostly independent of quadriceps weakness».

**Decisiones del usuario, preguntadas antes de construir.** (1) El veredicto va **matizado en el propio chip** («Posible compensación», «Posible déficit de capacidad») y no como veredicto rotundo ni como etiqueta neutra. (2) Se añade **columna propia** para el nivel absoluto de la pierna baja contra la plantilla, que es lo que responde a la objeción de Orishimo y lo que separa un DÉFICIT de una DOMINANCIA: un jugador puede tener 15 % de asimetría unilateral con las dos piernas por encima de la media.

**Ocho lecturas**, no dos: sin asimetría apreciable · posible compensación · posible déficit de capacidad · dominancia sin déficit · solo en SL CMJ (cuando no se puede situar la pierna baja) · asimetría consistente · discrepante (no se interpreta) · sin SL CMJ. Cada prueba se juzga con SU plantilla: en sus datos la asimetría media del SL CMJ es mayor que la del CMJ en 4 de las 5 medidas, así que una banda común sería comparar peras con manzanas.

**Dos fallos que destaparon los datos reales, y no las pruebas.**
1. Un jugador con 13 % de asimetría en el CMJ y **15,8 %** en el SL CMJ salía como «posible compensación» con la frase «la pierna sí produce cuando se la mide sola». La CLASIFICACIÓN era correcta (13 % destaca entre los CMJ, 15,8 % no destaca entre los SL CMJ), pero la FRASE afirmaba algo que el número no sostenía. Ahora, cuando el bruto va al revés que la clasificación, se dice con los dos números.
2. En el párrafo de cabecera se leía «de la plantilla,**MOD HIGH**», pegado. El lint de texto pegado que se añadió el 3/12 miraba UN SOLO SENTIDO del corte (etiqueta al final, palabra al principio) y dejaba pasar el contrario (palabra al final, etiqueta al principio). Ahora comprueba los dos; encontró ese caso y ninguno más en todo el código.

**Un duplicado evitado a tiempo.** Al escribir el módulo se le puso a una copia de la asimetría el nombre `asimetriaLR`, que YA existía en `catalogo.js` y además con otra fórmula (`max(|L|,|R|)` en lugar de `max(L,R)`). Dos definiciones del mismo concepto bajo el mismo nombre es exactamente el fallo que costó caro en Déficits. Se borró la copia y se usa `asymmetryPct` de `catalogo.js`, con una prueba que comprueba que es la MISMA función y no una copia.

**Pendiente, y no se ha tocado.** `PEAK LANDING FORCE / BM` figura en el catálogo como «más alto es mejor», lo que probablemente sea un error (más fuerza de aterrizaje es más impacto, no más mérito). Afecta justo a la columna de la pierna baja en esa fila. No se cambia: la dirección sale del catálogo, es la única fuente, y cambiarla movería también sus percentiles. Lo decide el usuario.

**Ficheros nuevos:** `comparacion-saltos.js` y `prueba-comparacion-saltos.test.mjs` (84 comprobaciones). Se exporta `VARIABLES_BY_TEST` de `catalogo-inicial.js` para que la correspondencia CMJ↔SL CMJ se compruebe contra el catálogo DE VERDAD y no contra una lista copiada a mano, que no sería una guarda.

## 178. Metáforas visuales en COMPOSITE (10i-0.41.0)

**Lo que pidió el usuario (4/12/2026).** Añadir al COMPOSITE las «visual metaphors» de un PowerPoint suyo —una diapositiva por cualidad, con las imágenes candidatas y la condición de cada una— para ayudar a explicarle al jugador sus características. De forma discreta, al lado de la categoría, pero que se pueda clicar, ampliar y ver «en la misma calidad que está en el documento» para pegarla en PowerPoint.

**Siete láminas, dieciséis imágenes.** Los títulos de sus diapositivas coinciden uno a uno con los nombres de las cualidades del dashboard (`Propulsive / Dynamic Strength`, `Eccentric Deceleration`, `Energy Storage / Reactivity`, `Explosive / Snappy`, `Short GCT Reactive Strength`), y DSI, EUR y el perfil carga-velocidad son las tres interpretativas que ya existen. El encaje fue directo. Los umbrales son ESTRICTOS, como están escritos: «MÁS DE 75» no incluye el 75.

**Dos decisiones suyas, preguntadas antes de construir.**
1. **EUR invertido respecto de su PowerPoint.** En su lámina el muelle estaba en «EUR MENOR DE 35» y el gato hidráulico en «EUR MAYOR DE 65». Descriptivamente va al revés: EUR alto = aprovecha el ciclo estiramiento-acortamiento = muelle. Había una lectura en la que su lámina era correcta —la de «qué entrenar», que es como su propia especificación etiqueta el EUR (0–40 «SSC training orientation», 60–100 «Strength training orientation without SSC»)—, así que se le preguntó cuál quería. Confirmó que era un error: la imagen describe AL JUGADOR. Queda invertido, y volver atrás es cambiar dos condiciones en `metaforas.js`.
2. **DSI, una imagen POR PIERNA.** El DSI se calcula por pierna y sus cuatro condiciones también. Si cada pierna cae en un cuadrante distinto se muestran LAS DOS, etiquetadas L y R; si coinciden, una sola.

**Lo que hubo que añadir por debajo.** Las condiciones del DSI miran el percentil del Knee Iso-Push y el del SL CMJ CONCENTRIC PEAK FORCE / BM POR SEPARADO, no el ratio. El del Knee ya existía; el del SL CMJ no, solo vivía dentro del ratio. Se añade a `relationsFor` y `ratioReferences` (`slForceL`/`slForceR`) con la misma receta que el Knee. La variable ya viene relativa al peso, así que no se relativiza otra vez.

**Los archivos.** Se publican TAL CUAL venían, sin recomprimir: es lo que hace posible el requisito de pegarlas con la calidad original. Son 6,8 MB, y por eso van a la lista de «grandes» del manifiesto (tamaño, sin huella): calcular la huella obligaría a `comprobar.html` a descargar 6,8 MB cada vez, y lo que hay que detectar —que un archivo no se haya subido— ya lo dice el tamaño. La lista sale de `metaforas.js`, única fuente: añadir una imagen allí la mete sola en el manifiesto y en las pruebas. El visor copia a través de un lienzo del TAMAÑO NATURAL, no del de la pantalla, que daría la resolución del visor.

**Tres fallos que destapó MIRAR UNA CAPTURA, y no las 2.376 comprobaciones.**
1. Las miniaturas caían a una segunda línea, porque el botón del nombre de la cualidad es `display:flex; width:100%`. Se hace flexible la celda entera.
2. El visor salía SIN FONDO NI BORDE: usaba `var(--fondo)`, `var(--linea)` y `var(--texto)`, que no existen en la hoja (son `--surface`, `--line`, `--text`). Una variable CSS inexistente NO da error: simplemente no pinta. **Se añade un lint** que comprueba que toda variable usada esté definida; es el mismo género de fallo silencioso que persigue la auditoría del 3/12.
3. La nota del visor se salía de la caja en una sola línea. El visor se dibuja dentro del `<th>` de la tabla del COMPOSITE, que lleva `white-space: nowrap`, y `position: fixed` lo saca del flujo pero NO DEL ÁRBOL, así que lo heredaba. Un banco de pruebas aislado no lo reproducía: lo cazó una comprobación de desbordamiento añadida a la batería de navegador, escrita justo antes.

**Pendiente, sin tocar.** `metafora-eur-muelle.png` lleva una marca de agua «pngtree» visible y repetida: es una vista previa de banco de imágenes, no una imagen licenciada. Se entrega tal cual porque es la que venía en su PowerPoint, pero conviene sustituirla. Basta con que envíe un reemplazo.

**Ficheros nuevos:** `metaforas.js`, `metaforas-ui.js`, `prueba-metaforas.test.mjs` (63 comprobaciones) y las 16 imágenes.

## 179. Tres fallos de las metáforas visuales, tamaños en centímetros y repetición en el desglose (10i-0.42.0)

**Lo que vio el usuario (4/12/2026), todo con capturas de pantalla.**

**1. El tractor no salía con un «Slight FORCE profile».** El perfil carga-velocidad NO llega como `'force'`: llega con la ETIQUETA completa que usa el resto del dashboard (`Slight FORCE profile`, `Moderate VELOCITY profile`, `BALANCED profile`…). La condición comparaba con `'force'` y no casaba NUNCA. Se añade `familiaFv(etiqueta)`, que agrupa las cinco etiquetas en tres familias, y una prueba que la comprueba **contra `FV_CLASSES`**: si allí se añade o renombra un perfil, falla y dice cuál se queda sin imagen.

**2. Los dos muelles no salían nunca.** El percentil de una medida normal está en `m.pct`; el cableado lo leía de `m.ev`, que sencillamente no existe en ese objeto. Devolvía `null` siempre, así que DEPTH y CONTACT TIME nunca tenían valor y ninguna de las dos condiciones podía cumplirse.

**Por qué no lo cazó la red, que es lo importante.** Las 63 pruebas de `metaforas.js` comprueban la función pura con datos escritos a mano: dale un percentil y devuelve la imagen correcta. El fallo no estaba ahí, estaba en el CABLEADO que saca esos datos de la pantalla. Y la prueba de navegador que había solo miraba `shortgct` y `explosive`, que leen `q.score` —la forma correcta por casualidad—, así que pasaba. **Se añaden comprobaciones de coherencia contra lo que la PROPIA FICHA escribe en pantalla**: la imagen del perfil tiene que casar con la etiqueta de su fila, y el muelle con los percentiles de DEPTH y CONTRACTION TIME de las suyas. Es la única forma de cazar que el cableado lee de donde no es.

Para que esa comprobación no pasara EN VACÍO hubo que sembrar RSI MOD, COM STIFFNESS, DEPTH y CONTRACTION TIME, y bajar `percentileMinN` a 3 en ese tramo: la demo tiene 12 jugadores y con el mínimo de 10 por defecto ninguna variable del CMJ sacaba percentil, así que la comprobación se quedaba vacía. Y la primera siembra estaba mal —un `+ (i % 5)` fijo daba a los compañeros 4,3 de RSI MOD y dejaba al jugador abajo—, lo que destapó la propia comprobación de no-vacuidad.

**3. El DSI de ese jugador no tiene fallo.** Se comprobó el percentil nuevo del SL CMJ con datos sintéticos: da 100 al más fuerte y 0 al más flojo. Con Knee Iso-Push en p72 (izquierda) y p80 (derecha), la izquierda NO cae en ningún cuadrante —hacen falta >75 o <35— y la derecha depende de que su percentil de SL CMJ salga fuera de 35–75. Dicho aparte: el percentil del Knee que usan las metáforas es el de **Personal Average** (el mismo que ya usa la regla del DSI), que puede no coincidir con el que muestra la fila si la base elegida es otra.

**Tamaños, en las unidades que pidió.** La ampliada no pasa de **4 cm × 4 cm** y la miniatura es de **0,9 cm**. OJO, y está escrito en el código: eso es el tamaño EN PANTALLA. «Copy image» y «Download PNG» siguen entregando la **resolución original**, porque el lienzo se hace con `naturalWidth`/`naturalHeight`.

**Dos fallos más, corregidos de camino.**
- **Especificidad CSS:** `button:not(...)×7` vale (0,7,1) y GANA a `button.metafora-mini` (0,1,1) aunque vaya antes en la hoja, así que la miniatura se quedaba con el fondo y el borde claros de los botones normales. Se excluye `.metafora-mini`, como ya estaban `.secondary`, `.tab` y `.fila-abre`.
- **El tamaño ya no depende SOLO del CSS.** El `<img>` lleva `width`/`height` como ATRIBUTOS HTML. Si la hoja de estilos no llega o está cacheada —justo lo que le pasó al usuario—, un muelle de 1200 × 1814 px ya no tapa el COMPOSITE entero.

**Lo que pidió además:** que cada imagen aparezca también junto a la fila que la motiva al desplegar. La del DSI al lado de «DSI izquierda» y «DSI derecha» (una por pierna), la del EUR al lado de «EUR» y la del perfil al lado de «Back Squat load–velocity profile». Hecho con `porGrupo` y `enPierna`.

**Marca de agua: NO se quita.** El usuario preguntó si se podía quitar la marca de agua «pngtree» del muelle del EUR. Es la vista previa de un banco de imágenes y la marca está para impedir que se use sin licencia: no se hace. Alternativas que se le dieron: comprarla, coger un muelle de licencia libre (Unsplash, Pexels, Pixabay) o enviar otra imagen para sustituirla.

## 180. Fuera el tope de días para comparar CMJ y SL CMJ (10i-0.43.0)

**Lo que dijo el usuario (4/12/2026).** «No siempre voy a tener los datos ideales pero no por ello quiero dejar de tener esa referencia. Así que no quiero establecer para ningún tests límites de este tipo; sí que veo bien que me salga un aviso recordando que se superan X días o que entre tests hay X días de diferencia.»

**Tiene razón, y el argumento es mejor que el que yo había puesto.** El tope de 90 días escondía la comparación justo cuando el dato es escaso, que es cuando más falta hace, y dejaba al usuario sin saber siquiera que existía un SL CMJ con el que comparar. Un dato imperfecto con su aviso al lado es más útil que ningún dato: quien mira la pantalla sabe lo que pasó entre las dos fechas y el programa no.

**Qué cambia.** Se elimina `MAX_DIAS_EMPAREJAR`. Ahora SIEMPRE se compara con el SL CMJ más próximo, por lejos que quede. Lo ÚNICO que impide comparar es que no haya ninguna sesión de SL CMJ, o que falte la fecha del CMJ.

**El aviso.** A partir de `DIAS_AVISO` (30) aparece, con la distancia escrita en la unidad que se entiende: días por debajo de 60, meses entre 60 y 365, años por encima. Y dice expresamente que **la comparación se muestra igualmente y que el tiempo que hay en medio lo valora el usuario**, en lugar de insinuar que no vale. Comprobado con sus datos reales: el jugador que estaba a 209 días, y que antes quedaba fuera, ahora muestra las cinco filas con el aviso «209 días (7 meses)».

**La guarda de contratos hizo su trabajo.** Quitar `MAX_DIAS_EMPAREJAR` hizo fallar `prueba-contratos.test.mjs` («comparacion-saltos.js: ya no exporta MAX_DIAS_EMPAREJAR»). Se actualizó el registro en el MISMO cambio, que es exactamente el flujo para el que se diseñó: quitar una exportación tiene que ser una decisión consciente y no un accidente.

**Una comprobación de navegador para que el tope no pueda volver en silencio:** se aleja la sesión de SL CMJ dos años y se comprueba que las cinco filas siguen saliendo, que ninguna dice «Sin SL CMJ» y que el aviso aparece en años. Hubo que salir y volver a la ruta: `go` a la MISMA ruta no dispara navegación, así que el componente no se remonta y seguía con los datos de antes.

**Lo que NO se ha tocado, y por qué.** `grupo.js` tiene `MIN_DIAS_PENDIENTE = 90` en «Evolución del grupo», pero es otra cosa: no es un tope que esconda una referencia, es el mínimo para que una recta ajustada a tres fechas sea una tendencia y no el ruido de dos fotos. Sin él, el cuadro daría pendientes anuales calculadas sobre tres semanas, que es un número inventado. Además la pantalla ya dice, jugador por jugador, por qué queda fuera. Queda a decisión del usuario.

## 181. Orientaciones de Eccentric Deceleration por debajo del p65 (10i-0.44.0)

**Lo que pidió el usuario (4/12/2026).** Que las tres variables con peso de Eccentric Deceleration escriban un texto en la columna Orientation cuando su percentil quede bajo. Primero dijo «menor a 50» y a continuación lo corrigió a **«por debajo de p65»**, y pidió los tres textos **sin punto final**:

| Variable | Texto |
|---|---|
| `ECC PEAK POWER/BM` | GPE: fase excéntrica brusca |
| `ECC DECELERATION IMPULSE/BM` | GPE: TUT / Ecc Overload |
| `ECC DECEL RFD` | SPE: Phase 0 stiff landing |

**No hizo falta tocar nada de fondo.** El bloque ya tenía el mecanismo: cada descriptor admite `orient: [{ op, u, texto }]` y `orientacionDe` devuelve la primera regla que se cumple comparando el percentil contra un umbral con nombre. Son tres líneas declarativas.

**Con p50 habría hecho falta un umbral nuevo; con p65 no.** En la primera versión se añadió `p50: 50` a `UMBRALES_DEFAULT` y su campo en Ajustes, porque un umbral que parece editable y no lo es acaba sorprendiendo. Al cambiar a **p65** todo eso sobra: `p65` ya existe y ya es editable, así que las tres orientaciones lo siguen si el usuario lo cambia. Se revirtió `p50` por completo. Solo se amplió la etiqueta del campo de Ajustes para que nombre también a estas tres.

**El umbral es ESTRICTO (`<`):** un percentil 65 exacto NO marca. Encaja con el resto del bloque, donde las reglas de la banda alta usan `>= p65`: las dos no se solapan y el borde cae siempre en la banda mejor, que es el criterio del usuario desde el 30/11/2026.

**Dos guardas existentes saltaron, y las dos tenían razón.**
1. `prueba-composite.test.mjs` tenía una comprobación que usaba `decel.scores[0]` **justo porque no tenía reglas**, y desde hoy sí las tiene. Se apunta a un descriptor pelado (`{ test, variable }` sin `orient`), que comprueba lo mismo y no se estropea cuando a una variable real se le añaden orientaciones.
2. `prueba-navegador.cjs` tiene una **lista blanca** de los textos que pueden aparecer en la columna Orientation, para que nadie cuele uno inventado. Falló con los tres nuevos. Se añaden a la lista, y además tres comprobaciones nuevas: que cada variable diga SU texto cuando está por debajo de 65, que no lo diga cuando llega, y que **ninguna otra fila del desglose** use un texto con «GPE:» o «SPE:».

## 182. Matriz de correlaciones en rojo–azul, variable de partida y la media de las dos piernas (10i-0.45.0)

**Lo que pidió.** Dos cosas, el 4/12/2026. Primera: «Usar rojo-azul igualmente. Quiero que mi dashboard sea científicamente muy potente, y si esos
son los colores universales, no hay debate». Segunda: «me gustaría que en team-wide analysis pueda escoger arriba del todo una variable y se habran
todos los gráficos con esa variable (sin cambiar que en cada tipo de gráfica siga habiendo el menú y la pueda cambiar). En los gráficos que hay 2
variables se marca la primera la que he escogido, y la segunda queda sin marcar a la espera de que la seleccione».

### La escala de color

Una correlación tiene SIGNO, y la escala de antes (tres clases: alta, media, baja) lo tiraba a la basura: ρ = +0,8 y ρ = −0,8 salían del mismo
color. Eso no es una preferencia estética, es información perdida. La escala ahora es **divergente de 13 escalones**, de azul (−1) a blanco (0) a
rojo (+1), con los extremos de RdBu (`#2166ac` y `#b2182b`). Azul–blanco–rojo es la convención de las matrices de correlación en la literatura, que
es exactamente el argumento que él dio.

**Por qué son CLASES de CSS y no un color calculado por celda.** Dos restricciones se juntan y no dejan otra salida:
- La CSP prohíbe los estilos en línea, así que no se puede escribir `style="background:#xxx"` en la celda.
- `domToBlob` de `copiar.js` **redibuja la tabla a mano sobre un lienzo** leyendo el color de fondo YA CALCULADO de cada celda. Si el color no sale
  de la hoja de estilos, al copiar la imagen se pierde.
Trece clases, cada una con su fondo **y su color de letra** (en los extremos oscuros la letra tiene que ser blanca o no se lee). Es la única forma
que sobrevive a las dos cosas a la vez.

Otros dos detalles de lectura: las celdas con menos de `2 × muestra mínima` jugadores llevan un **borde de puntos** —el color dice lo mismo tenga
detrás 8 jugadores o 40, y eso engaña—, y a partir de 12 filas o columnas los números se esconden y el valor queda en el `title`, porque con 17
variables no caben y el cuadro se vuelve ilegible.

**Agrupar por similitud.** Casilla opcional, apagada por defecto. Agrupamiento jerárquico por enlace medio sobre la distancia euclídea entre los
perfiles de correlación. No inventa nada: solo reordena. En los datos reales deja juntas, en azul y al fondo, las tres duraciones (`concentric
duration`, `contraction time`, `ecc decel phase duration`), que son las que correlacionan en negativo con todo lo que es fuerza y potencia. Es
coherente con la física del salto, no un artefacto.

### La variable de partida

Un cuadro nuevo, el primero de la pantalla. Se elige UNA variable y se rellenan de golpe la dispersión, el ranking, las barras gemelas, el mapa de
calor, la matriz y la evolución del grupo. Donde hacen falta dos, se pone la primera y **la segunda se queda vacía a la espera**, tal como pidió.
Los menús de cada cuadro siguen ahí y mandan sobre esto: elegir arriba rellena, no bloquea.

### La media de las dos piernas: rectifico la decisión 782

Él escribió «En la mayoría de gráficos ya existe: Left / right / media de left y right». **No era así.** La media solo existía en la dispersión. La
decisión 782 la había dejado fuera a propósito, y el motivo era bueno: la referencia. Pero era un motivo contra una implementación concreta, no
contra la idea.

El problema de fondo sigue siendo el de la entrada 440 (24/11/2026): **una columna de medias NO se puede medir contra la referencia de las piernas
sueltas**. La referencia de una pierna suelta se construye juntando izquierdas y derechas de toda la plantilla; la de una media, con la distribución
de las MEDIAS de cada jugador, que es una distribución distinta y más estrecha. Mezclarlas ya costó un error real.

`referenciaColumna` es lo que faltaba: decide por el lado de la columna cuál de las dos referencias toca, y lo hace en UN solo sitio del que tiran
la tabla de plantilla, el ranking y las barras gemelas. La media sigue siendo la de las dos piernas **de la misma sesión**: una sesión con un solo
lado no cuenta, y eso se dice en pantalla.

### Dos fallos propios, y cómo salieron

1. **`lc is not defined`.** Escribí `lc(...)` en el cuadro nuevo; esa función no existe en ese archivo. Era un error de ejecución puro: `node
   --check` no lo ve, porque la sintaxis es válida, y ninguna prueba de unidad lo ve, porque el código solo corre al mover el menú. Lo cazó la
   prueba de navegador —`pageerror`— **en cuanto escribí una comprobación que USA el menú nuevo**. Sin esa comprobación habría llegado al usuario.
   La lección no es añadir una lint: es que **todo control nuevo se entrega con una prueba que lo acciona**. Probé a escribir un detector de
   identificadores sin declarar con expresiones regulares y daba 753 falsos positivos; hacerlo bien pide un analizador sintáctico de verdad
   (acorn), que no está instalado y obligaría a reinstalar dependencias. Queda anotado como pendiente, no como hecho.
2. **«CON IMPULSE 100MS PER LIMBL».** La etiqueta de la variable estaba escrita TRES veces: fila de la matriz, columna de la matriz y cabecera del
   mapa de calor. Las tres se habían desviado. Una perdió el espacio de delante del lado, y en mayúsculas se leía pegado. Peor: la del mapa de calor
   era `side === 'L' ? 'asim-l' : 'asim-r'`, escrita cuando solo había dos lados, así que al aparecer la media la habría pintado de **naranja**, el
   color reservado a la pierna derecha. Ahora hay una sola función, `marcaLado`, con el espacio dentro, y dos comprobaciones nuevas: que las
   etiquetas de fila y de columna coincidan carácter a carácter con el mismo test arriba y a la izquierda, y que el marcador de la media no use el
   color de la derecha.

Es el mismo patrón que ya costó caro en Déficits y en la asimetría: **un concepto escrito dos veces acaba siendo dos conceptos distintos.**

## 183. Cabeceras de la matriz en vertical y etiquetas de fila pegadas a la rejilla (10i-0.46.0)

**Lo que pidió** (5/12/2026, con una referencia delante): «Texto de las filas alineado a la izquierda, texto de las columnas vertical (con lo que
disminuímos mucho el tamaño del cuadro, cabe en una sola pantalla pese a haber muchas variables, y facilita mucho la interpretación macro)».
Rectificó a los pocos minutos: «filas justificadas a la derecha quería decir». Que es lo correcto: pegadas a la rejilla, el ojo no cruza un hueco
variable para localizar la fila que está leyendo, y es lo que hacen las matrices publicadas.

**El argumento es de legibilidad, no de estética, y se mide.** Antes: 1194 × 884 px, con desplazamiento lateral, así que el mapa entero NUNCA se
veía de una vez — justo lo contrario de para lo que sirve. Ahora: **539 × 569 px, sin desplazamiento**. Tres cambios para llegar ahí:

1. **Cabeceras en vertical** con `writing-mode: vertical-rl` + `rotate(180deg)`. Se eligió esto y NO un `rotate(-90deg)` con posición absoluta
   porque así el texto **sigue en el flujo**: la altura de la cabecera la marca la etiqueta más larga en vez de un número fijo en píxeles que unas
   veces sobra y otras corta la palabra. El ancho de la columna pasa a marcarlo la celda (20 px) y no la etiqueta.
2. **La tabla deja de estirarse al ancho de la tarjeta** (`width: auto`). El `width: 100%` heredado dejaba ~880 px muertos entre las etiquetas y
   el mapa.
3. **Celda cuadrada, 20 × 20 px.** Con la altura de fila por defecto salían rectángulos de 20 × 66 y los bloques de color se deformaban, que es
   exactamente lo que estorba para leer el conjunto.

Se quitan también las mayúsculas y el espaciado de letra de la cabecera: en vertical cada letra suelta se come altura, y aquí la altura es el
presupuesto. De paso la columna se lee igual que la fila, que es la misma etiqueta.

### Lo que casi se rompe sin que se viera: la imagen copiada

`domToBlob` **redibuja la tabla a mano sobre un lienzo** y escribe siempre en horizontal, en la posición que le da el navegador. Con las cabeceras
giradas, «Copy image» habría entregado una imagen con cada etiqueta tumbada saliendo de su columna de 20 px y derramándose por encima del resto:
ilegible, y nadie se habría enterado hasta pegarla en un PowerPoint.

Ahora `domToBlob` reconoce el texto vertical **por el `writing-mode` ya calculado**, no por una clase: cualquier texto vertical que se añada mañana
queda cubierto sin tocar nada. Gira el lienzo y escribe desde abajo.

Un detalle que costó un intento: la primera versión avanzaba **sumando anchos de letra** con `measureText`, y se perdía el espacio entre el nombre
y la marca de lado —es un nodo de solo espacio, que se descarta— con lo que salía «per limb**L**». Exactamente el mismo texto pegado de la entrada
182, por un camino distinto. La segunda versión toma la posición de cada trozo del **rectángulo que ya ha calculado el navegador**, igual que la
rama horizontal: el hueco es el que es y no depende de que la fuente del lienzo mida igual que la de la pantalla.

**Comprobación nueva que vale la pena.** No basta con mirar que la imagen se genera. Se cuenta la **tinta** del PNG en la banda de la cabecera a la
derecha del borde de la rejilla: si el texto se dibujara en horizontal se derramaría ahí. Tiene que haber **cero** píxeles encendidos fuera y más
de 200 dentro. Es una comprobación que mira el resultado, no el camino.

## 184. Una sola escritura de la etiqueta de variable, y una prueba intermitente que saltó de verdad (10i-0.47.0)

**Lo que vio el usuario.** La misma variable se llamaba de dos maneras en la misma pantalla: «CMJ · ECC DECEL RFD (N/s/kg) · Izquierda» en los
desplegables de la dispersión y «cmj · ecc decel rfd (N/s/kg) · L» en el del ranking. Dijo «unifica».

**Eran TRES escrituras, no dos.** `variableOptions` (asociaciones.js) la armaba en crudo con el lado en largo; `optsRank` (pages-asociaciones.js)
la armaba con `dn()` y el lado en una letra; `columnasDeTest` (teamwide.js) una tercera, sin nombre de test. Es, por cuarta vez este mes, el mismo
patrón: **un concepto escrito dos veces acaba siendo dos conceptos distintos.**

Ahora hay una función, `etiquetaVariable({ test, variable, side, unit })`, en `asociaciones.js`. De ella tiran los cinco desplegables de Team-Wide y
las etiquetas de los ejes y de las barras gemelas, que se derivaban de las mismas opciones.

**Forma elegida:** minúsculas (como el resto del dashboard) y lado abreviado **Izq. / Der. / Media**. Se descartó la letra suelta `L`/`R`/`M`
porque en una lista de texto no lleva el color al lado que sí tiene en la matriz y en el mapa de calor, y una «M» sola no se entiende.
`columnasDeTest` se deja como está a propósito: no alimenta ningún desplegable, va dentro de las tablas y no tiene nombre de test que poner.

**Dos comprobaciones nuevas.** Una de unidad: la etiqueta de cada opción es *exactamente* la que devuelve `etiquetaVariable`. Y una de navegador,
que es la que de verdad cierra el caso: recorre TODOS los desplegables de la pantalla y, por clave, exige que el texto sea el mismo en todos. Si
mañana alguien vuelve a escribir la etiqueta a mano en un sitio, salta.

### Una prueba intermitente, cazada por casualidad

Al pasar la suite saltó `informe CSV sin valores de datos`, de la importación, que no tiene nada que ver con esto. Aislada pasaba; a la segunda
vuelta de la suite completa, también. Era **intermitente**, y la causa estaba en la prueba, no en el producto:

```js
check('informe CSV sin valores de datos', !/410|398\.5|380[.,]5/.test(csv) && /Resumen/.test(csv));
```

Buscaba «410» —uno de los valores medidos del juego de datos— en **todo** el CSV. Y el CSV lleva en su primera línea la fecha y la hora de la
importación. Un instante como `2026-12-05T05:41:03.410Z` contiene «410» y hacía fallar la prueba sin que nada estuviera mal. Reproducido con esa
fecha exacta: la comprobación antigua falla, la nueva no.

Lo que se quiere comprobar es que el informe no filtra **valores medidos**, así que ahora se mira todo el CSV menos la línea de metadatos.

**Por qué importa más de lo que parece.** Una prueba que falla una vez de cada mil enseña a no fiarse del semáforo, y el día que salte por un
motivo real se mirará para otro lado. Un fallo intermitente se arregla o se borra; no se deja.

## 185. Copia de seguridad automática antes de cada importación, con deshacer (10i-0.48.0)

Era el pendiente más valioso de la lista, señalado varias veces. Importar es la única operación que escribe mucho de golpe sobre datos reales:
crea sesiones, completa otras, resuelve conflictos, guarda alias, pesos y alturas. Hasta hoy, si un fichero venía mal —una columna mal asignada,
una fecha equivocada, el test que no era— la única salida era restaurar a mano una copia descargada, **si la había**.

### La decisión de fondo: copia entera, no «deshacer el lote»

Se valoraron las dos.

**Deshacer quirúrgicamente el lote** obliga a saber invertir CADA cosa que hace una importación. Y algunas no son invertibles sin guardar antes
el estado anterior: una sesión «ampliada» pisa valores que ya estaban, un conflicto «reemplazado» también. Habría que guardar una imagen previa de
todo eso… que es exactamente una copia. Con el agravante de que basta equivocarse en un caso para corromper datos **en silencio**.

**La copia entera** tiene UN solo camino: el mismo `restoreBackup` que ya se usa para las copias de fichero, que verifica lo escrito y aborta la
transacción si no cuadra. Código ya probado, no código nuevo en el camino crítico.

**El coste no era un argumento, y se midió antes de decidir.** Sobre la base real del usuario (84 jugadores, 626 sesiones, 42 tests, 189
variables): **0,47 MB en crudo y 0,06 MB comprimida**. Diez copias ocupan menos que una foto. Por eso no hay diferenciales ni recortes: se guarda
todo, siempre.

### La red debajo de la red

Restaurar una copia automática hace **antes** otra copia automática. Deshacer es, por tanto, deshacible: si te equivocas de botón, o resulta que
la importación era buena y lo que fallaba era otra cosa, se vuelve. La prueba lo recorre entero: deshacer, comprobar, rehacer, comprobar.

### Dos detalles del esquema que NO son opcionales

La tabla `copiasAuto` (esquema 9) está en `NON_BACKUP_TABLES` por dos motivos, y cualquiera de los dos solo rompe:

1. Si entrara en la copia, **cada copia contendría las anteriores** y crecerían una encima de otra.
2. Si `restoreBackup` la vaciara, al deshacer una importación **desaparecería la lista de copias**, incluida la que se acaba de hacer para poder
   deshacer el propio deshacer. Te quedarías sin red justo en el momento de usarla.

Hay una comprobación para cada uno.

### Alcance: TODAS las importaciones

«Antes de importar» no puede significar «a veces». La copia se hace en los seis caminos que importan datos: el asistente principal (Excel propio y
VALD), cargas de Iso-Hold/RM, cargas bilateral y por pierna, ángulos desde imagen, exploración de cadera y antropometrías. **Si la copia no se
puede guardar, no se importa**: entrar sin red a la única operación que escribe en masa es precisamente lo que esto viene a evitar.

En el asistente principal va DENTRO de `save` y no dentro de `commitImport`: una importación de VALD llama a `commitImport` una vez por test, así
que ahí dentro saldrían nueve copias de un solo fichero. `save` es el único punto por el que pasan las dos importaciones y se corresponde con UNA
acción del usuario.

### Caso límite conocido, por escrito

Si la copia se hizo sobre una base **sin catálogo** (solo pasa en una instalación recién estrenada), al restaurar se vuelve a sembrar el catálogo
inicial: es la reparación que `restoreBackup` hace para copias anteriores al esquema 3, y nunca pisa un catálogo que ya exista. El resultado —base
vacía con catálogo inicial— es lo que tiene cualquier instalación nueva. Queda escrito y con prueba propia para que nadie lo descubra un día
pensando que es un fallo.

### Lo que se comprueba

22 comprobaciones de unidad y 7 de navegador. Las de navegador no miran el código: **importan de verdad por la pantalla, cuentan las sesiones,
pulsan el botón de deshacer y vuelven a contarlas**. Van al final de la suite a propósito, porque restaurar se lleva por delante los datos
sembrados y cualquier comprobación posterior fallaría.

### Alambres trampa actualizados

Subir a esquema 9 hizo saltar siete comprobaciones que llevaban el número 8 escrito a mano. Se actualizan a mano, que es su función: son trampas
para que un cambio de esquema no pase inadvertido. Dos de ellas sí se hicieron relativas (`db.verno + 1` para «esquema posterior»), porque ahí el
número fijo no comprobaba nada, solo envejecía.

## 186. Mapa de calor con el formato de la matriz y cabecera fija (10i-0.49.0)

**Lo que pidió** (5/12/2026, con una captura delante): «El mismo formato que le hemos dado a matriz de correlaciones lo quiero para mapa de calor de
percentiles, que ahora mismo también tiene una visualización muy poco útil. Además quiero que al bajar por la pantalla se siga viendo la fila de las
variables (que se vaya desplazando) porque sinó no se ve qué variable estoy evaluando». Y a los pocos minutos: «se siguen viendo demasiado grandes
los datos (las filas y columnas pueden ser más estrechas)».

### Medido sobre la base real (84 jugadores, 20 columnas)

| | Antes | Ahora |
|---|---|---|
| Tamaño de la tabla | 1392 × 4437 px | **1196 × 2808 px** |
| Desplazamiento lateral | sí | **no** |
| Alto por fila | ~49 px | **~30 px** |
| Jugadores a la vista | 7 | **19** |

**«El mismo formato» NO quiere decir lo mismo que en la matriz.** Allí los números se esconden a partir de doce variables porque el dato es el
color. Aquí el número y el percentil **son** el dato: se aprietan, no se esconden. De la matriz se toman las cabeceras en vertical y las etiquetas
de fila justificadas a la derecha, que es lo que hace que el ancho lo marque la celda y no la etiqueta.

### La cabecera fija y por qué hizo falta una caja con alto propio

`position: sticky` se engancha al contenedor que se desplaza. La caja de la tabla no se desplazaba por dentro —crecía hasta donde hiciera falta y
el que se desplazaba era la página—, así que una cabecera pegada no se habría enganchado a nada. Por eso la caja lleva ahora alto limitado
(`calc(100vh - 13rem)`) y desplazamiento propio. De paso, la columna del jugador se queda fija al desplazarse a lo ancho: es el mismo problema en
el otro eje, y sin ella una tabla ancha deja de decir de quién es cada fila.

### Lo que eso iba a romper, y no se vio hasta buscarlo

`domToBlob` dimensiona el lienzo con el rectángulo del elemento. Con la caja recortada, **«Copy image» habría entregado la tabla cortada a lo que
se ve** —unos 15 jugadores de 84— y con la cabecera dibujada en la posición en la que se hubiera quedado enganchada, encima de las filas. Nadie se
habría enterado hasta pegarla en un PowerPoint.

Ahora `domToBlob` le quita a la caja el alto y el pegado mientras mide y dibuja, y se los devuelve al terminar. Todo es síncrono, así que nadie
llega a ver la tabla estirada. Comprobado: la imagen sale de 5736 px de alto con la caja de 790.

### Tres detalles que salieron al mirarlo en pantalla

1. **«concentric durationms».** La unidad llevaba `margin-left`, y en escritura vertical la izquierda no es el principio de la línea. Con la
   propiedad lógica (`margin-inline-start`) el margen se gira con el texto. Tercera vez esta semana que aparece texto pegado, y las tres por un
   motivo distinto: vale la pena mirar siempre las capturas.
2. **El marcador de fila discordante.** Al justificar los nombres a la derecha se quedó huérfano al otro extremo de la celda. Se probó a moverlo
   junto al nombre y allí **desaparece**: es naranja y cae sobre celdas que muy a menudo son naranjas. Se queda a la izquierda, contra el fondo
   oscuro. Una bandera en el margen se lee; una invisible no sirve.
3. **El percentil se quedó ilegible** al encoger la letra, porque iba atenuado al 85 %. Se le quita la atenuación: hereda el color de texto de su
   banda, que ya está elegido para contrastar con ese fondo. El percentil es el dato de referencia, no un adorno.

### Una prueba que pasaba sin comprobar nada

La primera versión de la comprobación de la cabecera fija daba verde con `desplazado: 0`: el juego de datos de la prueba tiene doce jugadores, la
tabla cabe entera y la caja nunca se desplaza. Al forzar un alto apareció el fallo de verdad… que también era de la prueba: el alto se imponía con
un estilo en línea, que **le gana a la clase** que `domToBlob` usa para soltar el recorte, y además era menor que la propia cabecera.

La versión definitiva hace dos cosas distintas a propósito: para la cabecera fija calcula el alto **a partir de la propia cabecera** (un número
fijo valía para el juego de pruebas y no para la base real, con etiquetas verticales de más de 200 px), y para la copia aprieta la caja
**estrechando la ventana**, de modo que el alto lo pone el `calc()` de la hoja de estilos y se prueba el camino real, clase incluida.

Es la misma lección de la entrada 182 por tercera vez: **una comprobación que no puede fallar no está comprobando nada.**

## 187. Una sola escala de letra para todos los cuadros de Team-Wide (10i-0.50.0)

**Lo que pidió** (5/12/2026): «Unifica la letra de todos los gráficos también, la del gráfico de "ranking de la plantilla" es la correcta».

**Por qué el ranking era el correcto, y no por casualidad.** Es el ÚNICO que no llevaba el tamaño de letra escrito dentro del SVG: lo tomaba de la
hoja de estilos. Los otros tres lo llevaban a mano, cada uno con su número, y el resultado medido eran **cinco tamaños distintos para los mismos
tres papeles**:

| Cuadro | Etiqueta | Valor | Eje |
|---|---|---|---|
| Ranking de la plantilla (la referencia) | 10 px | 9,5 px | 9 px |
| Entre jugadores (dispersión) | 9 px | 11 px | — |
| Dos métricas enfrentadas | 9,5 px | 10,5 px | 9 px |
| Asimetrías de toda la plantilla | 11 px | 10,5 px | 10 px |

**La escala, en un solo sitio.** Cuatro variables en la hoja de estilos —`--g-etiqueta` (10 px), `--g-valor` (9,5), `--g-eje` (9) y `--g-rotulo`
(12)— y **ni un `font-size` escrito a mano** en el código de los cuadros. Cambiarlas ahí los cambia todos a la vez. Hay una prueba que lo vigila:
si alguien vuelve a escribir un tamaño dentro del SVG, salta.

Los papeles son tres y se reparten igual en todas partes: el NOMBRE (del jugador, de la fila, de la columna) va a `etiqueta`; el NÚMERO, a `valor`;
y todo lo secundario —medianas, percentiles, unidades, extremos del eje, marcadores de lado— a `eje`.

**Alcance: también las tablas, por decisión suya.** Se le preguntó, porque no era obvio: «gráficos» en castellano suele querer decir los cuadros de
barras y puntos, y el mapa de calor acababa de ajustarse a su gusto veinte minutos antes. Eligió llevar también las tablas. Mapa de calor, matriz y
evolución del grupo tiran ahora de las mismas variables.

**Lo que NO entra, a propósito:** la tabla de estadísticos (Pearson, Spearman) y la de observaciones de «Entre jugadores». Eso es texto para leer,
no una visualización, y a 9,5 px no se lee bien.

**Un detalle que habría costado media tarde a mano.** Perseguir elemento por elemento no acababa nunca: se escapaban los «—» (`.muted` fija
`.92rem` en ABSOLUTO, así que se impone a lo heredado) y varios `small` con reglas más específicas. La solución es fijar la BASE en la tabla y
hacer que lo de dentro herede, con dos excepciones explícitas. Se verificó midiendo en pantalla el tamaño calculado de cada hoja de texto de cada
tarjeta, no leyendo el CSS.

### Otra comprobación que fallaba sin que nada fallara

Al encoger la letra, el mapa de calor pasó a medir 2183 px de alto en vez de 2808, y la caja de la prueba solo se desplazaba 146 px. La
comprobación de la cabecera fija comparaba la primera fila contra **la posición de la cabecera**, y con tan poco desplazamiento la fila no llegaba
a subir tanto: FALLO, sin que nada estuviera mal. Lo que prueba que la cabecera está pegada es que **las filas se mueven y ella no**, así que ahora
la fila se compara consigo misma, antes y después. Tercera vez esta semana que una comprobación mide la cosa equivocada.

## 188. Suelo de ruido: cuánto baila cada test por sí solo (10i-0.51.0)

**Por qué.** El dashboard presentaba todos los números con la misma seguridad. «11 % de asimetría» se leía como un hecho. No lo es: si repites el
test sin que pase nada, el número se mueve solo.

**Medido sobre los datos reales del usuario, antes de construir nada.** 626 sesiones, 473 parejas consecutivas del mismo jugador y el mismo test,
de las cuales **68 separadas ≤7 días** y 120 ≤14. Solo el CMJ llega a muestra suficiente; el resto de tests no alcanza 5 parejas.

Método de Hopkins: error típico = desviación de las diferencias ÷ √2 (se divide porque la diferencia entre dos medidas arrastra el error de las
dos); CV sobre logaritmos; SWC = 0,2 × dispersión entre jugadores; MDC95 = error × 2,77; margen de una medida suelta = error × 1,96.

**El resultado, que es el motivo de todo lo demás:**
- **20 de las 21 columnas del CMJ bailan más de lo que merecería la pena detectar.** La única excepción es `CON IMPULSE` (razón 0,86).
- Las asimetrías son lo peor: `ECC DECEL RFD ASYM` baila 9,5 puntos, así que una medida suelta tiene un margen de ±18,5. **Entre dos tercios y
  tres cuartos de las asimetrías de la plantilla no se distinguen de cero** (de 25 a 36 % de los jugadores superan el margen, según el índice).

Esto NO invalida comparar entre jugadores —ahí las diferencias son mucho mayores que el baile, y el método de Cohen sigue en pie— pero sí invalida
leer la cifra de un jugador suelto como si fuera exacta.

### Dos decisiones del usuario, preguntadas en cristiano

Se le preguntó dos veces. La primera, con jerga, y contestó: «No sé nada de estadística ni de lo que me hablas. Explícame bien esos conceptos y
vuelve a enviarme las preguntas». **Tenía razón y la culpa fue mía**: había soltado «error típico», «SWC» y «MDC95» sin explicarlos. Se reescribió
todo con una báscula de baño como ejemplo y entonces eligió:
- Dónde avisa: **asimetrías y evolución**, más una pantalla nueva de fiabilidad.
- Qué se ve cuando un valor cae dentro del margen: **el número, atenuado y con aviso**. No se oculta.

### Lo que hay que saber del cálculo

**La asimetría se mide sobre la asimetría, no sobre cada pierna.** Los errores de las dos piernas están correlacionados —un día malo lo es para las
dos— así que sumarlos da un número equivocado. Hay una prueba que lo demuestra: con las dos piernas bailando a la vez, el error de la asimetría
sale ~0; bailando en sentidos opuestos, sale cinco veces mayor. Como la mayoría de las asimetrías se CALCULAN y no están guardadas, hizo falta
`ruidoDerivado`, que toma la función del valor de quien llama: así no aparece una segunda definición de «asimetría».

**Ventana de 7 días por defecto.** Más larga da más parejas y una medida más estable, pero se cuela cambio biológico real y el error sale inflado.
Un error inflado descarta como ruido asimetrías que son reales, y para decidir sobre un jugador ese es el error que más caro sale.

**Por debajo de 10 parejas no se publica nada.** Un suelo de ruido mal medido es peor que ninguno.

**«No se sabe» no es «no hay problema».** `dentroDelRuido` devuelve `null`, no `false`, cuando no hay error típico medido. Hay una prueba para eso.

### Hallazgo colateral: 21 copias de la misma función

Al necesitar formatear números apareció que `nf` está definida **21 veces** en el proyecto, con **10 definiciones distintas**: unas comprueban que
el número sea finito y otras no —esas pueden escribir «NaN» en pantalla— y los decimales por defecto van de 0 a 2 según el fichero. Se crea la casa
canónica en `util.js` y lo nuevo tira de ahí; unificar las 21 queda pendiente, fichero a fichero. La prueba de navegador vigila que la pantalla
nueva no escriba nunca «NaN».

### Dos pruebas que fallaban sin que nada fallara

1. **La poda de copias automáticas.** Sembraba copias a las 10:00 UTC del día en que se escribió la prueba; a las 15:00 de ese mismo día dejaron
   de ser «las más recientes» y la prueba falló sola. Ahora usan una fecha fija y lejana.
2. **Dos comprobaciones de la pantalla de fiabilidad** exigían que los números cambiaran al ampliar la ventana y que hubiera variables sin
   porcentaje. Con doce jugadores de prueba eso depende del juego de datos. Se cambian por invariantes que valen con cualquiera: *ampliar la
   ventana nunca da menos parejas* y *ninguna celda escribe NaN*. Que la ventana manda sobre el cálculo se comprueba en la suite de unidad, con
   datos sembrados a propósito.

Van ya cinco comprobaciones esta semana que medían la cosa equivocada. No es mala suerte: es que una prueba escrita mirando un juego de datos
concreto comprueba ese juego de datos, no la regla.

## 189. Auditoría profunda: programación, estabilidad, arquitectura y cálculo (10i-0.52.0)

Pedida por el usuario el 5/12/2026. Se hizo **midiendo**, no opinando: cada afirmación de abajo sale de un análisis sobre el código o de un
barrido de la aplicación con los datos reales.

### El tamaño del problema

19 381 líneas de código en 116 módulos; 11 073 líneas de prueba en 79 ficheros. Proporción prueba/código 0,57. El módulo más grande tiene 815
líneas. No hay monolitos.

### Lo que está BIEN, y conviene dejarlo escrito

- **El emparejado de jugadores, que es el camino de más riesgo, va por UNA sola función** (`normalizeName` en `jugadores.js`), usada por los seis
  módulos que la necesitan. Si eso estuviese duplicado, habría fichas de jugador partidas en dos. No lo está.
- **Las fechas de Excel NO se desplazan.** Se verificó ejecutando el conversor de la librería en la zona horaria del usuario (Europe/Madrid): la
  serie 44994 devuelve medianoche UTC, así que `toISOString().slice(0,10)` da «2023-03-09», no el día anterior. Era el fallo clásico y no está.
- **El separador de miles se detecta y se avisa** en `parseNumberCell` en vez de colarse como un número cualquiera.
- **`fechas.js` es correcto**: `daysBetween` fuerza la hora UTC en los dos extremos y `fmtDay` no construye fechas.
- **Hay límite de seguridad** (error boundary) y solo **una** promesa sin captura en código propio.
- **Barrido de 42 pantallas con los datos reales, con todo desplegado: cero texto roto y cero errores de consola.**
- **Rendimiento: la pantalla más lenta tarda 55 ms.** Los 22 recorridos de sesiones dentro de un bucle son cuadráticos sobre el papel e
  irrelevantes a esta escala (626 sesiones, 189 variables, 84 jugadores). **No se optimiza nada**: sería trabajo sin beneficio.

### El hallazgo de fondo: 37 conceptos escritos dos o más veces, 27 con definiciones DISTINTAS

| Concepto | Copias | Definiciones distintas | Riesgo real |
|---|---|---|---|
| `nf` (formato de número) | 22 | 10 | **Once copias no comprueban que el número sea finito: pueden escribir «NaN»** |
| `lc` (a minúsculas) | 11 | 3 | Bajo |
| `num` (parsear número) | 4 | 4 | Latente: una devuelve **0 para una celda vacía** |
| `norm` (normalizar texto) | 4 | 3 | Bajo: cada importador es coherente consigo mismo y no toca nombres de jugador |
| `dias` | 3 (eran 4) | 3 | Bajo, pero `fechas.js` ya tiene dueño para eso |

Dos matices que la medición obliga a hacer, y que sin medir se habrían contado peor de lo que son:
- La divergencia de `norm` **no** parte fichas de jugador: se usa para emparejar cabeceras y nombres de test, y cada importador usa la suya de
  forma coherente.
- `bandaDe` aparece tres veces con tres definiciones, pero son **tres funciones distintas con el mismo nombre**, no tres versiones de una. Es
  colisión de nombre, no divergencia de concepto.

### Lo que se arregla en esta versión

1. **La promesa del portapapeles sin captura** (`angulos-app.js`): el portapapeles rechaza cuando el navegador no da permiso o la ventana no tiene
   el foco, y el botón se quedaba mudo. Ahora avisa, como ya hacía `copiar.js`.
2. **`ruido.js` deja de tener su propia copia de `dias`** y usa `daysBetween`. Era la cuarta del proyecto y **la había escrito yo ayer**: el mismo
   fallo que llevo señalando toda la semana, cometido por mí mientras lo señalaba.
3. **Barrido permanente de texto roto** en la prueba de navegador: recorre once pantallas con todo desplegado y exige que no haya «NaN»,
   «undefined», «Infinity» ni «[object Object]» visibles. Mira el resultado, no el código, que es lo único que no envejece.

### Lo que NO se arregla, y por qué

- **Unificar las 22 copias de `nf`**: toca 22 ficheros y 10 comportamientos distintos. Hacerlo de golpe es exactamente el tipo de cambio que mete
  un fallo silencioso en un sitio que nadie mira. Se hace fichero a fichero, con las suites delante. La casa canónica ya está en `util.js`.
- **`ocr-core.js`, 282 líneas sin ninguna prueba**, es el mayor hueco de cobertura y está en un camino de entrada de datos.
- **50 de 794 exportaciones (6 %) no se usan fuera de su módulo ni en pruebas.** Es ruido, no un fallo; se poda cuando se toque cada fichero.

## 190. Deuda de la auditoría: el parseo de números unificado y 57 pruebas que nadie ejecutaba (10i-0.53.0)

El usuario preguntó si, siendo este proyecto el eje de su trabajo, convenía arreglar la duplicación o no tocar lo que funciona. La respuesta fue:
**no la refactorización grande, sí dos cosas acotadas**. Esto es lo que se hizo, y lo que se aprendió haciéndolo.

### 1. `num` unificado — pero solo tres de las cuatro copias

La auditoría contó cuatro copias. Al leerlas con detalle, **solo tres eran el mismo concepto**. La de `catalogo.js` no parsea nada: comprueba que
un valor YA numérico sea utilizable dentro de una fórmula. Fusionarla habría sido meter dos ideas distintas bajo un mismo nombre, que es lo
contrario del objetivo. Se le cambió el nombre a `numeroFinito` y la colisión desaparece.

Las tres que sí eran lo mismo —alta manual, antropometría y ángulos desde imagen— pasan a `aNumero`, en `util.js`, con el contrato por escrito:

- **vacío → `null`, que significa «no hay valor» y NO es cero.** Una de las tres devolvía **0 para una celda vacía**: un dato inventado donde no
  hay dato. Era el único riesgo real de los cinco conceptos duplicados que encontró la auditoría.
- ya numérico → se devuelve si es finito; texto con coma decimal → se parsea; cualquier otra cosa → `NaN`, ruidosamente.

**Una ambigüedad se deja sin resolver, y es deliberado:** «1.234» se interpreta como 1,234 y no como mil doscientos treinta y cuatro. Es lo que
hacían las tres copias, y cambiarlo alteraría en silencio tres pantallas. Donde el riesgo es real —los ficheros importados— `parseNumberCell` ya
detecta el separador de miles y avisa. Queda escrito en la prueba para que sea una decisión y no un descuido.

`util.js` no tenía NINGUNA prueba. Ahora tiene 27, incluida la del vacío que motivó el cambio.

### 2. Me equivoqué en la auditoría, y la corrección es mejor que el hallazgo

Dije que `ocr-core.js` eran «282 líneas sin ninguna prueba» y que era el mayor hueco de cobertura. **Es falso**: es la librería Tesseract
minificada, código de terceros en líneas larguísimas. Mi recuento midió líneas sin mirar qué había dentro.

Al rehacerlo separando código propio de dependencias apareció algo mejor: **existían 292 líneas de pruebas de geometría del digitalizador —57
comprobaciones sobre el motor real— que no ejecutaba nadie.** Solo corrían si alguien abría `angulos-pruebas.html` a mano.

Una prueba que nadie ejecuta no protege de nada. Ya van con las demás, y la suite exige que pasen las 57 y que no desaparezcan (mínimo 50).

Es el mejor resultado posible de esta tanda: **no hubo que escribir pruebas, hubo que enchufar las que ya estaban.**

### Lo que NO se tocó, y sigue sin tocarse a propósito

Las 22 copias de `nf`. Son deuda estética: lo peor que pueden hacer es escribir «NaN» en una pantalla, cosa que el barrido permanente de la
entrada 189 ya vigila. Tocar 22 ficheros con 10 comportamientos distintos, en un proyecto que funciona, es mal negocio. Se unifican cuando se
toque cada fichero por otro motivo.

## 191. Normative Benchmarking unificado de CMJ + SL CMJ: una fila por variable (10i-0.54.0)

Pedido del usuario (6/12/2026): **el mismo cuadro en los dos tests**, con cada variable en una FILA y columnas para CMJ, SL CMJ izquierda y
SL CMJ derecha. Con 18 variables, la disposición antigua (una COLUMNA por variable) obligaba a partir la tabla en bloques; girada, cabe entera
en una pantalla y se lee de un vistazo el salto a dos piernas contra cada pierna suelta.

### La regla que hace que esto no pueda dar números distintos

`pages-normativo-unificado.js` **no calcula ningún dato**. Llama a `columnasNormativas` —la misma función que alimenta el cuadro normal, Déficits
y COMPOSITE— una vez por test y solo EMPAREJA las variables por su nombre. Si algún día un número de este cuadro no coincidiera con el del cuadro
normal, el fallo solo podría estar en el emparejamiento: un segundo cálculo no existe. Es la lección del «68 frente a 60/68» aplicada de entrada,
y la prueba unitaria comprueba la IDENTIDAD de los objetos (`fila.bil === colsBil.find(...)`), no que los números se parezcan.

### El hueco entre las columnas no es decorativo

El percentil del CMJ se calcula contra la distribución de valores BILATERALES y el del SL CMJ contra la de piernas sueltas. Son dos referencias
distintas: un verde a la izquierda del hueco y un verde a la derecha no significan lo mismo. La separación lo recuerda a la vista y la prueba de
navegador comprueba que está dibujada (si alguien la quita por estética, salta).

### Decisiones de contenido

- **Cada celda reúne lo que antes ocupaba cuatro filas:** valor + cambio en % + cambio en SD, los DOS percentiles de La Liga (el elegido en
  «Referencia» en negrita y pintando el fondo, el otro detrás atenuado) y la banda de la Premier.
- **Todos los percentiles llevan «P» delante** (P58, no 58), pedido del usuario.
- **La Premier es una BANDA, nunca un número exacto.** La Premier publica cortes (P5, P25, P50, P75, P95), así que se enseña la zona. Esto nació de
  una corrección del usuario sobre una maqueta en la que yo había inventado un percentil exacto de la Premier.
- **El filtro «Referencia» se queda** (decisión del usuario, 6/12/2026). No cambia ningún dato: decide cuál de los dos percentiles manda el color y
  la negrita. Si el jugador no tiene posición principal, solo ofrece «todas las posiciones».
- **Natera no aparece:** solo existe para los tres Iso-Push, nunca para CMJ ni SL CMJ. Una fila permanentemente vacía es ruido.
- **SIN columna de «déficit bilateral»** (decisión del usuario, 6/12/2026). Se midió antes de descartarla, y la medición corrigió mi propia regla:
  la divisoria no es concéntrico/excéntrico sino **aditivo/no aditivo**. Sobre 69 jugadores, (L+R)/bilateral da 1,45 en Concentric Impulse, 1,31 en
  Force at Zero Velocity, 1,26 en Peak Power/BM y **1,25 en Eccentric Deceleration Impulse** (los impulsos y las fuerzas se suman entre piernas),
  pero 0,70 en Eccentric Deceleration RFD y 0,90 en Eccentric Peak Power (una velocidad de desarrollo y un pico NO se suman). Queda anotado por si
  se retoma: la columna solo tendría sentido en esas cuatro variables.
- **El texto explicativo va plegado** (`Desplegable`), pedido del usuario: se amplía solo si se quiere.
- **El suelo de ruido todavía NO llega a este cuadro.** Calcularlo aquí exige recorrer las sesiones de toda la plantilla por variable en cada
  dibujado; se deja fuera a propósito y se dice. El cuadro anterior tampoco lo tenía: no se pierde nada.

### Lo que el renombrado enseñó

El módulo nació como `normativo-unificado.js` y la prueba de arquitectura lo rechazó: «los módulos de cálculo no importan pantallas». Tenía razón
—es un módulo de pantalla con el nombre equivocado— y pasó a `pages-normativo-unificado.js`. La regla hizo exactamente su trabajo.

### Un defecto que encontró una imagen, no una prueba

El nombre de cada variable es un botón, y el estilo general de botón le ponía fondo claro: en el PNG copiado se veían barras blancas. Se descubrió
MIRANDO la captura que genera la propia suite. Ya hay comprobación de que ese fondo es transparente, así que no puede volver.

### Lo que no se tocó

`pages-normativo.js` no se ha modificado ni una línea: el resto de tests siguen con el cuadro de siempre, byte a byte. Lo que sí hubo que adaptar
son las comprobaciones de navegador que leían la tabla antigua en CMJ y SL CMJ. En vez de duplicarlas se escribió **un lector único** (`nbCelda`)
que entiende las dos disposiciones, de modo que los invariantes importantes —que COMPOSITE y Déficits usen EXACTAMENTE el percentil que se ve en
pantalla— siguen vigilando los dos tests sin partirse en dos versiones.

## 192. El cuadro unificado, legible: unidades, espaciado y una maquetación que no puede colapsar (10i-0.55.0)

Ocho correcciones del usuario sobre la 0.54.0 (6/12/2026), todas de legibilidad. La importante no es ninguna de las ocho, sino lo que destapó una.

### El fallo que no pude reproducir, y qué se hizo en su lugar

El usuario mandó una captura donde, en las celdas SIN cambio porcentual, el valor y el percentil salían pegados en el mismo renglón: «287P61 P60».
Antes de tocar nada se comprobaron dos cosas: (1) el dibujante del PNG coloca cada palabra en el rectángulo que le da el NAVEGADOR, así que esa
imagen es fiel al DOM y el problema no estaba en la copia; (2) las reglas (`display: block`) se midieron en un navegador real sobre una página
aislada con exactamente esa celda, y se aplicaban bien.

**No se consiguió reproducir, y no se inventó una causa.** Lo que se hizo fue quitar la dependencia: el contenido de cada celda es ahora una
COLUMNA FLEX. Los hijos de un contenedor flex ocupan una línea cada uno pase lo que pase con su `display`, así que las líneas no pueden fundirse
por una pelea de especificidad, por una regla que llegue después ni por una hoja de estilos a medio cargar.

Y la protección de verdad no es una regla de CSS sino una comprobación de GEOMETRÍA: dentro de cada celda, cada línea debe empezar más abajo que
la anterior. Medir el texto no habría detectado nunca este fallo; medir posiciones sí. La comprobación exige además haber medido celdas con y sin
cambio porcentual, que es justo la diferencia entre las celdas que fallaban y las que no.

### Las ocho correcciones

- **La unidad acompaña al valor** (`573 ms`), ya no al nombre de la variable. Las cajas son anchas y el nombre se lee mejor limpio.
- **El % y el SD comparten línea**: la celda baja de cinco líneas a tres.
- **El paréntesis vuelve a decir contra qué compara** (`+0,4 % vs prev`, `vs PA`, `vs PB`). Al girar la tabla desapareció el rótulo de fila que lo
  decía («Value (% change vs previous session)») y el número se quedó sin referencia. `columnasNormativas` compara con la sesión ANTERIOR en
  «Latest» y con el propio PA/PB en las otras dos bases: eso es lo que ahora se escribe.
- **Hueco real entre los dos percentiles y la banda de la Premier**, que iban pegados. Siguen en la misma línea, como le gustan al usuario.
- **«Left» y «Right»** en lugar de «Izquierda» y «Derecha», en los colores de lado de siempre (azul y naranja), con comprobación de que el color
  calculado es exactamente `--side-l` y `--side-r`.
- **La columna de asimetría**: el test arriba y «Asymmetry» abajo, igual que las demás. Y el porcentaje, el grado de Cohen y el cambio en SD en
  líneas separadas: iban pegados («4,1 % LHIGH»).
- **Las fechas, separadas por test**: «Latest (cmj 07/11/2026 · sl cmj 05/11/2026)». Con una sola fecha no se sabía de cuál de los dos era.
- **La variable medida por piernas dentro del salto bilateral** («con impulse 100ms per limb») pasa de dos números apretados sin contexto a las dos
  piernas UNA AL LADO DE OTRA, cada una con su valor, su unidad, su cambio y sus percentiles. Reutiliza el mismo trío que cualquier otra celda: no
  hay una maquetación aparte que pueda romperse por su cuenta.

### Un detalle de las pruebas que conviene recordar

El jugador sintético de la prueba de navegador NO tiene posición principal, así que allí solo se ve un percentil de La Liga. El usuario lo notó al
mirar la captura. No es un fallo: con posición asignada salen los dos. La disposición con los dos percentiles se verificó aparte, en una página
aislada con la hoja de estilos real. Queda anotado porque la captura sintética seguirá enseñando un solo percentil y volverá a parecer un fallo.

## 193. Normas nuevas de DSI, EUR y COMPOSITE (10i-0.56.0)

Documento del usuario `COMPOSITE_10_12.pptx` (10/12/2026). Antes de implementar se comparó con lo que había, porque buena parte ya estaba puesta:
los ratios del DSI y del EUR, por ejemplo, ya se calculaban exactamente como los define el documento (DSI = SL CMJ Concentric Peak Force/BM en BW,
Personal Average, ÷ Knee Iso-Push Peak Force en BW, Personal Average, con las dos piernas en una sola distribución; EUR = CMJ JH Personal Average ÷
Squat Jump JH Personal Best). Reimplementarlos habría sido tocar algo que ya era correcto.

### Lo que cambia de verdad

**Orientación de fuerza (DSI y EUR).** Cortes 0–40 / 40–60 / 60–100 → **0–35 / 35–65 / 65–100**. La banda del medio deja de llamarse «Concurrent
strength training» y pasa a **«Unhelpful ratio; see details»** en los dos. El tramo alto del EUR pasa de «Strength training orientation without SSC»
a **«Non-SSC training orientation»**. Los bordes exactos van con la banda de FUERA (el percentil 35 es banda baja, el 65 es banda alta), que es la
convención de todo el dashboard y la que ya usaba la regla del Knee Iso-Push.

**Eccentric Deceleration.** De tres tercios a **33 / 33 / 30 / 4**: `ECC DECEL PHASE DURATION` deja de ser informativa y pasa a puntuar con un 4 %.
Sin texto de aviso, decisión del usuario: las otras tres lo llevan, esta solo aporta su percentil.

**Explosive / Snappy.** De 80 / 20 a **60 / 7,5 / 7,5 / 25**, con dos variables nuevas: `CONCENTRIC DURATION` y el **Jump Height del Squat Jump**.
Solo `CON IMPULSE 100ms` sigue siendo imprescindible: preguntado qué hacer con un jugador sin Squat Jump, el usuario eligió repartir su 25 % entre
las otras tres antes que dejar la cualidad en «—», porque muchos jugadores no tienen ese test.

**Interpretativas nuevas.** Propulsive suma los dos leg press en %BW y el EUR con su conclusión; Energy Storage suma el Jump Height del Squat Jump.

### La contradicción del documento, y por qué se preguntó

El documento definía la etiqueta «Explosive / Propulsive tendency» **de dos formas distintas**: con 10 puntos de diferencia entre percentiles en el
bloque Propulsive y sin margen ninguno en el bloque Explosive. Es el mismo patrón de siempre —un concepto escrito dos veces acaba siendo dos
conceptos distintos—, solo que esta vez apareció en la especificación y no en el código. Preguntado, el usuario eligió **10 puntos en los dos
sitios**: una diferencia de uno o dos percentiles es ruido de medida, no una tendencia. La regla vive en `tendencia()`, escrita una sola vez, y una
prueba comprueba que las dos cualidades comparten la MISMA regla y no una copia cada una.

También se le preguntó por «Explossive» y «emphasys», que el documento trae mal escritos y el dashboard ya tenía bien: se queda la forma correcta.

### El fallo que encontró este trabajo

Las ayudas de las tarjetas del DSI y del EUR repetían los cortes **a mano** («0–40 · 40–60 · 60–100»). Al cambiar la norma se habrían quedado
mintiendo en pantalla, y ninguna prueba lo habría visto porque eran texto suelto. Ahora salen de `bandasOrientacion()`, generadas desde la propia
norma, y hay una comprobación de que el texto de cada banda es exactamente el que devuelve la decisión. No pueden volver a separarse.

### Una fragilidad de las pruebas, corregida de paso

`prueba-composite.test.mjs` localizaba las variables interpretativas **por su posición en la lista** (`interp[1]`, `interp[4]`…). Al añadir el
usuario interpretativas nuevas, media docena de comprobaciones falló sin que nada estuviera mal. Ahora se buscan por lo que SON. Al hacerlo salió
además una colisión: `JH (imp-mom)` se llama igual en el CMJ y en el Squat Jump, así que buscar solo por nombre de variable devolvía la que no era.
En la aplicación no afecta (`claveDesc` incluye el test), pero conviene recordarlo: el nombre de una variable NO la identifica por sí solo.

## 194. Variables nuevas del Squat Jump y su variable por defecto (10i-0.57.0)

Exportación nueva del usuario (`SQUAT JUMP.csv`, 10/12/2026, 87 filas). El Squat Jump pasa de 4 a 8 variables.

### Lo que entra y lo que NO

Entran cuatro, con los MISMOS nombres que sus equivalentes del CMJ —`CON PEAK POWER/BM`, `CON IMPULSE`, `CON IMPULSE PER LIMB`,
`CON IMPULSE 100ms PER LIMB`— para que los percentiles, COMPOSITE y los gráficos las traten igual. Las seis columnas de origen traen dato en las
87 filas, comprobado antes de añadirlas.

**`Countermovement Depth` no entra.** Vale `0,0` en las 87 filas, y no es casualidad: un salto desde sentadilla no tiene contramovimiento. Una
variable que siempre vale cero no informa de nada y además ensuciaría su propia distribución de percentiles con una muestra degenerada. Hay una
prueba de que no se cuela.

**La fila `LSJ` (salto lastrado con 27,5 kg) se sigue omitiendo**, igual que las filas `SJ` con carga adicional. Ya era el comportamiento y es el
correcto: mezclar saltos lastrados con los de peso corporal corrompería la referencia de La Liga.

### La variable por defecto, como excepción visible

El usuario quiere que el Squat Jump abra con el **Jump Height**. La regla general pone el RSI delante en Fast Dynamic Strength y Reactive Strength,
y el Squat Jump está en la primera. En vez de retocar esa regla —que habría cambiado también el CMJ y el SL CMJ— se declara una excepción por test
en `DEFECTO_POR_TEST` (relativos.js). Manda sobre el RSI, pero solo si esa variable tiene datos: si no, se vuelve a la regla de siempre antes que
dejar la pantalla vacía. Hay prueba de las tres cosas, incluida la de que CMJ y SL CMJ NO cambian.

### La barrera que hizo su trabajo

Al cambiar el catálogo, `prueba-contratos` paró la entrega con un mensaje explícito: «el catálogo ha cambiado y CATALOG_SEED_VERSION sigue en 24:
súbela a 25 … o las bases que ya existen no recibirán el cambio». Exactamente el fallo que habría dejado al usuario sin las variables nuevas en su
base real. Versión 25 y huella actualizada. La migración (`ensureSquatJump`) es idempotente, añade solo lo que falta por nombre y no toca ninguna
sesión ya importada: las variables nacen vacías y se llenan al reimportar el CSV.

### Una comprobación que dependía de los datos de prueba

Al añadir variables falló una comprobación de perímetros que no tiene nada que ver con el Squat Jump. La causa, verificada y no supuesta: los
valores sintéticos de la prueba de navegador se generan **a partir del id de cada variable** (`30 + id % 7 + i`), así que añadir variables en
cualquier parte del catálogo desplaza los ids y cambia todos los números. Una asimetría dejó de caer en banda y salió «sin grado», que es un estado
legítimo y explicado, no un fallo. La comprobación exigía grado en las cinco celdas; ahora comprueba la FORMA —grado con su distancia en SD, o
«sin grado»— y exige al menos una con grado. De paso, `filaPano` junta las celdas de TODAS las tablas del panorama y no solo de la primera.

Conviene recordarlo: **cualquier variable nueva en cualquier test mueve los datos sintéticos de toda la suite de navegador.** Una comprobación que
dependa de un valor concreto de esa plantilla volverá a fallar sin que nada esté roto.

## 195. Un fallo mío: descriptores que apuntaban a tests que nadie cargaba (10i-0.58.0)

Lo encontró el usuario mirando su propia ficha: un jugador con Squat Jump registrado —su EUR estaba calculado, que lo demuestra— tenía la fila del
Jump Height del Squat Jump vacía.

### Qué pasaba

El 10/12/2026 (entrega 0.56.0) se añadieron a las cualidades descriptores de tres tests nuevos: el Squat Jump (con un **25 % de peso** en
Explosive / Snappy) y los dos leg press como interpretativas. Pero el COMPOSITE carga sus datos de una lista de tests **escrita aparte**
(`[T.cmj, T.knee, T.hop, T.dj30, T.dj45]`), y esa lista no se tocó. Resultado: esos descriptores resolvían a nada.

Las filas vacías eran lo de menos. Lo grave es que **Explosive / Snappy llevaba dos días puntuando sin el Squat Jump**, repartiendo su 25 % en
silencio entre las otras tres variables. El número no estaba «mal» por un fallo de cuenta: estaba calculado con una fórmula que no es la que el
usuario pidió, y nada lo decía.

Es, otra vez, un concepto escrito dos veces: «qué tests necesita el COMPOSITE» vivía en las cualidades Y en una lista a mano.

### El arreglo

La lista de tests a cargar se DEDUCE ahora de las propias cualidades (`testsNecesarios`). Añadir una variable de un test nuevo basta para que ese
test se cargue; no hay una segunda lista que actualizar. Los Drop Jump se añaden aparte porque sus descriptores no nombran un test (la altura la
elige el jugador).

Y, sobre todo, **la comprobación que faltaba**: ningún descriptor puede apuntar a un test que no esté en la lista. Es una prueba de cuatro líneas
que habría impedido esto desde el principio. Se añade también la de que Explosive / Snappy sigue puntuando sin Squat Jump repartiendo su peso,
que es lo que el usuario eligió.

### De paso: el test al que pertenece cada fila

El desglose enseñaba dos filas «JH (imp-mom)» —una del CMJ y otra del Squat Jump— imposibles de distinguir, y lo mismo pasaba con el Hop Test.
Ahora, debajo del nombre de la variable, va el test en pequeño. `etiquetaVar` se queda devolviendo texto porque también se usa como CLAVE de cada
fila; el nombre del test se añade solo al dibujar.

### Una trampa de las pruebas que conviene recordar

Al añadir ese rótulo, tres comprobaciones empezaron a leer «ECC DECEL RFD**cmj**», sin separación. La causa, comprobada y no supuesta: el desglose
se lee con el `details` CERRADO, y en contenido no renderizado `innerText` se comporta como `textContent`, así que el salto de línea que da
`display: block` no existe. Se verificó aparte, en una página aislada con la hoja de estilos real, que el rótulo sí es un bloque. La solución no
fue recortar por el salto de línea —que allí no hay— sino **quitar el rótulo del test antes de leer el texto**, que funciona esté el bloque abierto
o cerrado.

## 196. Fuerza agrupada por articulación, y el cuadro de compensación cerrando Asimetrías (10i-0.59.0)

Dos peticiones del usuario (10/12/2026), las dos en «Asimetrías».

### Los tests de fuerza, por articulación

«Max Isometric Strength» y «Heavy Dynamic Strength» dejan de salir como dos apartados y se ven JUNTOS, ordenados **Ankle · Knee · Hip · Groin**,
que es como se interpretan las asimetrías de cada región. El cambio está en `agrupaPorSub`, que **ya la compartían «Asimetrías» y «Déficits»**: una
sola modificación sirve para las dos pantallas, que es justo lo que el usuario pidió. Los demás apartados del bloque —CMJ, SL CMJ, Squat Jump, hop
tests y drop jumps— no se tocan, y los grupos de articulación ocupan los huecos donde ya salían esos tests, así que el resto no se mueve de sitio.

Es SOLO para esas dos pantallas: el catálogo no cambia, cada test conserva su manifestación, y los menús, los percentiles y COMPOSITE siguen igual.

**La mecánica era fácil; la clasificación no era mía.** El patrón ya existía para NME (`GRUPOS_NME` + `ordenNme`), así que la parte de código era
copiar una estructura probada. Lo que no se podía decidir solo era dónde va cada test: de los 28, seis son genuinamente discutibles porque cargan
sobre más de una articulación. Se le preguntó, y decidió:

- Los cinco **multiarticulares** (sentadilla, trap bar, las dos prensas 45° y el RFESS) → **Knee**.
- Los **isquiotibiales biarticulares** (Nordic, leg curl 90/90, hamstring 90/20) → **Hip**, no Knee.
- La **abducción de cadera** → **Groin**, con las dos aducciones, porque se lee junto a ellas.
- Dentro de cada articulación, sin separar isométrico de dinámico: dijo que el orden interno le da igual.

`Single-Leg Knee Flexion 8RM` se quedó en **Knee**: el usuario vio la propuesta con ese test en Knee y solo redirigió a Hip los tres que nombró.
Es la decisión menos firme de las cuatro y está anotada por si quiere moverla.

Las cuatro decisiones están escritas como PRUEBAS, no solo como comentarios, para que no se cambien por descuido. Y hay dos comprobaciones que
valen más que las demás: que **los 28 tests quedan clasificados** (ninguno se cae) y que **la clasificación no se traga tests de otras
manifestaciones** (ningún CMJ ni NME acaba bajo una articulación).

### El cuadro «compensación o capacidad» cierra la página

El cuadro que compara cada asimetría en el CMJ y en el SL CMJ ya existía dentro de la página del CMJ. Ahora cierra también «Asimetrías». **Se
reutiliza tal cual, no se copia**: dos versiones de esta lectura acabarían dando veredictos distintos para el mismo jugador. Solo hubo que exportar
el componente y armar el `refData` del CMJ con datos que el panel YA tenía cargados, así que no se pide nada nuevo a la base. Si el jugador no tiene
CMJ con asimetrías de VALD, el bloque no se dibuja: un apartado vacío al final de la página solo despista.

### Tres tropiezos de las pruebas, y qué enseñan

1. Las comprobaciones nuevas se colocaron donde la página de asimetrías **todavía no estaba abierta**, y devolvían listas vacías. En una suite de
   navegador el ORDEN importa tanto como el selector.
2. El selector del sub-apartado era `details.asim-h-sub`, y `Plegable` pone la clase en el **summary**, no en el details.
3. La comprobación de que las articulaciones aparecen no se puede hacer con los datos sintéticos, que solo traen CMJ, SL CMJ y perímetros: **no hay
   ningún test de fuerza que agrupar**. En vez de forzar la plantilla, la agrupación se comprueba a fondo en la prueba unitaria con el catálogo
   REAL, y en el navegador queda lo que sí es verificable: que no reaparecen los dos apartados viejos y que el cierre está.

También se descubrió, al fallar una prueba mía, que `mismoTest` **no iguala un guion con un espacio**: «iso push» no es «Iso-Push». No es grave
—un test con el nombre reescrito así volvería a salir bajo su manifestación, sin romper nada— pero queda escrito como prueba.

## 197. El cuadro de compensación cierra el apartado del CMJ, no la página (10i-0.60.0)

Dos correcciones del usuario sobre la 0.59.0 (10/12/2026).

**El cuadro «compensación o capacidad» pasa de cerrar la PÁGINA a cerrar el APARTADO** donde están el CMJ y el SL CMJ, que es donde tiene sentido
leerlo. Se ata al grupo que CONTIENE el CMJ y no al nombre «Fast Dynamic Strength»: el usuario puede renombrar una manifestación en el catálogo, y
entonces el cuadro se quedaría huérfano al final de la página sin que nada avisara.

**`Single-Leg Knee Flexion 8RM` pasa de Knee a Hip**, con el resto de los isquiotibiales. Era la decisión que quedó anotada como la menos firme en
la entrega anterior, y el usuario la ha corregido aplicando el mismo criterio que a los otros tres. Hay ahora una prueba de que en Knee no queda
ningún ejercicio de isquiotibiales, y otra de que el test conserva su manifestación «Heavy Dynamic Strength» en el catálogo: el agrupamiento por
articulación es solo de pantalla.

### El fallo de la mudanza

Al mover el bloque dentro del apartado se me quedó **un nivel sin cerrar** en la plantilla: el cuadro salió fuera del sub-apartado y la página de
asimetrías dejó de renderizar entera. `node --check` no lo vio —la sintaxis de JavaScript era válida, lo que estaba mal era el anidamiento de
etiquetas dentro de la plantilla— y lo cazó la suite de navegador, que se quedó esperando una tabla que ya no existía. Es el argumento de siempre
para esa suite: los errores de plantilla no son errores de sintaxis.

La comprobación de «va el último» se escribió primero como «es el último hijo del contenedor» y fallaba aunque la colocación fuera correcta, porque
entre medias hay nodos de texto vacíos que deja la plantilla. Se cambió por lo que de verdad importa: que vaya DETRÁS de todos los tests del
apartado, comparando el orden de documento.

## 198. Un rótulo donde iba un jugador: dos pantallas contándose cosas distintas (10i-0.61.0)

Lo encontró el usuario con dos capturas del MISMO jugador: en la página del CMJ el cuadro «compensación o capacidad» comparaba contra su SL CMJ del
04/12/2026, y en «Asimetrías» el mismo cuadro afirmaba que ese jugador **no tenía sesiones de SL CMJ**.

### La causa

`PanelAsimetrias` recibe un prop llamado `jugador` que NO es el jugador: es su RÓTULO (`playerLabel(player)`, una cadena, para la barra superior).
Al añadir el cuadro a esa página se le pasó ese prop, y el cuadro filtra las sesiones del SL CMJ por `player.id`. Con una cadena, `player.id` es
`undefined`, ninguna sesión casa, y el componente concluye —correctamente, dado lo que le dieron— que el jugador no tiene SL CMJ.

Lo peor no es el fallo, es su forma: **no se rompió nada**. Salió un mensaje perfectamente redactado afirmando algo falso sobre un jugador. Un
error que revienta se arregla; uno que escribe un dato plausible se queda ahí.

Dos cosas lo hicieron posible: un nombre (`jugador` para una cadena, `player` para el objeto, conviviendo en el mismo fichero) y que el componente
trate «no encuentro sesiones» y «este jugador no tiene» como la misma cosa. Ahora `PanelAsimetrias` recibe también `player`, el cierre no se dibuja
si no llega un jugador de verdad, y el comentario de la función avisa de los dos nombres parecidos.

### La comprobación que faltaba

El mismo cuadro vive en dos pantallas. La prueba nueva abre las dos con el mismo jugador y **compara lo que se LEE**: fila a fila, y también el
aviso. Si alguna de las dos vuelve a recibir datos distintos, salta. Es la red que debería haber acompañado a la reutilización desde el primer día:
reutilizar el componente evita que las cuentas se dupliquen, pero no garantiza que las dos pantallas le den de comer lo mismo.

### El orden del bloque de fuerza

Petición del usuario: lo que queda de las dos manifestaciones unidas —hoy el «ratio knee ÷ ankle», un pseudo-test sin articulación propia— debe ir
PEGADO a las cuatro articulaciones, entre Groin y Fast Dynamic Strength, y no al final del bloque. Las articulaciones van primero, detrás lo que no
se pudo clasificar de esas dos manifestaciones, y después el resto del bloque en su orden de siempre.

## 199. «Strength vs. Perimeters» también en Asimetrías (10i-0.62.0)

Pedido del usuario (10/12/2026): el cuadro que compara la fuerza relativa del iso-push con los perímetros de su segmento sale también en
«Asimetrías», el de Knee debajo del Knee Iso-Push y el de Ankle debajo del Ankle Iso-Push, cada uno dentro de su grupo de articulación.

**Se reutiliza el componente entero, no se copia.** Es la tercera pantalla que enseña estas cuentas, y duplicarlas significaría que la misma pierna
pudiera salir con percentiles distintos según dónde se mire. La única diferencia es el envoltorio: en la página del test va como tarjeta con su h2,
y en «Asimetrías» como sección con h4 (`comoSeccion`), porque allí está dentro de un árbol de apartados plegables y un h2 rompería el orden de los
encabezados. El contenido es idéntico y hay una prueba que lo comprueba leyendo las dos pantallas y comparando fila a fila.

La base que usa es la de ESA página —la que el usuario tiene elegida arriba en «Asimetrías»—, no la de «Normative Benchmarking»: dos selectores
visibles a la vez apuntando a bases distintas serían una trampa.

### La prueba que ya nació con red

A diferencia del cuadro «compensación o capacidad», que se añadió a «Asimetrías» sin comprobar que las dos pantallas recibían lo mismo —y acabó
afirmando que un jugador no tenía SL CMJ cuando sí lo tenía—, este bloque llegó con esa comprobación desde el primer momento: abre las dos
pantallas, compara lo que se LEE, y además verifica dónde está colocado (debajo de su iso-push, en el grupo de su articulación) y que no mete un h2
en mitad del árbol.

## 200. La interfaz en inglés, fase 1: los bloques de análisis (10i-0.63.0)

Petición del usuario (11/12/2026), con un motivo concreto: adjunta capturas de los cuadros en documentos y la mezcla de idiomas queda incoherente.

### Lo que se midió antes de empezar

**2.781 textos visibles en 104 ficheros**, más **unas 390 comprobaciones** de las suites que verifican texto en español. Dentro de eso: 712 son el
texto que de verdad sale en una captura de los bloques de análisis, 225 son las ayudas plegadas de esos bloques, y el resto (~1.800) es importador,
ajustes, catálogo, fichas de jugador y avisos, que no acaban nunca en un documento. Hacerlo de golpe habría sido un cambio de miles de líneas
tocando casi todos los ficheros a la vez. Preguntado, el usuario eligió empezar por **lo que sale en una captura**, con registro **técnico y seco**,
y dejar **los comentarios del código y este histórico en español**, que es donde están los matices de nuestras decisiones.

### Lo que entra en esta fase

`iso-perimetros.js`, `pages-isoperim.js` (Strength vs. Perimeters), `comparacion-saltos.js` y la tabla de `pages-cohen.js` (compensación o
capacidad), `pages-asimetrias.js`, `pages-deficits.js`, y los módulos compartidos que propagan a todos ellos: `cohen.js` (bandas, fases, veredictos
y recomendación), `asim-ui.js`, `dominancia.js`, `hip.js` (escala clínica) y los rótulos de comparación de `evolucion.js`.

Queda para la siguiente fase: Normative Benchmarking, COMPOSITE, perfil F–V, evolución y percentiles, y después el importador, los ajustes y el
catálogo.

### Glosario, para que no haya dos traducciones del mismo concepto

plantilla → squad · pierna → leg · perímetro → perimeter · asimetría → asymmetry · percentil → percentile · grado → grade · lado → side ·
muestra insuficiente → insufficient sample · sin dato → no data · media → mean · límites → thresholds · muslo → thigh · gemelo → calf.
Es el mismo problema de siempre: traducir «plantilla» de dos maneras distintas sería partir un concepto en dos.

### Tres cosas que salieron por el camino

1. **Un reemplazo mal planteado rompió `comparacion-saltos.js`** y lo cazó `node --check` al instante. Recordatorio de que un reemplazo de texto
   sobre código es una edición, no una búsqueda: hay que comprobar el fichero después de cada tanda.
2. **Quedaron frases a medio traducir** —«the low leg is not queda por debajo de la plantilla»— porque un trozo estaba dentro de una plantilla
   anidada. Las pruebas unitarias las encontraron todas: comprueban el TEXTO que se produce, no solo que el código corra.
3. **La escala clínica de cadera (`hip.js`) se usa en más sitios de los previstos**: al traducirla cambiaron también la pantalla de valoración de
   cadera y el alta manual. No es un problema —el objetivo es un solo idioma— pero conviene saber que ese fichero no es solo de Déficits.

## 201. La fase 1 estaba dada por terminada sin estarlo (10i-0.64.0)

El usuario preguntó si la traducción se había hecho con éxito y la respuesta honesta era **no**. La comprobación encontró, en los mismos
ficheros que se habían declarado traducidos:

- **25 textos en español en `pages-cohen.js`**, entre ellos la línea «CMJ del … frente al SL CMJ del …», que sale justo en el cuadro que el
  usuario había enseñado en su captura.
- **Una frase corrompida y a la vista en Déficits**: «…there are no NME findings by clinical criterion **einico ni por diferencia entre
  piernas**…». La dejó así un reemplazo de texto que cortó la palabra «clínico» por la mitad.
- **El párrafo de apertura del cuadro de Cohen, medio en inglés y medio en español en la misma frase**: «More asymmetry is worse, in all
  three. Una asimetría en la deceleración y otra en el empuje no significan lo mismo…». Exactamente el defecto que el usuario pidió corregir.
- **Los títulos de los desplegables** («Cómo se decide cada lectura…», «Qué entra en esta lista y qué no»…), que se leen sin desplegar nada y
  por tanto salen en cualquier captura.
- **`aria-label` del dibujo de fases con «sin dato»** en cuatro sitios: el texto que oye quien usa lector de pantalla.

### Por qué no lo vio la prueba de idioma: era decorativa

La prueba `prueba-idioma.test.mjs` pasaba en verde mientras todo eso estaba ahí. El motivo: solo miraba **cadenas de una línea entre comillas**,
y el texto visible de esta interfaz no vive en cadenas, vive dentro de las plantillas `html\`…\`` de `htm`, que ocupan varias líneas. Además su
escáner de marcado descartaba a propósito cualquier fragmento con `$`, `{` o `}`, y casi toda frase de la pantalla lleva un valor interpolado
dentro. En la práctica no inspeccionaba nada de lo que se ve. Una prueba que mide lo que no importa es peor que no tenerla: da permiso para
decir «está hecho».

**El guardia reescrito** mira ahora el texto visible de verdad: quita las interpolaciones, extrae lo que hay entre una etiqueta y la siguiente
más los atributos que el usuario ve (`titulo`, `title`, `aria-label`, `alt`), y recorta solo el cuerpo de los `Desplegable` —la ayuda plegada,
que el usuario dejó fuera de alcance—, no los acordeones de contenido. Lleva dos autopruebas con las dos regresiones que se le escaparon: un
párrafo mezclado con interpolaciones y etiquetas dentro, y un fragmento de código con una flecha `=>`.

### Dos trampas del detector, por si vuelve a tocarse

1. **El `>` de una flecha `=>` abre un falso tramo de marcado** y hace que se lea como texto el código que viene detrás. Se exige que el `>` no
   venga precedido de un operador.
2. **El punto y coma no sirve para distinguir código de prosa.** El primer filtro descartaba todo fragmento con `;` y así se cegaba ante
   cualquier frase inglesa larga, que usa punto y coma con normalidad («…latest measurement; the mean and the SD are computed…»). Ahora la
   señal de código son las llaves, las flechas, las palabras clave de JS y los cierres de llamada.

### Lo que se mantiene en español, por decisión del usuario

Los comentarios del código y este registro, y el **contenido** de las ayudas plegadas. Sus **títulos** sí van en inglés, porque se ven sin
abrir nada. Queda pendiente de decidir si se traduce también el contenido plegado (unas 225 cadenas).

### Un fallo de infraestructura que parecía de la aplicación

`prueba-navegador.cjs` reventaba la suite entera a mitad, con un `ENOENT` al guardar un PNG, si la carpeta `CAPS_DIR` no existía. Ahora la
crea. Costó un rato de diagnóstico creer que el fallo no era del dashboard.

## 202. La interfaz en inglés, fase 2: Normative Benchmarking, COMPOSITE, percentiles, evolución y perfil F–V (10i-0.65.0)

Alcance pedido por el usuario: «hacemos fase 2, los desplegables no los quiero tocar». Entran 16 ficheros: `pages-normativo.js`,
`pages-normativo-unificado.js`, `pages-composite.js`, `composite.js`, `pages-cualidad.js`, `pages-percentiles.js`, `percentiles.js`,
`pages-radar.js`, `radar.js`, `pages-dsieur.js`, `dsieur.js`, `grupo.js`, `pages-evolucion.js`, `evolucion.js`, `pages-fv.js` y
`fuerzavelocidad.js`. La medida inicial fue de 223 textos; al final se tradujeron bastantes más, porque el guardia de idioma estaba
midiendo mucho menos de lo que creía (ver abajo).

### Lo que se mantiene en español, por decisión suya

- **El contenido de los desplegables**, tanto los del componente `Desplegable` como los `<details class="notas">`. Sus TÍTULOS sí van en
  inglés, porque se leen sin abrir nada. El guardia recorta ahora los dos tipos de cuerpo y conserva el `summary`.
- **Las seis pestañas de la ficha del jugador** (Edición, Manifestaciones de la fuerza, Datos antropométricos, Asimetrías, Déficits, Sin
  manifestación). Dos de esos nombres están sembrados en el catálogo, que es dato editable suyo: renombrarlos toca su base de datos. Se le
  ofrecieron tres opciones (traducir las seis con migración, traducir solo las cuatro de la app, o ninguna) y **eligió ninguna por ahora**:
  las seis juntas cuando se traduzca el catálogo. Media barra de pestañas en inglés es peor que la barra entera en español.
- **El formato de números.** Se le ofreció pasar a punto decimal («7.36 %» en vez de «7,36 %») y **eligió mantener la coma**.
- **«CARGA» y «VMP»** en los mensajes del perfil carga-velocidad: son los rótulos literales de las filas de su Excel. Si se traducen, el
  mensaje deja de decirle qué buscar.

Las dos últimas excepciones están escritas como lista `EXCEPCIONES` en `prueba-idioma.test.mjs`, con su motivo, y una prueba vigila que la
lista no crezca: si empieza a crecer, es que se está usando para no traducir.

### Lo que se tradujo y nadie había pedido: `fuerzavelocidad.js`

No estaba en la lista de la fase, pero de él salen los rótulos VISIBLES del perfil carga-velocidad (las cuatro métricas con percentil, los
ejercicios de referencia con su protocolo y los avisos de extrapolación). También los nombres que el usuario eligió el 8/11/2026 para los
perfiles, ahora «strength deficit with light loads» y «strength deficit with heavy loads»: es su propia redacción traducida, y puede
cambiarla si prefiere otra.

### El guardia de idioma medía mucho menos de lo que parecía

La versión de la fase 1 pasaba en verde con decenas de textos en español delante. Cinco agujeros, encontrados y cerrados uno a uno:

1. **Borraba las interpolaciones.** `quitaInterp` eliminaba `${...}` enteras, y en `htm` casi todo el texto visible condicional vive dentro
   de una (`${cond ? html`<p>…</p>` : null}`). Ahora las DESENVUELVE cuando llevan marcado dentro.
2. **Descartaba las plantillas de una línea.** La regla que saltaba «trozos de marcado» (`/<|="/`) se estaba saltando plantillas `html`
   completas con todo su texto. Ahora, si una cadena ES marcado, se analiza como marcado en vez de descartarse.
3. **Contaba el `>` de una comparación.** `${profiles.length > 1 ? …}` abría un tramo falso que se tragaba el texto siguiente. Una etiqueta
   nunca lleva espacio antes del `>`; eso lo distingue.
4. **No miraba los atributos con plantilla.** `aria-label=${`Carga ${i} (kg)`}` se le escapaba, y con él el texto que oye un lector de
   pantalla y los selectores de la suite de navegador.
5. **La excepción `/La Liga/` exoneraba la frase entera.** Cualquier frase en español que mencionara la competición pasaba inadvertida, y en
   este dashboard son muchas. Ahora se quita el nombre propio y se juzga el resto.

Además, el detector por «pistas» (dos palabras funcionales o una tilde) no veía las etiquetas cortas sin tilde —«Cualidad», «Fecha»,
«Carga», «Cancelar», «Jugador»—, que son justo las más visibles. Se añadió un **vocabulario de palabras españolas sin homógrafo inglés**.
Tres se colaron y hubo que quitarlas: `conclusion`, `percentiles` y `anterior` son también palabras inglesas. Las citas de autores
(«Conceição et al. 2016») tienen su propia regla: una cita no se traduce.

Con cada agujero cerrado aparecieron restos de la FASE 1 que se habían dado por terminados: «Jugador (A–Z)», «Falta alguna medida»,
«· hallazgo(s)», «sin dato» en cuatro `aria-label` del dibujo de Cohen y una frase a medio traducir en `iso-perimetros.js` («Knee por debajo
del percentil y ankle above…»). La lección no es sobre traducción: **una prueba que mide menos de lo que dice su nombre es peor que no
tenerla**, porque autoriza a decir «está hecho».

### Un fallo real que cazó una prueba

Al traducir la etiqueta de la recta de regresión del gráfico F–V, el filtro de la leyenda seguía buscando `/· regresión$/`, así que las
rectas habrían aparecido en la leyenda. Lo detectó `prueba-fv-grafico.test.mjs` al instante. Es el argumento a favor de comprobar el
TEXTO que se produce y no solo que el código corra.

### Infraestructura

`prueba-navegador.cjs` llevaba 7 selectores en español (`aria-label`, `getByLabel`, nombres de botón). Cada vuelta de esa suite cuesta unos
ocho minutos, así que conviene barrerlos todos de una vez —`grep` de `name:`, `hasText:`, `getByLabel`, `text-is`— en lugar de ir uno a uno.

### Lo que sigue en español (fase 3 y siguientes)

La pantalla de un test (`pages-test.js`, 53 textos) y el menú de navegación (`app.js`, 13) son el marco que sale en TODAS las capturas y
siguen en español. El usuario eligió para la fase 3 **relaciones, ratio iso y fatiga** (41 y 25 textos). Después quedan ángulos (21) y el
grueso: importador, ajustes y catálogo (~1.800), que incluye nombres de tests y variables guardados en su navegador.

## 203. Una sola letra en el dashboard: Barlow Condensed, con Agency FB en lo que se exporta (10i-0.66.0)

Petición del usuario: «quiero unificar la letra de todo el dashboard, estábamos utilizando una que se parece a Agency».

### Lo que había: tres letras, no una

La interfaz usaba la del sistema, declarada **dos veces** con pilas distintas (`body` en las líneas 15 y 209 de `style.css`); los gráficos y el
texto SVG de los bloques copiables usaban la pila de Agency FB; y las pantallas de ángulos tenían su propia `--sans`. Además, el PNG de una
tabla lo dibuja `copiar.js` leyendo los estilos ya calculados, así que salía con la letra de la INTERFAZ: las tablas que el usuario pega en sus
informes no estaban en Agency, aunque los gráficos sí.

### Por qué no se unifica en Agency FB

Agency FB es comercial de Monotype/Font Bureau. Viene con Windows en dos estilos (`Agencyr.ttf`, `Agencyb.ttf`): regular y negrita. El CSS pide
pesos 500, 600, 650, 700, 750 y 800, así que el navegador los **falsifica** engordando el trazo. Su licencia web es anual, por dominio y medida
por páginas vistas, de modo que no puede ir en el repositorio; en cualquier equipo sin Office instalada, cae a Arial Narrow.

### Por qué Barlow Condensed y no las que más se le parecen

De las cuatro alternativas abiertas que evoca Agency, se midieron los anchos de dígito en la propia fuente:

| Fuente | Dígitos del mismo ancho | Cifras tabulares (`tnum`) |
|---|---|---|
| Archivo Narrow | sí (456/1000 todos) | sí |
| Barlow Condensed | no | sí (se fuerzan) |
| Rajdhani | no | **no las tiene** |
| Saira Condensed | no | **no las tiene** |

Rajdhani y Saira Condensed son las más parecidas a Agency en el trazo cuadrado, pero **no pueden alinear columnas de números**, y este dashboard
es sobre todo tablas de números. El usuario eligió Barlow Condensed con la comparación visual delante (`comparacion-tipografia.html`, siete
bloques con la misma tabla, el mismo párrafo y la misma columna de cifras). Licencia SIL OFL 1.1: se incluye en el repositorio, así que se ve
igual en cualquier equipo. Cuatro pesos (400, 500, 600, 700), 87 KB en total.

### El tamaño no se eligió a ojo

Medido contra la métrica anterior (Liberation Sans, compatible con Arial y buen sustituto de Segoe UI): el ojo medio de Barlow Condensed es un
**4 % menor** y el ancho un **22 % menor** en minúsculas y un **29 % en dígitos**. Para igualar el ojo, la base sube de 15,5 a **16,2 px**
(15,5 × 0,528 ÷ 0,506). El ancho menor es ganancia pura en las tablas anchas.

### El intento que falló, y por qué se cuenta aquí

El usuario pidió dos cosas que parecían compatibles: interfaz unificada y **las imágenes exportadas en Agency FB**, para que coincidan con sus
informes. El primer intento fue cambiar la letra solo al exportar: se aplicaba una clase antes de medir para que el navegador rehiciera la
maquetación con Agency. Una prueba lo tumbó —la tinta se salía de la rejilla— y el diagnóstico es más interesante que el fallo: al cambiar la
letra, el navegador reparte las columnas de otra manera, así que **la imagen deja de ser lo que se ve en pantalla** (otras anchuras, otros
cortes de línea). No es un error que se pueda arreglar: es lo que significa exportar con otra letra.

La salida es la contraria: **los bloques destinados a sus informes usan Agency FB también en pantalla** (`.copiable` y la nueva clase
`.exportable` de las tres tablas que se exportan con `BotonesImagen`). Así la imagen es exactamente lo que se ve, y es además lo que el
proyecto ya hacía con los gráficos. El resto del dashboard —menús, formularios, listas, textos y las tablas que no se exportan— va en Barlow
Condensed.

### Dos cosas que conviene saber

- El subconjunto latino de Barlow Condensed **no trae** flechas (← ↑ → ↓ ↔), ≤ ≥ ≠ ≈ √, ✓ ✘ ni ρ (la de Spearman). El navegador los sustituye
  glifo a glifo con la fuente del sistema, así que se ven, pero con otro trazo. Ninguno de los otros subconjuntos del paquete los cubre.
- `copiar.js` ahora **recorta cada cabecera girada a su celda** al dibujar la imagen. En la pantalla la celda ya recortaba; en el lienzo no, y
  una cabecera más larga que el alto de su columna se derramaba por encima de la rejilla.

### Manifiesto

`generar-manifiesto.mjs` solo incluía `js|mjs|css|html|json|wasm|gz|task`. Ahora entran también `woff2` y `txt`: sin eso, `comprobar.html` no
avisaría de que falta subir la tipografía y el dashboard caería a Arial Narrow sin decir por qué.

## 204. Bloque «Specific Intervention Proposal» (10i-0.67.0)

Petición del usuario: un bloque nuevo que recree el cuadro de sus informes —una fila por cualidad, cada una con su color, y el texto de la
propuesta a la derecha—. El texto lo escribe él a mano; que se genere solo a partir de los datos es un proyecto futuro suyo.

### Las filas salen del catálogo, no de una lista escrita a mano

Su imagen trae cinco filas (Movement Profile, Maximal Isometric, Heavy Dynamic, Fast Dynamic, Reactive) y su catálogo trae otras cinco: las
cuatro de fuerza más **Explosive Strength**, que la imagen no tiene. Se le ofrecieron las tres salidas y eligió **seis filas**: «Movement
Profile» fijo arriba, porque no es una manifestación sino mecánica de movimiento, y debajo las manifestaciones del bloque de fuerza tal como
estén en el catálogo. Si algún día renombra o reordena una, el cuadro va detrás.

La clave de cada fila es el **ID** de la manifestación (`m12`), no su nombre: renombrarla no pierde el texto escrito. Hay prueba de ello.

### Los colores están medidos, no elegidos

Los cinco del cuadro salen del píxel dominante de cada etiqueta en su propia imagen: Movement `#ffffff`, Maximal Isometric `#f06366`, Heavy
Dynamic `#7fbf98`, Fast Dynamic `#bda4c9`, Reactive `#93c9e6`. Fondo negro puro y barra de título blanca con texto negro, también medidos.

**Explosive Strength** no está en ese cuadro, así que primero se eligió un ámbar; el usuario aportó entonces el **diagrama de Venn** del que
sale todo el esquema, donde Explosive es **naranja** (`#e6b173`). Se comprobó si había que aclararlo como están aclaradas las otras cuatro
respecto al Venn, y **no**: las del informe caen en una banda de luminosidad de 0,62 a 0,74 (HSL) y ese naranja ya está dentro, en 0,68.
Aplicarle la transformación mediana de las demás (ΔL +0,183) lo habría dejado en un crema lavado (`#f5ddc1`). Se usa tal cual.

Ese naranja **no** es el de las asimetrías (`#FC912F`, reservado al lado derecho): es más suave y vive solo dentro de este cuadro. Hay una
prueba que vigila que no se confundan.

Una manifestación que él cree en el futuro no tendrá color asignado: sale en gris, en vez de reventar o de repetir el de otra fila.

### Negritas con **asteriscos**

Elección suya frente a un editor enriquecido. Si los asteriscos quedan sin emparejar, la línea se muestra **tal cual, con sus asteriscos**, en
vez de adivinar dónde acaba la negrita: así ve que le falta uno. El marcado lo monta la pantalla a partir de trozos de texto, nunca con
`innerHTML`, de modo que lo que escriba es texto y no puede inyectar código.

### Dónde se guarda, y lo que eso obliga a tocar

Esquema **10**: tabla `intervencion` con `playerId` como clave primaria —una propuesta por jugador, no un historial—. Tres consecuencias que no
son opcionales:

- **No entra en `PLAYER_TABLES`.** Ese bucle unifica fichas con `modify({ playerId })`, y una clave primaria no se puede mover. El borrado y la
  unificación se tratan a mano en `jugadores.js`: al unificar, lo que ya tenía la ficha que se conserva manda y solo se hereda lo que le falta,
  el mismo criterio que ya se aplicaba al nombre completo, al peso de referencia y a las notas.
- **Entra sola en las copias de seguridad**, porque `backup.js` enumera todas las tablas menos las de `NON_BACKUP_TABLES`. Eso movió varias
  cuentas de las pruebas (22 tablas → 23, y un aviso más al validar una copia antigua).
- **La auditoría guarda recuentos, nunca el texto**: es una valoración clínica del jugador y no tiene por qué quedar duplicada en el registro.

### El cuadro se ve como se exporta

Lleva la clase `exportable`, así que va en Agency FB en pantalla y en el PNG, como el resto de lo que acaba en sus documentos (decisión 203).
Por defecto se ve la versión de lectura, sin casillas: este bloque existe para copiarlo a un informe. «Edit» abre las casillas y «Save» vuelve.

Se quitó además el contador «(0)» de la pestaña: cuenta tests del bloque y aquí no significa nada, igual que en COMPOSITE o LOAD MONITORING.

### Lo que no se añade

La imagen trae una diana y una **foto del jugador**. El usuario eligió solo el título. Las fotos de futbolistas no se incorporan al dashboard.

## 205. COMPOSITE: el Squat Jump entra en Propulsive y cambia de variable en Explosive (10i-0.68.0)

Modificación del usuario sobre la diapositiva 2 de su COMPOSITE.pptx:

- **PROPULSIVE / DYNAMIC STRENGTH**: entra `Squat Jump · JH (imp-mom)` con un **10 %**, quitando 5 puntos a cada una de las dos primeras.
  Queda 50 / 30 / 10 / 10 (antes 55 / 35 / 10). La diapositiva lo confirma, así que no hubo que preguntar de dónde salían esos 5 + 5.
- **EXPLOSIVE / SNAPPY**: el 25 % del Squat Jump deja de ser la altura y pasa a `CON IMPULSE 100ms`. Los otros tres pesos no se tocan.

### El impulso del Squat Jump va relativizado a la masa

La diapositiva dice «Squat Jump Imp 100ms percentile La Liga», sin precisar. Se aplica la decisión del usuario del 13/11/2026 —en el COMPOSITE
los impulsos van en N·s/kg— por la misma razón de entonces: en absolutos, esa variable premia al jugador más pesado. Se añadió un ayudante
`rel(test, name)` genérico, porque el que había estaba atado al CMJ; `expandirImpulsos` ya creaba la variable virtual «…/BM» para TODOS los
tests que el COMPOSITE carga, así que el Squat Jump la tiene sin tocar nada más. Si el usuario la prefiere en absoluto, es una línea.

### El reparto proporcional ya estaba hecho

Pidió que, al faltar una variable, su peso se reparta «en proporción de lo importante que sea cada una» y no a partes iguales. Es lo que hace
`puntuarCualidad` desde el principio: divide por la suma de los pesos **con dato**, no por el número de variables. Sin Squat Jump, Explosive
pasa de 60 / 7,5 / 7,5 / 25 a 80 / 10 / 10 sobre las tres que quedan, y Propulsive de 50 / 30 / 10 / 10 a 55,6 / 33,3 / 11,1. Se añadieron
pruebas que lo fijan y que además comprueban que NO coincide con el reparto a partes iguales, para que no se pierda en una refactorización.

### Dos trampas que había que desactivar

1. **Los pesos guardados en Ajustes eran de otra composición.** `pesosDe` los aplicaba posición a posición, así que un ajuste suyo de tres pesos
   para Propulsive habría quedado mezclado con el peso nuevo por defecto: 55 / 35 / 10 **más** el 10 del Squat Jump. Ni lo que él configuró ni lo
   que pidió. Ahora, si la lista guardada no tiene tantos pesos como variables tiene la cualidad, se descarta entera y se usan los del documento.
2. **La variable podía no existir en su base.** `CON IMPULSE 100ms` del Squat Jump está en la lista de siembra, pero no en la de migración del
   10/12/2026. En una base sembrada antes, esa fila habría resuelto a nada y su 25 % se habría repartido **en silencio** — el fallo que ya costó
   dos días en diciembre. Se añade a `ensureSquatJump` (idempotente, por nombre) y sube `CATALOG_SEED_VERSION` a 26.

Comprobado en su propia exportación (`SQUAT JUMP-07_11_2026.csv`, 64 sesiones): la columna `Concentric Impulse-100ms [N s]` está ahí desde
noviembre, así que el dato existe.

## 206. COMPOSITE: el Knee Iso-Hold 20 s entra como interpretativa de Isometric Strength (10i-0.69.0)

Petición del usuario: añadir «Knee · knee iso-hold 20 s» como variable interpretativa en Isometric Strength, **sin peso en el marcador**.

### Cuál de las cuatro variables

El Knee Iso-Hold 20 s no es una variable, son cuatro: `Carga externa (kg)` (la que él introduce), `MVIC iso-push (kg)`, `%PIMA` (carga ÷ MVIC)
y `%BW` (carga ÷ masa corporal). Se le preguntó y eligió **`%BW`**, el mismo criterio con el que ya entran los dos leg press como
interpretativas en Propulsive: comparable entre jugadores. La alternativa que yo recomendaba era `%PIMA` —qué fracción de su propia fuerza
isométrica máxima aguanta 20 s, y el marcador de esa cualidad es justo el iso-push—, pero la decisión es suya y `%BW` tiene a su favor la
coherencia con lo que ya hay.

### Por qué esto no repite el fallo de diciembre

Cuando se añadieron descriptores del Squat Jump y de los leg press, la lista de tests que el COMPOSITE carga estaba escrita **aparte**: esas
filas resolvían a nada y su peso se repartía en silencio. Desde entonces la lista la deduce `testsNecesarios()` de las propias cualidades, así
que añadir este descriptor basta para que el test se cargue. Comprobado: la lista pasa a incluir «Knee Iso-Hold 20 s», y hay una prueba que lo
fija además de la que ya vigilaba que no se quede ningún test fuera.

Las pruebas nuevas comprueban también lo que importa de una interpretativa: que **no lleva peso**, que Isometric sigue teniendo un solo
marcador (el iso-push, crítico) y que la puntuación no cambia tenga o no tenga dato esa fila.

## 207. COMPOSITE: tres cualidades cambian de nombre (10i-0.70.0)

Petición del usuario: «Explosive / Snappy» → **Explosive Strength**; «Short GCT Reactive Strength» → **Reactive Strength**; «Eccentric
Deceleration» → **Eccentric Strength**.

### Cambia el nombre, no el identificador

Los `id` (`explosive`, `shortgct`, `decel`) se quedan como estaban. Son la clave con la que se guardan los pesos que el usuario edita en
Ajustes y con la que las cualidades se referencian entre sí (la conclusión de Cohen compara dos por id, y Propulsive y Reactivity se citan
mutuamente como variables interpretativas). Renombrar un id habría tirado su configuración de pesos sin avisar.

### Cuidado al buscar y reemplazar: «Eccentric Deceleration» es también el nombre de variables

`ECC DECEL RFD`, `ECC DECELERATION IMPULSE`, «Eccentric Deceleration Impulse (Ns)» de la Premier, «Eccentric Deceleration Phase Duration [s]»
del importador de VALD… Son nombres de VARIABLES y de columnas del fichero de VALD, no de la cualidad. Un reemplazo a ciegas habría roto la
importación y las referencias de la Premier. Solo cambia el nombre de la cualidad.

### El nombre estaba escrito dos veces

`metaforas.js` tenía los nombres copiados: en el título de cada grupo y dentro del texto de cada condición («EXPLOSIVE / SNAPPY MÁS DE 75
PUNTOS»), que es lo que se le enseña al usuario como regla. Con el renombrado se habrían quedado con el nombre viejo. Ahora ese fichero LEE los
nombres de `CUALIDADES` con un `nom(id)`, así que no hay nada que sincronizar la próxima vez. Es el mismo patrón que resolvió la lista de tests
del COMPOSITE: una sola fuente.

## 208. La letra de los lienzos, dos restos en español y los marcados por defecto (10i-0.71.0)

### El usuario vio algo que las pruebas no veían

Mandó una captura del gráfico de asimetrías: «los porcentajes me da la sensación de que siguen apareciendo en otra letra». Tenía razón, y no
era cosa del cambio de tipografía: el complemento que dibuja esos rótulos sobre el lienzo lo hacía con `g.font = 'bold 12px sans-serif'`
**escrito a mano**, así que dentro del mismo dibujo convivían dos tipografías desde siempre. Había cuatro casos iguales:

| Fichero | Antes | Ahora |
|---|---|---|
| `pages-evolucion.js` | `bold 12px sans-serif` | la letra de los gráficos, al tamaño de Chart.js |
| `pages-fv.js` | `12px sans-serif` | la letra de los gráficos, a 12 px (una prueba exige que la ecuación vaya pequeña) |
| `angulos-engine.js` | `700 10px -apple-system…` | lee `getComputedStyle(document.body).fontFamily` |
| `angulos-utils.js` | `800 13px -apple-system…` | lo mismo |

Los dos del medidor de ángulos **leen** la letra del dashboard en vez de escribirla: una segunda definición es una segunda cosa que se queda
atrás. Ya no queda ningún `ctx.font` con una familia escrita a mano.

### El guardia de idioma tenía un sexto agujero

«DSI izquierda / derecha» llevaba en una pantalla dada por traducida y lo vio el usuario, no el guardia. El motivo: una palabra suelta en
minúscula (`'izquierda'`) se daba por clave interna, porque por la FORMA es idéntica a las claves en español que el código usa de verdad
(`'fuerza'`, `'cualidad'`, `'fuerza-aterrizaje'`). Poner el vocabulario por delante de las exenciones llena de falsos positivos: se probó.

La solución distingue por CONTEXTO, no por forma: dentro del marcado, `quitaInterp` ya no sustituye una interpolación sin etiquetas por un
hueco, sino por **sus cadenas**, que es lo que de verdad se pinta (`${lado === 'L' ? 'izquierda' : 'derecha'}` pinta «izquierda»). Las claves
internas siguen exentas porque viven fuera del marcado. Con eso aparecieron dos restos más: el propio DSI y los avisos de empate del Personal
Best en `pages-percentiles.js`.

### Marcados por defecto

Petición del usuario: en «Longitudinal Performance Relative to Benchmarks» y en «Benchmark-Contextualized Positioning» solo debe venir marcado
P50 La Liga. La Premier sigue disponible, pero hay que marcarla. Son dos valores por defecto, que solo actúan cuando la dirección no trae ya
una selección guardada.

### Lo que NO se tocó

El usuario preguntó si el renombrado de cualidades del 13/12 había afectado a las variables «Eccentric Deceleration RFD» o «Eccentric
Deceleration Impulse». No: `premier.js`, `vald.js`, `radar.js`, `catalogo-inicial.js` y `relativos.js` son idénticos byte a byte entre 0.69.0 y
0.70.0. Conviene repetir esa comprobación (`diff` contra el zip anterior) cada vez que se renombre algo cuyo nombre se parezca al de una
variable.
