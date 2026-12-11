import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'7ab59773daffd284a23c1c33454272037d7c15b0':'8993c2871dd1d113059e8aded715f84d9169974b';if(match[1]==='engine'&&match[2]==='396cc0a8b9ed0c19948e972df481989b8d17b975')return next(pathToFileURL(pathResolve('.engine-legacy-ci',match[3])).href,context);if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
