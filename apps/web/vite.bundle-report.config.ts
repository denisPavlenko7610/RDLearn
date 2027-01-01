import {mergeConfig} from 'vite';
import baseConfig from './vite.config.ts';
import {viteBundleReportPlugin} from '../../tools/deployment/vite-bundle-report.mjs';

export default async configEnv =>
    mergeConfig(await baseConfig(configEnv), {
        plugins: [viteBundleReportPlugin()],
    });