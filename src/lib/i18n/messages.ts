// UI strings. Menu content comes from the server; only interface text
// lives here. Uzbek uses ʻ (U+02BB) for oʻ/gʻ and ʼ (U+02BC) for tutuq.

const uz = {
  guest: {
    table: 'Stol {{number}}',
    language: 'Til',
    chefPick: 'Oshpaz tavsiyasi',
    tag: { spicy: 'Achchiq', vegetarian: 'Vegetarian', new: 'Yangi' },
    prepMinutes: '{{count}} daq',
    unavailable: 'Hozir yoʻq',
    add: 'Savatga qoʻshish',
    update: 'Savatni yangilash',
    increase: 'Bittaga koʻpaytirish',
    decrease: 'Bittaga kamaytirish',
    remove: 'Olib tashlash',
    close: 'Yopish',
    notePlaceholder: 'Izoh, masalan: piyozsiz',
    noteLabel: 'Oshpazga izoh',
    cart: {
      title: 'Buyurtmangiz',
      // every locale lists all plural forms so the shapes match; each
      // language uses only the forms its plural rules need
      count_one: '{{count}} ta taom',
      count_few: '{{count}} ta taom',
      count_many: '{{count}} ta taom',
      count_other: '{{count}} ta taom',
      emptyTitle: 'Savat hozircha boʻsh',
      emptyHint: 'Taom yonidagi + tugmasini bosing',
      total: 'Jami',
      checkout: 'Buyurtma berish',
      clear: 'Savatni tozalash',
      clearConfirm: 'Ha, tozalash',
      unavailableLine: 'Bu taom hozir yoʻq, savatdan olib tashlang',
    },
    confirm: {
      title: 'Buyurtmani tekshiring',
      description: 'Stol {{number}}, {{area}}. Yuborilgach, oshxona darhol koʻradi.',
      send: 'Oshxonaga yuborish',
      sending: 'Yuborilmoqda…',
      back: 'Oʻzgartirish',
      failed: 'Buyurtma yuborilmadi. Aloqani tekshirib, qayta urinib koʻring. Buyurtma ikki marta tushmaydi.',
      retry: 'Qayta urinish',
    },
    menuError: {
      title: 'Menyu yuklanmadi',
      body: 'Server bilan aloqa yoʻq. Ulanish tiklanishi bilan menyu chiqadi.',
      retry: 'Qayta urinish',
    },
    offline: 'Server bilan aloqa uzildi. Qayta ulanmoqda…',
    setup: {
      title: 'Bu qurilma qaysi stolda?',
      hint: 'Xodim uchun. Keyin restoran nomini 2 soniya bosib turib oʻzgartirish mumkin.',
      empty: 'Stollar topilmadi. Administrator stollarni qoʻshishi kerak.',
    },
    settings: {
      title: 'Qurilma sozlamalari',
      table: 'Stol',
      changeTable: 'Stolni almashtirish',
      theme: 'Mavzu',
      themeSystem: 'Tizim',
      themeLight: 'Yorugʻ',
      themeDark: 'Qorongʻi',
    },
  },
}

type Messages = typeof uz

