import type { ArtStyle } from "./types";

export type SeedTitle = {
  slug: string;
  name: string;
  originalName?: string;
  kind: "movie" | "series";
  year: number;
  rating: number;
  runtime: number;
  seasons: number;
  airingSeason?: number; // season that is currently airing
  airShift?: number;
  genres: string[];
  synopsis: string;
  tagline: string;
  director: string;
  cast: string[];
  quality: string;
  age: string;
  artStyle: ArtStyle;
  hue: [number, number, number];
  seed: number;
  featured?: boolean;
  addedDaysAgo: number;
  episodeNames?: string[];
};

export const SEED_TITLES: SeedTitle[] = [
  {
    slug: "poslednii-mayak",
    name: "Последний маяк",
    originalName: "The Last Lighthouse",
    kind: "movie",
    year: 2024,
    rating: 8.1,
    runtime: 128,
    seasons: 0,
    genres: ["Драма"],
    synopsis:
      "Смотритель одинокого маяка на краю северного побережья узнаёт, что станцию собираются автоматизировать. За одну штормовую неделю ему предстоит решить, что важнее — свет для чужих кораблей или собственная память, которую он берёг все эти годы.",
    tagline: "Свет нужен тем, кто его не видит",
    director: "Ингрид Вальман",
    cast: ["Олег Ермаков", "Мария Сенцова", "Кай Нурманн"],
    quality: "4K HDR",
    age: "12+",
    artStyle: "waves",
    hue: [208, 224, 42],
    seed: 11,
    featured: true,
    addedDaysAgo: 3,
  },
  {
    slug: "nulevoi-meridian",
    name: "Нулевой меридиан",
    originalName: "Prime Meridian",
    kind: "movie",
    year: 2025,
    rating: 7.9,
    runtime: 141,
    seasons: 0,
    genres: ["Фантастика", "Триллер"],
    synopsis:
      "Экипаж исследовательского судна пересекает линию, за которой время идёт иначе. Каждый час на борту стоит им года на Земле, а сигнал домой приходит из будущего, в котором никого из них уже нет в живых.",
    tagline: "Дальше — только вчера",
    director: "Тимур Азаров",
    cast: ["Дарья Лисовская", "Артём Волков", "Хелена Брандт"],
    quality: "4K HDR",
    age: "16+",
    artStyle: "orbit",
    hue: [262, 222, 18],
    seed: 23,
    featured: true,
    addedDaysAgo: 5,
  },
  {
    slug: "tikhii-gorod",
    name: "Тихий город",
    originalName: "Silent City",
    kind: "movie",
    year: 2023,
    rating: 7.4,
    runtime: 112,
    seasons: 0,
    genres: ["Триллер", "Детектив"],
    synopsis:
      "Ночной диспетчер городской скорой помощи принимает звонок от женщины, которая говорит шёпотом и не называет адреса. К рассвету он понимает, что единственная зацепка — шум трамвая на заднем плане.",
    tagline: "Он слышит всё. Кроме правды",
    director: "Павел Рудин",
    cast: ["Илья Красников", "Вера Мальцева", "Андрей Шелег"],
    quality: "1080p",
    age: "16+",
    artStyle: "city",
    hue: [196, 232, 350],
    seed: 37,
    addedDaysAgo: 40,
  },
  {
    slug: "letnyaya-likhoradka",
    name: "Летняя лихорадка",
    originalName: "Summer Fever",
    kind: "movie",
    year: 2024,
    rating: 6.9,
    runtime: 98,
    seasons: 0,
    genres: ["Комедия", "Романтика"],
    synopsis:
      "Три подруги сдают дачу незнакомцу, чтобы оплатить ремонт крыши, и не подозревают, что новый жилец — бывший муж одной из них. Лето будет жарким, а соседи — внимательными.",
    tagline: "Крышу починят. Сердца — как получится",
    director: "Наталья Орлова",
    cast: ["Алиса Громова", "Фёдор Лавров", "Кира Бельская"],
    quality: "1080p",
    age: "12+",
    artStyle: "sun",
    hue: [18, 330, 48],
    seed: 41,
    addedDaysAgo: 22,
  },
  {
    slug: "steklyannyi-les",
    name: "Стеклянный лес",
    originalName: "The Glass Forest",
    kind: "movie",
    year: 2025,
    rating: 8.4,
    runtime: 94,
    seasons: 0,
    genres: ["Анимация", "Приключения", "Семейный"],
    synopsis:
      "Девочка-картограф находит в бабушкином чулане карту леса, которого нет ни в одном атласе. Деревья там звенят на ветру, а тропы меняются каждую ночь — и только маленькая лисица знает, как выйти обратно.",
    tagline: "Не всякий лес нанесён на карту",
    director: "Юнас Экхольм",
    cast: ["Полина Ветрова", "Роман Шульгин", "Эмма Кроу"],
    quality: "4K HDR",
    age: "6+",
    artStyle: "ridge",
    hue: [168, 196, 52],
    seed: 53,
    featured: true,
    addedDaysAgo: 1,
  },
  {
    slug: "doroga-bez-vozvrata",
    name: "Дорога без возврата",
    originalName: "One Way Road",
    kind: "movie",
    year: 2022,
    rating: 7.2,
    runtime: 119,
    seasons: 0,
    genres: ["Криминал", "Драма"],
    synopsis:
      "Бывший водитель-дальнобойщик соглашается на один рейс, после которого обещаны все долги прощены. В кузове — запечатанный контейнер, в навигаторе — маршрут через три границы, а в зеркале заднего вида — одна и та же серая машина.",
    tagline: "Последний рейс всегда самый длинный",
    director: "Сергей Мамонтов",
    cast: ["Виктор Бородин", "Лена Ковалёва", "Марк Эйзен"],
    quality: "1080p",
    age: "18+",
    artStyle: "stripes",
    hue: [28, 8, 200],
    seed: 67,
    addedDaysAgo: 90,
  },
  {
    slug: "ledyanaya-sonata",
    name: "Ледяная соната",
    originalName: "Ice Sonata",
    kind: "movie",
    year: 2021,
    rating: 7.8,
    runtime: 124,
    seasons: 0,
    genres: ["Драма", "Музыка"],
    synopsis:
      "Пианистка, потерявшая слух за месяц до главного концерта в жизни, уезжает в заснеженный посёлок к своему первому учителю. Он обещает научить её слышать музыку без звука — если она согласится играть по-новому.",
    tagline: "Тишина тоже умеет звучать",
    director: "Ингрид Вальман",
    cast: ["Мария Сенцова", "Густав Лейн", "Ольга Танаева"],
    quality: "1080p",
    age: "12+",
    artStyle: "rings",
    hue: [200, 216, 190],
    seed: 79,
    addedDaysAgo: 120,
  },
  {
    slug: "pustosh",
    name: "Пустошь",
    originalName: "Wasteland",
    kind: "movie",
    year: 2025,
    rating: 7.1,
    runtime: 133,
    seasons: 0,
    genres: ["Фантастика", "Приключения"],
    synopsis:
      "Через сорок лет после засухи караван водовозов пересекает бывшее море. На дне они находят город, который до сих пор работает: свет в окнах, тёплый хлеб на столах и ни одного человека.",
    tagline: "Здесь когда-то была вода",
    director: "Тимур Азаров",
    cast: ["Артём Волков", "Софья Нейман", "Борис Кац"],
    quality: "4K HDR",
    age: "16+",
    artStyle: "sun",
    hue: [32, 12, 52],
    seed: 83,
    addedDaysAgo: 9,
  },
  {
    slug: "plyonka",
    name: "Плёнка",
    originalName: "Reel",
    kind: "movie",
    year: 2024,
    rating: 8.0,
    runtime: 87,
    seasons: 0,
    genres: ["Документальный"],
    synopsis:
      "В подвале закрытого кинотеатра нашли 400 банок с неизвестной плёнкой. Документальный фильм следит за реставраторами, которые кадр за кадром возвращают к жизни забытую хронику целого района.",
    tagline: "400 банок. Один город. Ни одного титра",
    director: "Дина Хаймович",
    cast: ["Дина Хаймович", "Леонид Пак"],
    quality: "1080p",
    age: "12+",
    artStyle: "rings",
    hue: [0, 0, 40],
    seed: 97,
    addedDaysAgo: 14,
  },
  {
    slug: "severnyi-kontur",
    name: "Северный контур",
    originalName: "Northern Loop",
    kind: "series",
    year: 2024,
    rating: 8.6,
    runtime: 52,
    seasons: 2,
    airingSeason: 2,
    airShift: 0,
    genres: ["Триллер", "Драма"],
    synopsis:
      "На арктической станции пропадает связь с материком, а потом — один из сотрудников. Следователь, прилетевший на три дня, остаётся на всю полярную зиму и постепенно понимает, что виновного нужно искать среди тех, кто никуда не мог уйти.",
    tagline: "Зима длится шесть месяцев. Тайна — дольше",
    director: "Павел Рудин",
    cast: ["Илья Красников", "Вера Мальцева", "Ян Берг", "Тамара Иволга"],
    quality: "4K HDR",
    age: "16+",
    artStyle: "ridge",
    hue: [210, 230, 190],
    seed: 101,
    featured: true,
    addedDaysAgo: 2,
    episodeNames: [
      "Последний сеанс связи",
      "Белая комната",
      "Те, кто остался",
      "Лёд не лжёт",
      "Полярная ночь",
      "Контур",
      "Возвращение",
      "Чужие следы",
      "Девять градусов ниже",
      "Радио молчит",
      "Точка невозврата",
      "Рассвет",
    ],
  },
  {
    slug: "stantsiya-elizium",
    name: "Станция Элизиум",
    originalName: "Elysium Station",
    kind: "series",
    year: 2022,
    rating: 8.2,
    runtime: 47,
    seasons: 3,
    airingSeason: 3,
    airShift: 2,
    genres: ["Фантастика", "Драма"],
    synopsis:
      "Орбитальная станция, построенная как убежище для двух тысяч человек, превращается в маленькое государство со своими законами, праздниками и тайнами. Когда с Земли перестают приходить грузы, каждому придётся выбрать сторону.",
    tagline: "Дом над облаками, из которого некуда выйти",
    director: "Тимур Азаров",
    cast: ["Дарья Лисовская", "Кай Нурманн", "Руслан Тихонов", "Алла Вега"],
    quality: "4K HDR",
    age: "16+",
    artStyle: "orbit",
    hue: [182, 210, 330],
    seed: 113,
    addedDaysAgo: 6,
    episodeNames: [
      "Добро пожаловать домой",
      "Шлюз номер семь",
      "Праздник урожая",
      "Тихие часы",
      "Совет двенадцати",
      "Закрытый сектор",
      "Падение давления",
      "Зелёная палуба",
      "Эхо с Земли",
      "Новая смена",
      "Нулевая гравитация",
      "Список пассажиров",
      "Последний грузовой",
      "Орбита ожидания",
      "Те, кто смотрит вниз",
      "Приливные силы",
      "Корабль-призрак",
      "Элизиум",
    ],
  },
  {
    slug: "kukhnya-na-kolyosakh",
    name: "Кухня на колёсах",
    originalName: "Food Truck Blues",
    kind: "series",
    year: 2023,
    rating: 7.5,
    runtime: 28,
    seasons: 1,
    genres: ["Комедия"],
    synopsis:
      "Бывший шеф-повар ресторана с мишленовской звездой вынужден продавать шаурму из старого фургона на парковке у вокзала. Рядом с ним — стажёрка, которая не умеет готовить, и сосед, который умеет только критиковать.",
    tagline: "Всё включено. Кроме кондиционера",
    director: "Наталья Орлова",
    cast: ["Фёдор Лавров", "Алиса Громова", "Гоша Зуев"],
    quality: "1080p",
    age: "12+",
    artStyle: "stripes",
    hue: [350, 22, 46],
    seed: 127,
    addedDaysAgo: 60,
    episodeNames: [
      "Первый заказ",
      "Острое или очень острое",
      "Инспекция",
      "Фургон идёт на север",
      "Соус",
      "Последняя порция",
    ],
  },
  {
    slug: "khroniki-tikhikh-vod",
    name: "Хроники тихих вод",
    originalName: "Still Waters",
    kind: "series",
    year: 2023,
    rating: 8.3,
    runtime: 44,
    seasons: 2,
    genres: ["Документальный", "Природа"],
    synopsis:
      "Две команды операторов год живут на берегах северных озёр, чтобы снять то, что обычно остаётся незамеченным: ночную охоту выпи, весенний ход рыбы и первый ледяной рассвет без единого человека в кадре.",
    tagline: "Год. Два озера. Ни слова лишнего",
    director: "Дина Хаймович",
    cast: ["Леонид Пак (рассказчик)"],
    quality: "4K HDR",
    age: "6+",
    artStyle: "waves",
    hue: [172, 200, 60],
    seed: 139,
    addedDaysAgo: 30,
    episodeNames: [
      "Лёд уходит",
      "Ночная смена",
      "Тростник",
      "Ход рыбы",
      "Туман",
      "Первая звезда",
      "Осенний перелёт",
      "Глубина",
      "Шторм на мелководье",
      "Тёмная вода",
      "Снежная тишина",
      "Новый лёд",
    ],
  },
  {
    slug: "dom-na-kamennoi",
    name: "Дом на Каменной",
    originalName: "Stone Street House",
    kind: "series",
    year: 2025,
    rating: 7.9,
    runtime: 49,
    seasons: 1,
    airingSeason: 1,
    airShift: 4,
    genres: ["Детектив", "Мистика"],
    synopsis:
      "Архитектор покупает старый дом на тихой улице и обнаруживает за стеной в подвале комнату, в которой кто-то живёт. По записям в тетрадях выходит, что жилец съехал в 1987 году. Но чашка на столе ещё тёплая.",
    tagline: "В этом доме больше комнат, чем на плане",
    director: "Сергей Мамонтов",
    cast: ["Кира Бельская", "Андрей Шелег", "Нина Фомина"],
    quality: "1080p",
    age: "16+",
    artStyle: "city",
    hue: [32, 350, 210],
    seed: 151,
    addedDaysAgo: 4,
    episodeNames: [
      "Ключи",
      "Комната без окон",
      "Тетрадь №3",
      "Жильцы",
      "Тёплая чашка",
      "Лишний этаж",
    ],
  },
];

