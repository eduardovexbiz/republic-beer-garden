  /* ---- Carta ---- */
  const CATS = [
    { id: 'promos', name: 'Promos de la semana', short: 'Promos', ic: 'star', st: 'Cocina' },
    { id: 'combos', name: 'Combos', short: 'Combos', ic: 'combo', st: 'Cocina' },
    { id: 'parrillas', name: 'Parrillas', short: 'Parrillas', ic: 'flame', st: 'Parrilla' },
    { id: 'clubhouse', name: 'Club House', short: 'Club House', ic: 'club', st: 'Cocina' },
    { id: 'burgership', name: 'Burger Ship', short: 'Burger Ship', ic: 'ship', st: 'Cocina' },
    { id: 'hamburguesas', name: 'Súper hamburguesas', short: 'Hamburguesas', ic: 'burger', st: 'Cocina' },
    { id: 'snacks', name: 'Snacks', short: 'Snacks', ic: 'fries', st: 'Cocina' },
    { id: 'ensaladas', name: 'Ensaladas', short: 'Ensaladas', ic: 'salad', st: 'Cocina' },
    { id: 'pizzas', name: 'Pizzas', short: 'Pizzas', ic: 'pizza', st: 'Pizzas' },
    { id: 'calzone', name: 'Calzone', short: 'Calzone', ic: 'pizza', st: 'Pizzas' },
    { id: 'cerveza', name: 'Cerveza', short: 'Cerveza', ic: 'mug', st: 'Barra' },
    { id: 'bebidas', name: 'Bebidas', short: 'Bebidas', ic: 'glass', st: 'Barra' },
    { id: 'whiskey', name: 'Whiskey (servicios)', short: 'Whiskey', ic: 'glass', st: 'Barra' },
    { id: 'rones', name: 'Rones (servicios)', short: 'Rones', ic: 'glass', st: 'Barra' },
    { id: 'vinos', name: 'Vinos', short: 'Vinos', ic: 'wine', st: 'Barra' },
    { id: 'descorche', name: 'Descorche', short: 'Descorche', ic: 'wine', st: 'Barra' }
  ];
  const ITEMS = [];
  const ITEM = {};
  function add(cat, name, price, desc, extra) {
    const it = Object.assign({ id: cat + '-' + slug(name), cat: cat, name: name, price: price, desc: desc || '' }, extra || {});
    ITEMS.push(it); ITEM[it.id] = it; return it;
  }
  const DRINK = { id: 'bebida', label: 'Elige tus bebidas', choices: ['Refrescos', 'Cervezas'] };
  const FRIES = { id: 'papas', label: 'Agrega tu ración de papas fritas', price: 2.99 };
  const TOBO = [{ label: 'Tobo de 10', price: null }, { label: 'Unidad', price: null }];

  // Promos (una por día, tal como en la carta de promos)
  add('promos', '02 Calzone Peperoni', 12, 'Promo del lunes', { day: 1, parts: [['Pizzas', '02 Calzone Peperoni']] });
  add('promos', '02 Pizzas Margarita', 16, 'Promo del martes', { day: 2, parts: [['Pizzas', '02 Pizzas Margarita']] });
  add('promos', 'Pizza Margarita + Vegetariana + Pepsi 1 LT', 24, 'Promo del miércoles', { day: 3, parts: [['Pizzas', 'Pizza Margarita + Pizza Vegetariana'], ['Barra', 'Pepsi 1 LT']] });
  add('promos', 'Tabla Snacks', 17, 'Promo del jueves. Incluye 4 Tenders de pollo, 4 dedos de Mozzarella, 4 Tequeños y 4 alitas de pollo BBQ.', { day: 4, parts: [['Cocina', 'Tabla Snacks']] });
  add('promos', '02 Mojito 2x1', 5, 'Promo del viernes', { day: 5, parts: [['Barra', '02 Mojito (2x1)']] });
  add('promos', '02 Tobos + 02 Mojito de regalo', 20, 'Promo del sábado', { day: 6, parts: [['Barra', '02 Tobos + 02 Mojito de regalo']] });
  add('promos', '02 Bacon Burger', 15, 'Promo del domingo', { day: 0, parts: [['Cocina', '02 Bacon Burger']] });

  // Combos
  add('combos', 'Combo 1', 24, '01 Bacon Burger + Pizza Margarita + Ración de Papas + 02 Refrescos o Cervezas',
    { opts: [DRINK], parts: [['Cocina', '01 Bacon Burger + Ración de Papas'], ['Pizzas', 'Pizza Margarita'], ['Barra', '02 Refrescos o Cervezas']] });
  add('combos', 'Combo 2', 16, '02 Cheese Burger + 01 Ración de papas fritas + 02 Refrescos o Cervezas',
    { opts: [DRINK], parts: [['Cocina', '02 Cheese Burger + 01 Ración de papas fritas'], ['Barra', '02 Refrescos o Cervezas']] });
  add('combos', 'Combo 3', 24, '01 Club House Tradicional + 01 Davidson Burger + 02 Refrescos',
    { parts: [['Cocina', '01 Club House Tradicional + 01 Davidson Burger'], ['Barra', '02 Refrescos']] });
  add('combos', 'Combo 4', 18, '02 César Burgers + 01 Ración de papas fritas + 02 Refrescos o Cervezas',
    { opts: [DRINK], parts: [['Cocina', '02 César Burgers + 01 Ración de papas fritas'], ['Barra', '02 Refrescos o Cervezas']] });
  add('combos', 'Combo 5', 18, '02 Bacon Burger + 01 Ración de papas + 02 Refrescos o Cervezas',
    { opts: [DRINK], parts: [['Cocina', '02 Bacon Burger + 01 Ración de papas'], ['Barra', '02 Refrescos o Cervezas']] });
  add('combos', 'Combo 6', 39, '1 Parrilla Mixta + 1 Ración de tequeños estándar + 1 Ración de dedos de Mozzarella + 1 Tobo de 10 Cervezas Polar',
    { parts: [['Parrilla', '1 Parrilla Mixta'], ['Cocina', '1 Ración de tequeños estándar + 1 Ración de dedos de Mozzarella'], ['Barra', '1 Tobo de 10 Cervezas Polar']] });

  // Parrillas, Club House, Burger Ship
  add('parrillas', 'Parrilla Mixta', 18, 'Excelente parrilla con Solomo, pollo, chorizo Premium, Papas fritas.');
  add('parrillas', 'Parrilla 2 Pers', 30, 'Excelente parrilla XL, con 400Gr Solomo, 400Gr pollo, Chorizo Premium, Papas Fritas.');
  add('clubhouse', 'Tradicional', 14, 'Pollo, jamón, queso amarillo, huevo, vegetales, papas fritas, salsas tradicionales.');
  add('clubhouse', 'Club House Bacon', 16, 'Pollo, jamón, queso amarillo, huevo, doble tocineta, vegetales, papas fritas, salsas tradicionales.');
  add('burgership', 'Burgership', 24.9, 'Increíble Barco con: 02 Bacon Burger, Papas fritas Queso/Tocineta, Ración de tequeños.',
    { opts: [{ id: 'papas', label: 'Papas fritas con', choices: ['Queso', 'Tocineta'], pre: 'papas con ' }] });

  // Súper hamburguesas (+ papas por $2.99, según la carta)
  const BURGER = { addons: [FRIES] };
  add('hamburguesas', 'Cheese Burger', 6.9, 'Rica hamburguesa de Carne y queso facilistas', BURGER);
  add('hamburguesas', 'Bacon Burger', 8.9, 'Nunca falla! Burger con Doble carne, queso facilistas, Tocineta', Object.assign({ hl: 'Nunca falla' }, BURGER));
  add('hamburguesas', 'César Burger', 8.9, 'Simplemente Deliciosa! Burger con Pollo Crispy 150Gr combinada en su interior con Rica ensalada César', BURGER);
  add('hamburguesas', 'Davidson Burger', 8.9, 'La consentida de la casa! Burger con Carne 150Gr, queso amarillo, vegetales, pan especial', Object.assign({ hl: 'La consentida de la casa' }, BURGER));
  add('hamburguesas', 'Crispy Burger', 8.9, 'Te gusta el Pollo? Burger con Pollo crispy, queso amarillo facilistas, tocineta, vegetales', BURGER);
  add('hamburguesas', 'Victoria\'s Burger', 9.9, 'Esto es Gourmet! Carne 150Gr, cebolla Caramelizada, Queso Mozzarella.', Object.assign({ hl: 'Esto es gourmet' }, BURGER));

  // Snacks y ensaladas
  add('snacks', 'Tabla Snacks', 18, 'Incluye 4 Tenders de pollo, 4 dedos de Mozzarella, 4 Tequeños y 4 alitas de pollo BBQ.');
  add('snacks', 'Dedos de Mozzarella', 9);
  add('snacks', 'Ración de Tequeños', 8);
  add('snacks', 'Alitas de Pollo BBQ', 8);
  add('snacks', 'Ración Papas Fritas', 5);
  add('snacks', 'Tenders de Pollo', 9);
  add('snacks', 'Papas Fritas con Queso y Tocineta', 9);
  add('ensaladas', 'César con Pollo y Tocineta', 11.9, 'Deliciosa ensalada de lechuga, aderezo César, 200 Grs de Pollo, queso parmesano, pan tostado, trocitos de tocineta.');

  // Pizzas y calzone
  add('pizzas', 'Margarita', 11, 'Deliciosa Pizza con Salsa Napoli, Mozzarella y Jamón');
  add('pizzas', 'Vegetariana', 15, 'Salsa Napoli, Mozzarella, Champiñones frescos, Pimentón, Cebolla, Maíz, Aceitunas Negras');
  add('pizzas', 'Peperoni', 16, 'Salsa Napoli, Mozzarella, Peperoni, Queso Parmesano');
  add('pizzas', '4 Estaciones', 17, 'Salsa Napoli, Mozzarella, Aceitunas Negras, Pimentón, Salchichón, Champiñones Frescos, Anchoas');
  add('pizzas', 'Genova Pesto', 17, 'Pizza con Deliciosa salsa Pesto de la casa, queso mozzarella, tomate y un toque de queso Parmesano.');
  add('calzone', 'Calzone Queso', 6.9, 'Una explosión de suavidad con una mezcla de queso Mozzarella y especias italianas. Envuelto en nuestra masa artesanal dorada.');
  add('calzone', 'Calzone Peperoni', 7.9, 'El equilibrio perfecto entre rodajas de pepperoni crujiente, mozzarella fundido y un toque de salsa napolitana, un clásico.');
  add('calzone', 'Calzone Nutella', 7.9, 'Increíble Calzone crujiente relleno de deliciosa Nutella');

  // Cerveza (tobo / unidad, tal como en la carta)
  [['Polarcita', 10, 1.2], ['Polar Light', 10, 1.2], ['Solera Azul', 15, 2], ['Solera Verde', 15, 2], ['Coronita', 15, 2.5], ['Corona', 16, 3.5], ['Heineken', 20, 3.5]]
    .forEach(b => add('cerveza', b[0], b[1], 'Tobo de 10 ' + fmtUsd(b[1]) + ' / Unidad ' + fmtUsd(b[2], true),
      { variants: [{ label: 'Tobo de 10', price: b[1] }, { label: 'Unidad', price: b[2] }] }));

  // Bebidas, whiskey, rones, vinos, descorche
  add('bebidas', 'Breeze Ice Vodka', 4.5);
  add('bebidas', 'Refresco', 2.49);
  add('bebidas', 'Jugo Natural Grande', 4.99);
  add('bebidas', 'Jugo Natural Pequeño', 3.99);
  add('bebidas', 'Trago de Whisky 8 años', 5);
  add('bebidas', 'Trago de Whisky 12 años', 7);
  add('bebidas', 'Trago de Ron', 4);
  add('bebidas', 'Trago de Ron Premium', 5);
  [['Grants 8 años', 45], ['Grants 12 años', 50], ['Black & White 750ml', 45], ['Buchanans 12 años', 80], ['Buchanans 18 años', 150], ['Old Parr Silver', 60], ['Old Parr', 80], ['Etiqueta Negra', 70]]
    .forEach(w => add('whiskey', w[0], w[1], 'Servicio'));
  [['Santa Teresa Gran Reserva', 25], ['Santa Teresa Linaje', 35], ['Santa Teresa 1796', 45], ['Cacique Añejo', 25], ['Cacique 500', 35], ['Cacique Leyenda', 40]]
    .forEach(w => add('rones', w[0], w[1], 'Servicio'));
  add('vinos', 'Copa de Vino', 4.99);
  add('vinos', 'Servicio Botella de Vino', 24.99);
  add('vinos', 'Botella de Vino Premium', 29.99);
  add('descorche', 'Descorche Ron', 20);
  add('descorche', 'Descorche Whiskey', 30);
  add('descorche', 'Descorche de Vino', 20);

