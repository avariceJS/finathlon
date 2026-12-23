const uploads = 'https://fin-olimp.ru/wp-content/uploads/'
const archive = 'https://fin-olimp.ru/results/'

export const seasons = [
  ['2025/26', uploads + 'victori21.pdf', uploads + 'prizer21.pdf'],
  ['2024/25', archive + 'win20/', archive + 'prize20/'],
  ['2023/24', archive + 'win19/', archive + 'prize19/'],
  ['2022/23', archive + 'win18/', archive + 'prize18/'],
  ['2021/22', archive + 'win17/', archive + 'prize17/'],
  ['2020/21', archive + 'win16/', archive + 'prize16/'],
  ['2019/20', archive + 'win15/', archive + 'prize15/'],
  ['2018/19', uploads + 'win_prize_2018-1019.pdf', null],
  ['2017/18', archive + 'win13/', archive + 'prize13/'],
] as const
