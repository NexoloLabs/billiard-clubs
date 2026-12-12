export type Format = {
  id: string;
  title: string;
  description: string;
  kind: "duo" | "friends" | "practice" | "tournament";
  players: number;
  tables: number;
};
export const formats: Format[] = [
  { id: "two", title: "Вдвоём", description: "Один стол на двоих. Сыграйте до трёх побед.", kind: "duo", players: 2, tables: 1 },
  { id: "group", title: "Компанией", description: "Разбейтесь на пары или играйте по очереди.", kind: "friends", players: 4, tables: 1 },
  { id: "train", title: "Тренировка", description: "Отработайте выход битка и удары от борта.", kind: "practice", players: 1, tables: 1 },
  { id: "cup", title: "Турнир", description: "Уточните, можно ли взять соседние столы.", kind: "tournament", players: 8, tables: 2 },
];
export const copy = {
  name: "СВОЯК",
  type: "Бильярдный клуб",
  description: "Почасовая аренда бильярдных столов для дружеских встреч, тренировок и турниров.",
  title: ["Ещё", "одну", "партию?"],
  inquiry: "Запрос на стол",
  formats: { label: "Форматы игры", title: ["Как", "играем?"] },
  people: {
    label: "Игроки", title: ["Кто за", "столом?"],
    description: "Выберите состав и время игры. Узнать стоимость и наличие столов можно у клуба.",
    action: "Выбрать время", starter: "Пример игры", user: "Ваш выбор",
    note: "Число игроков и столов можно изменить в запросе.",
  },
  closing: { label: "Следующая партия", title: ["Когда", "играем?"], note: "Укажите удобные дату и время." },
  imageNotice: "Иллюстрация",
  nav: [
    { href:"#formats", label:"Форматы" },
    { href:"#players", label:"Игроки" },
    { href:"#time", label:"Время игры" },
  ],
  facts: { phone: null as string | null, address: null as string | null },
  form: {
    title: "Запрос на стол",
    caption: "Укажите пожелания. Это черновик, не бронь.",
    format: "Формат", any:"Без предпочтений", day: "Дата игры", hour:"Начало", length:"Часов", tables:"Столов", count:"Игроков",
    edit: "Текст для клуба", generic: "Хотим поиграть в бильярд.", copy: "Скопировать", success: "Скопировано. Отправьте текст в клуб сами.",
    fallback: "Выделите текст и скопируйте вручную.", notSent:"Ничего не отправлено.",
    past:"Выберите будущую дату и время или оставьте эти поля пустыми.",
    invalid:"Проверьте число игроков, столов и часов.", empty:"Напишите текст перед копированием.",
    help: "После правки параметров черновик составится заново.", revise:"Собрать заново",
  },
};
export function word(n: number, labels: [string, string, string]) {
  const x = n % 100;
  return labels[x >= 11 && x <= 14 ? 2 : x % 10 === 1 ? 0 : x % 10 >= 2 && x % 10 <= 4 ? 1 : 2];
}
export const units = {
  people: ["игрок", "игрока", "игроков"],
  tables: ["стол", "стола", "столов"],
  hours: ["час", "часа", "часов"],
} satisfies Record<string, [string,string,string]>;
export type Draft = {
  format: string; players: string; tables: string; hours: string; day: string; time: string;
};
export function initialDraft(f?: Format): Draft {
  return {format:f?.id || "", players:String(f?.players ?? 2), tables:String(f?.tables ?? 1), hours:"2", day:"", time:""};
}
export function localDate(now: Date) {
  return [String(now.getFullYear()), String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
}
export function draftIssue(d:Draft, now:Date) {
  if (![d.players,d.tables,d.hours].every(n=>/^\d+$/.test(n)&&+n>=1&&+n<=99)) return copy.form.invalid;
  const today=localDate(now);
  if(d.day && (d.day<today || (d.day===today && d.time && d.time<=now.toTimeString().slice(0,5)))) return copy.form.past;
  return "";
}
export function draftText(d:Draft) {
  const f = formats.find(x=>x.id===d.format);
  const number = +d.players;
  const when = [d.day && d.day.split("-").reverse().join("."), d.time && "в " + d.time].filter(Boolean).join(" ");
  const lines=[
    "Здравствуйте! Подскажите, пожалуйста, есть ли свободные столы"+(when ? " "+when : "")+"?",
    f ? "Формат: "+f.title.toLowerCase()+"." : copy.form.generic,
    number+" "+word(number,units.people)+", "+d.tables+" "+word(+d.tables,units.tables)+" на "+d.hours+" "+word(+d.hours,units.hours)+".",
    "Сколько будет стоить игра?"
  ];
  return lines.join("\n");
}
