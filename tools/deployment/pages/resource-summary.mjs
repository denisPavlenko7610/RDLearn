function formatNumber(value) {
  return value.toLocaleString("ru-RU");
}

function reserve(value, limit) {
  const remaining = limit - value;
  return remaining >= 0
    ? formatNumber(remaining)
    : `превышение ${formatNumber(-remaining)}`;
}

function formatSize(bytes) {
  const mebibytes = (bytes / (1024 * 1024)).toLocaleString("ru-RU", {
    maximumFractionDigits: 1,
  });
  return `${mebibytes} MiB (${formatNumber(bytes)} B)`;
}

export function renderPagesResourceSummary(pagesUsage, sites) {
  const { fileLimit, projects } = pagesUsage;
  const rows = sites.map(({ component, project }) => {
    const usage = projects[component];
    if (!usage) throw new Error(`Missing Pages usage for ${component}.`);

    const forecast = usage.files + usage.courseFiles;
    return `| ${project} | ${formatNumber(usage.files)} / ${formatNumber(fileLimit)} | ${reserve(usage.files, fileLimit)} | ${formatSize(usage.bytes)} | ${formatNumber(forecast)} / ${formatNumber(fileLimit)} | ${reserve(forecast, fileLimit)} |`;
  });

  return [
    "### Сводка ресурсов публикации Cloudflare Pages",
    "",
    "| Проект | Файлы / лимит | Запас сейчас | Размер сборки | При удвоении курсов | Запас по прогнозу |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...rows,
    "",
    "Прогноз добавляет к текущему числу файлов курсовую часть при том же среднем наполнении; runner не содержит курсовых файлов.",
    "Размеры относятся к собранным артефактам, а не к фактическому использованию аккаунта. Предупреждение о файле — от 22 MiB; больше 25 MiB блокирует проверку.",
    "Отчёт содержит только агрегированные размеры и счётчики; секреты и значения переменных окружения не включаются.",
  ].join("\n");
}