const ru: Messages = {
  guest: {
    table: 'Стол {{number}}',
    language: 'Язык',
    chefPick: 'Рекомендация шефа',
    tag: { spicy: 'Острое', vegetarian: 'Вегетарианское', new: 'Новинка' },
    prepMinutes: '{{count}} мин',
    unavailable: 'Нет в наличии',
    add: 'Добавить в заказ',
    update: 'Обновить заказ',
    increase: 'Добавить ещё одну',
    decrease: 'Убрать одну',
    remove: 'Убрать',
    close: 'Закрыть',
    notePlaceholder: 'Комментарий, например: без лука',
    noteLabel: 'Комментарий для повара',
    cart: {
      title: 'Ваш заказ',
      count_one: '{{count}} блюдо',
      count_few: '{{count}} блюда',
      count_many: '{{count}} блюд',
      count_other: '{{count}} блюда',
      emptyTitle: 'В заказе пока пусто',
      emptyHint: 'Нажмите + рядом с блюдом',
      total: 'Итого',
      checkout: 'Оформить заказ',
      clear: 'Очистить заказ',
      clearConfirm: 'Да, очистить',
      unavailableLine: 'Этого блюда сейчас нет, уберите его',
    },
    confirm: {
      title: 'Проверьте заказ',
      description: 'Стол {{number}}, {{area}}. После отправки кухня увидит заказ сразу.',
      send: 'Отправить на кухню',
      sending: 'Отправляем…',
      back: 'Изменить',
      failed: 'Заказ не отправлен. Проверьте связь и попробуйте ещё раз. Заказ не задвоится.',
      retry: 'Попробовать ещё раз',
    },
    menuError: {
      title: 'Меню не загрузилось',
      body: 'Нет связи с сервером. Меню появится, как только связь восстановится.',
      retry: 'Попробовать ещё раз',
    },
    offline: 'Связь с сервером потеряна. Переподключаемся…',
    setup: {
      title: 'За каким столом это устройство?',
      hint: 'Для персонала. Изменить позже: удерживайте название ресторана 2 секунды.',
      empty: 'Столы не найдены. Администратор должен добавить столы.',
    },
    settings: {
      title: 'Настройки устройства',
      table: 'Стол',
      changeTable: 'Сменить стол',
      theme: 'Тема',
      themeSystem: 'Системная',
      themeLight: 'Светлая',
      themeDark: 'Тёмная',
    },
  },
}

const en: Messages = {
  guest: {
    table: 'Table {{number}}',
    language: 'Language',
    chefPick: 'Chef’s pick',
    tag: { spicy: 'Spicy', vegetarian: 'Vegetarian', new: 'New' },
    prepMinutes: '{{count}} min',
    unavailable: 'Not available now',
    add: 'Add to order',
    update: 'Update order',
    increase: 'Add one more',
    decrease: 'Remove one',
    remove: 'Remove',
    close: 'Close',
    notePlaceholder: 'Note, e.g. no onion',
    noteLabel: 'Note for the chef',
    cart: {
      title: 'Your order',
      count_one: '{{count}} item',
      count_few: '{{count}} items',
      count_many: '{{count}} items',
      count_other: '{{count}} items',
      emptyTitle: 'Your order is empty',
      emptyHint: 'Tap + next to a dish',
      total: 'Total',
      checkout: 'Place order',
      clear: 'Clear order',
      clearConfirm: 'Yes, clear it',
      unavailableLine: 'This dish is not available now, remove it',
    },
    confirm: {
      title: 'Check your order',
      description: 'Table {{number}}, {{area}}. The kitchen sees it as soon as you send it.',
      send: 'Send to kitchen',
      sending: 'Sending…',
      back: 'Change order',
      failed: 'The order was not sent. Check the connection and try again. It will not be sent twice.',
      retry: 'Try again',
    },
    menuError: {
      title: 'The menu did not load',
      body: 'No connection to the server. The menu appears as soon as it is back.',
      retry: 'Try again',
    },
    offline: 'Lost connection to the server. Reconnecting…',
    setup: {
      title: 'Which table is this device at?',
      hint: 'For staff. To change it later, hold the restaurant name for 2 seconds.',
      empty: 'No tables found. An administrator needs to add tables.',
    },
    settings: {
      title: 'Device settings',
      table: 'Table',
      changeTable: 'Change table',
      theme: 'Theme',
      themeSystem: 'System',
      themeLight: 'Light',
      themeDark: 'Dark',
    },
  },
}

export const resources = {
  uz: { translation: uz },
  ru: { translation: ru },
  en: { translation: en },
} as const

/** Language names in their own language, for the switcher. */
export const localeNames: Record<string, string> = {
  uz: 'Oʻzbekcha',
  ru: 'Русский',
  en: 'English',
}

export type { Messages }
