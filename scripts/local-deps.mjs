import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'1f10ada8424b24eaf3e04b5d5b57396797e9be04':'8347ae234451473d60aebb028c83199a3ce7ff1e';if(match[1]==='engine'&&match[2]==='396cc0a8b9ed0c19948e972df481989b8d17b975')return next(pathToFileURL(pathResolve('.engine-legacy-ci',match[3])).href,context);if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
