import '@angular/compiler';
import * as Common from '@angular/common';
import * as Http from '@angular/common/http';
import {MockLocationStrategy} from '@angular/common/testing';
import * as Core from '@angular/core';
import * as Forms from '@angular/forms';
import * as SignalForms from '@angular/forms/signals';
import * as PlatformBrowser from '@angular/platform-browser';
import * as Router from '@angular/router';
import * as Rxjs from 'rxjs';
import * as RxjsInterop from '@angular/core/rxjs-interop';
import {compileDecorators} from './angular-classes.ts';
import {addBaseStyle} from './base-style.ts';
import {splitFiles} from './files.ts';
import {runFiles, toScript} from './modules.ts';
import {SourceError} from './source-error.ts';

const libraries = {
    '@angular/core': Core,
    '@angular/core/rxjs-interop': RxjsInterop,
    '@angular/common': Common,
    '@angular/common/http': Http,
    '@angular/forms': Forms,
    '@angular/forms/signals': SignalForms,
    '@angular/platform-browser': PlatformBrowser,
    '@angular/router': Router,
    rxjs: Rxjs,
};

/** Starts the class `App` of the first file with the providers of its `appConfig`, when there is one. */
export async function showAngular(source: string, onError: (error: unknown) => void) {
    addBaseStyle();
    const exports = runFiles(
        splitFiles(source, 'app.ts'),
        file => toScript({...file, source: compileDecorators(file)}),
        libraries,
    );
    const App = exports.App as Core.Type<unknown> | undefined;
    const selector = App && Core.reflectComponentType(App)?.selector;
    if (!App || !selector) throw new SourceError('Не хватает export class App с декоратором @Component.');
    document.body.append(document.createElement(selector));
    const providers = [
        {provide: Core.ErrorHandler, useValue: {handleError: onError}},
        // It greets with a line about the development mode, which would stand among the lines of the learner.
        {provide: Core.ɵConsole, useValue: {log: () => {}, warn: console.warn}},
        // The frame has no address of its own, so the router keeps it in memory.
        {provide: Common.LocationStrategy, useClass: MockLocationStrategy},
        ...((exports.appConfig as Core.ApplicationConfig | undefined)?.providers ?? []),
    ];
    await PlatformBrowser.bootstrapApplication(App, {providers});
}
