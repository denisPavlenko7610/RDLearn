import {webImports} from './aspnet-imports';
import {serveCSharp} from './csharp';

declare const __DOTNET_WEB_URL__: string;

serveCSharp({url: __DOTNET_WEB_URL__, imports: webImports, web: true});
