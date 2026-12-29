/** Names only: they are in the start bundle. The lines load with the companion, see ru-companion-lines.ts. */
export const companions = {
    label: (name: string) => `Рядом с тобой: ${name}`,
    expand: 'Послушать',
    collapse: 'Свернуть',
    crew: {
        mira: {name: 'Мира', role: 'наставник смены'},
        ren: {name: 'Рен', role: 'механик, учит код вместе с тобой'},
        iona: {name: 'Иона', role: 'архивариус'},
        sam: {name: 'Сэм', role: 'хозяин ночного кафе'},
        kai: {name: 'Кай', role: 'главный диспетчер'},
        aravind: {name: 'Аравинд', role: 'делает симулятор города'},
        delta: {name: 'Дельта', role: 'ремонтный робот'},
        zoya: {name: 'Зоя', role: 'настраивает аварийную связь'},
        timur: {name: 'Тимур', role: 'ходит по маршрутам между станциями'},
        vera: {name: 'Вера', role: 'ведёт курс Python'},
        mark: {name: 'Марк', role: 'ведёт курс AI'},
        lada: {name: 'Лада', role: 'картографирует тепло в районах'},
        dasha: {name: 'Даша', role: 'восстанавливает экраны станции'},
        arsen: {name: 'Арсен', role: 'обслуживает ночную линию вагонов'},
    },
} as const;
