import { Product, ProductOption } from "../declarations/classes";
import type { ProductCatalog, ProductSeed } from "../declarations/interfaces";
import { ASSET_PATHS } from "../config/assetPaths";
import { optionSize, SIZES } from "../productOptions/sizePrices";
import { fixedCakeSizePrices } from "./cakeSizePrices";
import {
  getPriceOverride,
  getProductOverride,
  resolveImageOverride,
  type MenuConfig,
} from "../config/menuConfig";

/** Static menu catalog, formerly an inline array literal in AnaDocesApp. */
export const ANA_DOCES_CATALOG: ProductCatalog = [
  [
    "Tabuleiro de Brownie Gourmet",
    "95,00 – 120,00",
    ASSET_PATHS.img.products.brownieSimples,
    "Tabuleiro de brownie gourmet para compartilhar, com opção de tamanho médio ou grande.",
    Product.fabricOption([
      [
        "Tabuleiro Médio",
        "95,00",
        "Tabuleiro médio de brownie gourmet, ideal para compartilhar.",
      ],
      [
        "Tabuleiro Grande",
        "120,00",
        "Tabuleiro grande de brownie gourmet, ideal para convidados numerosos.",
      ],
    ]),
    undefined,
    "Brownie gourmet (tabuleiro)",
  ],
  [
    "Brownie Recheado",
    "14,00",
    ASSET_PATHS.img.products.brownieRecheado,
    `Massa cremosa e macia, feita com o mais puro chocolate nobre, com diversos sabores de recheios especiais disponíveis. Duas fatias de brownies unidas por uma camada saborosa de recheio.`,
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
    "Quantidade mínima de 6 unidades (fornada)",
  ],

  [
    "Cookie Recheado",
    "14,00 – 15,00",
    ASSET_PATHS.img.products.cookieRecheado,
    "Feito com Brown Butter, gotas de chocolate e uma camada generosa de recheio à sua escolha.",
    Product.fabricOption([
      [
        "Chocolate com Maracujá",
        "14,00",
        "Deliciosa massa de chocolate preto meio-amargo combinado com o frescor do recheio de brigadeiro de maracujá!",
      ],
      [
        "Chocolatudo",
        "14,00",
        "Dose dupla de chocolate preto meio-amargo, na massa e no recheio, para os amantes do sabor intenso do cacau!",
      ],
      [
        "Duochoco",
        "14,00",
        "Massa de chocolate preto meio-amargo, com equilibrado recheio de chocolate branco.",
      ],
      [
        "Ferrero Rocher®",
        "15,00",
        "Massa de chocolate com o sabor convidativo, único e levemente granulado do bombom de Ferrero Rocher®",
      ],
      [
        "Nutella®",
        "14,00",
        "Massa de baunilha com recheio caprichado de gotas de Nutella.",
      ],
      [
        "Pistache",
        "14,00",
        "Massa de baunilha com gotas recheadas de chocolate branco combinadas com pistache em mistura com um delicioso brigadeiro!",
      ],
      [
        "Red Velvet com Chocolate branco",
        "14,00",
        "Massa de Red Velvet com recheio de chocolate branco, proporcionando suavidade e doçura.",
      ],
      [
        "Dubai",
        "14,00",
        "Massa de chocolate saborosa, recheada com ganache de pistache e coberta com chips de chocolate.",
      ],
      [
        "Limão Siciliano",
        "14,00",
        "Recheio delicioso de chocolate branco nobre combinada com toque de raspas de limão siciliano na massa e cobertura de chips de chocolate branco.",
      ],
      [
        "Churros",
        "14,00",
        "Massa preparada com o sabor marcante da canela, cremoso e intenso recheio de doce de leite e finalizada com cobertura de chips de chocolate branco!",
      ],
    ]),
    undefined,
    undefined,
    "-12px 0",
  ],
  [
    "Cookie sem recheio",
    "12,00",
    ASSET_PATHS.img.products.cookieSemRecheio,
    "Cookie sem recheio feito com manteiga tostada e chips de chocolate.",
    Product.fabricOption([
      [
        "Brown Butter",
        "12,00",
        "Saboroso, leve e macio cookie com massa mesclada com manteiga tostada e coberto com chips de chocolate.",
      ],
    ]),
    undefined,
    undefined,
    "-12px 0",
  ],

  [
    "Geleias artesanais (Frutas da época)",
    "35,00 – 40,00",
    ASSET_PATHS.img.products.geleiaMorango,
    "Geleias caseiras feitas com frutas frescas, selecionadas cuidadosamente para complementar massas e outros doces!",
    Product.fabricOption([
      [
        "Frutas Vermelhas",
        "40,00",
        "Um clássico conquistador! A combinação de frutas vermelhas é garantia de doçura equilibrada e paladar requintado.",
      ],
      [
        "Maracujá",
        "40,00",
        "O sabor intenso e suavemente ácido do Maracujá em uma geleia perfeita para acompanhar massas doces e pães.",
      ],

      [
        "Morango",
        "35,00",
        "Feita com frutos frescos e doces, a geleia de morango é um clássico e garantia de satisfação!",
      ],
      [
        "Pêssego",
        "35,00",
        "Delicado e ao mesmo tempo intenso com acento equilibrado, a geleia de pêssego é perfeita para todas as sobremesas!",
      ],
    ]),
  ],

  [
    "Bolos caseiros e afetivos",
    "35,00 – 85,00",
    ASSET_PATHS.img.products.boloCaseiro,
    "Diversos sabores com um toque especial de doce caseiro. Autênticos e convidativos para todas as horas.",
    Product.fabricOption([
      [
        "Banana",
        "35,00",
        "Úmido e perfumado, perfeito para acompanhar um café da tarde! Feita com massa integral.",
      ],
      [
        "Banana Fit",
        "45,00",
        "Versão com uso de Adoçantes e Farelo de Aveia. Ideal para sobremesas mais balanceadas!",
      ],
      [
        "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
        "40,00",
        "Delicioso bolo de massa leve, macia, acanelada e cremosidade no ponto certo!",
        "",
        "pequeno",
      ],
      [
        "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
        "55,00",
        "Delicioso bolo de massa leve, macia, acanelada e cremosidade no ponto certo!",
        "",
        "médio",
      ],
      [
        "Bolo de Churros com Cobertura de Mousse de Doce de Leite",
        "70,00",
        "Delicioso bolo de massa leve, macia, acanelada e cremosidade no ponto certo!",
        "",
        "grande",
      ],
      [
        "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)",
        "45,00",
        "Equilíbrio sofisticado entre crocância, cremosidade e maciez com doçura equilibrada, um pedido certo para apreciadores da diversidade de texturas.",
        "",
        "pequeno",
      ],
      [
        "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)",
        "70,00",
        "Equilíbrio sofisticado entre crocância, cremosidade e maciez com doçura equilibrada, um pedido certo para apreciadores da diversidade de texturas.",
        "",
        "médio",
      ],
      [
        "Bolo de Nozes com cobertura (Mousse de Doce de Leite ou Mousse de Nozes)",
        "85,00",
        "Equilíbrio sofisticado entre crocância, cremosidade e maciez com doçura equilibrada, um pedido certo para apreciadores da diversidade de texturas.",
        "",
        "grande",
      ],
      [
        "Café",
        "50,00",
        "Intenso e aconchegante, ideal para acompanhar qualquer lanche.",
      ],
      [
        "Cenoura",
        "45,00",
        "Clássico, macio e saboroso, com a sensação de receita de família! Feito com cobertura de ganache de chocolate",
      ],

      [
        "Chocolate",
        "45,00",
        "Rico, indulgente e sempre certeiro! Uma verdadeira tentação para qualquer hora. Feito com cobertura de Ganache de chocolate",
      ],
      [
        "Chocolate Fit",
        "50",
        "Intenso sabor preservando o equilíbrio nutricional! Feito com Cacau em pó e substituindo a Manteiga por Óleos vegetais.",
      ],
      [
        "Coco",
        "45",
        "Leve, fofo e com toques de fibra vegetal, é a dose perfeita de doçura tropical. Cobertura feita com flocos de coco.",
      ],
      [
        "Formigueiro",
        "40",
        "Equilibrando suavidade com toques de intensidade do chocolate meio-amargo, sempre uma boa opção! Cobertura de Ganache de chocolate e granulado",
      ],
      [
        "Laranja",
        "40",
        "Fresco e cítrico, uma fatia cheia de sabor e frescor com intensidade certeira.",
      ],
      ["Limão", "40", "Ácido e doce na medida certa, um deleite provocante!"],
      [
        "Maçã Fit",
        "50,00",
        "Versão com Farelo de Aveia e substituindo Adoçantes no lugar de Açúcar",
      ],
      [
        "Milho",
        "40",
        "Cremoso e reconfortante, um clássico com sabor de casa.",
      ],
      [
        "Red Velvet",
        "60,00",
        "Festivo, chamativo e saboroso, perfeito para momentos especiais!",
      ],
    ]),
    undefined,
    undefined,
    undefined,
    1.1,
  ],
  [
    "Bolos festivos",
    "100,00 – 260,00",
    ASSET_PATHS.img.products.boloFesta,
    "Caprichados com estilo e muitos detalhes especiais, são perfeitos para celebrações!",
    Product.fabricOption([
      [
        "Branco com Chantili e Morango",
        "100,00",
        "Suave e cremoso! Uma sobremesa elegante, refrescante e saborosa.",
      ],

      [
        "Brigadeiro com Morango",
        "110,00",
        "Delicioso brigadeiro combinado com morangos frescos. Um equilíbrio perfeito de doçura e frescor. Sempre ideal!",
        "",
        "pequeno",
      ],
      [
        "Brigadeiro com Morango",
        "150,00",
        "Delicioso brigadeiro combinado com morangos frescos. Um equilíbrio perfeito de doçura e frescor. Sempre ideal!",
        "",
        "médio",
      ],
      [
        "Brigadeiro com Morango",
        "190,00",
        "Delicioso brigadeiro combinado com morangos frescos. Um equilíbrio perfeito de doçura e frescor. Sempre ideal!",
        "",
        "grande",
      ],

      [
        "Brigadeiro Granulado",
        "120,00",
        "Brigadeiro tradicional com cobertura crocante de granulados de chocolate. Uma escolha clássica e deliciosa!",
      ],
      [
        "Chocolate com Brigadeiro e Kit Kat®",
        "150,00",
        "Combinação irresistível de cremosidade e crocância. Satisfação garantida para os amantes do chocolate!",
        "",
        "pequeno",
      ],
      [
        "Chocolate com Brigadeiro e Kit Kat®",
        "200,00",
        "Combinação irresistível de cremosidade e crocância. Satisfação garantida para os amantes do chocolate!",
        "",
        "médio",
      ],
      [
        "Chocolate com Brigadeiro e Kit Kat®",
        "250,00",
        "Combinação irresistível de cremosidade e crocância. Satisfação garantida para os amantes do chocolate!",
        "",
        "grande",
      ],

      [
        "Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
        "160,00",
        "Explosão de sabores acentuados combinando a dose certa de recheio cremoso e crocância!",
        "",
        "pequeno",
      ],
      [
        "Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
        "210,00",
        "Explosão de sabores acentuados combinando a dose certa de recheio cremoso e crocância!",
        "",
        "médio",
      ],
      [
        "Chocolate com Doce de Leite, Kit Kat® e Kinder Bueno®",
        "260,00",
        "Explosão de sabores acentuados combinando a dose certa de recheio cremoso e crocância!",
        "",
        "grande",
      ],

      [
        "Mousse de Chocolate com Frutas Vermelhas",
        "120,00",
        "Para os que apreciam uma sobremesa com textura leve e um toque de chocolate na medida certa.",
      ],
      [
        "Ouro Branco®",
        "120,00",
        "Uma mistura conquistadora de crocância com a harmonia perfeita entre os chocolates branco e ao leite",
      ],
      [
        "Red Velvet com Mousse de Chocolate Branco e Morango",
        "120,00",
        "Elegante, charmoso e sutil. Ideal para quem busca uma sobremesa com sabor equilibrado e marcante!",
        "",
        "pequeno",
      ],
      [
        "Red Velvet com Mousse de Chocolate Branco e Morango",
        "100,00",
        "Elegante, charmoso e sutil. Ideal para quem busca uma sobremesa com sabor equilibrado e marcante!",
        "",
        "médio",
      ],
      [
        "Red Velvet com Mousse de Chocolate Branco e Morango",
        "140,00",
        "Elegante, charmoso e sutil. Ideal para quem busca uma sobremesa com sabor equilibrado e marcante!",
        "",
        "grande",
      ],

      [
        "Ferrero Rocher®",
        "150,00",
        "Bolo pequeno de Ferrero Rocher®.",
        "",
        "pequeno",
      ],
      [
        "Ferrero Rocher®",
        "200,00",
        "Bolo médio de Ferrero Rocher®.",
        "",
        "médio",
      ],
      [
        "Ferrero Rocher®",
        "250,00",
        "Bolo grande de Ferrero Rocher®.",
        "",
        "grande",
      ],
    ]),
  ],

  [
    "Mini Cookies (Frasco Personalizado)",
    "39,90",
    ASSET_PATHS.img.products.miniCookieJar,
    "Versões mini dos Cookies em frasco personalizado.",
    Product.fabricOption([
      [
        "Baunilha com Gotas de Chocolate",
        "",
        "Massa de baunilha com gotas de chocolate ao leite, leve e aromática.",
      ],
      [
        "Chocolatudo",
        "",
        "Dose dupla de chocolate meio-amargo na massa e no recheio, intenso e cremoso.",
      ],
    ]),
    undefined,
    "Mini cookies",
    "-0.25rem 0",
  ],
  [
    "Mini Cookies (Saquinho)",
    "25,00",
    ASSET_PATHS.img.products.miniCookieBag,
    "Versões mini dos Cookies em saquinho.",
    Product.fabricOption([
      [
        "Baunilha com Gotas de Chocolate",
        "",
        "Massa de baunilha com gotas de chocolate ao leite, leve e aromática.",
      ],
      [
        "Chocolatudo",
        "",
        "Dose dupla de chocolate meio-amargo na massa e no recheio, intenso e cremoso.",
      ],
    ]),
    "Quantidade mínima 2 saquinhos",
    "Mini cookies",
    "-0.5rem 0",
  ],
  [
    "Mini Brownies (Frasco Personalizado)",
    "42,00",
    ASSET_PATHS.img.products.miniBrownieJar,
    "Mini brownies gourmet sem recheio em frasco personalizado.",
    Product.fabricOption([]),
    undefined,
    "Mini brownies",
    "-0.25rem 0",
  ],
  [
    "Mini Brownies (Saquinho)",
    "28,00",
    ASSET_PATHS.img.products.miniBrownieBag,
    "Mini brownies gourmet sem recheio em saquinho.",
    Product.fabricOption([]),
    "Quantidade mínima 2 saquinhos",
    "Mini brownies",
    "-0.5rem 0",
  ],
];

