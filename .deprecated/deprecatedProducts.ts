import { Product } from "../src/declarations/classes";
import type { ProductCatalog } from "../src/declarations/interfaces";
import { ASSET_PATHS } from "../src/config/assetPaths";

/** Products retired from the live menu. Kept here for easy recovery. */
export const DEPRECATED_PRODUCTS: ProductCatalog = [
  [
    "Palha Gourmet — conjunto",
    "12,00",
    ASSET_PATHS.img.products.palhaGourmet,
    "Massa de chocolate nobre meio-amargo com leite condensado. Leve toque especial de sementes de pistache e cereja, equilibrando maciez e crocância!",
    Product.fabricOption([
      [
        "Com Castanha",
        "",
        "Crocante e levemente acentuador, o sabor único da castanha-de-caju incorporado no marcante sabor da Palha Italiana Gourmet",
      ],
      [
        "Com Nozes",
        "",
        "Para os amantes do sabor granulado das nozes de nogueira. Crocância extra!",
      ],
      [
        "Com Castanha e Nozes",
        "",
        "Crocância máxima! Para os que amam a textura consistente dos cereais em combinação com a maciez da Palha Italiana Gourmet",
      ],
    ]),
  ],
  [
    "Pavê de Pote",
    "18,00",
    ASSET_PATHS.img.products.pavePote,
    "Camadas de biscoitos macios, creme suave e recheios à escolha. Servidos em um pote conveniente e prático.",
    Product.fabricOption([
      [
        "Doce de leite",
        "",
        "Camadas de creme de doce de leite intercaladas com biscoitos suaves no conforto de um pote.",
      ],
      [
        "Kinder Bueno®",
        "",
        "Camadas do marcante Kinder Bueno® alternado com creme suave.",
      ],
      [
        "Sonho de Valsa®",
        "",
        "A consistência cremosa e crocância do bombom de Sonho de Valsa® em um pavê especial e intenso.",
      ],
    ]),
  ],
  [
    "Bolo de Pote",
    "15,00",
    ASSET_PATHS.img.products.boloPote,
    "Camadas alternas de massa de bolo umidecido com recheio caprichado servidos em um pote compacto e prático.",
    Product.fabricOption([
      [
        "Brigadeiro",
        "",
        "Camadas de bolo de chocolate intercaladas com brigadeiro cremoso, um clássico irresistível!",
      ],
      [
        "Brigadeiro com Cenoura",
        "",
        "Perfeita combinação de maciez com cobertura saborosa e generosa de brigadeiro!",
      ],
      [
        "Brownie",
        "",
        "Combinação de camadas de creme suave com a granulosidade de pedaços dos nossos brownies especiais.",
      ],
      [
        "Doce de Leite com Nozes",
        "",
        "A intensidade do doce de leite com pedaços crocantes de nozes suaves.",
      ],
      [
        "Morango com Caramelo",
        "",
        "O equilíbrio entre o frescor e doçura do morango combinado com a intensidade do caramelo em um só bolo!",
      ],
      [
        "Morango com Chocolate",
        "",
        "Um dos clássicos, o suave e levemente azedo sabor do morango se acentuam com a intensidade do brigadeiro.",
      ],
      [
        "Prestígio®",
        "",
        "Para os amantes do tom tropical, o sabor leve e consistente do coco em combinação com consistência cremosa e massa suave.",
      ],
      [
        "Red Velvet",
        "",
        "Uma conquista nos olhares e no paladar, combina uma massa de sabor suave, cuidadosamente recheada com um mousse especial de Cream Cheese e muito macia.",
      ],
    ]),
  ],
  [
    "Taça Recheada",
    "80,00 – 95,00",
    ASSET_PATHS.img.products.tacaRecheada,
    "Deliciosas taças grandes e cremosas, combinando mousses, cremes e frutas diversas!",
    Product.fabricOption([
      [
        "Banoffee",
        "85,00",
        "Deliciosa combinação da doçura da banana e da intensidade do doce de leite em uma taça perfeita para qualquer sobremesa!",
      ],
      [
        "Chocolate com Frutas Vermelhas",
        "",
        "Irresistível mousse de chocolate meio-amargo com generoso acréscimo de frutas vermelhas frescas.",
      ],
      [
        "Chocolate com Morango",
        "90,00",
        "A cremosidade e intensidade dos mousses de chocolates branco e meio-amargo combinados com o frescor e leve acidez do morango com um toque final de brigadeiro em uma sobremesa conquistadora!",
      ],
      [
        "Ninho® com Morango",
        "95,00",
        "Creme de Ninho® com morangos frescos. Para os amantes de um sabor suave, refrescante e levemente granuloso!",
      ],
      [
        "Ninho® com Nutella® e Brownie",
        "85,00",
        "Creme de Ninho® com Nutella® e pedaços de Brownie. Equilibrando intensidade, granulosidade e suavidade na medida certa, é uma certeza de sucesso!",
      ],
    ]),
  ],
  [
    "Torta Gelada",
    "45,00 – 80,00",
    ASSET_PATHS.img.products.tortaLimao,
    "Perfeitas para refrescar o dia com recheios especialmente cremosos, equilibrando suavidade e consistência!",
    Product.fabricOption([
      [
        "Chocolate com Maracujá",
        "",
        "Combinação provocante de chocolate e maracujá, enaltecendo a intensidade dos dois sabores!",
      ],
      [
        "Limão",
        "",
        "Refrescante e cremosa, uma das favoritas, é a sobremesa perfeita para um paladar equilibrado prezando pelo cítrico.",
      ],
      [
        "Maracujá",
        "",
        "O leve amargor com a intensa doçura do maracujá encontra a suavidade do creme nesse doce vibrante!",
      ],
      [
        "Morango",
        "",
        "Combinação de sabor e frescor, ideal para finalizar qualquer refeição com leveza!",
      ],
    ]),
  ],
  [
    "Travessa Recheada",
    "80,00 – 90,00",
    ASSET_PATHS.img.products.travessaRecheada,
    "Travessas generosas cobertas com generosos cremes, biscoitos, frutas e mousses diversos!",
    Product.fabricOption([
      [
        "Banoffee",
        "",
        "Massa de farofinha de biscoito recheada com uma deliciosa combinação de camadas de bananas doces e intenso doce de leite em uma travessa finalizada com camada generosa de chantili. Perfeita para qualquer sobremesa!",
      ],
      [
        "Ninho® trufado com Mousse de Nutella®",
        "85,00",
        "Delicioso creme de Ninho® trufado no chocolate branco, envolvido com camadas suculentas de mousse de Nutella®!",
      ],
      [
        "Pavê de Morango com Ninho®",
        "85,00",
        "Mousse cremoso de Ninho® acompanhado de pedaços de morango frescos e finalizado com uma cobertura de chantili.",
      ],
      [
        "Pavê de Sonho de Valsa®",
        "90,00",
        "Saboroso creme combinando chocolate branco e ao leite intercalado com camadas crocantes de Sonho de Valsa® em uma travessa finalizada com uma camada de chantili!",
      ],
      [
        "Torta de Limão",
        "",
        "Deliciosas camadas de massa de biscoito coberto com um cremoso mousse de limão, finalizadas com generosa camada de chantili.",
      ],
    ]),
  ],
  [
    "Frascos personalizados (Copo da Felicidade)",
    "39,90",
    ASSET_PATHS.img.products.copoFelicidade,
    "Deliciosas taças com cremosidade e maciez encantadora, acompanhadas de sabores que propociam crocância, acento e granulosidade",
    Product.fabricOption([
      [
        "Ferrero Rocher®",
        "",
        "Farofinha de avelã e camadas generosas de mousse de avelã, chocolate com pedaços triturados de avelã, mousse de chocolate meio-amargo e finalizados com um bombom de Ferrero Roche®",
      ],
      [
        "Kinder Bueno®",
        "",
        "Camadas intercalas de creme de chocolate ao leite com avelãs, Nutella®, mousse de chocolate branco, com finalização de bombom de Kinder Bueno®",
      ],
      [
        "Kit Kat®",
        "",
        "Generosas camadas de mousse de Kit Kat® intercaladas com creme de chocolate meio-amargo, chantili e pedacinhos de Kit Kat®",
      ],
      [
        "Morango com Chantininho",
        "",
        "Camadas generosas de Mousse de Ninho® intercalados com morangos e finalizadas com um saboroso chantili",
      ],
      [
        "Oreo®",
        "",
        "Camadas de Massa de biscoito Oreo® com camadas de mousse de chocolate ao leite, creme do recheio Oreo® salpicada com grânulos do biscoito, finalizado com creme de puro chocolate meio-amargo!",
      ],
    ]),
  ],
  [
    "Mini Brownie Recheado",
    "4,00",
    ASSET_PATHS.img.products.miniBrownieRecheado,
    "Versão compactada do saboroso Brownie Recheado, com diversos sabores de recheios especiais disponíveis.",
    Product.fabricOption([
      [
        "Brigadeiro",
        "",
        "Com brigadeiro irresistível, cremoso e repleto de chocolate, perfeito para qualquer ocasião!",
      ],
      [
        "Brigadeiro de Pistache",
        "",
        "Acentuado sabor do pistache em um recheio cremoso único.",
      ],
      [
        "Doce de Leite",
        "",
        "Camadas generosas de doce de leite, um mimo deliciosamente indulgente.",
      ],
      [
        "Kinder Bueno®",
        "",
        "Com pedaços do inconfundível Kinder Bueno, criando um sabor único.",
      ],
      [
        "Kit Kat®",
        "",
        "Cremoso mousse de chocolate ao leite com pedaços crocantes de Kit Kat®",
      ],
      [
        "Limão",
        "",
        "Refrescante twist, com toques cítricos para uma doçura equilibrada.",
      ],
      [
        "Maracujá",
        "",
        "Notas tropicais, ideal para quem busca equilíbrio entre acidez e doçura",
      ],
      [
        "Ninho®",
        "",
        "Enriquecido com leite em pó Ninho®, uma nostalgia em cada mordida!",
      ],
      [
        "Ninho® com Nutella®",
        "",
        "A doçura do leite em pó combinada com a cremosidade do creme de avelã em um brownie extraordinariamente saboroso!",
      ],
      [
        "Nutella®",
        "",
        "Ultrachocolateado, com uma camada generosa de creme de avelã.",
      ],
      [
        "Nutella® com Morango",
        "",
        "Perfeita combinação de cremosidade e frescor em um brownie de sabor balanceado e intenso.",
      ],
      [
        "Oreo®",
        "",
        "Com pedaços de biscoito de chocolate em uma fusão deliciosa de cremosidade e crocância.",
      ],
      [
        "Prestígio®",
        "",
        "Recheio cremoso de coco envolto em chocolate, inspirado no clássico Prestígio®.",
      ],
    ]),
  ],
  [
    "Mini Cookie — saquinho",
    "25,00",
    ASSET_PATHS.img.products.miniCookie,
    "Saquinhos de versões mini dos Cookies, incluindo saquinho ou latinha personalizada!",
    Product.fabricOption([
      [
        "Baunilha com gotas de chocolate",
        "",
        "O aroma doce e convidativo da baunilha combinado com o acento marcante de gotas de chocolate ao leite em um doce inconfundível!",
      ],
      [
        "Chocolatudo",
        "",
        "Dose dupla de chocolate preto meio-amargo, na massa e no recheio, para os amantes da intensidade!",
      ],
      [
        "Red Velvet com gotas de chocolate branco",
        "",
        "O sabor marcante do Red Velvet em combinação com o acento de intensidade do chocolate branco, para um sabor equilibrado e doçura na medida.",
      ],
    ]),
  ],
  [
    "Mini brownie (sem recheio)",
    "25,00",
    ASSET_PATHS.img.products.brownieSimples,
    "Mini brownie gourmet sem recheio, prático para levar.",
    Product.fabricOption([]),
    "Quantidade mínima 2 saquinhos",
  ],

  [
    "Bolo de Ferrero Rocher®",
    "150,00 – 250,00",
    ASSET_PATHS.img.products.boloFesta,
    "Bolo de Ferrero Rocher® sob encomenda, disponível em três tamanhos.",
    Product.fabricOption([
      ["Pequeno", "150,00", "Bolo pequeno de Ferrero Rocher®."],
      ["Médio", "200,00", "Bolo médio de Ferrero Rocher®."],
      ["Grande", "250,00", "Bolo grande de Ferrero Rocher®."],
    ]),
    undefined,
    "Bolo de Ferrero Rocher",
  ],

  // PATCH-2 cakes were first modeled as standalone products, then correctly
  // folded into "Bolos caseiros e afetivos" as fixed size options.
  [
    "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)",
    "45,00 – 85,00",
    ASSET_PATHS.img.products.boloCaseiro,
    "Bolo de nozes com cobertura à escolha: mousse de doce de leite ou mousse de nozes.",
    Product.fabricOption([
      ["Pequeno", "45,00", "Bolo de nozes pequeno com cobertura."],
      ["Médio", "70,00", "Bolo de nozes médio com cobertura."],
      ["Grande", "85,00", "Bolo de nozes grande com cobertura."],
    ]),
    undefined,
    "Bolo de Nozes",
  ],
  [
    "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
    "40,00 – 70,00",
    ASSET_PATHS.img.products.boloFesta,
    "Bolo de churros com cobertura de mousse de doce de leite.",
    Product.fabricOption([
      ["Pequeno", "40,00", "Bolo de churros pequeno com cobertura."],
      ["Médio", "55,00", "Bolo de churros médio com cobertura."],
      ["Grande", "70,00", "Bolo de churros grande com cobertura."],
    ]),
    undefined,
    "Bolo de Churros",
  ],
];

