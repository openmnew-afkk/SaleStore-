export type CharacterGroup = 'squad' | 'pet' | 'guest';

export type CharacterId =
  | 'sola'
  | 'kvint'
  | 'bron'
  | 'lumi'
  | 'komet'
  | 'keks'
  | 'oktav'
  | 'nimba'
  | 'grogg';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  roleTitle: string;
  group: CharacterGroup;
  accentHex: string;
  badgeText: string;
  avatar?: string;
  fullBodySprite?: string;
  animSheet?: string;
  animFrameCount?: number;
  unlocked: boolean;
  unlockHint: string;
  bio: string;
  lobbyQuotes: string[];
  matchComboQuotes: string[];
  matchWinQuotes: string[];
  matchLowMovesQuotes: string[];
}

export const UNIVERSE_CHARACTERS: CharacterProfile[] = [
  {
    id: 'sola',
    name: 'Сола',
    roleTitle: 'Капитан и главный дизайнер',
    group: 'squad',
    accentHex: '#F6D28B',
    badgeText: 'Капитан',
    avatar: '/assets/characters/sola_avatar.jpg',
    fullBodySprite: '/assets/characters/sola_full.png',
    animSheet: '/assets/characters/sola_anim.png',
    animFrameCount: 4,
    unlocked: true,
    unlockHint: 'С вами с первого дня миссии',
    bio: 'Мудрая трёхглазая предводительница экипажа. Видит идеальную планировку каюты на три хода вперёд.',
    lobbyQuotes: [
      'Третий глаз подсказывает: пора зажечь Звёздное Святилище!',
      'Соберём ещё пару звёзд — и включим панорамное окно туманности.',
      'Квинт уже спорит с Броном о цвете неона. Нужен наш вкус!',
    ],
    matchComboQuotes: [
      'Безупречный расчёт! Продолжай в том же духе.',
      'Вижу мощную цепную реакцию — красиво сыграно!',
      'Золотой стандарт экипажа STAR NEST!',
    ],
    matchWinQuotes: [
      'Блестяще, капитан! Звёзды ремонта уже на нашем счету.',
      'Идеальная точность — база становится уютнее!',
    ],
    matchLowMovesQuotes: [
      'Осталось всего несколько ходов — ищи комбинацию с бустером!',
      'Не спеши, посмотри на нижний ряд: там есть скрытый ход.',
    ],
  },
  {
    id: 'kvint',
    name: 'Квинт',
    roleTitle: 'Четырёхрукий механик и мастер бустеров',
    group: 'squad',
    accentHex: '#FF7A59',
    badgeText: 'Изобретатель',
    avatar: '/assets/characters/kvint_avatar.jpg',
    fullBodySprite: '/assets/characters/kvint_full.png',
    animSheet: '/assets/characters/kvint_anim.png',
    animFrameCount: 4,
    unlocked: true,
    unlockHint: 'Всегда под рукой на мостике',
    bio: 'Энергичный коралловый гений с четырьмя руками и голографическим нимбом. Обожает плазма-ракеты и взрывы комбо.',
    lobbyQuotes: [
      'Дай мне четыре руки и немного звёзд — пересоберу корабль за минуту!',
      'Мой нимб заряжен на 100%, а вот кристальный очаг ещё спит.',
      'Хочешь совет? Скрести Призму с Ракетой в «Три в ряд» — будет салют!',
    ],
    matchComboQuotes: [
      'Четыре руки — это читерство, но я в восторге!',
      'БУМ! Вот это я понимаю — космо-инженерия!',
      'Давай ещё одну ракету, мне нравится этот треск!',
    ],
    matchWinQuotes: [
      'Йу-ху! Нимб аж заискрился от твоей победы!',
      'Красота! Теперь пора прикрутить что-нибудь крутое в каюте.',
    ],
    matchLowMovesQuotes: [
      'Мало ходов! Время достать Молоток или Перчатку!',
      'Жми внимательнее — нужен хотя бы один самолётик!',
    ],
  },
  {
    id: 'bron',
    name: 'Брон',
    roleTitle: 'Кристальный силач и друг питомцев',
    group: 'squad',
    accentHex: '#A78BFA',
    badgeText: 'Защитник',
    avatar: '/assets/characters/bron_avatar.jpg',
    fullBodySprite: '/assets/characters/bron_full.png',
    animSheet: '/assets/characters/bron_anim.png',
    animFrameCount: 4,
    unlocked: true,
    unlockHint: 'Надёжная опора команды',
    bio: 'Огромное доброе сердце, крепкая броня и светящийся кристальный ирокез. Ломает космические ящики одним взглядом.',
    lobbyQuotes: [
      'Квинт говорит, диван должен быть мягким как туманность. Я за!',
      'Комет и Люми скоро прилетят на станцию — надо подготовить им лежанку!',
      'Любые ящики в уровне разобьём вместе, не переживай.',
    ],
    matchComboQuotes: [
      'Вот это мощь! У меня аж кристалл засветился!',
      'Супер-удар! Так держать, друг!',
      'Ни один метеоритный ящик не устоит!',
    ],
    matchWinQuotes: [
      'Мощная победа! Квинт уже несёт чемодан с инструментами!',
      'Ура! За такую игру положены двойные звёзды!',
    ],
    matchLowMovesQuotes: [
      'Соберись, мы ещё успеем вытащить этот уровень!',
      'Я прикрою! Ищи 4 кристалла в ряд для ракеты!',
    ],
  },
  {
    id: 'lumi',
    name: 'Люми',
    roleTitle: 'Космический кот-телепат',
    group: 'pet',
    accentHex: '#2DD4BF',
    badgeText: 'Питомец · Кот',
    avatar: '/assets/characters/lumi_avatar.jpg',
    fullBodySprite: '/assets/characters/lumi_full.png',
    animSheet: '/assets/characters/lumi_anim.png',
    animFrameCount: 4,
    unlocked: true,
    unlockHint: 'Гуляет по Звёздным дорожкам и ловит сны',
    bio: 'Изящный инопланетный кот с бирюзовой шерстью, светящимися антеннками на ушах и хвостом, оставляющим звёздную пыль.',
    lobbyQuotes: [
      'Мрр-бип! Если зажжёте парящий лаунж-диван, я точно на нём усну.',
      'Улавливаю сигнал вкусняшек и тёплого неона в Святилище!',
    ],
    matchComboQuotes: ['Мяу-буст!'],
    matchWinQuotes: ['Муррр, победа!'],
    matchLowMovesQuotes: ['Мяу, соберись!'],
  },
  {
    id: 'komet',
    name: 'Комет',
    roleTitle: 'Звёздный щенок с ушами-крыльями',
    group: 'pet',
    accentHex: '#38BDF8',
    badgeText: 'Питомец · Пёс',
    avatar: '/assets/characters/komet_avatar.jpg',
    fullBodySprite: '/assets/characters/komet_full.png',
    animSheet: '/assets/characters/komet_anim.png',
    animFrameCount: 4,
    unlocked: true,
    unlockHint: 'Носится по голо-полу и заряжает команду позитивом',
    bio: 'Весёлый щенок из созвездия Пса: носится по невесомости, приносит Брону космические палки и заряжает кристаллы радостью.',
    lobbyQuotes: [
      'Гав-вжух! Уже не терпится попрыгать по новому голо-полу!',
      'Если найдёшь косточку в ящике — она моя!',
    ],
    matchComboQuotes: ['Гав! Вот это залп!'],
    matchWinQuotes: ['Ура-гав! Победа!'],
    matchLowMovesQuotes: ['Гав-гав, ещё один точный свайп!'],
  },
  {
    id: 'keks',
    name: 'Кекс',
    roleTitle: 'Пушистый космо-осьминожка и талисман STAR NEST',
    group: 'pet',
    accentHex: '#38F2FF',
    badgeText: 'Талисман · Осьминожка',
    avatar: '/assets/characters/medallion_keks.png',
    fullBodySprite: '/assets/characters/keks_celebrate.png',
    unlocked: true,
    unlockHint: 'Живёт на 10-м уровне STAR PASS и празднует каждую победу!',
    bio: 'Самый милый бирюзовый талисман экипажа с мягкими щупальцами и добрейшей улыбкой. Обожает салюты из звёзд и обнимает всех после каждого уровня.',
    lobbyQuotes: [
      'Буль-буль! Заберём все звёзды в STAR PASS?',
      'Щупальцами держу кулачки за твою серию побед!',
    ],
    matchComboQuotes: ['Буль-бум! Супер-комбо!'],
    matchWinQuotes: ['Урааа! Танцую всеми восемью щупальцами!'],
    matchLowMovesQuotes: ['Не сдавайся, я верю в тебя!'],
  },
  {
    id: 'oktav',
    name: 'Доктор Октав',
    roleTitle: 'Инопланетный астро-ботаник',
    group: 'guest',
    accentHex: '#34D399',
    badgeText: 'Гость · Учёный',
    avatar: '/assets/characters/oktav_avatar.jpg',
    fullBodySprite: '/assets/characters/guest_oktav.png',
    unlocked: false,
    unlockHint: 'Заглянет в гости, когда оживёт Био-Оранжерея',
    bio: 'Чудаковатый профессор в гигантских очках-линзах. Привозит светящиеся орхидеи и редкие семена с далёких туманностей.',
    lobbyQuotes: [
      'Коллеги! Ваши инопланетные растения заждались увлажнения и неоновой подсветки.',
    ],
    matchComboQuotes: ['Феноменальная реакция!'],
    matchWinQuotes: ['Научно доказанный триумф!'],
    matchLowMovesQuotes: ['Просчитайте траекторию, капитан!'],
  },
  {
    id: 'nimba',
    name: 'Леди Нимба',
    roleTitle: 'Звёздная певица галактики',
    group: 'guest',
    accentHex: '#F472B6',
    badgeText: 'Гость · Звезда',
    avatar: '/assets/characters/nimba_avatar.jpg',
    fullBodySprite: '/assets/characters/guest_nimba.png',
    unlocked: false,
    unlockHint: 'Прилетит на новоселье в обновлённое Звёздное Святилище',
    bio: 'Гламурная дива с переливающимся шлейфом-туманностью. Ценит неоновый свет, голо-люстры и громкие вечеринки.',
    lobbyQuotes: [
      'Дорогие мои, без орбитальной голо-люстры я на новоселье петь не начну!',
    ],
    matchComboQuotes: ['Чистое искусство!'],
    matchWinQuotes: ['Браво, бис!'],
    matchLowMovesQuotes: ['Финальный аккорд!'],
  },
  {
    id: 'grogg',
    name: 'Капитан Грогг',
    roleTitle: 'Торговец мебелью и редкостями',
    group: 'guest',
    accentHex: '#F59E0B',
    badgeText: 'Гость · Торговец',
    avatar: '/assets/characters/grogg_avatar.jpg',
    fullBodySprite: '/assets/characters/guest_grogg.png',
    unlocked: false,
    unlockHint: 'Доставляет редкие стили мебели и бустеры на орбиту',
    bio: 'Добродушный космо-купец, у которого в трюме всегда найдётся редкий диван-облако, пара молотков или секретный чертеж.',
    lobbyQuotes: [
      'Груз доставлен прямо с астероидного рынка! Выбирайте лучший стиль.',
    ],
    matchComboQuotes: ['Золотой улов!'],
    matchWinQuotes: ['Сделка века!'],
    matchLowMovesQuotes: ['Не упусти прибыль!'],
  },
];

export const SQUAD_HEROES = UNIVERSE_CHARACTERS.filter(
  (c) => c.group === 'squad'
);
export const ALIEN_PETS = UNIVERSE_CHARACTERS.filter((c) => c.group === 'pet');
export const VISITING_GUESTS = UNIVERSE_CHARACTERS.filter(
  (c) => c.group === 'guest'
);

export function getCharacterById(id: CharacterId): CharacterProfile {
  return (
    UNIVERSE_CHARACTERS.find((c) => c.id === id) ?? UNIVERSE_CHARACTERS[0]
  );
}
