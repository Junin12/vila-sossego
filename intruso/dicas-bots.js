'use strict';
// Dicas dos bots do Intruso: palavras ligadas a cada palavra do jogo (português aqui; inglês e espanhol em dicas-bots-idiomas.js).
// Bot da turma dá uma dica ligada à palavra; bot intruso (que só sabe a categoria) dá uma dica vaga da categoria.
// Formato: uma linha por palavra, "Palavra: dica, dica, dica". Fica só no servidor (não vai para o celular).

const TEXTO = {
  'Comidas': `
Pizza: forno, fatia, mussarela
Feijoada: sábado, feijão preto, couve
Brigadeiro: aniversário, granulado, panela
Coxinha: frango, salgado, lanchonete
Lasanha: camadas, forno, molho
Sushi: arroz, peixe cru, hashi
Pastel: feira, caldo de cana, frito
Hambúrguer: lanche, pão, chapa
Tapioca: goma, nordeste, frigideira
Churrasco: domingo, carvão, espeto
Pão de queijo: Minas, café, bolinha
Sorvete: casquinha, gelado, verão
Macarrão: domingo, molho, massa
Omelete: ovos, frigideira, rápido
Açaí: tigela, granola, roxo
Salada: alface, dieta, verde
Pipoca: cinema, milho, panela
Panqueca: enrolada, massa fina, recheio
Strogonoff: creme de leite, batata palha, arroz
Moqueca: dendê, panela de barro, peixe
Arroz: branco, todo dia, grão
Feijão: caldo, panela de pressão, marrom
Farofa: mandioca, churrasco, crocante
Batata frita: palito, ketchup, crocante
Purê de batata: cremoso, amassado, acompanhamento
Nhoque: dia 29, massa, batata
Ravioli: recheado, massa, italiano
Risoto: cremoso, italiano, mexer
Espaguete: fio, garfo, molho
Pão francês: padaria, manhã, crocante
Torrada: café da manhã, crocante, manteiga
Sanduíche: pão, lanche, recheio
Misto quente: chapa, presunto, padaria
Cachorro-quente: salsicha, pão, festa
Esfiha: árabe, aberta, carne
Kibe: árabe, frito, trigo
Empada: massa podre, festa, pequena
Empadão: grande, frango, forno
Quiche: francês, torta, aberta
Torta de frango: forno, fatia, catupiry
Croquete: frito, salgado, festa
Bolinho de bacalhau: boteco, frito, português
Bacalhau: Páscoa, português, salgado
Camarão: mar, rosa, praia
Lagosta: cara, mar, vermelha
Salmão: rosa, peixe, sushi
Sardinha: lata, peixe, pequeno
Atum: lata, peixe, salada
Ostra: concha, pérola, cru
Caranguejo: praia, garra, casca
Polvo: tentáculos, mar, grelhado
Frango assado: domingo, padaria, girando
Peito de frango: academia, dieta, grelhado
Bife: acebolado, carne, frigideira
Picanha: churrasco, capa de gordura, sal grosso
Costela: churrasco, osso, fogo de chão
Linguiça: churrasco, calabresa, gordinha
Salsicha: cachorro-quente, rosa, lata
Bacon: fritinho, porco, café da manhã
Presunto: fatiado, misto, frios
Mortadela: frios, sanduíche, Bolonha
Salame: frios, italiano, fatia fina
Pernil: Natal, porco, assado
Carne moída: molho, panela, picadinho
Almôndega: bolinha, molho, carne
Taco: mexicano, crocante, tortilha
Burrito: mexicano, enrolado, tortilha
Nachos: mexicano, triângulo, queijo
Guacamole: abacate, mexicano, verde
Falafel: grão-de-bico, árabe, bolinho
Churros: doce de leite, açúcar, carrinho
Crepe: francês, fino, recheio
Waffle: quadradinhos, calda, café da manhã
Panetone: Natal, frutas, caixa
Bolo de cenoura: cobertura, chocolate, laranja
Bolo de chocolate: aniversário, cobertura, fatia
Pudim: calda, leite condensado, furinhos
Mousse: aerado, maracujá, geladeira
Torta de limão: merengue, azedinho, sobremesa
Cheesecake: americano, frutas vermelhas, cremoso
Brownie: chocolate, quadrado, nozes
Cookie: gotas, americano, biscoito
Donut: furo, cobertura, Homer
Pavê: Natal, camadas, biscoito
Gelatina: colorida, treme, sobremesa
Pé de moleque: amendoim, festa junina, duro
Paçoca: amendoim, festa junina, esfarela
Cocada: coco, praia, doce
Beijinho: coco, cravo, festa
Quindim: amarelo, gema, brilhante
Doce de leite: Minas, colher, caramelo
Goiabada: Romeu e Julieta, queijo, vermelha
Chocolate: Páscoa, cacau, derrete
Bombom: caixa, presente, recheado
Chiclete: mascar, bola, grudento
Pirulito: palito, criança, lamber
Algodão doce: parque, rosa, nuvem
Maçã do amor: festa junina, vermelha, caramelo
Milkshake: canudo, sorvete, batido
Suco de laranja: café da manhã, espremer, vitamina C
Vitamina: liquidificador, banana, leite
Cafezinho: xícara, visita, preto
Limonada: azedinho, gelo, verão
Refrigerante: gás, lata, gelado
Ovo frito: gema mole, frigideira, café da manhã
Ovo cozido: casca, água fervendo, dieta
Iogurte: pote, geladeira, morango
Queijo: Minas, rato, fatia
Manteiga: pão, faca, amarela
Granola: aveia, café da manhã, crocante
Yakisoba: chinês, legumes, macarrão
Temaki: cone, alga, japonês
Lámen: japonês, caldo, hashi
Guioza: pastelzinho, japonês, vapor
Rolinho primavera: chinês, frito, enrolado
Frango xadrez: chinês, amendoim, pimentão
Pão de alho: churrasco, espeto, cheiroso
Bruschetta: italiano, tomate, pão tostado
Carpaccio: fatias finas, cru, alcaparra
Fondue de chocolate: frio, espetinho, morango
Petit gâteau: sorvete, derrete, quente
Tiramisu: café, italiano, mascarpone
Macaron: colorido, francês, delicado
Croissant: francês, folhado, manteiga
Pão de mel: chocolate, especiarias, Natal
Sonho: padaria, creme, açúcar
Rosquinha: café, roda, biscoito
Biscoito recheado: escola, lanche, chocolate
Salgadinho: pacote, festa, laranja
Batata chips: pacote, crocante, fina
Amendoim: torrado, boteco, casca
Castanha: Pará, Natal, quebrar
Mel: abelha, doce, garganta
Geleia: pote, morango, torrada
Requeijão: copo, cremoso, pão
Cream cheese: cremoso, bagel, sushi
Maionese: pote, branco, sanduíche
Ketchup: vermelho, batata frita, tomate
Mostarda: amarela, cachorro-quente, ardida
Molho de tomate: vermelho, macarrão, panela
Calabresa: pizza, linguiça, cebola
Frango a passarinho: boteco, alho, pedacinho
Filé à parmegiana: queijo, empanado, restaurante
Arroz à grega: colorido, Natal, passas
Salpicão: Natal, batata palha, maionese
Sopa de legumes: inverno, colher, caldo
Canja: doente, galinha, inverno
Caldo verde: couve, português, inverno
Creme de milho: amarelo, cremoso, acompanhamento
Milho cozido: espiga, praia, manteiga
`,
  'Animais': `
Cachorro: latido, osso, melhor amigo
Gato: miau, bigode, novelo
Elefante: tromba, marfim, memória
Girafa: pescoço, manchas, alta
Tubarão: barbatana, dentes, mar
Papagaio: fala, verde, ombro
Cobra: veneno, rasteja, língua
Tartaruga: casco, lenta, ovos
Leão: juba, rei, rugido
Macaco: banana, galho, pula
Pinguim: gelo, fraque, polo
Coruja: noite, olhos grandes, sábia
Jacaré: pântano, dentes, rabo
Borboleta: casulo, asas, jardim
Cavalo: sela, galope, ferradura
Golfinho: inteligente, salto, assobio
Aranha: teia, oito patas, medo
Tucano: bico, colorido, Amazônia
Onça: pintada, Pantanal, felino
Camelo: corcova, deserto, sede
Urso: mel, hibernar, abraço
Panda: bambu, China, preto e branco
Coala: Austrália, eucalipto, dorminhoco
Canguru: bolsa, pulo, Austrália
Zebra: listras, savana, cavalo
Rinoceronte: chifre, couro grosso, pesado
Hipopótamo: rio, boca grande, pesado
Gorila: peito, força, floresta
Chimpanzé: esperto, primata, banana
Lobo: uivo, lua, matilha
Raposa: esperta, rabo, laranja
Coelho: cenoura, orelhas, Páscoa
Esquilo: nozes, árvore, rabo felpudo
Cervo: chifres, floresta, Bambi
Tigre: listras, laranja, Ásia
Leopardo: manchas, árvore, felino
Guepardo: rápido, corrida, manchas
Hiena: risada, carniça, savana
Suricato: em pé, sentinela, deserto
Tamanduá: língua, formiga, focinho
Preguiça: lenta, galho, sono
Tatu: casco, bola, cava
Capivara: roedor, rio, tranquila
Anta: focinho, grande, Brasil
Lontra: rio, brincalhona, peixe
Ariranha: rio, Pantanal, barulhenta
Peixe-boi: lento, mar, gordinho
Baleia: gigante, jato, canto
Orca: preta e branca, assassina, mar
Foca: bola, gelo, nariz
Morsa: presas, bigode, gelo
Lula: tinta, tentáculos, mar
Água-viva: queima, transparente, praia
Estrela-do-mar: cinco braços, praia, areia
Cavalo-marinho: pai grávido, mar, pequeno
Caranguejo: pinça, anda de lado, mangue
Arraia: achatada, ferrão, mar
Piranha: dentes, rio, cardume
Peixe-palhaço: Nemo, anêmona, laranja
Salmão: rio acima, rosa, sushi
Pato: quá, lagoa, Donald
Galinha: ovo, cocoricó, quintal
Galo: madrugada, crista, canta
Peru: Natal, papo, gordo
Ganso: grasna, lagoa, bravo
Cisne: branco, elegante, lago
Flamingo: rosa, uma perna, lagoa
Pelicano: bico bolsa, peixe, mar
Gaivota: praia, grita, mar
Águia: voa alto, garras, visão
Falcão: rápido, caçador, rapina
Urubu: carniça, preto, plana
Beija-flor: néctar, rápido, flor
Pardal: pequeno, cidade, marrom
Pombo: praça, milho, cidade
Pavão: penas, leque, vaidoso
Avestruz: corre, ovo grande, enterra a cabeça
Ema: corre, Cerrado, pernas longas
Arara: azul, colorida, grita
Periquito: gaiola, verde, pequeno
Canário: amarelo, canta, gaiola
João-de-barro: casa de barro, ninho, marrom
Sabiá: canta, laranjeira, poesia
Pica-pau: bica, árvore, desenho
Morcego: noite, caverna, de cabeça pra baixo
Rato: queijo, esgoto, roedor
Hamster: rodinha, bochecha, gaiola
Ouriço: espinhos, bola, pequeno
Porco: lama, rosa, oinc
Vaca: leite, mu, pasto
Ovelha: lã, mé, rebanho
Cabra: chifres, bode, montanha
Burro: teimoso, carga, orelhas
Camaleão: muda de cor, língua, olhos
Iguana: lagarto, verde, sol
Crocodilo: lágrimas, dentes, rio
Sapo: coaxa, pula, beijo
Abelha: mel, ferrão, colmeia
Vespa: ferrão, marimbondo, dói
Formiga: fila, trabalhadora, açúcar
Joaninha: bolinhas, vermelha, sorte
Libélula: asas, lago, voa
Gafanhoto: pula, praga, verde
Grilo: cri-cri, noite, pula
Cigarra: canta, verão, árvore
Mosquito: picada, zumbido, dengue
Mosca: lixo, zumbido, chata
Barata: nojo, voa, cozinha
Escorpião: ferrão, rabo, veneno
Caracol: concha, lento, baba
Lhama: cospe, Andes, lã
Alpaca: fofa, lã, Peru
Mico-leão-dourado: dourado, Mata Atlântica, ameaçado
Lobo-guará: nota de 200, laranja, Cerrado
Quati: focinho, rabo listrado, Foz
Jaguatirica: felino, manchas, pequena
Gambá: fedor, noite, marsupial
Porco-espinho: espinhos, roedor, defesa
Javali: presas, mato, porco
Búfalo: Marajó, chifres, pesado
Bisão: América, manada, pelo
Alce: chifres largos, Canadá, frio
Rena: Papai Noel, trenó, neve
Castor: represa, dentes, madeira
Toupeira: buraco, cega, terra
Furão: comprido, ágil, pet
Chinchila: macia, pelo, pet
Porquinho-da-índia: pet, roedor, gaiola
Lagartixa: parede, rabo, casa
Salamandra: anfíbio, úmida, pintas
Perereca: verde, gruda, pula
Minhoca: terra, pescaria, mole
Lesma: gosma, sal, lenta
Centopeia: muitas patas, comprida, terra
Carrapato: cachorro, gruda, sangue
Pulga: coceira, pula, cachorro
Piolho: cabeça, coceira, escola
Cupim: madeira, come, montinho
Vaga-lume: luz, noite, pisca
Louva-a-deus: reza, verde, braços
Mariposa: noite, lâmpada, asas
Siri: praia, pinça, casquinha
Tubarão-martelo: cabeça, mar, perigoso
Baiacu: incha, espinhos, veneno
Enguia: choque, comprida, água
Pirarucu: gigante, Amazônia, escamas
Tilápia: peixe, filé, pesque-pague
Sucuri: gigante, aperta, Pantanal
Jiboia: aperta, cobra, sem veneno
Cascavel: chocalho, veneno, cobra
`,
  'Objetos': `
Guarda-chuva: chuva, abre, molhado
Geladeira: gelado, cozinha, porta
Óculos: lentes, ver, nariz
Violão: cordas, luau, música
Chave: porta, fechadura, molho
Espelho: reflexo, vaidade, banheiro
Relógio: horas, pulso, ponteiro
Mochila: costas, escola, alça
Travesseiro: cama, sono, fronha
Tesoura: corta, papel, lâmina
Ventilador: vento, calor, hélice
Escada: degraus, subir, altura
Lanterna: luz, escuro, pilha
Bicicleta: pedal, duas rodas, guidão
Panela: fogão, tampa, cozinhar
Controle remoto: TV, botões, sofá
Cadeira: sentar, quatro pés, mesa
Martelo: prego, bater, ferramenta
Chuveiro: banho, água quente, banheiro
Bola: chutar, redonda, jogo
Cama: dormir, colchão, lençol
Sofá: sala, almofada, deitar
Mesa: jantar, tampo, cadeiras
Armário: roupa, portas, guardar
Estante: livros, prateleira, sala
Gaveta: puxar, guardar, cômoda
Lâmpada: luz, acender, teto
Tomada: energia, plugue, parede
Fogão: bocas, gás, cozinha
Micro-ondas: esquentar, apita, prato giratório
Liquidificador: barulho, suco, bater
Batedeira: bolo, massa, barulho
Torradeira: pão, pula, café da manhã
Cafeteira: café, manhã, coador
Chaleira: água, apita, chá
Garrafa térmica: café, quente, guarda
Copo: beber, água, vidro
Prato: comida, mesa, louça
Garfo: espetar, dentes, talher
Faca: cortar, afiada, talher
Colher: sopa, talher, mexer
Guardanapo: boca, papel, mesa
Toalha: secar, banho, felpuda
Sabonete: espuma, banho, cheiroso
Shampoo: cabelo, espuma, frasco
Escova de dentes: pasta, boca, cerdas
Pente: cabelo, bolso, fios
Secador de cabelo: ar quente, barulho, salão
Vaso sanitário: descarga, banheiro, tampa
Torneira: água, pia, abrir
Balde: água, limpeza, alça
Vassoura: varrer, chão, bruxa
Rodo: chão molhado, puxar, limpeza
Esponja: louça, espuma, amarela
Aspirador de pó: pó, barulho, sugar
Ferro de passar: roupa, quente, amassado
Máquina de lavar: roupa, gira, sabão
Varal: roupa, prendedor, sol
Cabide: roupa, armário, pendurar
Chinelo: pé, praia, dedo
Tênis: corrida, cadarço, pé
Sapato: pé, couro, social
Meia: pé, par, gaveta
Camiseta: manga curta, estampa, roupa
Calça: pernas, jeans, roupa
Bermuda: verão, joelho, roupa
Jaqueta: frio, zíper, couro
Boné: aba, cabeça, sol
Chapéu: cabeça, aba, sol
Cinto: fivela, calça, cintura
Gravata: pescoço, terno, nó
Anel: dedo, casamento, joia
Colar: pescoço, pingente, joia
Pulseira: pulso, joia, braço
Brinco: orelha, furo, joia
Carteira: dinheiro, bolso, documentos
Bolsa: alça, ombro, coisas
Celular: ligação, tela, mensagem
Notebook: teclado, trabalho, tela
Tablet: tela, toque, desenho
Televisão: novela, sala, controle
Fone de ouvido: música, orelha, fio
Carregador: bateria, tomada, cabo
Pilha: energia, controle, acaba
Câmera: foto, lente, clique
Caixa de som: música, volume, festa
Teclado: digitar, letras, computador
Mouse: clique, setinha, computador
Impressora: papel, tinta, imprimir
Caneta: escrever, tinta, azul
Lápis: grafite, apontar, escrever
Borracha: apagar, erro, escola
Caderno: folhas, escola, anotar
Livro: ler, páginas, história
Régua: medir, linha reta, centímetros
Estojo: lápis, escola, zíper
Cola: grudar, branca, escola
Grampeador: papel, grampo, escritório
Calculadora: contas, números, matemática
Dado: seis lados, sorte, jogo
Baralho: cartas, truco, naipe
Boneca: brinquedo, menina, cabelo
Quebra-cabeça: peças, montar, encaixar
Pipa: vento, linha, céu
Bexiga: festa, ar, estoura
Vela: aniversário, fogo, cera
Cadeado: trancar, segredo, chave
Corda: amarrar, pular, nó
Serrote: madeira, dentes, cortar
Alicate: apertar, fio, ferramenta
Parafuso: rosca, chave de fenda, apertar
Prego: martelo, madeira, pontudo
Furadeira: furo, parede, barulho
Mangueira: água, jardim, molhar
Guarda-sol: praia, sombra, areia
Barraca: acampar, dormir, mato
Binóculo: longe, ver, dois olhos
Bússola: norte, agulha, direção
Termômetro: febre, temperatura, axila
Band-aid: machucado, curativo, joelho
Despertador: acordar, toca, manhã
Rádio: estação, notícias, música
Extensão: tomada, fio, várias
Fita adesiva: grudar, rolo, transparente
Clipe: papel, metal, prender
Envelope: carta, correio, selo
Carimbo: tinta, documento, cartório
Agenda: compromissos, datas, anotar
Mapa: caminho, país, viagem
Globo terrestre: países, gira, escola
Ampulheta: areia, tempo, vira
Ralador: queijo, cenoura, furinhos
Abridor de lata: lata, abrir, cozinha
Saca-rolhas: vinho, rolha, girar
Rolo de massa: massa, esticar, pizza
Concha: sopa, feijão, servir
Espátula: virar, ovo, frigideira
Frigideira: fritar, ovo, cabo
Panela de pressão: feijão, apito, chiado
Tábua de carne: cortar, madeira, cozinha
Pote: guardar, tampa, geladeira
Marmita: almoço, trabalho, esquentar
Cofrinho: moedas, porquinho, economizar
Escova de cabelo: pentear, cerdas, cabelo
Pá: cavar, areia, terra
Enxada: roça, capinar, terra
Regador: plantas, água, jardim
Cortador de unha: unha, cortar, pequeno
Pinça: sobrancelha, pegar, pequena
Lupa: aumentar, detetive, lente
`,
  'Profissões': `
Médico: hospital, jaleco, receita
Professor: escola, lousa, prova
Bombeiro: fogo, mangueira, resgate
Pedreiro: tijolo, obra, cimento
Cozinheiro: panela, restaurante, avental
Motorista: volante, carro, estrada
Advogado: tribunal, processo, terno
Dentista: dente, broca, cadeira
Piloto: avião, cabine, decolar
Padeiro: pão, madrugada, forno
Engenheiro: obra, cálculo, projeto
Policial: viatura, farda, sirene
Jardineiro: plantas, grama, tesoura
Cantor: microfone, palco, voz
Fotógrafo: câmera, foto, clique
Eletricista: fios, choque, tomada
Garçom: bandeja, gorjeta, restaurante
Veterinário: animais, vacina, clínica
Arquiteto: planta, projeto, casa
Mecânico: carro, oficina, graxa
Atleta: treino, medalha, corrida
Atriz: novela, palco, papel
Músico: instrumento, banda, show
Dançarino: palco, ritmo, passos
Pintor: tinta, pincel, parede
Escultor: estátua, pedra, argila
Escritor: livro, palavras, história
Jornalista: notícia, matéria, jornal
Repórter: microfone, rua, ao vivo
Apresentador: programa, TV, auditório
Locutor: voz, rádio, microfone
Cineasta: filme, câmera, ação
Maquiador: pincel, rosto, base
Cabeleireiro: tesoura, salão, corte
Manicure: unha, esmalte, alicate
Costureira: linha, agulha, máquina
Alfaiate: terno, medida, tecido
Sapateiro: sapato, sola, conserto
Marceneiro: madeira, móveis, serra
Carpinteiro: madeira, telhado, martelo
Encanador: cano, vazamento, pia
Soldador: faísca, máscara, metal
Vidraceiro: vidro, janela, corte
Serralheiro: portão, ferro, solda
Mestre de obras: obra, peões, capacete
Topógrafo: terreno, medir, tripé
Agrônomo: lavoura, solo, safra
Agricultor: roça, plantação, enxada
Pescador: vara, barco, rede
Açougueiro: carne, faca, balcão
Feirante: barraca, pastel, grito
Vendedor: loja, comissão, cliente
Caixa de loja: dinheiro, troco, fila
Recepcionista: balcão, telefone, entrada
Secretária: agenda, telefone, escritório
Gerente: chefe, equipe, metas
Contador: impostos, números, planilha
Economista: inflação, juros, mercado
Bancário: banco, agência, conta
Corretor: imóvel, venda, comissão
Empresário: empresa, negócio, dono
Programador: código, computador, bug
Designer: arte, cores, layout
Cientista: laboratório, pesquisa, jaleco
Biólogo: natureza, células, bichos
Químico: laboratório, fórmula, tubo de ensaio
Astronauta: espaço, foguete, capacete
Astrônomo: estrelas, telescópio, céu
Geólogo: rochas, terra, minerais
Enfermeiro: hospital, injeção, plantão
Fisioterapeuta: exercício, coluna, reabilitação
Psicólogo: divã, terapia, mente
Nutricionista: dieta, alimentação, cardápio
Farmacêutico: remédio, farmácia, balcão
Cirurgião: bisturi, operação, centro cirúrgico
Pediatra: criança, consulta, vacina
Salva-vidas: praia, apito, afogamento
Segurança: porta, preto, vigiar
Detetive: pistas, lupa, mistério
Juiz: martelo, sentença, toga
Promotor: acusação, tribunal, justiça
Delegado: delegacia, inquérito, polícia
Soldado: exército, farda, quartel
Marinheiro: navio, mar, âncora
Capitão: navio, comando, time
General: exército, estrelas, comando
Prefeito: cidade, eleição, prefeitura
Vereador: câmara, eleição, cidade
Presidente: país, faixa, eleição
Diplomata: embaixada, outro país, negociação
Padre: igreja, missa, batina
Pastor: igreja, culto, Bíblia
Monge: mosteiro, silêncio, careca
Babá: criança, cuidar, casa
Faxineiro: limpeza, vassoura, balde
Zelador: prédio, condomínio, manutenção
Porteiro: portaria, interfone, prédio
Gari: lixo, rua, laranja
Carteiro: cartas, correio, bolsa
Entregador: pedido, moto, campainha
Caminhoneiro: estrada, carga, boleia
Taxista: táxi, corrida, taxímetro
Comissário de bordo: avião, serviço, cinto
Maquinista: trem, trilhos, locomotiva
Mágico: cartola, coelho, truque
Palhaço: circo, nariz vermelho, risada
Acrobata: circo, cambalhota, trapézio
Youtuber: vídeo, inscritos, canal
Streamer: live, jogo, chat
Treinador: time, apito, estratégia
Árbitro: apito, cartão, jogo
Personal trainer: academia, treino, série
Bibliotecário: livros, silêncio, biblioteca
Historiador: passado, documentos, história
Arqueólogo: escavação, ruínas, pincel
Paleontólogo: dinossauro, fóssil, ossos
Meteorologista: tempo, chuva, previsão
Intérprete: idiomas, tradução, fone
Guia turístico: passeio, turistas, bandeirinha
Agente de viagens: pacote, passagem, hotel
Confeiteiro: bolo, doce, glacê
Barista: café, espresso, xícara
Sommelier: vinho, taça, uva
Bartender: drinque, coqueteleira, balcão
DJ: música, festa, pista
Produtor musical: estúdio, batida, gravação
Maestro: orquestra, batuta, regência
Ator: teatro, filme, personagem
Dublador: voz, desenho, estúdio
Roteirista: roteiro, cenas, história
Editor de vídeo: corte, timeline, programa
Modelo: passarela, desfile, fotos
Estilista: moda, roupas, coleção
Tatuador: tatuagem, agulha, pele
Barbeiro: barba, navalha, corte
Ortodontista: aparelho, dentes, sorriso
Oftalmologista: olhos, óculos, exame
Cardiologista: coração, exame, pressão
Dermatologista: pele, manchas, protetor
Anestesista: anestesia, cirurgia, dormir
Parteira: parto, bebê, nascimento
Cuidador de idosos: vovô, cuidar, remédio
Vigia: noite, guarita, lanterna
Frentista: posto, gasolina, bomba
Motoboy: moto, entrega, capacete
Piloto de corrida: Fórmula 1, velocidade, pódio
Jóquei: cavalo, corrida, chicote
Domador: leão, circo, chicote
Ventríloquo: boneco, voz, boca fechada
Analista de sistemas: sistema, computador, requisitos
`,
  'Corpo humano': `
Cabeça: chapéu, pensar, dor
Cabelo: xampu, pente, corte
Testa: febre, franja, suor
Sobrancelha: pinça, arqueada, expressão
Cílios: rímel, piscar, postiços
Olho: enxergar, óculos, colírio
Pálpebra: sombra, piscar, fechar
Nariz: cheiro, perfume, espirro
Narina: respirar, buraquinho, ar
Boca: beijo, falar, comer
Lábio: batom, beijo, sorriso
Língua: sabor, lamber, falar
Dente: escova, mordida, sorriso
Gengiva: fio dental, rosa, dentista
Céu da boca: pizza quente, em cima, língua
Queixo: barba, embaixo, apoiar
Bochecha: beijinho, blush, apertar
Orelha: brinco, ouvir, fone
Tímpano: som alto, ouvir, membrana
Pescoço: gravata, colar, girafa
Nuca: atrás, arrepio, cabelo preso
Garganta: engolir, pastilha, rouquidão
Ombro: mochila, encolher, consolo
Braço: abraço, tatuagem, vacina
Cotovelo: dobrar, dor de amor, mesa
Antebraço: tatuagem, relógio, entre
Pulso: relógio, pulseira, batida
Mão: luva, aperto, aliança
Palma da mão: linhas, futuro, bater
Dedo: anel, apontar, cinco
Polegar: joinha, curtir, opositor
Unha: esmalte, manicure, roer
Peito: camisa, orgulho, sutiã
Costas: mochila, massagem, dormir
Barriga: fome, chope, dieta
Umbigo: piercing, centro, bebê
Cintura: cinto, bambolê, medida
Quadril: rebolar, dança, calça
Bumbum: sentar, cadeira, injeção
Coxa: agachamento, short, frango
Joelho: joelheira, ralado, dobrar
Canela: caneleira, chute, mesa de centro
Panturrilha: batata da perna, corrida, atrás
Tornozelo: torcer, tornozeleira, pé
Calcanhar: Aquiles, salto alto, rachado
Pé: sapato, chulé, meia
Dedão do pé: unha encravada, topada, chinelo
Sola do pé: cócegas, descalço, areia
Coração: amor, bater, sangue
Pulmão: respirar, cigarro, ar
Fígado: bebida, bile, ressaca
Rim: pedra, xixi, dois
Estômago: fome, azia, digerir
Intestino: comprido, prisão, banheiro
Cérebro: pensar, inteligência, neurônios
Pâncreas: insulina, diabetes, glândula
Vesícula: pedra, bile, cirurgia
Baço: esquerda, sangue, esquecido
Apêndice: cirurgia, inútil, dor súbita
Esôfago: tubo, engolir, refluxo
Traqueia: ar, tubo, respirar
Laringe: voz, garganta, cordas vocais
Amígdalas: sorvete, cirurgia, garganta
Tireoide: hormônio, pescoço, metabolismo
Veia: azul, agulha, sangue
Artéria: pressão, sangue, colesterol
Sangue: vermelho, vampiro, doação
Osso: cachorro, quebrar, gesso
Crânio: caveira, pirata, capacete
Coluna: postura, costas, torta
Vértebra: hérnia, costas, disco
Fêmur: maior, coxa, quebrar
Clavícula: decote, quebrar, ombro
Rótula: joelho, redonda, osso
Bacia: quadril, parto, larga
Músculo: academia, força, whey
Bíceps: braço, muque, academia
Tríceps: braço, flexão, atrás
Abdômen: tanquinho, prancha, barriga
Tendão: Aquiles, inflamação, esticar
Ligamento: jogador, joelho, rompeu
Cartilagem: orelha, mole, tubarão
Nervo: ciático, estresse, choque
Neurônio: pensar, sinapse, célula
Poro: cravo, suor, pele
Pelo: depilação, gato, lâmina
Barba: lâmina, Papai Noel, barbeiro
Bigode: Salvador Dalí, português, leite
Sarda: ruivo, sol, pintinhas
Pinta: marca, dermatologista, charme
Espinha: adolescente, espremer, chocolate
Ruga: idade, creme, botox
Covinha: sorriso, charme, bochecha
Suor: calor, desodorante, academia
Lágrima: chorar, cebola, tristeza
Saliva: babar, cuspe, boca
Meleca: nariz, nojento, lenço
Cera de ouvido: cotonete, amarela, limpar
Soluço: susto, água, hic
Espirro: saúde, atchim, poeira
Bocejo: sono, contagioso, tédio
Arroto: refrigerante, falta de educação, gás
Pum: fedor, feijão, silencioso
Ronco: dormir, barulho, casal
Tosse: xarope, gripe, seca
Cócegas: rir, barriga, pena
Arrepio: frio, medo, música
Batimento cardíaco: ritmo, tum tum, corrida
Respiração: yoga, ar, fundo
Digestão: depois do almoço, preguiça, comida
DNA: teste, família, espiral
Glóbulo vermelho: oxigênio, sangue, anemia
Plaqueta: coagular, dengue, sangue
Hormônio: adolescência, TPM, glândula
Adrenalina: montanha-russa, perigo, paraquedas
Dente de leite: fada, cair, infância
Dente do siso: juízo, cirurgia, inchaço
Cárie: açúcar, dentista, buraco
Aparelho nos dentes: ferrinho, borrachinha, adolescente
Íris: cor, olho, anel
Pupila: dilatar, preta, luz
Retina: olho, imagem, fundo
Córnea: transplante, lente, olho
Axila: desodorante, cheiro, depilar
Virilha: depilação, biquíni, jogador
Calo: sapato apertado, violão, pé
Cicatriz: história, corte, pirata
Hematoma: roxo, pancada, gelo
Bolha no pé: tênis novo, caminhada, furar
Cãibra: banana, natação, noite
Torcicolo: travesseiro, dormir mal, pescoço
Enxaqueca: escuro, silêncio, dor
Febre: termômetro, testa, compressa
Resfriado: sopa, nariz, lenço
Alergia: camarão, poeira, coçar
Coceira: mosquito, alergia, unha
Careca: brilho, boné, peruca
Topete: Elvis, gel, vento
Franja: testa, arrependimento, corte
Trança: Rapunzel, três partes, penteado
Rabo de cavalo: elástico, preso, academia
Coque: bailarina, preso, grampo
Impressão digital: polícia, celular, dedo
Esqueleto: Halloween, ossos, raio X
Sistema nervoso: cérebro, estresse, comando
Glândula: hormônio, suor, produzir
Mandíbula: mastigar, tubarão, queixo
Maçã do rosto: blush, sorriso, bochecha
Ponta do nariz: palhaço, equilíbrio, gelada
Lóbulo da orelha: brinco, furo, molinho
`,
};

