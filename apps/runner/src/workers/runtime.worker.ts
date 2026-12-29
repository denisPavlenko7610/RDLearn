import {serveCSharp} from './csharp';

declare const __DOTNET_URL__: string;

serveCSharp({url: __DOTNET_URL__, imports: 'global using System;'});
