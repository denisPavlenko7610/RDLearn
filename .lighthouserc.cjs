module.exports = {
    ci: {
        collect: {
            staticDistDir: 'dist/static-site',
            url: ['http://localhost/'],
            numberOfRuns: 3,
            settings: {
                preset: 'desktop',
                throttlingMethod: 'simulate',
                chromeFlags: '--no-sandbox',
            },
        },
        upload: {
            target: 'filesystem',
            outputDir: '.lighthouseci',
        },
    },
};