/**
 * `import {hunt} from 'bug-lab'`: a rule and several broken copies of it. A learner writes cases, the lab tells how many
 * copies the cases catch. The broken copies stay hidden, as in a real black box. `pairs`, `review` and `sort` check a table
 * of settings, a bug report and cards put into piles. It is the text of an ES module, because it runs inside QuickJS. See
 * Docs/13_CONTENT_FORMAT.md.
 */
export const bugLab = String.raw`
const ticket = (age, edges = [0, 7, 18, 65, 120]) => {
    const [least, child, teen, senior, most] = edges;
    if (age < least || age > most) return 'ошибка';
    if (age < child) return 0;
    if (age < teen) return 10;
    return age < senior ? 20 : 5;
};
const parcel = (weight, edges = [0, 2, 10, 30]) => {
    if (weight <= edges[0]) return 'ошибка';
    if (weight <= edges[1]) return 50;
    if (weight <= edges[2]) return 90;
    return weight <= edges[3] ? 200 : 'не берём';
};
const partOfDay = (hour, edges = [6, 12, 18, 23]) => {
    if (hour < 0 || hour > 23) return 'ошибка';
    if (hour >= edges[0] && hour < edges[1]) return 'утро';
    if (hour >= edges[1] && hour < edges[2]) return 'день';
    return hour >= edges[2] && hour < edges[3] ? 'вечер' : 'ночь';
};
const change = (price, paid) => (paid < price ? 'мало денег' : paid - price);
const lend = (card, debt, child) => {
    if (!card || debt) return 'отказать';
    return child ? 'позвать взрослого' : 'выдать';
};
const delivery = (sum, member, fragile) => (member || sum >= 1000 ? 0 : 90) + (fragile ? 40 : 0);

/** Builds a machine: moves are 'state event' -> state, anything else is forbidden. */
const machine = (start, moves) => events => {
    let state = start;
    for (const event of events) {
        const next = moves[state + ' ' + event];
        if (!next) return 'нельзя';
        state = next;
    }
    return state;
};
const orderMoves = {
    'новый оплатить': 'оплачен',
    'новый отменить': 'отменён',
    'оплачен отменить': 'отменён',
    'оплачен отправить': 'в пути',
    'в пути вручить': 'вручён',
    'вручён вернуть': 'возврат',
};
const doorMoves = {
    'закрыта открыть': 'открыта',
    'открыта закрыть': 'закрыта',
    'закрыта запереть': 'заперта',
    'заперта отпереть': 'закрыта',
};
const without = (moves, name) => Object.fromEntries(Object.entries(moves).filter(([move]) => move !== name));

const nameField = (text, {trim = true, longest = 20, letters = /^[а-яёa-z' -]+$/i} = {}) => {
    const value = trim ? text.trim() : text;
    if (!value) return 'пусто';
    if ([...value].length > longest) return 'длинно';
    return letters.test(value) ? 'принято' : 'только буквы';
};
const promo = (sum, code, {prepare = text => text.trim().toUpperCase(), gift = value => Math.max(0, value - 200)} = {}) => {
    const name = prepare(code);
    if (!name) return sum;
    if (name === 'ЧАЙ10') return sum - sum / 10;
    return name === 'ПОДАРОК' ? gift(sum) : 'нет такого';
};
const lift = (from, to, weight) => {
    if (to < 1 || to > 9) return 'нет этажа';
    if (weight > 400) return 'перегруз';
    if (from === to) return 'двери открыты';
    return to > from ? 'вверх' : 'вниз';
};

const birthday = (sum, isBirthday) => Math.max(0, (sum > 1000 ? sum * 0.9 : sum) - (isBirthday ? 100 : 0));

const labs = {
    'сдача': {
        title: 'Сдача в кафе',
        rule: change,
        broken: {
            'деньги без сдачи не приняли': (price, paid) => (paid <= price ? 'мало денег' : paid - price),
            'когда денег мало, сдача уходит в минус': (price, paid) => paid - price,
            'сдача больше ста обрезается': (price, paid) => (paid < price ? 'мало денег' : Math.min(100, paid - price)),
        },
    },
    'сдача-2': {
        title: 'Сдача в кафе, вторая касса',
        rule: change,
        broken: {
            'касса прощает десять монет': (price, paid) => (paid < price - 10 ? 'мало денег' : Math.max(0, paid - price)),
            'сдача от пятисот считается заново': (price, paid) => (paid < price ? 'мало денег' : (paid - price) % 500),
            'бесплатный чай съедает деньги': (price, paid) => (price === 0 ? 0 : change(price, paid)),
            'без сдачи не приняли': (price, paid) => (paid === price ? 'мало денег' : change(price, paid)),
        },
    },
    'билет': {
        title: 'Билет на трамвай',
        rule: age => ticket(age),
        broken: {
            'малыш платит как школьник': age => ticket(age, [0, 0, 18, 65, 120]),
            'школьник платит как взрослый': age => ticket(age, [0, 7, 7, 65, 120]),
            'пенсионер платит как взрослый': age => ticket(age, [0, 7, 18, 200, 120]),
            'отрицательный возраст едет бесплатно': age => ticket(age, [-1000, 7, 18, 65, 120]),
            'возраст 300 никого не удивил': age => ticket(age, [0, 7, 18, 65, 100000]),
        },
    },
    'билет-2': {
        title: 'Билет на трамвай, новая версия',
        rule: age => ticket(age),
        broken: {
            'взрослый едет по детской цене': age => ticket(age, [0, 7, 65, 65, 120]),
            'пожилой попал в ошибку': age => ticket(age, [0, 7, 18, 65, 64]),
            'малыш попал в ошибку': age => ticket(age, [7, 7, 18, 65, 120]),
            'школьник едет бесплатно': age => ticket(age, [0, 18, 18, 65, 120]),
            'отрицательный возраст взяли по модулю': age => ticket(Math.abs(age)),
            'возраст 300 никого не удивил': age => ticket(age, [0, 7, 18, 65, 100000]),
        },
    },
    'границы-билета': {
        title: 'Билет: ошибки на границах',
        rule: age => ticket(age),
        broken: {
            'в шесть лет уже платят': age => ticket(age, [0, 6, 18, 65, 120]),
            'в семь лет ещё бесплатно': age => ticket(age, [0, 8, 18, 65, 120]),
            'в семнадцать цена взрослая': age => ticket(age, [0, 7, 17, 65, 120]),
            'в восемнадцать цена школьная': age => ticket(age, [0, 7, 19, 65, 120]),
            'в 64 уже скидка': age => ticket(age, [0, 7, 18, 64, 120]),
            'в 65 ещё нет скидки': age => ticket(age, [0, 7, 18, 66, 120]),
            'новорождённый это ошибка': age => ticket(age, [1, 7, 18, 65, 120]),
            'минус один год это малыш': age => ticket(age, [-1, 7, 18, 65, 120]),
        },
    },
    'посылка': {
        title: 'Цена посылки',
        rule: weight => parcel(weight),
        broken: {
            'ровно два килограмма уже дороже': weight => (weight === 2 ? 90 : parcel(weight)),
            'чуть больше двух ещё дёшево': weight => parcel(weight, [0, 2.5, 10, 30]),
            'ровно десять уже дороже': weight => (weight === 10 ? 200 : parcel(weight)),
            'одиннадцать по старой цене': weight => parcel(weight, [0, 2, 11, 30]),
            'ровно тридцать не берут': weight => (weight === 30 ? 'не берём' : parcel(weight)),
            'тридцать один берут': weight => parcel(weight, [0, 2, 10, 31]),
            'пустая посылка стоит денег': weight => (weight === 0 ? 50 : parcel(weight)),
        },
    },
    'посылка-2': {
        title: 'Цена посылки, вечерняя смена',
        rule: weight => parcel(weight),
        broken: {
            'два килограмма округлили вниз': weight => parcel(weight > 2 && weight < 3 ? 2 : weight),
            'ровно десять уже дороже': weight => (weight === 10 ? 200 : parcel(weight)),
            'тридцать один берут': weight => parcel(weight, [0, 2, 10, 31]),
            'ровно тридцать не берут': weight => (weight === 30 ? 'не берём' : parcel(weight)),
            'пустая посылка стоит денег': weight => (weight === 0 ? 50 : parcel(weight)),
        },
    },
    'время-суток': {
        title: 'Приветствие по часам',
        rule: hour => partOfDay(hour),
        broken: {
            'утро начинается в пять': hour => partOfDay(hour, [5, 12, 18, 23]),
            'в полдень ещё утро': hour => partOfDay(hour, [6, 13, 18, 23]),
            'в шесть вечера ещё день': hour => partOfDay(hour, [6, 12, 19, 23]),
            'полночь это ошибка': hour => (hour === 0 ? 'ошибка' : partOfDay(hour)),
            'двадцать четвёртый час существует': hour => (hour === 24 ? 'ночь' : partOfDay(hour)),
        },
    },
    'время-суток-2': {
        title: 'Приветствие по часам, зимнее',
        rule: hour => partOfDay(hour),
        broken: {
            'утро опоздало на час': hour => partOfDay(hour, [7, 12, 18, 23]),
            'день начался рано': hour => partOfDay(hour, [6, 11, 18, 23]),
            'в одиннадцать вечера ещё вечер': hour => partOfDay(hour, [6, 12, 18, 24]),
            'минус один час это ночь': hour => (hour === -1 ? 'ночь' : partOfDay(hour)),
        },
    },
    'библиотека': {
        title: 'Выдача книг',
        rule: lend,
        broken: {
            'без билета тоже выдают': (card, debt, child) => lend(true, debt, child),
            'долг не проверяют': (card, debt, child) => lend(card, false, child),
            'ребёнку выдают без взрослого': (card, debt) => lend(card, debt, false),
            'ребёнку прощают долг': (card, debt, child) => (card && child ? 'позвать взрослого' : lend(card, debt, child)),
            'ребёнок без билета зовёт взрослого': (card, debt, child) => (!card && !debt && child ? 'позвать взрослого' : lend(card, debt, child)),
        },
    },
    'доставка': {
        title: 'Цена доставки',
        rule: delivery,
        broken: {
            'участник клуба платит': (sum, member, fragile) => delivery(sum, false, fragile),
            'за хрупкое не берут': (sum, member) => delivery(sum, member, false),
            'хрупкое бесплатно для клуба': (sum, member, fragile) => delivery(sum, member, fragile && !member),
            'хрупкое бесплатно от тысячи': (sum, member, fragile) => delivery(sum, member, fragile && sum < 1000),
            'большой заказ платит': (sum, member, fragile) => delivery(0, member, fragile),
            'клуб с большим заказом платит': (sum, member, fragile) => (member && sum >= 1000 ? delivery(0, false, fragile) : delivery(sum, member, fragile)),
        },
    },
    'заказ': {
        title: 'Путь заказа',
        rule: machine('новый', orderMoves),
        broken: {
            'заказ отправляют без оплаты': machine('новый', {...orderMoves, 'новый отправить': 'в пути'}),
            'заказ в пути можно отменить': machine('новый', {...orderMoves, 'в пути отменить': 'отменён'}),
            'отменённый заказ оплачивают': machine('новый', {...orderMoves, 'отменён оплатить': 'оплачен'}),
            'деньги списывают дважды': machine('новый', {...orderMoves, 'оплачен оплатить': 'оплачен'}),
            'оплаченный заказ не отменить': machine('новый', without(orderMoves, 'оплачен отменить')),
            'вручённый заказ не вернуть': machine('новый', without(orderMoves, 'вручён вернуть')),
        },
    },
    'дверь': {
        title: 'Умная дверь',
        rule: machine('закрыта', doorMoves),
        broken: {
            'открытую дверь запирают': machine('закрыта', {...doorMoves, 'открыта запереть': 'заперта'}),
            'запертую дверь открывают': machine('закрыта', {...doorMoves, 'заперта открыть': 'открыта'}),
            'отпертая дверь сразу распахнулась': machine('закрыта', {...doorMoves, 'заперта отпереть': 'открыта'}),
            'закрытую дверь закрывают ещё раз': machine('закрыта', {...doorMoves, 'закрыта закрыть': 'закрыта'}),
        },
    },
    'имя': {
        title: 'Поле «Имя»',
        rule: text => nameField(text),
        broken: {
            'строку из пробелов приняли': text => (text !== '' && text.trim() === '' ? 'принято' : nameField(text)),
            'букву ё не знают': text => nameField(text, {letters: /^[а-яa-z' -]+$/i}),
            'дефис запретили': text => nameField(text, {letters: /^[а-яёa-z' ]+$/i}),
            'двадцать букв уже длинно': text => nameField(text, {longest: 19}),
            'двадцать одна буква ещё ничего': text => nameField(text, {longest: 21}),
            'цифры приняли': text => nameField(text, {letters: /^[а-яёa-z0-9' -]+$/i}),
        },
    },
    'имя-2': {
        title: 'Поле «Имя», новая форма',
        rule: text => nameField(text),
        broken: {
            'пробел в начале считают буквой': text => (/^\s+[^\s]/.test(text) ? 'только буквы' : nameField(text)),
            'апостроф запретили': text => nameField(text, {letters: /^[а-яёa-z -]+$/i}),
            'смайлик приняли': text => (/\p{Extended_Pictographic}/u.test(text) ? 'принято' : nameField(text)),
            'пустое поле приняли': text => (text === '' ? 'принято' : nameField(text)),
            'латиницу запретили': text => nameField(text, {letters: /^[а-яё' -]+$/i}),
        },
    },
    'промокод': {
        title: 'Скидка по коду',
        rule: (sum, code) => promo(sum, code),
        broken: {
            'маленькие буквы не узнают': (sum, code) => promo(sum, code, {prepare: text => text.trim()}),
            'пробел после кода мешает': (sum, code) => promo(sum, code, {prepare: text => text.toUpperCase()}),
            'подарок уводит цену в минус': (sum, code) => promo(sum, code, {gift: value => value - 200}),
            'чужой код молчит': (sum, code) => (promo(sum, code) === 'нет такого' ? sum : promo(sum, code)),
            'без кода просят код': (sum, code) => (code === '' ? 'нет такого' : promo(sum, code)),
            'скидка десять монет, а не процентов': (sum, code) => (code.trim().toUpperCase() === 'ЧАЙ10' ? sum - 10 : promo(sum, code)),
        },
    },
    'скидка': {
        title: 'Скидка в день рождения',
        rule: birthday,
        broken: {
            'цена ушла в минус': (sum, isBirthday) => birthday(sum, false) - (isBirthday ? 100 : 0),
            'ровно тысяча уже со скидкой': (sum, isBirthday) => birthday(sum === 1000 ? 900 : sum, isBirthday),
            'сто гривен дарят каждый день': sum => birthday(sum, true),
            'маленький заказ стал бесплатным': (sum, isBirthday) => (isBirthday && sum <= 1000 ? 0 : birthday(sum, isBirthday)),
        },
    },
    'лифт': {
        title: 'Лифт на девять этажей',
        rule: lift,
        broken: {
            'на свой этаж едет вниз': (from, to, weight) => (from === to && lift(from, to, weight) === 'двери открыты' ? 'вниз' : lift(from, to, weight)),
            'ровно четыреста это перегруз': (from, to, weight) => lift(from, to, weight === 400 ? 401 : weight),
            'с перегрузом едет вниз': (from, to, weight) => (weight > 400 && to < from && to >= 1 ? 'вниз' : lift(from, to, weight)),
            'десятый этаж появился': (from, to, weight) => (to === 10 && weight <= 400 ? 'вверх' : lift(from, to, weight)),
            'подвал появился': (from, to, weight) => (to === 0 && weight <= 400 ? 'вниз' : lift(from, to, weight)),
            'с первого на второй не едет': (from, to, weight) => (from === 1 && to === 2 && weight <= 400 ? 'двери открыты' : lift(from, to, weight)),
        },
    },
};

const show = value => {
    if (typeof value === 'string') return '«' + value + '»';
    if (Array.isArray(value)) return '[' + value.map(show).join(', ') + ']';
    return value === true ? 'да' : value === false ? 'нет' : String(value);
};
const plural = (count, one, few, many) => {
    const last = count % 10;
    if (last === 1 && count % 100 !== 11) return one;
    return last > 1 && last < 5 && (count % 100 < 12 || count % 100 > 14) ? few : many;
};

/** Every case is [what goes in, …, what must come out]. */
export function hunt(name, cases, {limit} = {}) {
    const lab = labs[name];
    if (!lab) throw new Error('В лаборатории нет стенда ' + show(name) + '. Есть: ' + Object.keys(labs).join(', '));
    console.log(lab.title);
    if (!Array.isArray(cases) || !cases.every(item => Array.isArray(item) && item.length === lab.rule.length + 1))
        throw new Error('Каждый случай это список из ' + (lab.rule.length + 1) + ' значений: сначала что подаём, последним чего ждём.');
    const mistakes = cases.filter(item => lab.rule(...item.slice(0, -1)) !== item.at(-1));
    for (const item of mistakes) {
        const input = item.slice(0, -1);
        console.log('✗ ' + input.map(show).join(', ') + ': ты ждёшь ' + show(item.at(-1)) + ', а по правилам ' + show(lab.rule(...input)));
    }
    if (mistakes.length) {
        console.log('Сначала исправь ожидания');
        return 0;
    }
    const all = Object.entries(lab.broken);
    const found = all.filter(([, broken]) => cases.some(item => broken(...item.slice(0, -1)) !== item.at(-1)));
    if (found.length < all.length) {
        for (const [bug] of found) console.log('✓ поймано: ' + bug);
        const left = all.length - found.length;
        console.log('Поймано ' + found.length + ' из ' + all.length + ', ещё ' + plural(left, 'прячется ', 'прячутся ', 'прячутся ') + left);
    } else if (limit && cases.length > limit) {
        console.log('Поймано всё, но проверок ' + cases.length + ', а нужно не больше ' + limit);
    } else {
        console.log('Все поломки найдены: ' + all.length + ' из ' + all.length);
    }
    return found.length;
}

/** Tells which pairs of values never meet in one row. */
export function pairs(settings, rows, {limit} = {}) {
    const names = Object.keys(settings);
    const missed = [];
    let total = 0;
    rows.forEach((row, index) => {
        names.forEach((name, column) => {
            if (!settings[name].includes(row[column]))
                throw new Error('Строка ' + (index + 1) + ': у настройки ' + show(name) + ' нет значения ' + show(row[column]));
        });
    });
    names.forEach((left, i) =>
        names.slice(i + 1).forEach((right, shift) => {
            for (const a of settings[left])
                for (const b of settings[right]) {
                    total++;
                    if (!rows.some(row => row[i] === a && row[i + 1 + shift] === b)) missed.push(a + ' + ' + b);
                }
        }),
    );
    for (const pair of missed.slice(0, 5)) console.log('не встретились: ' + pair);
    if (missed.length) console.log('Пар проверено ' + (total - missed.length) + ' из ' + total);
    else if (limit && rows.length > limit) console.log('Все пары есть, но строк ' + rows.length + ', а можно уложиться в ' + limit);
    else console.log('Все пары встретились: ' + total + ' из ' + total);
    return missed.length;
}

const vague = /не работа|слома|глюч|ужас|ерунд|как обычно|всё плохо/i;

/** Reads a bug report as a tired developer would. */
export function review({title = '', steps = [], expected = '', actual = '', where = ''} = {}) {
    const words = title.trim().split(/\s+/).filter(Boolean);
    const problems = [
        words.length < 4 && 'заголовок короче четырёх слов: по нему не понять, что случилось',
        vague.test(title + ' ' + actual) && 'слова вроде «не работает» ничего не говорят: что именно видно на экране?',
        steps.length < 2 && 'шагов меньше двух: повторить не получится',
        steps.some(step => step.trim().split(/\s+/).length < 2) && 'есть шаг из одного слова',
        !expected.trim() && 'не сказано, что должно было быть',
        !actual.trim() && 'не сказано, что вышло на самом деле',
        expected.trim() && expected.trim() === actual.trim() && 'ожидание совпало с результатом: где же ошибка?',
        !where.trim() && 'не указано, где это видели: устройство, браузер, версия',
    ].filter(Boolean);
    for (const problem of problems) console.log('✗ ' + problem);
    console.log(problems.length ? 'Отчёт вернут автору' : 'Отчёт примут в работу');
    return problems.length;
}

const decks = {
    'требования': {
        title: 'Можно ли это проверить',
        cards: {
            'Страница открывается быстро': 'размыто',
            'Список открывается не дольше двух секунд на 4G': 'проверяемо',
            'Пароль не короче восьми знаков': 'проверяемо',
            'Кнопка выглядит современно': 'размыто',
            'Письмо приходит в течение пяти минут': 'проверяемо',
            'Система устойчива к ошибкам': 'размыто',
        },
    },
    'уровни': {
        title: 'На каком уровне ловить',
        cards: {
            'Функция скидки округляет не в ту сторону': 'модульный',
            'Сервер пишет дату не в том виде, какой ждёт база': 'интеграционный',
            'Гость не может пройти от корзины до чека': 'сквозной',
            'Поле цены принимает буквы': 'модульный',
            'После входа через почту корзина чужая': 'сквозной',
            'Склад не понимает ответ службы доставки': 'интеграционный',
        },
    },
    'набор': {
        title: 'Какие проверки запустить',
        cards: {
            'Новая сборка только что приехала на стенд': 'дымовые',
            'Разработчик сказал, что починил кнопку оплаты': 'перепроверка',
            'Завтра выпуск, правили корзину и скидки': 'регрессия',
            'Сайт переехал на новый сервер, жив ли он': 'дымовые',
            'Обновили библиотеку, на которой стоит весь сайт': 'регрессия',
            'Ошибка 118 закрыта, надо подтвердить': 'перепроверка',
        },
    },
    'качества': {
        title: 'О каком качестве речь',
        cards: {
            'Тысяча гостей пришла одновременно': 'нагрузка',
            'Кнопку не найти с клавиатуры': 'доступность',
            'Чужой заказ открывается по номеру в адресе': 'безопасность',
            'В старом Safari пропало меню': 'совместимость',
            'Гость три минуты ищет, где сменить адрес': 'удобство',
            'Программа чтения с экрана молчит на картинке': 'доступность',
        },
    },
    'кто-чинит': {
        title: 'Страница или сервер',
        cards: {
            'Запрос ушёл верный, ответ 500': 'сервер',
            'В ответе цена 90, на экране 900': 'страница',
            'Кнопка нажата, запроса в списке нет': 'страница',
            'В запросе верный адрес, в ответе чужой заказ': 'сервер',
            'Ответ верный, список на экране пуст': 'страница',
            'На пустой список сервер отвечает 404': 'сервер',
        },
    },
    'тяжесть': {
        title: 'Насколько всё плохо',
        cards: {
            'Деньги списались дважды': 'критично',
            'В подвале сайта опечатка': 'мелочь',
            'Поиск не находит товар с буквой ё': 'заметно',
            'Никто не может войти': 'критично',
            'Кнопка съехала на два пикселя': 'мелочь',
            'Фильтр по цвету сбрасывается при обновлении': 'заметно',
        },
    },
    'срочность': {
        title: 'Когда чинить',
        cards: {
            'В имени директора на главной ошибка, завтра пресса': 'сегодня',
            'Отчёт падает у одного бухгалтера раз в год, в январе, сейчас июнь': 'потом',
            'Оплата падает у всех': 'сегодня',
            'Опечатка на странице, которую уберут через неделю': 'потом',
            'Промокод к завтрашней рассылке не работает': 'сегодня',
        },
    },
    'робот': {
        title: 'Робот или человек',
        cards: {
            'Вход и оплата перед каждым выпуском': 'робот',
            'Удобно ли пользоваться новой формой': 'человек',
            'Двести сочетаний цены и скидки': 'робот',
            'Экран, который завтра перерисуют': 'человек',
            'Понятна ли шутка в пустой корзине': 'человек',
            'Ответ сервера на тридцать неверных запросов': 'робот',
        },
    },
};

/** The learner puts every card into a pile. */
export function sort(name, answers) {
    const deck = decks[name];
    if (!deck) throw new Error('Такой колоды нет: ' + show(name) + '. Есть: ' + Object.keys(decks).join(', '));
    console.log(deck.title);
    const cards = Object.entries(deck.cards);
    const piles = [...new Set(cards.map(([, pile]) => pile))];
    let wrong = 0;
    for (const [card, pile] of cards) {
        const given = answers[card];
        if (given === pile) continue;
        wrong++;
        console.log('✗ ' + card + ': ' + (piles.includes(given) ? 'не ' + given : 'выбери из ' + piles.join(', ')));
    }
    console.log(wrong ? 'На месте ' + (cards.length - wrong) + ' из ' + cards.length : 'Все карточки на месте: ' + cards.length);
    return wrong;
}
`;
