/** What Microsoft.NET.Sdk.Web imports by itself. */
const namespaces = [
    'System',
    'System.Collections.Generic',
    'System.IO',
    'System.Linq',
    'System.Net.Http',
    'System.Net.Http.Json',
    'System.Threading',
    'System.Threading.Tasks',
    'Microsoft.AspNetCore.Builder',
    'Microsoft.AspNetCore.Hosting',
    'Microsoft.AspNetCore.Http',
    'Microsoft.AspNetCore.Routing',
    'Microsoft.Extensions.Configuration',
    'Microsoft.Extensions.DependencyInjection',
    'Microsoft.Extensions.Hosting',
    'Microsoft.Extensions.Logging',
];

/** The start of a new web project: `string?` and `string` differ, so a missing value is an answer with an error. */
export const webImports = `#nullable enable\n${namespaces.map(name => `global using ${name};`).join(' ')}`;
