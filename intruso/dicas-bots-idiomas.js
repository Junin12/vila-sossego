'use strict';
// Dicas dos bots em inglês e espanhol (mesmo formato de dicas-bots.js: "Palavra: dica, dica, dica").
const TEXTO = {
  en: {
    Food: `
Pizza: slice, oven, delivery
Burger: grill, bun, fast food
Hot dog: ballpark, mustard, sausage
Pancakes: breakfast, syrup, stack
Waffles: squares, syrup, iron
Spaghetti: fork, long, sauce
Lasagna: layers, oven, Garfield
Sushi: raw, rice, chopsticks
Tacos: Tuesday, shell, Mexican
Burrito: wrapped, beans, Mexican
Fried chicken: bucket, crispy, wings
French fries: ketchup, potato, salty
Ice cream: cone, summer, scoop
Chocolate: Valentine, cocoa, bar
Popcorn: movies, corn, butter
Donut: hole, police, glaze
Cupcake: frosting, small, birthday
Cheesecake: New York, dessert, creamy
Apple pie: grandma, fruit, crust
Brownie: square, fudge, dessert
Cookie: jar, milk, chips
Sandwich: bread, lunch, two slices
Salad: lettuce, diet, green
Soup: spoon, bowl, winter
Omelette: eggs, breakfast, folded
Bacon: strips, crispy, pig
Cereal: milk, bowl, morning
Toast: butter, brown, morning
Peanut butter: jelly, sticky, spread
Cheese: mouse, yellow, melted
Yogurt: spoon, creamy, healthy
Steak: grill, knife, rare
Meatballs: spaghetti, round, sauce
Noodles: slurp, Asian, long
Dumplings: steamed, Chinese, filling
Croissant: French, butter, flaky
Bagel: ring, New York, spread
Muffin: blueberry, morning, small
Lemonade: summer, sour, stand
Milkshake: straw, thick, diner
Hot chocolate: winter, marshmallow, mug
Watermelon: seeds, summer, red
Banana: monkey, peel, yellow
Strawberry: red, seeds, jam
Pineapple: tropical, crown, spiky
Mango: tropical, orange, juicy
Grapes: wine, bunch, purple
Avocado: green, toast, pit`,
    Animals: `
Dog: bark, loyal, leash
Cat: whiskers, meow, nap
Lion: mane, king, roar
Tiger: stripes, orange, jungle
Elephant: trunk, huge, memory
Giraffe: neck, tall, leaves
Zebra: stripes, black and white, Africa
Monkey: banana, trees, funny
Gorilla: chest, strong, King Kong
Panda: bamboo, black and white, China
Koala: eucalyptus, Australia, sleepy
Kangaroo: pouch, jump, Australia
Penguin: ice, tuxedo, waddle
Dolphin: smart, ocean, jump
Shark: teeth, fin, ocean
Whale: huge, ocean, spout
Octopus: eight, ink, ocean
Crab: claws, sideways, beach
Turtle: shell, slow, old
Frog: pond, jump, green
Snake: venom, slither, long
Crocodile: swamp, teeth, bag
Eagle: wings, sharp eyes, freedom
Owl: night, wise, big eyes
Parrot: talk, pirate, colorful
Flamingo: pink, one leg, tall
Peacock: feathers, proud, colorful
Chicken: eggs, farm, road
Cow: milk, farm, grass
Pig: mud, pink, farm
Horse: ride, saddle, race
Sheep: wool, counting, farm
Goat: beard, climbing, cheese
Rabbit: carrots, ears, hop
Hamster: wheel, cage, tiny
Squirrel: nuts, tail, park
Fox: sly, orange, tail
Wolf: moon, pack, howl
Bear: honey, hibernate, forest
Deer: antlers, forest, Bambi
Camel: desert, hump, thirsty
Hippo: river, mouth, huge
Rhino: horn, heavy, Africa
Bee: honey, sting, flowers
Butterfly: wings, caterpillar, colorful
Spider: web, eight, creepy
Ant: tiny, colony, picnic
Bat: cave, night, vampire`,
  },
  es: {
    Comida: `
Pizza: horno, porción, italiana
Hamburguesa: pan, parrilla, rápida
Perro caliente: salchicha, mostaza, estadio
Panqueques: desayuno, miel, pila
Espaguetis: tenedor, largo, salsa
Lasaña: capas, horno, salsa
Sushi: crudo, arroz, palillos
Tacos: tortilla, México, salsa
Burrito: envuelto, frijoles, México
Empanada: masa, relleno, horno
Pollo frito: crujiente, cubeta, alitas
Papas fritas: kétchup, sal, crujiente
Helado: cono, verano, frío
Chocolate: cacao, barra, regalo
Palomitas: cine, maíz, mantequilla
Dona: agujero, glaseado, policía
Churros: azúcar, feria, frito
Flan: caramelo, tiembla, postre
Tarta de manzana: abuela, fruta, horno
Galleta: leche, crujiente, chispas
Sándwich: pan, almuerzo, jamón
Ensalada: lechuga, dieta, verde
Sopa: cuchara, plato hondo, invierno
Tortilla: huevos, sartén, redonda
Paella: Valencia, arroz, mariscos
Arepa: maíz, Venezuela, rellena
Quesadilla: queso, México, doblada
Guacamole: verde, nachos, México
Cereal: leche, mañana, caja
Tostada: mantequilla, mañana, crujiente
Queso: ratón, amarillo, derretido
Yogur: cuchara, cremoso, saludable
Bistec: parrilla, cuchillo, jugoso
Albóndigas: redondas, salsa, carne
Fideos: sopa, largos, asiático
Croissant: francés, mantequilla, desayuno
Magdalena: desayuno, esponjosa, molde
Limonada: verano, ácida, hielo
Batido: pajita, fruta, licuadora
Chocolate caliente: invierno, taza, malvavisco
Sandía: semillas, verano, roja
Plátano: mono, cáscara, amarillo
Fresa: roja, crema, mermelada
Piña: corona, tropical, pizza
Mango: tropical, jugoso, naranja
Uvas: vino, racimo, Año Nuevo
Aguacate: verde, hueso, tostada
Arroz con leche: canela, abuela, postre`,
    Animales: `
Perro: ladrar, fiel, correa
Gato: bigotes, maullar, siesta
León: melena, rey, rugido
Tigre: rayas, naranja, selva
Elefante: trompa, enorme, memoria
Jirafa: cuello, alta, hojas
Cebra: rayas, blanco y negro, África
Mono: banana, árboles, gracioso
Gorila: pecho, fuerte, King Kong
Panda: bambú, blanco y negro, China
Koala: eucalipto, Australia, dormilón
Canguro: bolsa, saltar, Australia
Pingüino: hielo, frac, frío
Delfín: inteligente, mar, saltar
Tiburón: dientes, aleta, mar
Ballena: enorme, mar, chorro
Pulpo: ocho, tinta, mar
Cangrejo: pinzas, de lado, playa
Tortuga: caparazón, lenta, vieja
Rana: charco, saltar, verde
Serpiente: veneno, larga, arrastrarse
Cocodrilo: pantano, dientes, cartera
Águila: alas, vista, altura
Búho: noche, sabio, ojos grandes
Loro: hablar, pirata, colores
Flamenco: rosa, una pata, baile
Pavo real: plumas, presumido, colores
Gallina: huevos, granja, corral
Vaca: leche, granja, pasto
Cerdo: barro, rosa, granja
Caballo: montar, silla, carrera
Oveja: lana, contar, granja
Cabra: barba, montaña, queso
Conejo: zanahoria, orejas, saltar
Hámster: rueda, jaula, chiquito
Ardilla: nueces, cola, parque
Zorro: astuto, naranja, cola
Lobo: luna, manada, aullar
Oso: miel, hibernar, bosque
Ciervo: cuernos, bosque, Bambi
Camello: desierto, joroba, sed
Hipopótamo: río, boca, enorme
Rinoceronte: cuerno, pesado, África
Abeja: miel, aguijón, flores
Mariposa: alas, oruga, colores
Araña: tela, ocho, miedo
Hormiga: chiquita, colonia, trabajadora
Murciélago: cueva, noche, vampiro`,
  },
};
const VAGAS = {
  en: { Food: ['tasty', 'hungry', 'lunch', 'kitchen', 'plate', 'snack', 'restaurant', 'yummy', 'recipe', 'cook'],
    Animals: ['nature', 'zoo', 'wild', 'cute', 'baby', 'eyes', 'documentary', 'legs', 'noise', 'food chain'] },
  es: { Comida: ['rico', 'hambre', 'almuerzo', 'cocina', 'plato', 'merienda', 'restaurante', 'sabroso', 'receta', 'olor'],
    Animales: ['naturaleza', 'zoológico', 'salvaje', 'tierno', 'cría', 'ojos', 'documental', 'patas', 'ruido', 'bicho'] },
};
module.exports = { TEXTO, VAGAS };