// Dicas vagas, que servem para quase tudo da categoria (o intruso bot se esconde com elas)
const VAGAS = {
  'Comidas': ['gostoso', 'fome', 'almoço', 'cozinha', 'prato', 'lanche', 'cheiroso', 'restaurante', 'tempero', 'quentinho'],
  'Animais': ['natureza', 'bicho', 'zoológico', 'filhote', 'selvagem', 'pelo', 'patas', 'floresta', 'fofo', 'come muito'],
  'Objetos': ['casa', 'útil', 'guardar', 'todo dia', 'loja', 'usar', 'mão', 'comprar', 'gaveta', 'presente'],
  'Profissões': ['trabalho', 'salário', 'uniforme', 'emprego', 'faculdade', 'carreira', 'chefe', 'dia a dia', 'cliente', 'escritório'],
  'Corpo humano': ['médico', 'todo mundo tem', 'saúde', 'pele', 'doer', 'cuidar', 'espelho', 'anatomia', 'hospital', 'mexer'],
};

function ler(texto) {
  const dicas = {};
  for (const [cat, txt] of Object.entries(texto)) {
    dicas[cat] = {};
    for (const linha of txt.split('\n')) {
      const i = linha.indexOf(':');
      if (i > 0) dicas[cat][linha.slice(0, i).trim()] = linha.slice(i + 1).split(',').map((d) => d.trim()).filter(Boolean);
    }
  }
  return dicas;
}

// banco de um idioma: { DICAS, VAGAS, categorias, ligadas(palavra) }; ligadas é vazio quando o bot não conhece a palavra
function banco(texto, vagas) {
  const DICAS = ler(texto);
  return { DICAS, VAGAS: vagas, categorias: Object.keys(DICAS),
    ligadas(palavra) { for (const cat of Object.values(DICAS)) if (cat[palavra]) return cat[palavra]; return []; } };
}
const OUTROS = require('./dicas-bots-idiomas');
const PT = banco(TEXTO, VAGAS);
const IDIOMAS = { pt: PT, en: banco(OUTROS.TEXTO.en, OUTROS.VAGAS.en), es: banco(OUTROS.TEXTO.es, OUTROS.VAGAS.es) };

module.exports = { ...PT, por: (lang) => IDIOMAS[lang] || PT };