/** Generic options follow the PATCH-5.1 size modifier (+40%/+80%). Used both
 * by the bundled card range and by per-size override derivation. */
const SIZE_FACTOR = { pequeno: 1, "médio": 1.4, grande: 1.8 } as const;

/** Card price mirrored from the option prices shown in the dialog.
 * Options without their own price inherit the seed's floor, exactly as the
 * dialog does, so both views agree. Called inside the useMemo that builds the
 * menu, so the calculation is memoized at render time.
 *
 * Admin overrides are applied as an overlay: a string override is an absolute
 * price, and a size record supplies absolute per-size prices. Bundled entries
 * keep the historical `+0%/+5%/+10%` behaviour only when no override exists. */
export function priceRange(seed: ProductSeed, config?: MenuConfig): string {
  const format = (value: number) =>
    value.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const parse = (value: string) => {
    const match = value.match(/\d+(?:[.,]\d+)?/);
    return match ? Number.parseFloat(match[0].replace(",", ".")) : NaN;
  };

  const hasSizeRadios = /caseiro|afetiv|festiv/i.test(seed[0]);
  const multiplier = seed[8] ?? (hasSizeRadios ? 1.1 : 1);

  // Products without options have no option key to override: `price` is the
  // only way to change their card (and synthetic dialog row) price.
  const flatPrice = getProductOverride(config, seed[0])?.price;
  if (seed[4].length === 0 && flatPrice !== undefined) return flatPrice;

  // Explicit size rows and override values are final prices; only generic
  // bundled options receive the multiplier.
  const absoluteValues: number[] = [];
  const explicitValues: number[] = [];
  const genericValues: number[] = [];

  for (const option of seed[4]) {
    const { flavor, size } = optionSize(option.opName, option.size);
    const fallback = parse(option.price);
    const override = getPriceOverride(config, seed[0], option.opName, flavor);

    if (override !== undefined) {
      if (typeof override === "string") {
        const value = parse(override);
        if (Number.isFinite(value)) absoluteValues.push(value);
        continue;
      }
      if (size) {
        const value = parse(override[size] ?? "");
        absoluteValues.push(Number.isFinite(value) ? value : fallback);
        continue;
      }
      // Generic option with a size record: sizes supplied by the admin are
      // absolute; missing sizes fall back to the bundled table (fixed record
      // or the default +40%/+80% derivation), exactly like `priceFor`.
      const fixedPrices = fixedCakeSizePrices(seed[0], flavor);
      for (const key of SIZES) {
        const supplied = override[key];
        const bundled = fixedPrices
          ? parse(fixedPrices[key] ?? "")
          : Number.isFinite(fallback)
            ? fallback * (hasSizeRadios ? SIZE_FACTOR[key] : 1)
            : NaN;
        const value = supplied !== undefined ? parse(supplied) : bundled;
        if (Number.isFinite(value)) absoluteValues.push(value);
      }
      continue;
    }

    if (size) {
      // A fixed record may intentionally omit a size (unsold small cake).
      const fixedPrices = fixedCakeSizePrices(seed[0], flavor);
      if (fixedPrices && fixedPrices[size] === undefined) continue;
      if (Number.isFinite(fallback)) explicitValues.push(fallback);
      continue;
    }
    // Fixed cake flavors carry absolute per-size prices instead of the
    // default +40%/+80% derivation.
    const fixed = fixedCakeSizePrices(seed[0], flavor);
    if (fixed) {
      for (const key of SIZES) {
        const value = parse(fixed[key] ?? "");
        if (Number.isFinite(value)) absoluteValues.push(value);
      }
      continue;
    }
    if (Number.isFinite(fallback)) genericValues.push(fallback);
    else {
      const seedFallback = parse(seed[1]);
      if (Number.isFinite(seedFallback)) genericValues.push(seedFallback);
    }
  }

  const everything = [...explicitValues, ...genericValues, ...absoluteValues];
  if (!everything.length) return seed[1];

  const min = Math.min(...everything);
  const max = Math.max(
    ...explicitValues,
    ...absoluteValues,
    ...genericValues.map(value => value * multiplier)
  );
  return min === max ? format(min) : `${format(min)} – ${format(max)}`;
}

