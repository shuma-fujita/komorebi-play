import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'22a02de0ddd6e56babb94343e9a157e3139027d8':'a36d771366f92420ab935a3eea7f48e12feb8b63';if(match[1]==='engine'&&match[2]==='396cc0a8b9ed0c19948e972df481989b8d17b975')return next(pathToFileURL(pathResolve('.engine-legacy-ci',match[3])).href,context);if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