const SYN = [
  "Герои сталкиваются с неожиданным поворотом, и прежние планы приходится менять на ходу.",
  "Старая тайна выходит наружу, а доверять становится всё труднее.",
  "Короткая передышка оборачивается новой угрозой — и сразу несколькими вопросами без ответа.",
  "Решение, принятое в спешке, начинает менять жизнь всех вокруг.",
  "Двое союзников оказываются по разные стороны, но у них остаётся общая цель.",
  "Кульминация сезона: всё, что казалось случайностью, складывается в одну картину.",
];

export type SeedEpisode = {
  titleSlug: string;
  season: number;
  number: number;
  name: string;
  runtime: number;
  synopsis: string;
  offsetDays: number;
  seed: number;
};

export function buildEpisodes(): SeedEpisode[] {
  const out: SeedEpisode[] = [];
  for (const t of SEED_TITLES) {
    if (t.kind !== "series") continue;
    const names = t.episodeNames ?? [];
    for (let s = 1; s <= t.seasons; s++) {
      for (let n = 1; n <= 6; n++) {
        const name = names[((s - 1) * 6 + (n - 1)) % Math.max(names.length, 1)] ?? `Серия ${n}`;
        let offset: number;
        if (t.airingSeason === s) {
          offset = (n - 3) * 7 + (t.airShift ?? 0);
        } else {
          offset = -365 * (t.seasons - s + 1) + n * 7;
        }
        out.push({
          titleSlug: t.slug,
          season: s,
          number: n,
          name,
          runtime: t.runtime + ((n * 3 + s) % 5) - 2,
          synopsis: SYN[(n + s) % SYN.length],
          offsetDays: offset,
          seed: t.seed * 10 + s * 7 + n,
        });
      }
    }
  }
  return out;
}

export const SEED_SOURCES = [
  {
    name: "Локальная библиотека",
    kind: "local",
    address: "D:\\Кино",
    status: "ok",
    message: "Найдено 14 тайтлов",
    enabled: true,
  },
  {
    name: "Jellyfin · гостиная",
    kind: "jellyfin",
    address: "http://192.168.1.20:8096",
    status: "unavailable",
    message: "Сервер не отвечает",
    enabled: true,
  },
  {
    name: "HTTPS/HLS-плейлист",
    kind: "hls",
    address: "https://media.example.org/kadr/list.m3u8",
    status: "ok",
    message: "Плейлист доступен",
    enabled: true,
  },
] as const;
