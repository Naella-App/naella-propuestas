/* Naella · 07b · RECETARIO DE PRUEBA (datos inventados, no son recetas de Dani).
   Sirve para ver cómo se comporta La caja con un recetario de tamaño real: 54 proteínas, 23 bases,
   22 vegetales, 8 salsas y 6 postres o bebidas. Las 14 recetas reales de shared/data.js siguen igual;
   las 99 de prueba repiten sus 14 fotos y llevan `prueba: true`.

   Se carga DESPUÉS de ../shared/data.js y ANTES de ../shared/calc.js: agrega las recetas a DATA.recipes
   (y su mise en place a DATA.mise), así que todas las cantidades siguen saliendo de NaellaCalc.

   Cada receta, real o de prueba, recibe los datos del catálogo:
     tipo        qué es dentro de su componente (pollo, cerdo, res, pescado, vegetal; arroz, papa…)
     familia     de qué cocina viene; con esto se sugiere lo que combina con tu caja
     foto        qué foto usa (las de prueba repiten las 14 reales)
     manos/sola  minutos de trabajo y de cocción sola (≈, estimados del prototipo)
     plantilla   cómo se prepara; da los utensilios, el "por qué ahora" y el armado
   Los textos de pasos y de mise en place de las recetas de prueba son genéricos por plantilla. */