/** Sub-options retired from "Bolo caseiro ou afetivo", kept for recovery. */
export const DEPRECATED_SUBOPTIONS: ReadonlyArray<readonly string[]> = [
  [
    "Branco com Mousse de Chocolate Branco e Framboesa",
    "120,00",
    "Suave e cremoso com um leve toque de intensidade! Uma sobremesa elegante e conquistadora.",
  ],
  [
    "Brigadeiro Confeitado e Morango",
    "120,00",
    "Colorido, saboroso e refrescante. Perfeito para festas e celebrações!",
  ],
  [
    "Chocolate com Mousse de Ninho®, Nutella® e Morango",
    "120,00",
    "Um festival de sabores em harmonia. Conquistador, equilibrado e muito cremoso!",
  ],
  [
    "Cenoura Fit",
    "",
    "Versão substituindo o Açúcar por Adoçantes e Manteiga por Óleos vegetais.",
  ],
  [
    "Limão Fit",
    "45",
    "Versão utilizando Adoçantes no lugar de Açúcar, para refeições mais equilibradas.",
  ],
  [
    "Red Velvet com gotas de chocolate branco",
    "",
    "O sabor marcante do Red Velvet em combinação com o acento de intensidade do chocolate branco, para um sabor equilibrado e doçura na medida.",
  ],
  ["Morango", "", "Suculento e doce, uma celebração de frescor e suavidade."],
];