/** Sorts, applies ® to known brands, then constructs Product instances.
 * `config` is the admin overlay: it can mask a product, swap its image, change
 * the card range and replace individual option prices. The bundled catalog and
 * the frozen price table are never mutated. */
export function buildMenuProducts(
  seed: ProductCatalog,
  config?: MenuConfig
): Product[] {
  return [...seed]
    .sort((a, b) => {
      try {
        if (typeof a[0] !== "string" || typeof b[0] !== "string")
          throw new Error(`Error validating types`);
        const textA = ((a[6] as string | undefined) ?? (a[0] as string))
          .trim()
          .replace(/^mini /i, "")
          .trim();
        const textB = ((b[6] as string | undefined) ?? (b[0] as string))
          .trim()
          .replace(/^mini /i, "")
          .trim();
        return textA.localeCompare(textB);
      } catch (e) {
        console.error(`Error executing sorting: ${(e as Error).message}`);
        return 1;
      }
    })
    .map((product) => {
      return product.map((element) => {
        if (typeof element === "string") {
          const brandTest =
            /kinder|kit kat|ninho|nutella|prestígio|sonho de valsa/gis;
          const matches = element.match(brandTest);
          if (
            brandTest.test(element) &&
            !/®/g.test(element) &&
            matches &&
            matches.length > 0
          ) {
            for (const match of matches) {
              brandTest.lastIndex = 0;
              const brandExec = brandTest.exec(element);
              if (brandExec)
                element = `${element.slice(
                  0,
                  brandExec.index + match.length,
                )}®${element.slice(brandExec.index + match.length)}`;
            }
          }
        }
        return element;
      });
    })
    .map((product, i) => {
      const name = product[0] as string;
      const override = getProductOverride(config, name);
      const options = (product[4] as ProductOption[]).map(option => {
        const { flavor, size } = optionSize(option.opName, option.size);
        const priceOverride = getPriceOverride(
          config,
          name,
          option.opName,
          flavor
        );
        if (priceOverride === undefined) return option;
        const nextPrice =
          typeof priceOverride === "string"
            ? priceOverride
            : priceOverride[size ?? "pequeno"];
        if (!nextPrice || nextPrice === option.price) return option;
        return new ProductOption(
          option.opName,
          nextPrice,
          option.desc,
          option.id,
          undefined,
          option.size
        );
      });
      return new Product(
        name,
        priceRange(product as unknown as ProductSeed, config),
        resolveImageOverride(override?.imageOverride) ??
          (product[2] as string),
        product[3] as string,
        options,
        `${(i + 1).toString().padStart(2, "0")}`,
        (product[5] as string | undefined) ?? "",
        override?.unavailable === true,
        (product[7] as string | undefined) ?? "",
        override?.unavailableText ?? ""
      );
    });
}