(function (root) {
  'use strict';
  var D = root.DATA;
  if (!D) throw new Error('catalogo-prueba: falta window.DATA');

  function slugify(t) {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  var SAL = ['Sal y pimienta', null, null, 'al gusto'];

  /* ---------- plantillas: ingredientes base (por tanda), pasos, mise, utensilios, por qué ahora, armado ---------- */
  var T = {
    guiso: { ing: [['Aceite de oliva', 2, 'cucharada'], ['Cebolla cabezona finamente picada', 1.5, 'taza'], ['Ajo machacado', 2, 'cucharadita'], ['Tomate maduro picado', 4, 'unidad'], ['Comino molido', 1, 'cucharadita'], ['Fondo de pollo o vegetales', 1.5, 'taza'], SAL],
      pasos: ['Sazona {p} con sal, pimienta y la mitad del comino.', 'En una olla a fuego medio calienta el aceite y sofríe la cebolla, el ajo y el tomate hasta que se deshagan, unos 8 minutos.',
        'Agrega {p}, el resto del comino y los demás ingredientes. Cubre con el fondo.', 'Tapa y cocina a fuego bajo unos {sola} minutos, revolviendo de vez en cuando.', 'Prueba la sazón y deja enfriar destapado antes de guardar.'],
      mise: 'Porciona {p}; pica la cebolla cabezona y el tomate; machaca el ajo', tools: ['Olla grande con tapa'],
      why: 'Se cocina tapado y solo: ponlo temprano y adelanta otra receta mientras tanto.', asm: [4, 1, 'Calienta'] },
    horno: { ing: [['Aceite de oliva', 2, 'cucharada'], ['Ajo machacado', 2, 'cucharadita'], ['Paprika ahumada', 2, 'cucharadita'], ['Orégano seco', 1, 'cucharadita'], ['Jugo de limón', 3, 'cucharada'], SAL],
      pasos: ['Precalienta el horno a 200 °C.', 'Mezcla el aceite, el ajo, las especias y el jugo de limón, y unta {p} por todos lados.',
        'Hornea en una bandeja con papel unos {sola} minutos, volteando a la mitad.', 'Deja reposar 5 minutos, porciona y deja enfriar antes de guardar.'],
      mise: 'Porciona {p}; mezcla el aceite de oliva con el ajo, la paprika y el jugo de limón', tools: ['Horno', 'Bandeja con papel antiadherente', 'Bowl'],
      why: 'Aprovecha el horno caliente: mientras se asa, tus manos quedan libres.', asm: [5, 1, 'Calienta'] },
    plancha: { ing: [['Aceite de oliva', 2, 'cucharada'], ['Ajo machacado', 2, 'cucharadita'], ['Jugo de limón', 4, 'cucharada'], ['Tomillo seco', 1, 'cucharadita'], SAL],
      pasos: ['Mezcla el aceite, el ajo, el limón y el tomillo; marina {p} al menos 30 minutos en la nevera.', 'Calienta una sartén o plancha a fuego medio-alto.',
        'Dora {p} por tandas, 4 a 5 minutos por lado, sin amontonar.', 'Deja reposar, porciona y enfría antes de guardar.'],
      mise: 'Porciona {p}; prepara la marinada con el jugo de limón, el ajo y el tomillo', tools: ['Sartén o plancha', 'Bowl', 'Bolsas ziploc'],
      why: 'La marinada necesita al menos 30 minutos: déjala lista temprano y dóralo al final.', asm: [5, 1, 'Calienta en sartén'] },
    desmechado: { ing: [['Hojas de laurel', 2, 'unidad'], ['Cebolla larga picada', 1, 'taza'], ['Tomate maduro picado', 4, 'unidad'], ['Pimentón', 1, 'unidad'], ['Ajo machacado', 2, 'cucharadita'], ['Comino molido', 1, 'cucharadita'], ['Aceite de oliva', 1, 'cucharada'], SAL],
      pasos: ['Cocina {p} en una olla con agua, laurel y sal unos {sola} minutos, hasta que se deshaga con un tenedor.', 'Deja enfriar un poco y desmecha. Guarda una taza del caldo.',
        'En una sartén sofríe la cebolla larga, el tomate, el pimentón, el ajo y el comino hasta tener un hogao espeso.', 'Mezcla {p} con el hogao y, si queda seca, agrega un poco del caldo.', 'Deja enfriar antes de guardar.'],
      mise: 'Alista {p} para cocinar; pica la cebolla larga, el tomate y el pimentón', tools: ['Olla grande', 'Dos tenedores', 'Sartén'],
      why: 'La carne tarda en ablandar: va al fuego primero y trabaja sola mientras haces lo demás.', asm: [4, 1, 'Calienta'] },
    tortas: { ing: [['Huevos', 2, 'unidad'], ['Harina de avena', 0.5, 'taza'], ['Cebolla cabezona finamente picada', 0.5, 'taza'], ['Cilantro fresco picado', 0.25, 'taza'], ['Comino molido', 1, 'cucharadita'], ['Aceite de oliva', 2, 'cucharada'], SAL],
      pasos: ['Mezcla {p} con el huevo, la avena, la cebolla, el cilantro y el comino. Sazona.', 'Deja reposar la mezcla 10 minutos en la nevera.', 'Forma las porciones con una taza medidora de ¼.',
        'Dóralas en una sartén con aceite, 3 a 4 minutos por lado, o hornéalas a 200 °C unos 20 minutos.', 'Enfríalas sobre papel absorbente antes de guardar.'],
      mise: 'Alista {p}; pica la cebolla y el cilantro; mide la harina de avena', tools: ['Bowl', 'Taza medidora de ¼', 'Sartén', 'Espátula'],
      why: 'La mezcla reposa en la nevera antes de formarla: prepárala y adelanta otra cosa.', asm: [5, 1, 'Calienta en sartén'] },
    legumbre: { ing: [['Aceite de oliva', 1, 'cucharada'], ['Cebolla cabezona finamente picada', 1, 'taza'], ['Tomate maduro picado', 3, 'unidad'], ['Ajo machacado', 2, 'cucharadita'], ['Comino molido', 1, 'cucharadita'], ['Hojas de laurel', 2, 'unidad'], SAL],
      pasos: ['Cocina {p} con agua y laurel hasta que estén suaves, unos {sola} minutos.', 'En una sartén sofríe la cebolla, el tomate, el ajo y el comino hasta tener un hogao.',
        'Mezcla el hogao con {p} y cocina 10 minutos más a fuego bajo.', 'Ajusta la sal y deja enfriar antes de guardar.'],
      mise: 'Mide {p}; pica la cebolla y el tomate; machaca el ajo', tools: ['Olla a presión', 'Sartén'],
      why: 'Las legumbres tardan en ablandar: ponlas temprano en la olla.', asm: [4, 1, 'Calienta'] },
    arroz: { ing: [['Aceite de oliva', 1, 'cucharada'], ['Cebolla cabezona finamente picada', 0.5, 'taza'], ['Ajo machacado', 2, 'cucharadita'], ['Agua', 3, 'taza'], ['Sal', 2, 'cucharadita']],
      pasos: ['En una olla a fuego medio sofríe la cebolla y el ajo en el aceite.', 'Agrega {p} y revuelve un par de minutos.', 'Añade el agua, la sal y lo demás; cuando se formen los ojitos, baja el fuego y tapa.',
        'Cocina 15 a 20 minutos y deja reposar 10 minutos tapado.', 'Suelta el grano con un tenedor y deja enfriar antes de guardar.'],
      mise: 'Mide {p}; pica la cebolla cabezona; machaca el ajo', tools: ['Olla con tapa', 'Tenedor'],
      why: 'Reposa 10 minutos tapado y se enfría antes de guardar: hazlo cuando el fogón quede libre.', asm: [3, 1, 'Calienta'] },
    almidon: { ing: [['Aceite de oliva', 2, 'cucharada'], ['Ajo machacado', 1, 'cucharadita'], ['Sal', 2, 'cucharadita']],
      pasos: ['Pela y corta {p} en trozos parejos.', 'Mezcla con el aceite, el ajo y la sal.', 'Cocina en el horno a 200 °C (o en agua con sal) unos {sola} minutos, hasta que esté suave por dentro.', 'Deja enfriar antes de guardar.'],
      mise: 'Pela y corta {p}; machaca el ajo', tools: ['Horno', 'Bandeja', 'Pelador'],
      why: 'Usa el horno mientras las ollas trabajan. Debe enfriarse del todo antes de guardar.', asm: [5, 1, 'Calienta en sartén'] },
    arepa: { ing: [['Agua', 3, 'taza'], ['Sal', 1, 'cucharadita'], ['Aceite de oliva', 1, 'cucharada']],
      pasos: ['Mezcla {p} con el agua tibia y la sal hasta tener una masa suave.', 'Forma bolitas y aplánalas a 1 cm.', 'Ásalas en una sartén con un poco de aceite, 5 minutos por lado.', 'Enfríalas y guárdalas separadas con papel parafinado.'],
      mise: 'Mide {p}; calienta el agua', tools: ['Bowl', 'Sartén'],
      why: 'Se asan por tandas al final, cuando la sartén queda libre.', asm: [5, 1, 'Asa en sartén'] },
    grano: { ing: [['Aceite de oliva', 1, 'cucharada'], ['Ajo machacado', 1, 'cucharadita'], ['Jugo de limón', 2, 'cucharada'], ['Sal', 1, 'cucharadita']],
      pasos: ['Cocina {p} en agua con sal unos {sola} minutos, o el tiempo del paquete.', 'Escurre y deja enfriar extendido en una bandeja.', 'Mezcla con el aceite, el ajo y el limón.', 'Guarda en recipiente hermético.'],
      mise: 'Mide {p}; exprime el jugo de limón', tools: ['Olla', 'Colador', 'Bandeja'],
      why: 'Se cocina solo en pocos minutos: déjalo para cuando el fogón quede libre.', asm: [3, 1, 'Calienta'] },
    fria: { ing: [['Jugo de limón', 3, 'cucharada'], ['Aceite de oliva', 2, 'cucharada'], ['Cilantro fresco picado', 0.25, 'taza'], ['Sal', 1, 'cucharadita']],
      pasos: ['Lava y corta {p} en trozos parejos.', 'Mezcla el jugo de limón, el aceite y la sal.', 'Combina todo con el cilantro y deja reposar 20 minutos en la nevera.', 'Guarda sin escurrir el líquido: así se conserva mejor.'],
      mise: 'Lava y corta {p}; exprime el jugo de limón', tools: ['Bowl grande'],
      why: 'Necesita reposar para que se integren los sabores: hazla temprano y sigue con otra cosa.', asm: [1, 0, 'Sirve frío'] },
    hornoveg: { ing: [['Aceite de oliva', 2, 'cucharada'], ['Ajo machacado', 1, 'cucharadita'], ['Sal', 1, 'cucharadita'], ['Pimienta molida', null, null, 'al gusto']],
      pasos: ['Precalienta el horno a 200 °C.', 'Corta {p} en trozos parejos y mézclalos con el aceite, el ajo y la sal.', 'Hornea en una bandeja con papel unos {sola} minutos, hasta que doren los bordes.', 'Deja enfriar del todo antes de guardar.'],
      mise: 'Lava y corta {p}; machaca el ajo', tools: ['Horno', 'Bandeja con papel antiadherente'],
      why: 'Usa el horno mientras las ollas trabajan. Debe enfriarse del todo antes de guardar.', asm: [3, 1, 'Calienta'] },
    salteado: { ing: [['Aceite de oliva', 1.5, 'cucharada'], ['Ajo machacado', 2, 'cucharadita'], ['Sal', 1, 'cucharadita']],
      pasos: ['Lava y corta {p}.', 'Calienta el aceite en una sartén grande y dora el ajo unos segundos.', 'Saltea {p} a fuego alto 5 a 7 minutos: debe quedar crocante.', 'Sazona y deja enfriar antes de guardar.'],
      mise: 'Lava y corta {p}; machaca el ajo', tools: ['Sartén grande'],
      why: 'Va al final porque se hace en minutos y así queda crocante.', asm: [3, 1, 'Calienta'] },
    crema: { ing: [['Cebolla cabezona finamente picada', 1, 'taza'], ['Ajo machacado', 1, 'cucharadita'], ['Fondo de pollo o vegetales', 4, 'taza'], ['Aceite de oliva', 1, 'cucharada'], SAL],
      pasos: ['Sofríe la cebolla y el ajo en el aceite.', 'Agrega {p} en trozos y el fondo; cocina tapado unos {sola} minutos.', 'Licúa hasta que quede lisa y ajusta la sal.', 'Deja enfriar antes de porcionar.'],
      mise: 'Pela y corta {p}; pica la cebolla', tools: ['Olla', 'Licuadora'],
      why: 'Se cocina tapada y después se licúa: ponla mientras horneas lo demás.', asm: [4, 1, 'Calienta'] },
    salsa: { ing: [['Sal', 0.5, 'cucharadita']],
      pasos: ['Pica o licúa todos los ingredientes.', 'Ajusta la sal y el limón.', 'Guarda en un frasco de vidrio limpio y bien cerrado.'],
      mise: 'Lava y pica {p}', tools: ['Licuadora o procesador', 'Frasco de vidrio'],
      why: 'No necesita fuego: hazla al final, en pocos minutos.', asm: [1, 0, 'Sirve'] },
    bebida: { ing: [['Agua', 8, 'taza'], ['Endulzante (estevia o miel)', 2, 'cucharada']],
      pasos: ['Mezcla {p} con el agua y el endulzante.', 'Licúa o revuelve hasta integrar y cuela.', 'Envasa en botellas de vidrio y enfría.'],
      mise: 'Alista {p}', tools: ['Licuadora', 'Colador', 'Dos botellas de 1 litro'],
      why: 'Se prepara en minutos y se enfría sola: déjala para cerrar el día.', asm: [1, 0, 'Sirve frío'] },
    postre: { ing: [],
      pasos: ['Alista {p} y los demás ingredientes.', 'Cocina según la receta, a fuego bajo o en el horno a 180 °C, unos {sola} minutos.', 'Deja enfriar del todo y porciona.'],
      mise: 'Mide {p}', tools: ['Olla', 'Molde'],
      why: 'Ocupa el horno o una olla un buen rato: ponlo cuando lo demás ya salió.', asm: [1, 0, 'Sirve'] }
  };

  /* ---------- las 99 recetas de prueba ----------
     [título, componente, tipo, foto, familia, plantilla, ingrediente principal [nombre, cantidad, unidad],
      ingredientes extra, manos (≈ min), sola [min, dónde] o 0, días en la nevera, meses en el congelador (0 = no), descripción]
     Proteína con gramos decimales = por porción (como en data.js). Lo demás es por tanda de 8 porciones. */
  var PO = 198.4, MU = 176.4, PE = 170.1, AT = 150.3, CO = 226.8;
  var ROWS = [
    /* proteínas · pollo */
    ['Pollo sudado con papa criolla', 'p', 'pollo', 'tinga-de-pollo', 'casera', 'guiso', ['Contramuslos de pollo deshuesados', MU, 'g'], [['Papa criolla', 800, 'g'], ['Cebolla larga picada', 1, 'taza']], 25, [40, 'se suda tapado'], 4, 3,
      'Contramuslos sudados en hogao con papa criolla, como los hacen en casa los domingos.'],
    ['Pechugas a la plancha con limón y ajo', 'p', 'pollo', 'pollo-a-la-mexicana', 'ligera', 'plancha', ['Pechuga de pollo', PO, 'g'], [['Orégano seco', 1, 'cucharadita']], 25, [30, 'se marinan'], 4, 3,
      'Pechuga marinada en limón, ajo y orégano, dorada a la plancha. La más versátil de la semana.'],
    ['Pollo desmechado en hogao', 'p', 'pollo', 'tinga-de-pollo', 'casera', 'desmechado', ['Pechuga de pollo', PO, 'g'], [], 30, [45, 'el pollo hierve'], 4, 3,
      'Pollo cocido y desmechado en un hogao de tomate y cebolla larga. Sirve para arepas, arroz o pasta.'],
    ['Muslos al horno con achiote', 'p', 'pollo', 'pollo-a-la-mexicana', 'costa', 'horno', ['Contramuslos de pollo deshuesados', MU, 'g'], [['Achiote molido', 2, 'cucharadita']], 15, [40, 'en el horno'], 4, 3,
      'Contramuslos untados en achiote, ajo y limón, asados hasta que quedan dorados.'],
    ['Pollo en salsa de coco', 'p', 'pollo', 'tinga-de-pollo', 'costa', 'guiso', ['Pechuga de pollo', PO, 'g'], [['Leche de coco', 400, 'ml'], ['Pimentón', 1, 'unidad']], 25, [25, 'se cocina tapado'], 4, 3,
      'Pechuga en trozos cocida en leche de coco con pimentón y cebolla, al estilo del Pacífico.'],
    ['Pollo apanado al horno con avena', 'p', 'pollo', 'pollo-a-la-mexicana', 'ligera', 'horno', ['Pechuga de pollo', PO, 'g'], [['Harina de avena', 1, 'taza'], ['Huevos', 2, 'unidad']], 30, [25, 'en el horno'], 4, 3,
      'Tiras de pechuga apanadas en avena y paprika, horneadas en vez de fritas.'],
    ['Pollo a la naranja con jengibre', 'p', 'pollo', 'tinga-de-pollo', 'asiatica', 'guiso', ['Pechuga de pollo', PO, 'g'], [['Jugo de naranja', 1, 'taza'], ['Jengibre rallado', 1, 'cucharada'], ['Miel', 2, 'cucharada']], 20, [20, 'se cocina tapado'], 4, 3,
      'Trozos de pechuga glaseados en naranja, jengibre y un toque de miel.'],
    ['Pollo al curry con garbanzos', 'p', 'pollo', 'tinga-de-pollo', 'asiatica', 'guiso', ['Pechuga de pollo', PO, 'g'], [['Curry en polvo', 2, 'cucharadita'], ['Garbanzos cocidos', 2, 'taza'], ['Leche de coco', 200, 'ml']], 20, [25, 'se cocina tapado'], 4, 3,
      'Pollo y garbanzos en un curry suave con leche de coco. Rinde y se congela muy bien.'],
    ['Fajitas de pollo con pimentón', 'p', 'pollo', 'tofu-fajita', 'mexicana', 'plancha', ['Pechuga de pollo', PO, 'g'], [['Pimentón', 2, 'unidad'], ['Cebolla morada', 1, 'unidad'], ['Comino molido', 1, 'cucharadita']], 25, [30, 'se marina'], 4, 3,
      'Tiras de pollo y pimentón salteadas con comino y limón, listas para tortilla o arroz.'],
    ['Albóndigas de pollo en salsa de tomate', 'p', 'pollo', 'tortitas-de-lentejas', 'casera', 'tortas', ['Pechuga de pollo molida', PO, 'g'], [['Pulpa de tomate', 500, 'g']], 35, [20, 'se cocinan en la salsa'], 4, 3,
      'Albóndigas de pechuga molida con cilantro, cocidas en salsa de tomate casera.'],
    ['Pollo guisado con cerveza', 'p', 'pollo', 'tinga-de-pollo', 'casera', 'guiso', ['Contramuslos de pollo deshuesados', MU, 'g'], [['Cerveza rubia', 1, 'taza'], ['Pimentón', 1, 'unidad']], 20, [35, 'se cocina tapado'], 4, 3,
      'Contramuslos guisados en cerveza con cebolla y pimentón, hasta que la salsa espesa.'],
    ['Pollo teriyaki casero', 'p', 'pollo', 'tofu-fajita', 'asiatica', 'plancha', ['Pechuga de pollo', PO, 'g'], [['Salsa de soya', 4, 'cucharada'], ['Miel', 2, 'cucharada'], ['Jengibre rallado', 1, 'cucharadita']], 20, [30, 'se marina'], 4, 3,
      'Pechuga en trozos con una salsa de soya, miel y jengibre que espesa en la sartén.'],
    /* proteínas · cerdo */
    ['Cerdo en salsa de tamarindo', 'p', 'cerdo', 'carnitas-de-cerdo-express', 'costa', 'guiso', ['Bondiola de cerdo', PO, 'g'], [['Pulpa de tamarindo', 200, 'g'], ['Panela rallada', 2, 'cucharada']], 25, [45, 'se cocina tapado'], 4, 3,
      'Bondiola en cubos cocida en una salsa agridulce de tamarindo y panela.'],
    ['Lomo de cerdo al horno con mostaza y miel', 'p', 'cerdo', 'pollo-a-la-mexicana', 'ligera', 'horno', ['Lomo de cerdo', PO, 'g'], [['Mostaza dijon', 2, 'cucharada'], ['Miel', 2, 'cucharada']], 15, [45, 'en el horno'], 4, 3,
      'Lomo entero untado en mostaza y miel, asado y tajado delgado para toda la semana.'],
    ['Costillas de cerdo en olla a presión', 'p', 'cerdo', 'carnitas-de-cerdo-express', 'casera', 'guiso', ['Costilla de cerdo', CO, 'g'], [['Pulpa de tomate', 300, 'g'], ['Panela rallada', 2, 'cucharada'], ['Vinagre de manzana', 2, 'cucharada']], 20, [40, 'en la olla a presión'], 4, 3,
      'Costillas tiernas en una salsa de tomate, panela y vinagre, hechas en la olla a presión.'],
    ['Bondiola desmechada en salsa criolla', 'p', 'cerdo', 'carnitas-de-cerdo-express', 'casera', 'desmechado', ['Bondiola de cerdo', PO, 'g'], [], 30, [55, 'en la olla a presión'], 4, 3,
      'Bondiola cocida hasta que se deshace, desmechada en salsa de tomate y cebolla larga.'],
    ['Cerdo con piña y pimentón', 'p', 'cerdo', 'carnitas-de-cerdo-express', 'asiatica', 'plancha', ['Bondiola de cerdo', PO, 'g'], [['Piña en cubos', 2, 'taza'], ['Pimentón', 1, 'unidad']], 25, [15, 'se marina'], 4, 3,
      'Cubos de cerdo salteados con piña y pimentón, agridulces sin ser empalagosos.'],
    ['Lomo de cerdo en salsa de champiñones', 'p', 'cerdo', 'pollo-a-la-mexicana', 'casera', 'guiso', ['Lomo de cerdo', PO, 'g'], [['Champiñones', 400, 'g'], ['Crema de leche', 1, 'taza']], 25, [20, 'se cocina tapado'], 4, 0,
      'Medallones de lomo en una salsa cremosa de champiñones y ajo.'],
    ['Pernil de cerdo al horno', 'p', 'cerdo', 'carnitas-de-cerdo-express', 'casera', 'horno', ['Pernil de cerdo', PO, 'g'], [['Jugo de naranja', 1, 'taza'], ['Comino molido', 2, 'cucharadita']], 20, [120, 'en el horno'], 4, 3,
      'Pernil marinado en naranja, ajo y comino, asado despacio hasta que se desmecha.'],
    ['Chuletas de cerdo a la plancha con hierbas', 'p', 'cerdo', 'pollo-a-la-mexicana', 'ligera', 'plancha', ['Chuleta de cerdo', PO, 'g'], [], 20, [30, 'se marinan'], 3, 3,
      'Chuletas marinadas en limón, ajo y tomillo, a la plancha en pocos minutos.'],
    /* proteínas · res */
    ['Sobrebarriga en salsa criolla', 'p', 'res', 'carnitas-de-cerdo-express', 'casera', 'guiso', ['Sobrebarriga de res', PO, 'g'], [['Cebolla larga picada', 1, 'taza']], 25, [60, 'en la olla a presión'], 4, 3,
      'Sobrebarriga cocida en olla a presión y terminada en salsa de tomate y cebolla larga.'],
    ['Carne desmechada (ropa vieja)', 'p', 'res', 'tinga-de-pollo', 'casera', 'desmechado', ['Falda de res', PO, 'g'], [], 30, [60, 'en la olla a presión'], 4, 3,
      'Falda cocida y desmechada en hogao con pimentón. Rinde para arepas, arroz y patacones.'],
    ['Posta negra cartagenera', 'p', 'res', 'carnitas-de-cerdo-express', 'costa', 'guiso', ['Posta de res', PO, 'g'], [['Panela rallada', 3, 'cucharada'], ['Salsa negra', 3, 'cucharada']], 25, [90, 'se cocina tapada'], 4, 3,
      'Posta cocida despacio en panela y salsa negra hasta que queda oscura, dulce y tierna.'],
    ['Carne molida en hogao', 'p', 'res', 'tinga-de-pollo', 'casera', 'guiso', ['Carne molida de res', PO, 'g'], [], 20, [15, 'se cocina tapada'], 3, 3,
      'Carne molida con hogao de tomate y comino. Lista en media hora y sirve para todo.'],
    ['Albóndigas de res en salsa de tomate', 'p', 'res', 'tortitas-de-lentejas', 'casera', 'tortas', ['Carne molida de res', PO, 'g'], [['Pulpa de tomate', 500, 'g']], 35, [20, 'se cocinan en la salsa'], 4, 3,
      'Albóndigas de res con cebolla y cilantro, cocidas en salsa de tomate.'],
    ['Muchacho sudado', 'p', 'res', 'carnitas-de-cerdo-express', 'casera', 'guiso', ['Muchacho de res', PO, 'g'], [], 25, [75, 'se suda tapado'], 4, 3,
      'Muchacho de res sudado en su jugo con tomate y cebolla, tajado para la semana.'],
    ['Bistec encebollado', 'p', 'res', 'carnitas-de-cerdo-express', 'casera', 'plancha', ['Bistec de res', PO, 'g'], [['Cebolla cabezona finamente picada', 2, 'taza'], ['Tomate maduro picado', 2, 'unidad']], 25, [10, 'se marina'], 3, 3,
      'Bistec delgado sellado y terminado con bastante cebolla y tomate.'],
    ['Picadillo de res con papa', 'p', 'res', 'tinga-de-pollo', 'casera', 'guiso', ['Carne molida de res', PO, 'g'], [['Papa pastusa', 600, 'g'], ['Zanahoria picada', 1, 'taza']], 25, [20, 'se cocina tapado'], 4, 3,
      'Carne molida con papa y zanahoria en cubitos. Un plato completo en una sola olla.'],
    ['Chili con carne y fríjol', 'p', 'res', 'tinga-de-pollo', 'mexicana', 'guiso', ['Carne molida de res', PO, 'g'], [['Fríjol rojo cocido', 2, 'taza'], ['Paprika ahumada', 2, 'cucharadita']], 20, [40, 'se cocina tapado'], 4, 3,
      'Carne molida con fríjol rojo, tomate y comino. Sabe mejor al segundo día.'],
    ['Posta en salsa de cerveza', 'p', 'res', 'carnitas-de-cerdo-express', 'casera', 'guiso', ['Posta de res', PO, 'g'], [['Cerveza rubia', 1, 'taza']], 20, [60, 'se cocina tapada'], 4, 3,
      'Cubos de posta cocidos en cerveza y cebolla hasta que la salsa queda espesa.'],
    ['Punta de anca en tiras', 'p', 'res', 'pollo-a-la-mexicana', 'ligera', 'plancha', ['Punta de anca', PO, 'g'], [], 20, [30, 'se marina'], 3, 3,
      'Tiras de punta de anca marinadas y doradas a la plancha. Van muy bien con chimichurri.'],
    /* proteínas · pescado y mar */
    ['Tilapia al horno con limón y alcaparras', 'p', 'pescado', 'pollo-a-la-mexicana', 'ligera', 'horno', ['Filete de tilapia', PE, 'g'], [['Alcaparras', 2, 'cucharada']], 15, [18, 'en el horno'], 2, 3,
      'Filetes de tilapia horneados con limón, ajo y alcaparras. Listos en menos de media hora.'],
    ['Salmón al horno con eneldo', 'p', 'pescado', 'pollo-a-la-mexicana', 'ligera', 'horno', ['Filete de salmón', PE, 'g'], [['Eneldo fresco', 0.25, 'taza']], 10, [15, 'en el horno'], 2, 3,
      'Salmón horneado con eneldo y limón. Cómelo en los primeros días de la semana.'],
    ['Pescado encocado', 'p', 'pescado', 'tinga-de-pollo', 'costa', 'guiso', ['Filete de merluza', PE, 'g'], [['Leche de coco', 400, 'ml'], ['Pimentón', 1, 'unidad']], 20, [15, 'se cocina tapado'], 2, 3,
      'Merluza en leche de coco con pimentón y cilantro, como en la costa pacífica.'],
    ['Atún en salsa criolla', 'p', 'pescado', 'tinga-de-pollo', 'casera', 'guiso', ['Atún en agua', AT, 'g'], [], 15, [10, 'se cocina tapado'], 3, 0,
      'Atún en lata con hogao de tomate y cebolla. Sin horno y en 25 minutos.'],
    ['Camarones al ajillo', 'p', 'pescado', 'tofu-fajita', 'costa', 'plancha', ['Camarones limpios', AT, 'g'], [['Peperoncino', 0.5, 'cucharadita']], 15, 0, 2, 3,
      'Camarones salteados en aceite de oliva, mucho ajo y peperoncino.'],
    ['Croquetas de atún al horno', 'p', 'pescado', 'tortitas-de-lentejas', 'ligera', 'tortas', ['Atún en agua', AT, 'g'], [['Papa pastusa', 400, 'g']], 30, [20, 'en el horno'], 3, 3,
      'Croquetas de atún y papa con cilantro, horneadas hasta dorar.'],
    ['Sudado de pescado', 'p', 'pescado', 'tinga-de-pollo', 'costa', 'guiso', ['Filete de bagre', PE, 'g'], [['Cilantro fresco picado', 0.5, 'taza']], 20, [20, 'se suda tapado'], 2, 3,
      'Bagre en trozos sudado en tomate, cebolla y cilantro.'],
    ['Merluza en salsa de tomate', 'p', 'pescado', 'tinga-de-pollo', 'ligera', 'guiso', ['Filete de merluza', PE, 'g'], [['Orégano seco', 1, 'cucharadita']], 15, [15, 'se cocina tapada'], 2, 3,
      'Filetes de merluza cocidos en una salsa de tomate con ajo y orégano.'],
    ['Pescado al achiote para tacos', 'p', 'pescado', 'tofu-fajita', 'mexicana', 'plancha', ['Filete de tilapia', PE, 'g'], [['Achiote molido', 2, 'cucharadita'], ['Jugo de naranja', 0.5, 'taza']], 20, [20, 'se marina'], 2, 3,
      'Tilapia marinada en achiote y naranja, dorada a la plancha para tacos o arroz.'],
    /* proteínas · sin carne */
    ['Lentejas guisadas con plátano', 'p', 'vegetal', 'tortitas-de-lentejas', 'casera', 'legumbre', ['Lentejas cocidas', 4, 'taza'], [['Plátano maduro', 2, 'unidad']], 20, [35, 'se cocinan solas'], 5, 3,
      'Lentejas guisadas con hogao, comino y plátano maduro en cubos.'],
    ['Fríjoles rojos con hogao', 'p', 'vegetal', 'tortitas-de-lentejas', 'casera', 'legumbre', ['Fríjol rojo', 500, 'g'], [['Plátano verde', 1, 'unidad'], ['Zanahoria picada', 1, 'taza']], 20, [60, 'en la olla a presión'], 5, 3,
      'Fríjoles cocidos en olla a presión con plátano verde y hogao, sin carne.'],
    ['Garbanzos al curry con espinaca', 'p', 'vegetal', 'tofu-fajita', 'asiatica', 'legumbre', ['Garbanzos cocidos', 4, 'taza'], [['Espinaca', 200, 'g'], ['Leche de coco', 400, 'ml'], ['Curry en polvo', 2, 'cucharadita']], 20, [20, 'se cocinan solos'], 5, 3,
      'Garbanzos en un curry suave con leche de coco y espinaca.'],
    ['Tortitas de garbanzo y zanahoria', 'p', 'vegetal', 'tortitas-de-lentejas', 'ligera', 'tortas', ['Garbanzos cocidos', 4, 'taza'], [['Zanahoria rallada', 1, 'taza']], 35, [15, 'la mezcla reposa en la nevera'], 5, 3,
      'Tortitas de garbanzo con zanahoria rallada y comino, doradas en sartén.'],
    ['Frittata de verduras al horno', 'p', 'vegetal', 'tortitas-de-lentejas', 'ligera', 'horno', ['Huevos', 12, 'unidad'], [['Espinaca', 200, 'g'], ['Pimentón', 1, 'unidad'], ['Queso campesino', 200, 'g']], 20, [25, 'en el horno'], 4, 2,
      'Huevos con espinaca, pimentón y queso campesino, horneados en bandeja y cortados en porciones.'],
    ['Tofu en salsa de maní', 'p', 'vegetal', 'tofu-fajita', 'asiatica', 'plancha', ['Tofu firme', PO, 'g'], [['Mantequilla de maní', 4, 'cucharada'], ['Salsa de soya', 3, 'cucharada']], 25, [30, 'el tofu se prensa y se marina'], 4, 3,
      'Cubos de tofu dorados en una salsa de maní, soya y limón.'],
    ['Hamburguesas de fríjol negro', 'p', 'vegetal', 'tortitas-de-lentejas', 'mexicana', 'tortas', ['Fríjol negro cocido', 4, 'taza'], [['Harina de avena', 0.5, 'taza']], 35, [15, 'la mezcla reposa en la nevera'], 5, 3,
      'Hamburguesas de fríjol negro, avena y comino que aguantan bien el congelador.'],
    ['Croquetas de quinua y queso', 'p', 'vegetal', 'tortitas-de-lentejas', 'ligera', 'tortas', ['Quinua cocida', 4, 'taza'], [['Queso campesino', 200, 'g']], 35, [20, 'en el horno'], 4, 2,
      'Croquetas de quinua con queso campesino y cebolla larga, al horno.'],
    ['Arvejas guisadas con zanahoria', 'p', 'vegetal', 'tortitas-de-lentejas', 'casera', 'legumbre', ['Arveja verde', 600, 'g'], [['Zanahoria picada', 1, 'taza']], 15, [30, 'se cocinan solas'], 5, 3,
      'Arveja verde guisada con zanahoria y hogao. Rinde y va con todo.'],

    /* bases */
    ['Arroz con coco', 'b', 'arroz', 'arroz-cilantro-y-limon', 'costa', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [['Leche de coco', 400, 'ml'], ['Panela rallada', 1, 'cucharada']], 20, [25, 'el arroz se cocina y reposa'], 5, 3,
      'Arroz cocido en leche de coco con un toque de panela, el de la costa.'],
    ['Arroz blanco con ajo', 'b', 'arroz', 'arroz-cilantro-y-limon', 'casera', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [], 10, [25, 'el arroz se cocina y reposa'], 5, 3,
      'El arroz de todos los días, con ajo y cebolla. Acompaña cualquier proteína.'],
    ['Arroz con ajonjolí y cebolla larga', 'b', 'arroz', 'arroz-cilantro-y-limon', 'asiatica', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [['Ajonjolí tostado', 2, 'cucharada'], ['Cebolla larga picada', 0.5, 'taza']], 15, [25, 'el arroz se cocina y reposa'], 5, 3,
      'Arroz suelto con ajonjolí tostado y cebolla larga.'],
    ['Arroz amarillo con achiote', 'b', 'arroz', 'arroz-cilantro-y-limon', 'costa', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [['Achiote molido', 1, 'cucharadita'], ['Pimentón', 1, 'unidad']], 15, [25, 'el arroz se cocina y reposa'], 5, 3,
      'Arroz con achiote y pimentón en cubitos, para los platos de la costa.'],
    ['Arroz con fideos', 'b', 'arroz', 'arroz-cilantro-y-limon', 'casera', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [['Fideos cabello de ángel', 0.5, 'taza']], 15, [25, 'el arroz se cocina y reposa'], 5, 3,
      'Fideos dorados en aceite y cocidos con el arroz, como en la casa de la abuela.'],
    ['Arroz verde con espinaca y cilantro', 'b', 'arroz', 'arroz-cilantro-y-limon', 'ligera', 'arroz', ['Arroz blanco de grano largo', 2, 'taza'], [['Espinaca', 150, 'g'], ['Cilantro fresco picado', 1, 'taza']], 20, [25, 'el arroz se cocina y reposa'], 5, 3,
      'Arroz cocido con espinaca y cilantro licuados. Verde y suave.'],
    ['Patacones al horno', 'b', 'platano', 'tortillas-de-platano', 'costa', 'almidon', ['Plátano verde', 6, 'unidad'], [], 30, [25, 'en el horno'], 4, 3,
      'Plátano verde aplastado y horneado dos veces, sin freír. Se recalienta en sartén.'],
    ['Maduros al horno con canela', 'b', 'platano', 'tortillas-de-platano', 'casera', 'almidon', ['Plátano maduro', 6, 'unidad'], [['Canela molida', 1, 'cucharadita']], 10, [30, 'en el horno'], 4, 2,
      'Plátano maduro horneado con canela hasta caramelizar.'],
    ['Yuca con mojo de ajo', 'b', 'platano', 'tortillas-de-platano', 'costa', 'almidon', ['Yuca', 1200, 'g'], [['Jugo de limón', 3, 'cucharada']], 20, [30, 'la yuca hierve'], 4, 3,
      'Yuca cocida y bañada en un mojo de ajo, limón y aceite.'],
    ['Puré de yuca', 'b', 'platano', 'tortillas-de-platano', 'casera', 'almidon', ['Yuca', 1200, 'g'], [['Leche', 1, 'taza']], 20, [30, 'la yuca hierve'], 4, 3,
      'Yuca cocida y triturada con leche y ajo. Suave y rinde mucho.'],
    ['Plátano verde en cascos', 'b', 'platano', 'tortillas-de-platano', 'casera', 'almidon', ['Plátano verde', 6, 'unidad'], [], 10, [25, 'el plátano hierve'], 4, 3,
      'Plátano verde cocido en agua con sal, para acompañar sudados y fríjoles.'],
    ['Papas criollas al horno', 'b', 'papa', 'tortillas-de-platano', 'casera', 'almidon', ['Papa criolla', 1200, 'g'], [['Tomillo seco', 1, 'cucharadita']], 10, [30, 'en el horno'], 4, 0,
      'Papa criolla entera, asada con tomillo hasta que la piel se arruga.'],
    ['Puré de papa con ajo', 'b', 'papa', 'arroz-cilantro-y-limon', 'casera', 'almidon', ['Papa pastusa', 1200, 'g'], [['Leche', 1, 'taza']], 20, [25, 'la papa hierve'], 4, 2,
      'Papa pastusa cocida y triturada con ajo asado y leche.'],
    ['Papa salada en cascos', 'b', 'papa', 'tortillas-de-platano', 'casera', 'almidon', ['Papa pastusa', 1200, 'g'], [], 10, [25, 'la papa hierve'], 4, 0,
      'Papa cocida con cáscara en agua bien salada. La de los sudados.'],
    ['Papas al horno con romero', 'b', 'papa', 'tortillas-de-platano', 'ligera', 'almidon', ['Papa pastusa', 1200, 'g'], [['Romero fresco', 2, 'cucharada']], 15, [35, 'en el horno'], 4, 0,
      'Cascos de papa con romero y ajo, dorados en el horno.'],
    ['Arepas de maíz blanco', 'b', 'maiz', 'tortillas-de-platano', 'casera', 'arepa', ['Harina de maíz precocida', 3, 'taza'], [], 30, 0, 5, 3,
      'Arepas delgadas de maíz blanco, listas para calentar en la mañana.'],
    ['Arepas de choclo', 'b', 'maiz', 'tortillas-de-platano', 'casera', 'arepa', ['Maíz tierno desgranado', 4, 'taza'], [['Queso campesino', 150, 'g']], 30, 0, 4, 3,
      'Arepas dulces de maíz tierno con queso campesino.'],
    ['Mazorca desgranada con mantequilla', 'b', 'maiz', 'arroz-cilantro-y-limon', 'mexicana', 'grano', ['Maíz tierno desgranado', 4, 'taza'], [['Mantequilla', 2, 'cucharada']], 10, [12, 'el maíz hierve'], 4, 3,
      'Maíz tierno cocido con mantequilla, limón y paprika.'],
    ['Quinua con hierbas y limón', 'b', 'granos', 'arroz-cilantro-y-limon', 'ligera', 'grano', ['Quinua', 2, 'taza'], [['Perejil picado', 0.5, 'taza']], 10, [15, 'la quinua se cocina'], 5, 3,
      'Quinua suelta con perejil, limón y ajo. Fría o caliente.'],
    ['Pasta corta con ajo y aceite', 'b', 'granos', 'arroz-cilantro-y-limon', 'ligera', 'grano', ['Pasta corta', 500, 'g'], [], 10, [10, 'la pasta hierve'], 4, 0,
      'Pasta corta al dente con ajo y aceite de oliva, para mezclar con cualquier guiso.'],
    ['Cuscús con verduras', 'b', 'granos', 'arroz-cilantro-y-limon', 'ligera', 'grano', ['Cuscús', 2, 'taza'], [['Zanahoria picada', 1, 'taza'], ['Zucchini', 1, 'unidad']], 15, [5, 'el cuscús se hidrata'], 4, 0,
      'Cuscús hidratado en caldo con zanahoria y zucchini en cubitos.'],

    /* vegetales */
    ['Ensalada de pepino y tomate', 'v', 'fria', 'ensalada-de-repollo', 'mexicana', 'fria', ['Pepino cohombro', 2, 'unidad'], [['Tomate maduro picado', 4, 'unidad'], ['Cebolla morada', 1, 'unidad']], 15, [20, 'reposa en la nevera'], 3, 0,
      'Pepino, tomate y cebolla morada en limón. Fresca para los platos con salsa.'],
    ['Ensalada de remolacha y zanahoria', 'v', 'fria', 'ensalada-de-repollo', 'casera', 'fria', ['Remolacha', 3, 'unidad'], [['Zanahoria rallada', 2, 'taza']], 20, [20, 'reposa en la nevera'], 6, 0,
      'Remolacha y zanahoria ralladas con limón. Dura toda la semana.'],
    ['Habichuelas frías con cebolla morada', 'v', 'fria', 'calabacitas-horneadas', 'casera', 'fria', ['Habichuela', 500, 'g'], [['Cebolla morada', 1, 'unidad']], 15, [8, 'la habichuela hierve'], 5, 0,
      'Habichuela cocida al dente con cebolla morada encurtida en limón.'],
    ['Ensalada de mango biche y pepino', 'v', 'fria', 'ensalada-de-repollo', 'costa', 'fria', ['Mango biche', 2, 'unidad'], [['Pepino cohombro', 1, 'unidad']], 15, [20, 'reposa en la nevera'], 3, 0,
      'Mango biche y pepino en tiras con limón y sal. Ácida y crocante.'],
    ['Encurtido de cebolla y zanahoria', 'v', 'fria', 'ensalada-de-repollo', 'mexicana', 'fria', ['Cebolla morada', 2, 'unidad'], [['Zanahoria picada', 2, 'taza'], ['Vinagre de manzana', 1, 'taza']], 15, [60, 'se encurte en la nevera'], 15, 0,
      'Cebolla morada y zanahoria en vinagre. Le da acidez a cualquier plato por dos semanas.'],
    ['Ensalada de kale con limón', 'v', 'fria', 'ensalada-de-repollo', 'ligera', 'fria', ['Kale', 300, 'g'], [['Zanahoria rallada', 1, 'taza']], 15, [20, 'reposa en la nevera'], 4, 0,
      'Kale masajeado con limón y aceite, que se ablanda y aguanta varios días.'],
    ['Ahuyama asada con canela', 'v', 'horno', 'calabacitas-horneadas', 'casera', 'hornoveg', ['Ahuyama', 1000, 'g'], [['Canela molida', 1, 'cucharadita']], 15, [35, 'en el horno'], 5, 3,
      'Cubos de ahuyama asados con canela y una pizca de sal.'],
    ['Brócoli al horno con ajo', 'v', 'horno', 'calabacitas-horneadas', 'ligera', 'hornoveg', ['Brócoli', 2, 'unidad'], [], 10, [18, 'en el horno'], 5, 0,
      'Ramitos de brócoli asados con ajo hasta que doran las puntas.'],
    ['Zanahorias asadas con miel y comino', 'v', 'horno', 'calabacitas-horneadas', 'casera', 'hornoveg', ['Zanahoria', 1000, 'g'], [['Miel', 2, 'cucharada'], ['Comino molido', 1, 'cucharadita']], 10, [30, 'en el horno'], 5, 3,
      'Zanahorias en bastones asadas con miel y comino.'],
    ['Berenjenas al horno con orégano', 'v', 'horno', 'calabacitas-horneadas', 'ligera', 'hornoveg', ['Berenjena', 3, 'unidad'], [['Orégano seco', 1, 'cucharadita']], 15, [25, 'en el horno'], 4, 0,
      'Rodajas de berenjena asadas con orégano y ajo.'],
    ['Coliflor al horno con cúrcuma', 'v', 'horno', 'calabacitas-horneadas', 'asiatica', 'hornoveg', ['Coliflor', 1, 'unidad'], [['Cúrcuma', 1, 'cucharadita']], 10, [25, 'en el horno'], 5, 0,
      'Coliflor asada con cúrcuma y comino, dorada por fuera.'],
    ['Pimentones asados', 'v', 'horno', 'calabacitas-horneadas', 'mexicana', 'hornoveg', ['Pimentón', 6, 'unidad'], [], 15, [30, 'en el horno'], 6, 3,
      'Pimentones de colores asados y pelados, en tiras con aceite y ajo.'],
    ['Habichuelas salteadas con ajo', 'v', 'salteado', 'calabacitas-horneadas', 'casera', 'salteado', ['Habichuela', 600, 'g'], [], 15, 0, 4, 0,
      'Habichuela salteada en ajo a fuego alto, crocante.'],
    ['Espinaca salteada con ajo', 'v', 'salteado', 'ensalada-de-repollo', 'ligera', 'salteado', ['Espinaca', 500, 'g'], [], 10, 0, 3, 0,
      'Espinaca salteada en segundos con ajo y limón.'],
    ['Zucchini salteado con maíz', 'v', 'salteado', 'calabacitas-horneadas', 'mexicana', 'salteado', ['Zucchini', 3, 'unidad'], [['Maíz tierno desgranado', 1, 'taza']], 15, 0, 4, 0,
      'Zucchini y maíz tierno salteados con ajo y paprika.'],
    ['Repollo salteado con zanahoria', 'v', 'salteado', 'ensalada-de-repollo', 'casera', 'salteado', ['Repollo', 0.5, 'unidad'], [['Zanahoria rallada', 1, 'taza']], 15, 0, 5, 0,
      'Repollo y zanahoria en tiras salteados con ajo y comino.'],
    ['Champiñones salteados con perejil', 'v', 'salteado', 'calabacitas-horneadas', 'casera', 'salteado', ['Champiñones', 500, 'g'], [['Perejil picado', 0.25, 'taza']], 10, 0, 4, 0,
      'Champiñones dorados en ajo con perejil fresco.'],
    ['Crema de ahuyama', 'v', 'guiso', 'calabacitas-horneadas', 'casera', 'crema', ['Ahuyama', 1000, 'g'], [], 15, [25, 'se cocina tapada'], 5, 3,
      'Crema lisa de ahuyama con cebolla y ajo. Se toma caliente o en termo.'],
    ['Guiso de verduras con hogao', 'v', 'guiso', 'calabacitas-horneadas', 'casera', 'crema', ['Zanahoria picada', 2, 'taza'], [['Habichuela', 300, 'g'], ['Tomate maduro picado', 3, 'unidad']], 20, [20, 'se cocina tapado'], 5, 3,
      'Zanahoria, habichuela y papa en hogao, sin licuar. Acompaña arroz o arepa.'],
    ['Verduras al curry suave', 'v', 'guiso', 'calabacitas-horneadas', 'asiatica', 'crema', ['Coliflor', 1, 'unidad'], [['Leche de coco', 400, 'ml'], ['Curry en polvo', 2, 'cucharadita']], 20, [20, 'se cocina tapado'], 5, 3,
      'Coliflor, zanahoria y espinaca en un curry suave con leche de coco.'],

    /* salsas */
    ['Hogao', 's', 'suave', 'salsa-de-pina', 'casera', 'salsa', ['Tomate maduro picado', 6, 'unidad'], [['Cebolla larga picada', 2, 'taza'], ['Aceite de oliva', 2, 'cucharada']], 20, [20, 'se cocina a fuego bajo'], 7, 3,
      'Tomate y cebolla larga sofritos despacio. La base de media cocina colombiana.'],
    ['Ají de cilantro', 's', 'picante', 'salsa-verde', 'casera', 'salsa', ['Ají dulce', 4, 'unidad'], [['Cilantro fresco picado', 1, 'taza'], ['Cebolla larga picada', 0.5, 'taza'], ['Jugo de limón', 4, 'cucharada']], 10, 0, 10, 0,
      'Ají casero con cilantro, cebolla larga y limón.'],
    ['Pico de gallo', 's', 'picante', 'salsa-de-pina', 'mexicana', 'salsa', ['Tomate maduro picado', 4, 'unidad'], [['Cebolla morada', 1, 'unidad'], ['Jalapeño', 1, 'unidad'], ['Jugo de limón', 3, 'cucharada']], 10, 0, 3, 0,
      'Tomate, cebolla y jalapeño picados con limón. Fresco, para los primeros días.'],
    ['Salsa de maní', 's', 'suave', 'aderezo-de-cilantro-cremoso', 'asiatica', 'salsa', ['Mantequilla de maní', 0.5, 'taza'], [['Salsa de soya', 2, 'cucharada'], ['Jugo de limón', 2, 'cucharada']], 10, 0, 10, 0,
      'Mantequilla de maní con soya y limón, para tofu, pollo o verduras.'],
    ['Chimichurri', 's', 'suave', 'salsa-verde', 'ligera', 'salsa', ['Perejil picado', 1, 'taza'], [['Orégano seco', 1, 'cucharada'], ['Aceite de oliva', 0.5, 'taza'], ['Vinagre de manzana', 3, 'cucharada']], 10, 0, 15, 3,
      'Perejil, orégano, ajo y vinagre en aceite. Para la carne a la plancha.'],

    /* postre y bebida */
    ['Arroz con leche', 'e', 'postre', 'pan-de-churro', 'casera', 'postre', ['Arroz blanco de grano largo', 1, 'taza'], [['Leche', 6, 'taza'], ['Astillas de canela', 2, 'unidad'], ['Panela rallada', 0.5, 'taza']], 15, [40, 'se cocina a fuego bajo'], 5, 0,
      'Arroz cremoso con leche, canela y panela. Frío o tibio.'],
    ['Galletas de avena y banano', 'e', 'postre', 'pan-de-churro', 'ligera', 'postre', ['Banano', 3, 'unidad'], [['Harina de avena', 2, 'taza'], ['Canela molida', 1, 'cucharadita']], 15, [18, 'en el horno'], 7, 3,
      'Galletas de avena y banano maduro, sin azúcar añadida.'],
    ['Limonada de panela', 'e', 'bebida', 'aguita-fresca-de-jamaica', 'casera', 'bebida', ['Panela rallada', 1, 'taza'], [['Jugo de limón', 1, 'taza']], 10, 0, 5, 0,
      'Agua de panela fría con limón, la de las tardes de calor.'],
    ['Jugo de lulo', 'e', 'bebida', 'aguita-fresca-de-jamaica', 'casera', 'bebida', ['Pulpa de lulo', 500, 'g'], [], 10, 0, 3, 3,
      'Jugo de lulo en agua, para tener listo los primeros días.']
  ];
  var COMPCAT = { p: 'protein', b: 'grain', v: 'vegetable', s: 'sauce', e: 'dessert' };

  /* Datos de catálogo de las 14 recetas reales (tipo, familia, plantilla). Las recetas no cambian. */
  var REAL = {
    'tinga-de-pollo': ['pollo', 'mexicana', 'desmechado'], 'carnitas-de-cerdo-express': ['cerdo', 'mexicana', 'desmechado'],
    'pollo-a-la-mexicana': ['pollo', 'mexicana', 'plancha'], 'tortitas-de-lentejas': ['vegetal', 'ligera', 'tortas'], 'tofu-fajita': ['vegetal', 'mexicana', 'plancha'],
    'arroz-cilantro-y-limon': ['arroz', 'mexicana', 'arroz'], 'tortillas-de-platano': ['platano', 'mexicana', 'arepa'],
    'calabacitas-horneadas': ['horno', 'mexicana', 'hornoveg'], 'ensalada-de-repollo': ['fria', 'mexicana', 'fria'],
    'salsa-verde': ['picante', 'mexicana', 'salsa'], 'salsa-de-pina': ['picante', 'mexicana', 'salsa'], 'aderezo-de-cilantro-cremoso': ['suave', 'mexicana', 'salsa'],
    'pan-de-churro': ['postre', 'mexicana', 'postre'], 'aguita-fresca-de-jamaica': ['bebida', 'mexicana', 'bebida']
  };
  D.recipes.forEach(function (r) {
    var m = REAL[r.slug]; if (!m) return;
    r.tipo = m[0]; r.familia = m[1]; r.plantilla = m[2]; r.foto = r.slug; r.prueba = false;
  });

  var order = D.mise.reduce(function (a, m) { return Math.max(a, m.order || 0); }, 0);
  var tests = ROWS.map(function (row) {
    var title = row[0], c = row[1], tpl = T[row[5]], main = row[6], extra = row[7], sola = row[9];
    var slug = slugify(title), p = main[0].toLowerCase();
    var ings = [main].concat(extra, tpl.ing).map(function (x) {
      var o = { name: x[0], quantity: x[1], unit: x[2] };
      if (x[3]) o.notes = x[3];
      return o;
    });
    var fill = function (s) { return s.replace(/\{p\}/g, p).replace(/\{sola\}/g, sola ? sola[0] : 10); };
    var cat = COMPCAT[c] === 'dessert' && row[2] === 'bebida' ? 'hydration' : COMPCAT[c];
    D.mise.push({ order: ++order, task: fill(tpl.mise) + '.', recipeIds: [slug] });
    return {
      slug: slug, title: title, description: row[12], category: cat,
      ingredients: ings,
      steps: tpl.pasos.map(function (s, i) { return { step: i + 1, instruction: fill(s) }; }),
      conservation: {
        fridge: 'En recipiente hermético, estante del medio. ' + row[10] + ' días aprox.',
        freezer: row[11] ? 'En recipiente hermético o ziploc, porcionado. ' + row[11] + ' meses aprox.' : 'No se recomienda congelar.'
      },
      notes: '',
      tipo: row[2], foto: row[3], familia: row[4], plantilla: row[5], prueba: true,
      manos: row[8], sola: sola || [0, ''], why: tpl.why, tools: tpl.tools, asm: tpl.asm
    };
  });
  Array.prototype.push.apply(D.recipes, tests);

  /* Lo que el recetario muestra primero ("Para esta semana"): una selección corta por componente */
  root.CATALOGO = {
    pruebas: tests.length,
    plantillas: T,
    curadas: {
      proteinas: ['carnitas-de-cerdo-express', 'pollo-sudado-con-papa-criolla', 'tilapia-al-horno-con-limon-y-alcaparras', 'lentejas-guisadas-con-platano', 'tofu-fajita',
        'sobrebarriga-en-salsa-criolla', 'tinga-de-pollo', 'pollo-en-salsa-de-coco'],
      bases: ['arroz-cilantro-y-limon', 'patacones-al-horno', 'arroz-con-coco', 'papas-criollas-al-horno', 'quinua-con-hierbas-y-limon', 'tortillas-de-platano'],
      vegetales: ['calabacitas-horneadas', 'ensalada-de-pepino-y-tomate', 'brocoli-al-horno-con-ajo', 'ensalada-de-repollo', 'ahuyama-asada-con-canela', 'habichuelas-salteadas-con-ajo'],
      salsas: ['salsa-verde', 'hogao', 'aderezo-de-cilantro-cremoso', 'aji-de-cilantro', 'salsa-de-pina'],
      extras: ['aguita-fresca-de-jamaica', 'pan-de-churro', 'limonada-de-panela', 'arroz-con-leche']
    },
    /* Colecciones de prueba (las reales, Sabores de México y Semana vegetariana, viven en rr.js) */
    colecciones: [
      { id: 'casera', name: 'Cocina de casa', kind: 'Colección', cover: 'sobrebarriga-en-salsa-criolla',
        text: 'Sudados, desmechados y arroz blanco: lo que se come en una casa colombiana entre semana.',
        picks: ['sobrebarriga-en-salsa-criolla', 'pollo-sudado-con-papa-criolla', 'lentejas-guisadas-con-platano', 'arroz-blanco-con-ajo', 'papa-salada-en-cascos',
          'ensalada-de-remolacha-y-zanahoria', 'habichuelas-salteadas-con-ajo', 'hogao', 'limonada-de-panela'] },
      { id: 'costa', name: 'Costa y Pacífico', kind: 'Colección', cover: 'pollo-en-salsa-de-coco',
        text: 'Coco, achiote y tamarindo. Pescado para los primeros días y posta para el resto.',
        picks: ['pollo-en-salsa-de-coco', 'posta-negra-cartagenera', 'pescado-encocado', 'arroz-con-coco', 'patacones-al-horno', 'ensalada-de-mango-biche-y-pepino', 'aji-de-cilantro'] },
      { id: 'corto', name: 'Domingo corto', kind: 'Colección', cover: 'tilapia-al-horno-con-limon-y-alcaparras',
        text: 'Todo con ≈ 20 minutos de trabajo o menos por receta. El horno y las ollas hacen el resto.',
        picks: ['tilapia-al-horno-con-limon-y-alcaparras', 'carne-molida-en-hogao', 'arvejas-guisadas-con-zanahoria', 'arroz-blanco-con-ajo', 'brocoli-al-horno-con-ajo', 'ensalada-de-pepino-y-tomate', 'chimichurri'] }
    ],
    /* calc.js no conoce estos ingredientes y los deja en "Condimentos": la lista de mercado los pasa a su sección */
    secciones: [
      [0, /^(sobrebarriga|falda|posta|carne molida|muchacho|bistec|punta de anca|lomo de cerdo|costilla|pernil|chuleta|filete|atun|camarones)/],
      [1, /^(leche de coco|crema de leche|mantequilla|queso|leche$|ajonjoli)/],
      [2, /^(tomate|pepino|remolacha|habichuela|kale|ahuyama|brocoli|berenjena|coliflor|champinones|espinaca|eneldo|perejil|romero|aji dulce)/],
      [3, /^(papa|yuca|platano|arveja|frijol|garbanzos|quinua|pasta|cuscus|harina de maiz|maiz|fideos)/],
      [4, /^(mango|pulpa de tamarindo|pulpa de lulo)/]
    ],
    /* Encuadre de foto: una regla general (centro y zoom) y, solo si una foto la incumple, su corrección.
       Va por FOTO, no por receta: las recetas que comparten foto comparten encuadre. */
    encuadre: { general: [0.5, 0.6, 1.22],
      /* La única foto que incumple el estándar: el plato está abajo a la izquierda y hay otro recipiente detrás */
      fotos: { 'ensalada-de-repollo': [0.36, 0.72, 1.6] } }
  };
})(typeof window !== 'undefined' ? window : globalThis);
