// Материалы, которые пока размещены на исходном сайте олимпиады.
const site = 'https://fin-olimp.ru/'
export const resources = {
  calendar: site + 'wp-content/uploads/KalendarnyiPlan_26-27.pdf',
  memo: '/how-to-participate',
  results: '/results',
  meetup: '/events/meetup',
  materials: '/preparation',
  practice: site + 'o-proekte/materials/dopolnitelnye-materialy/',
  lectures: site + 'o-proekte/videolektsii/',
  ministry: site + 'uchebno-metodicheskie-materialy-minfina-rf/',
}

export const projectMenus = [
  {
    title: 'О проекте',
    links: [
      ['Об олимпиаде', '/about'],
      ['Организаторы и партнёры', '/partners'],
      ['Информационные партнёры', site + 'o-proekte/informatsionnye-partnery/'],
      ['История', site + 'o-proekte/history/'],
      ['География проекта', site + 'o-proekte/project-geografy/'],
      ['Развитие проекта', site + 'razvitie-proekta/'],
      ['События', '/events'],
      ['СМИ о нас', site + 'o-proekte/smi-o-nas/'],
      ['Реквизиты', site + 'rekvizity/'],
    ],
  },
  {
    title: 'Участникам',
    links: [
      ['Памятка участника', resources.memo],
      ['Профориентация', site + 'proforientatsiya/'],
      ['Подготовка к олимпиаде', resources.materials],
      ['Дополнительные материалы', resources.practice],
      ['Материалы Минфина России', resources.ministry],
      ['Видеолекции', resources.lectures],
    ],
  },
  {
    title: 'Отзывы',
    links: [
      ['Отзывы участников', site + 'otzyvy/'],
      ['Благодарности', site + 'blagodarnosti/'],
    ],
  },
] as const

export const projectLinks = [
  ['Для спонсоров', site + 'dlya-sponsorov/'],
  ['Результаты', resources.results],
  ['MeetUp', resources.meetup],
] as const
