// The films of the student guide series, for the end card's 'Up next'.
export interface SeriesFilm { n: number; id: string; title: string }
export const SERIES: SeriesFilm[] = [
  { n: 1, id: 'slate-tut-start', title: 'Sign in and start' },
  { n: 2, id: 'slate-tut-writing', title: 'Writing' },
  { n: 3, id: 'slate-tut-pages', title: 'Pages' },
  { n: 4, id: 'slate-tut-graph', title: 'Graph paper' },
  { n: 5, id: 'slate-tut-questions', title: 'The question paper' },
  { n: 6, id: 'slate-tut-tools', title: 'Tools' },
  { n: 7, id: 'slate-tut-finish', title: 'Finishing your exam' },
  { n: 8, id: 'slate-tut-help', title: 'When something goes wrong' },
];
