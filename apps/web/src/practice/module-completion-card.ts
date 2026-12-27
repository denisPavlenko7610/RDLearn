export const moduleCardWidth = 1200;
export const moduleCardHeight = 675;

export function fitCardText(text: string, maxWidth: number, measureText: (value: string) => number): string {
    const normalized = text.trim().replace(/\s+/gu, ' ');
    if (measureText(normalized) <= maxWidth) return normalized;

    const ellipsis = '…';
    if (measureText(ellipsis) > maxWidth) return '';

    let fitted = '';
    for (const character of Array.from(normalized)) {
        const candidate = fitted + character + ellipsis;
        if (measureText(candidate) > maxWidth) break;
        fitted += character;
    }

    return fitted.trimEnd() + ellipsis;
}

export interface ModuleCompletionCardContent {
    moduleTitle: string;
    skills: readonly string[];
    completedAt: Date;
    traineeName: string;
    portrait?: CanvasImageSource;
    labels: {
        brand: string;
        skillsTitle: string;
        completedAt: (date: string) => string;
        portraitCredit: string;
    };
}

export function drawModuleCompletionCard(canvas: HTMLCanvasElement, content: ModuleCompletionCardContent): void {
    canvas.width = moduleCardWidth;
    canvas.height = moduleCardHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is unavailable.');

    const {width, height} = canvas;
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#111827');
    gradient.addColorStop(1, '#1d2434');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    context.fillStyle = '#22d3c5';
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(220, 0);
    context.lineTo(0, 220);
    context.closePath();
    context.fill();
    context.fillStyle = '#f04f91';
    context.beginPath();
    context.moveTo(width, height);
    context.lineTo(width - 210, height);
    context.lineTo(width, height - 210);
    context.closePath();
    context.fill();

    context.fillStyle = '#b7c5d8';
    context.font = '700 22px Arial, sans-serif';
    context.fillText(content.labels.brand, 76, 82);

    if (content.portrait) {
        context.save();
        context.beginPath();
        context.arc(262, 356, 174, 0, Math.PI * 2);
        context.clip();
        context.drawImage(content.portrait, 88, 182, 348, 348);
        context.restore();
        context.strokeStyle = '#22d3c5';
        context.lineWidth = 5;
        context.beginPath();
        context.arc(262, 356, 177, 0, Math.PI * 2);
        context.stroke();
    } else {
        context.strokeStyle = '#536178';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(262, 356, 150, 0, Math.PI * 2);
        context.stroke();
        context.beginPath();
        context.moveTo(130, 356);
        context.lineTo(394, 356);
        context.moveTo(262, 224);
        context.lineTo(262, 488);
        context.stroke();
    }

    context.fillStyle = '#ffffff';
    context.font = '700 48px Arial, sans-serif';
    const moduleTitle = fitCardText(content.moduleTitle, 650, value => context.measureText(value).width);
    context.fillText(moduleTitle, 500, 190);

    context.fillStyle = '#f5b5d1';
    context.font = '600 30px Arial, sans-serif';
    const traineeName = fitCardText(content.traineeName, 650, value => context.measureText(value).width);
    if (traineeName) {
        context.fillText(traineeName, 500, 246);
    }

    context.fillStyle = '#22d3c5';
    context.font = '700 20px Arial, sans-serif';
    context.fillText(content.labels.skillsTitle, 500, 310);

    context.font = '500 29px Arial, sans-serif';
    content.skills.slice(0, 3).forEach((skill, index) => {
        const y = 366 + index * 64;
        context.fillStyle = '#f04f91';
        context.fillRect(500, y - 22, 8, 30);
        context.fillStyle = '#f4f6fb';
        const fittedSkill = fitCardText(skill, 620, value => context.measureText(value).width);
        context.fillText(fittedSkill, 526, y);
    });

    context.fillStyle = '#b7c5d8';
    context.font = '500 22px Arial, sans-serif';
    const date = new Intl.DateTimeFormat('ru-RU', {day: 'numeric', month: 'long', year: 'numeric'}).format(
        content.completedAt,
    );
    context.fillText(content.labels.completedAt(date), 500, 592);
    if (content.portrait) {
        context.font = '400 16px Arial, sans-serif';
        context.fillText(content.labels.portraitCredit, 500, 630);
    }
}
